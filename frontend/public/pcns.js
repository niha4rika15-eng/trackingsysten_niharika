/* PCNS — Precision Campus Navigation System
 * Pure vanilla JS. Outdoor GPS -> NFC handover -> Indoor PDR.
 */
(() => {
  "use strict";

  // ---------- Config ----------
  const ADMIN_PASSWORD = "amity2026"; // change in localStorage key 'pcns.adminPass' via admin later
  const ARRIVAL_RADIUS_M = 5;
  const DEFAULT_STEP_LENGTH_M = 0.7; // ~average
  const STEP_ACCEL_THRESHOLD = 11.5; // m/s^2 magnitude threshold
  const STEP_MIN_INTERVAL_MS = 280;
  const AMITY_NOIDA_CENTER = [28.5440, 77.3350];

  const LS = {
    landmarks: "pcns.landmarks",
    adminPass: "pcns.adminPass",      // legacy plain text (back-compat)
    adminHash: "pcns.adminPassHash",  // SHA-256 hex of password
    training: "pcns.training",
    heatmap: "pcns.heatmap",
  };

  // ---------- State ----------
  const state = {
    mode: "OUTDOOR", // OUTDOOR | INDOOR
    userLatLng: null,
    selectedLandmarkId: null,
    arrivedGateId: null,
    // PDR
    anchor: null,            // { lat, lng, floor, label }
    heading: 0,              // degrees 0..359
    stepCount: 0,
    pdrOffsetMeters: { x: 0, y: 0 }, // accumulated E/N offset from anchor
    lastStepTs: 0,
    // Floor plan
    floorGeo: null,
    // Training mode
    training: false,
    // Heatmap mode (dim other floors instead of hiding)
    heatmap: false,
    // Floor awareness
    currentFloor: "ALL",          // "ALL" | integer (0 = Ground)
    availableFloors: [0, 1, 2, 3], // default elevator set: G,1,2,3
    // Markers
    userMarker: null,
    headingMarker: null,
    landmarkMarkers: new Map(),
    watchId: null,
  };

  // ---------- Storage ----------
  const loadLandmarks = () => {
    try { return JSON.parse(localStorage.getItem(LS.landmarks)) || []; }
    catch { return []; }
  };
  const saveLandmarks = (arr) => localStorage.setItem(LS.landmarks, JSON.stringify(arr));

  // ---------- Geo utils ----------
  const R = 6371000; // meters
  const toRad = d => d * Math.PI / 180;
  const toDeg = r => r * 180 / Math.PI;

  function haversine(a, b) {
    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);
    const la1 = toRad(a.lat), la2 = toRad(b.lat);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  // offset in meters (eastMeters, northMeters) added to a lat/lng
  function offsetLatLng(lat, lng, eastMeters, northMeters) {
    const dLat = (northMeters / R) * (180 / Math.PI);
    const dLng = (eastMeters / (R * Math.cos(toRad(lat)))) * (180 / Math.PI);
    return { lat: lat + dLat, lng: lng + dLng };
  }

  // Parse "lat,lng" or Google Maps URL
  function parseCoords(text) {
    if (!text) return null;
    const s = text.trim();
    // simple "lat, lng"
    let m = s.match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
    // Google Maps @lat,lng,zoom
    const gm = s.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
    // q=lat,lng
    const qm = s.match(/[?&]q=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
    const mm = gm || qm || m;
    if (!mm) return null;
    const lat = parseFloat(mm[1]), lng = parseFloat(mm[2]);
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
    return { lat, lng };
  }

  // ---------- Map ----------
  const map = L.map("map", { zoomControl: true, attributionControl: true })
    .setView(AMITY_NOIDA_CENTER, 17);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 20,
    attribution: "© OpenStreetMap",
  }).addTo(map);

  function setUserPosition(lat, lng, { pan = true } = {}) {
    state.userLatLng = { lat, lng };
    const icon = L.divIcon({
      className: "",
      html: `<div class="user-marker ${state.mode === "INDOOR" ? "indoor" : ""}"></div>`,
      iconSize: [18, 18], iconAnchor: [9, 9],
    });
    if (!state.userMarker) {
      state.userMarker = L.marker([lat, lng], { icon }).addTo(map);
    } else {
      state.userMarker.setLatLng([lat, lng]);
      state.userMarker.setIcon(icon);
    }
    if (pan) map.setView([lat, lng], Math.max(map.getZoom(), state.mode === "INDOOR" ? 20 : 18));
  }

  // ---------- Landmarks ----------
  function landmarkOnCurrentFloor(lm) {
    if (state.currentFloor === "ALL") return true;
    if (lm.floor == null) return true;
    return Number(lm.floor) === Number(state.currentFloor);
  }

  function renderLandmarkMarkers() {
    state.landmarkMarkers.forEach(m => map.removeLayer(m));
    state.landmarkMarkers.clear();
    const all = loadLandmarks();
    // In heatmap mode, render all but dim the off-floor ones; otherwise filter.
    const list = state.heatmap ? all : all.filter(landmarkOnCurrentFloor);
    list.forEach(lm => {
      const isTraining = lm.source === "training";
      const offFloor = state.heatmap && !landmarkOnCurrentFloor(lm);
      const m = L.circleMarker([lm.lat, lm.lng], {
        radius: isTraining ? 6 : 8,
        color: isTraining ? "#f5f2ff" : "#9B30FF",
        fillColor: isTraining ? "#9B30FF" : "#b769ff",
        fillOpacity: offFloor ? 0.18 : 0.9,
        opacity:     offFloor ? 0.20 : 1,
        weight: 2,
      }).bindPopup(
        `<b>${escapeHtml(lm.name)}</b>` +
        (isTraining ? ` <em style="color:#b769ff">[training]</em>` : "") +
        (lm.floor != null ? ` <span style="color:#b769ff">· Floor ${lm.floor}</span>` : "") +
        `<br/>${lm.lat.toFixed(5)}, ${lm.lng.toFixed(5)}` +
        (lm.uid ? `<br/><span style="color:#8a7ea3">UID: ${escapeHtml(lm.uid)}</span>` : "")
      );
      m.addTo(map);
      state.landmarkMarkers.set(lm.id, m);
    });
  }

  // ---------- Floor Switcher ----------
  function floorLabel(f) { return f === 0 ? "G" : String(f); }

  function renderFloorSwitch() {
    const box = $("#floorSwitch");
    const floors = [...state.availableFloors].sort((a, b) => b - a); // top-down: highest first
    const btns = floors.map(f => `
      <button class="floor-btn ${state.currentFloor === f ? "active" : ""}"
              data-floor="${f}" data-testid="floor-btn-${f}" title="Floor ${floorLabel(f)}">
        ${floorLabel(f)}
      </button>`).join("");
    const allBtn = `
      <button class="floor-btn all-btn ${state.currentFloor === "ALL" ? "active" : ""}"
              data-floor="ALL" data-testid="floor-btn-all" title="All floors">ALL</button>`;
    box.innerHTML = btns + allBtn;
    box.querySelectorAll("button[data-floor]").forEach(b =>
      b.addEventListener("click", () => {
        const f = b.dataset.floor;
        setCurrentFloor(f === "ALL" ? "ALL" : Number(f));
      })
    );
  }

  function setCurrentFloor(f) {
    state.currentFloor = f;
    renderFloorSwitch();
    renderLandmarkMarkers();
    applyFloorFilterToGeo();
    refreshSearch();
  }

  function applyFloorFilterToGeo() {
    if (!floorLayer) return;
    floorLayer.eachLayer(layer => {
      const floor = layer.feature?.properties?.floor;
      const onFloor =
        state.currentFloor === "ALL" || floor == null || Number(floor) === Number(state.currentFloor);
      const el = layer.getElement ? layer.getElement() : null;
      if (!el) return;
      if (state.heatmap) {
        el.style.display = "";
        el.classList.toggle("heatmap-dim", !onFloor);
      } else {
        el.style.display = onFloor ? "" : "none";
        el.classList.remove("heatmap-dim");
      }
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;" }[c]));
  }

  // ---------- Search ----------
  const $ = sel => document.querySelector(sel);
  const searchInput = $("#searchInput");
  const searchResults = $("#searchResults");

  function refreshSearch() {
    const q = searchInput.value.trim().toLowerCase();
    const here = state.userLatLng;
    const items = loadLandmarks()
      .filter(landmarkOnCurrentFloor)
      .map(lm => ({
        ...lm,
        dist: here ? haversine(here, lm) : null,
      }))
      .filter(lm => !q || lm.name.toLowerCase().includes(q))
      .sort((a, b) => (a.dist ?? Infinity) - (b.dist ?? Infinity))
      .slice(0, 20);

    searchResults.innerHTML = items.map(lm => `
      <li data-id="${lm.id}" data-testid="search-result-${lm.id}">
        <span>${escapeHtml(lm.name)}</span>
        <span class="dist">${lm.dist != null ? Math.round(lm.dist) + " m" : ""}</span>
      </li>`).join("");

    searchResults.querySelectorAll("li").forEach(li => {
      li.addEventListener("click", () => selectLandmark(li.dataset.id));
    });
  }

  function selectLandmark(id) {
    const lm = loadLandmarks().find(x => x.id === id);
    if (!lm) return;
    state.selectedLandmarkId = id;
    map.setView([lm.lat, lm.lng], 19);
    const marker = state.landmarkMarkers.get(id);
    if (marker) marker.openPopup();
    searchInput.value = lm.name;
    searchResults.innerHTML = "";
    checkArrival();
  }

  searchInput.addEventListener("input", refreshSearch);
  searchInput.addEventListener("focus", refreshSearch);

  // ---------- Arrival check ----------
  function checkArrival() {
    if (state.mode !== "OUTDOOR" || !state.userLatLng || !state.selectedLandmarkId) return;
    const lm = loadLandmarks().find(x => x.id === state.selectedLandmarkId);
    if (!lm) return;
    const d = haversine(state.userLatLng, lm);
    if (d <= ARRIVAL_RADIUS_M && state.arrivedGateId !== lm.id) {
      state.arrivedGateId = lm.id;
      showToast();
    }
  }

  function showToast() {
    const t = $("#arrivalToast");
    t.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => (t.hidden = true), 6000);
  }

  // ---------- Outdoor: Geolocation ----------
  function startGeoWatch() {
    if (!navigator.geolocation) return;
    if (state.watchId != null) return;
    state.watchId = navigator.geolocation.watchPosition(
      pos => {
        if (state.mode !== "OUTDOOR") return;
        setUserPosition(pos.coords.latitude, pos.coords.longitude, { pan: false });
        checkArrival();
        refreshSearch();
      },
      () => { /* permission denied — user can still use simulation */ },
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 10000 }
    );
  }
  function stopGeoWatch() {
    if (state.watchId != null) {
      navigator.geolocation.clearWatch(state.watchId);
      state.watchId = null;
    }
  }

  // ---------- NFC Handover ----------
  function normalizeUid(serial) {
    if (!serial) return "";
    return String(serial).toUpperCase().replace(/\s+/g, "").replace(/:/g, "");
  }

  function findLandmarkByUid(uid) {
    if (!uid) return null;
    const norm = normalizeUid(uid);
    return loadLandmarks().find(lm => lm.uid && normalizeUid(lm.uid) === norm) || null;
  }

  async function startNfcScan() {
    if (!("NDEFReader" in window)) {
      alert("Web NFC not supported on this device/browser. Use Debug → Simulate NFC Tap.");
      return;
    }
    try {
      const reader = new window.NDEFReader();
      await reader.scan();
      reader.onreading = (event) => {
        // 1) UID match takes priority
        const uid = event.serialNumber;
        const match = findLandmarkByUid(uid);
        if (match) {
          promptAnchorConfirm({
            lat: match.lat, lng: match.lng, floor: match.floor ?? 1, label: match.name,
          }, `Matched tag UID ${uid} → "${match.name}"`);
          return;
        }
        // 2) Otherwise parse JSON payload
        for (const rec of event.message.records) {
          if (rec.recordType === "text" || rec.mediaType === "application/json") {
            try {
              const text = new TextDecoder().decode(rec.data);
              const payload = JSON.parse(text);
              promptAnchorConfirm(payload, `NFC tag payload received`);
              return;
            } catch (e) { /* try next */ }
          }
        }
        alert(`NFC tag read (UID: ${uid || "unknown"}) but no known UID or valid payload found.`);
      };
    } catch (e) {
      alert("NFC scan failed: " + e.message);
    }
  }

  // Scan only the UID (used from Admin form)
  async function scanUidOnly() {
    if (!("NDEFReader" in window)) {
      alert("Web NFC not supported. Enter UID manually.");
      return null;
    }
    const statusEl = $("#lmUidStatus");
    statusEl.hidden = false;
    statusEl.textContent = "Waiting for tag… tap one now.";
    try {
      const reader = new window.NDEFReader();
      await reader.scan();
      return await new Promise((resolve) => {
        reader.onreading = (ev) => {
          const uid = ev.serialNumber || "";
          resolve(uid);
        };
        setTimeout(() => resolve(null), 15000);
      });
    } catch (e) {
      statusEl.textContent = "Scan failed: " + e.message;
      return null;
    }
  }

  function promptAnchorConfirm(p, reason) {
    if (typeof p?.lat !== "number" || typeof p?.lng !== "number") {
      alert("Invalid NFC payload. Expected {lat, lng, floor, label}.");
      return;
    }
    const label = p.label || "(unnamed)";
    const ok = confirm(
      `${reason}\n\nAnchor you to:\n  ${label}\n  ${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}` +
      (p.floor != null ? `  (floor ${p.floor})` : "") +
      `\n\nSwitch to Indoor Navigation?`
    );
    if (ok) enterIndoorMode(p);
  }

  function handleNfcPayload(p) { promptAnchorConfirm(p, "NFC tag scanned"); }

  // ---------- Indoor / PDR ----------
  function enterIndoorMode(anchor) {
    state.mode = "INDOOR";
    state.anchor = { lat: anchor.lat, lng: anchor.lng, floor: anchor.floor ?? 1, label: anchor.label || "" };
    state.stepCount = 0;
    state.pdrOffsetMeters = { x: 0, y: 0 };
    $("#hudMode").textContent = `INDOOR${anchor.label ? " • " + anchor.label : ""}`;
    $("#hudMode").classList.add("indoor");
    $("#arrivalToast").hidden = true;
    setUserPosition(state.anchor.lat, state.anchor.lng, { pan: true });
    // Auto-switch floor to anchor floor + prefill drop-floor input
    setCurrentFloor(Number(state.anchor.floor));
    $("#dropFloor").value = String(state.anchor.floor);
    loadFloorGeo();
    startSensors();
    updateDropMarkerVisibility();
    updateTrainingHud();
  }

  function exitIndoorMode() {
    state.mode = "OUTDOOR";
    state.anchor = null;
    $("#hudMode").textContent = "OUTDOOR";
    $("#hudMode").classList.remove("indoor");
    clearFloorGeo();
    stopSensors();
    updateDropMarkerVisibility();
  }

  function updatePdrPosition() {
    if (state.mode !== "INDOOR" || !state.anchor) return;
    const { x, y } = state.pdrOffsetMeters;
    let { lat, lng } = offsetLatLng(state.anchor.lat, state.anchor.lng, x, y);
    // path snapping
    const snapped = snapToHallway(lat, lng);
    if (snapped) ({ lat, lng } = snapped);
    setUserPosition(lat, lng, { pan: false });
  }

  function addStep() {
    state.stepCount += 1;
    const theta = toRad(state.heading); // 0° = North (heading convention)
    // East = sin(theta), North = cos(theta); step length fixed for simplicity
    const dx = DEFAULT_STEP_LENGTH_M * Math.sin(theta); // east
    const dy = DEFAULT_STEP_LENGTH_M * Math.cos(theta); // north
    state.pdrOffsetMeters.x += dx;
    state.pdrOffsetMeters.y += dy;
    $("#hudSteps").textContent = String(state.stepCount);
    updatePdrPosition();
    updateTrainingHud();
  }

  function updateTrainingHud() {
    if (!state.training) return;
    const fmt = (n) => (n >= 0 ? "+" : "") + n.toFixed(2);
    $("#hudX").textContent = fmt(state.pdrOffsetMeters.x);
    $("#hudY").textContent = fmt(state.pdrOffsetMeters.y);
  }

  function setHeading(deg) {
    state.heading = ((deg % 360) + 360) % 360;
    $("#hudHeading").textContent = Math.round(state.heading) + "°";
  }

  // ---------- Sensors ----------
  let motionHandler = null, orientHandler = null;

  async function startSensors() {
    // iOS permission
    try {
      if (typeof DeviceMotionEvent !== "undefined" &&
          typeof DeviceMotionEvent.requestPermission === "function") {
        await DeviceMotionEvent.requestPermission();
      }
      if (typeof DeviceOrientationEvent !== "undefined" &&
          typeof DeviceOrientationEvent.requestPermission === "function") {
        await DeviceOrientationEvent.requestPermission();
      }
    } catch { /* ignore */ }

    motionHandler = (e) => {
      const a = e.accelerationIncludingGravity || e.acceleration;
      if (!a) return;
      const mag = Math.sqrt((a.x||0)**2 + (a.y||0)**2 + (a.z||0)**2);
      const now = Date.now();
      if (mag > STEP_ACCEL_THRESHOLD && (now - state.lastStepTs) > STEP_MIN_INTERVAL_MS) {
        state.lastStepTs = now;
        addStep();
      }
    };
    orientHandler = (e) => {
      // webkitCompassHeading (iOS) gives true heading; alpha is device-relative
      const h = (typeof e.webkitCompassHeading === "number")
        ? e.webkitCompassHeading
        : (typeof e.alpha === "number" ? 360 - e.alpha : null);
      if (h != null) setHeading(h);
    };
    window.addEventListener("devicemotion", motionHandler);
    window.addEventListener("deviceorientation", orientHandler);
  }

  function stopSensors() {
    if (motionHandler) window.removeEventListener("devicemotion", motionHandler);
    if (orientHandler) window.removeEventListener("deviceorientation", orientHandler);
    motionHandler = orientHandler = null;
  }

  // ---------- Floor GeoJSON + path snapping ----------
  let floorLayer = null;

  async function loadFloorGeo() {
    try {
      const res = await fetch("demo-floor.geojson");
      const geo = await res.json();
      state.floorGeo = geo;
      if (floorLayer) map.removeLayer(floorLayer);
      floorLayer = L.geoJSON(geo, {
        style: (f) => f.properties?.type === "wall"
          ? { color: "#9B30FF", weight: 1, fillColor: "#241238", fillOpacity: 0.5 }
          : { color: "#f5f2ff", weight: 2, dashArray: "4 4" },
      }).addTo(map);
      applyFloorFilterToGeo();
    } catch (e) { /* optional */ }
  }
  function clearFloorGeo() {
    if (floorLayer) { map.removeLayer(floorLayer); floorLayer = null; }
    state.floorGeo = null;
  }

  function pointInPolygon(pt, poly) {
    // poly: array of [lng, lat]
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1];
      const xj = poly[j][0], yj = poly[j][1];
      const intersect = ((yi > pt[1]) !== (yj > pt[1])) &&
        (pt[0] < (xj - xi) * (pt[1] - yi) / ((yj - yi) || 1e-12) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function nearestPointOnSegment(p, a, b) {
    // p, a, b as [lng, lat] (approximate planar for small scales)
    const ax = a[0], ay = a[1], bx = b[0], by = b[1], px = p[0], py = p[1];
    const dx = bx - ax, dy = by - ay;
    const len2 = dx*dx + dy*dy || 1e-18;
    let t = ((px - ax) * dx + (py - ay) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    return [ax + t*dx, ay + t*dy];
  }

  function snapToHallway(lat, lng) {
    const geo = state.floorGeo;
    if (!geo) return null;
    const pt = [lng, lat];
    const walls = geo.features.filter(f => f.properties?.type === "wall");
    const inWall = walls.some(w => pointInPolygon(pt, w.geometry.coordinates[0]));
    if (!inWall) return null;
    // Find nearest point on any hallway linestring
    const halls = geo.features.filter(f => f.properties?.type === "hallway");
    let best = null, bestD = Infinity;
    for (const h of halls) {
      const coords = h.geometry.coordinates;
      for (let i = 0; i < coords.length - 1; i++) {
        const q = nearestPointOnSegment(pt, coords[i], coords[i+1]);
        const d = (q[0]-pt[0])**2 + (q[1]-pt[1])**2;
        if (d < bestD) { bestD = d; best = q; }
      }
    }
    return best ? { lat: best[1], lng: best[0] } : null;
  }

  // ---------- Admin ----------
  function openModal(id) { $("#" + id).hidden = false; }
  function closeModal(id) { $("#" + id).hidden = true; }

  document.querySelectorAll("[data-close]").forEach(b =>
    b.addEventListener("click", () => closeModal(b.dataset.close))
  );

  $("#adminBtn").addEventListener("click", () => {
    openModal("adminModal");
    $("#adminLogin").hidden = false;
    $("#adminPanel").hidden = true;
    $("#adminPass").value = "";
    $("#adminLoginErr").hidden = true;
  });

  // ---------- Password hashing ----------
  async function sha256Hex(text) {
    const buf = new TextEncoder().encode(text);
    const hash = await crypto.subtle.digest("SHA-256", buf);
    return Array.from(new Uint8Array(hash))
      .map(b => b.toString(16).padStart(2, "0")).join("");
  }
  async function verifyAdminPass(input) {
    const storedHash = localStorage.getItem(LS.adminHash);
    if (storedHash) {
      const h = await sha256Hex(input);
      return h === storedHash;
    }
    // Legacy plain (or factory default fallback)
    const legacy = localStorage.getItem(LS.adminPass) || ADMIN_PASSWORD;
    return input === legacy;
  }

  $("#adminLoginBtn").addEventListener("click", async () => {
    const ok = await verifyAdminPass($("#adminPass").value);
    if (ok) {
      $("#adminLogin").hidden = true;
      $("#adminPanel").hidden = false;
      renderLandmarkList();
    } else {
      $("#adminLoginErr").hidden = false;
    }
  });
  $("#adminPass").addEventListener("keydown", e => {
    if (e.key === "Enter") $("#adminLoginBtn").click();
  });
  $("#adminLogoutBtn").addEventListener("click", () => {
    $("#adminLogin").hidden = false;
    $("#adminPanel").hidden = true;
  });

  $("#lmPaste").addEventListener("input", () => {
    const c = parseCoords($("#lmPaste").value);
    if (c) { $("#lmLat").value = c.lat; $("#lmLng").value = c.lng; }
  });

  $("#lmScanUidBtn").addEventListener("click", async () => {
    const uid = await scanUidOnly();
    if (uid) {
      $("#lmUid").value = uid;
      $("#lmUidStatus").textContent = "Captured UID: " + uid;
    } else {
      $("#lmUidStatus").textContent = "No tag detected.";
    }
  });

  $("#lmAddBtn").addEventListener("click", () => {
    const name = $("#lmName").value.trim();
    const lat = parseFloat($("#lmLat").value);
    const lng = parseFloat($("#lmLng").value);
    const uid = $("#lmUid").value.trim();
    const err = $("#lmErr");
    err.hidden = true;
    if (!name) { err.textContent = "Name required."; err.hidden = false; return; }
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      err.textContent = "Valid coordinates required."; err.hidden = false; return;
    }
    // UID duplicate check
    if (uid && findLandmarkByUid(uid)) {
      err.textContent = "That UID is already mapped to another landmark."; err.hidden = false; return;
    }
    const list = loadLandmarks();
    list.push({ id: "lm_" + Date.now().toString(36), name, lat, lng, uid: uid || undefined });
    saveLandmarks(list);
    $("#lmName").value = ""; $("#lmPaste").value = "";
    $("#lmLat").value = ""; $("#lmLng").value = "";
    $("#lmUid").value = ""; $("#lmUidStatus").hidden = true;
    renderLandmarkMarkers(); renderLandmarkList(); refreshSearch();
  });

  function renderLandmarkList() {
    const ul = $("#lmList");
    const list = loadLandmarks();
    if (list.length === 0) {
      ul.innerHTML = `<li class="meta" style="justify-content:center">No landmarks yet.</li>`;
      return;
    }
    ul.innerHTML = list.map(lm => `
      <li data-testid="lm-item-${lm.id}">
        <div>
          <div>${escapeHtml(lm.name)}${lm.source === "training" ? ' <span class="badge">TRAINING</span>' : ""}${lm.uid ? ' <span class="badge">UID</span>' : ""}${lm.floor != null ? ` <span class="badge">F${lm.floor}</span>` : ""}</div>
          <div class="meta">${lm.lat.toFixed(5)}, ${lm.lng.toFixed(5)}${lm.uid ? " · " + escapeHtml(lm.uid) : ""}</div>
        </div>
        <button data-id="${lm.id}" data-testid="lm-delete-${lm.id}" title="Delete">✕</button>
      </li>`).join("");
    ul.querySelectorAll("button[data-id]").forEach(b =>
      b.addEventListener("click", () => {
        const id = b.dataset.id;
        saveLandmarks(loadLandmarks().filter(x => x.id !== id));
        renderLandmarkMarkers(); renderLandmarkList(); refreshSearch();
      })
    );
  }

  // ---------- Training Mode ----------
  function setTrainingMode(on) {
    state.training = !!on;
    localStorage.setItem(LS.training, state.training ? "1" : "0");
    document.body.classList.toggle("training-on", state.training);
    $("#trainingBanner").hidden = !state.training;
    $("#hudXY").hidden = !state.training;
    // Drop marker only shows when training AND indoor
    updateDropMarkerVisibility();
    updateTrainingHud();
    const tog = $("#trainingToggle");
    if (tog) tog.checked = state.training;
  }

  function updateDropMarkerVisibility() {
    const show = state.training && state.mode === "INDOOR";
    $("#dropMarkerBtn").hidden = !show;
    $("#dropFloorWrap").hidden = !show;
  }

  $("#trainingToggle").addEventListener("change", (e) => setTrainingMode(e.target.checked));

  // ---------- Floor Heatmap ----------
  function setHeatmapMode(on) {
    state.heatmap = !!on;
    localStorage.setItem(LS.heatmap, state.heatmap ? "1" : "0");
    const tog = $("#heatmapToggle");
    if (tog) tog.checked = state.heatmap;
    renderLandmarkMarkers();
    applyFloorFilterToGeo();
  }
  $("#heatmapToggle").addEventListener("change", (e) => setHeatmapMode(e.target.checked));

  // ---------- CSV Export ----------
  function csvCell(v) {
    if (v == null) return "";
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }
  $("#exportCsvBtn").addEventListener("click", () => {
    const training = loadLandmarks().filter(l => l.source === "training");
    if (training.length === 0) {
      alert("No training markers to export yet.");
      return;
    }
    const header = ["name", "lat", "lng", "floor", "anchor", "x", "y"];
    const rows = training.map(l => [
      l.name, l.lat, l.lng, l.floor ?? "", l.anchor ?? "",
      l.offset?.x ?? "", l.offset?.y ?? "",
    ].map(csvCell).join(","));
    const csv = header.join(",") + "\n" + rows.join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    a.download = `pcns-training-${stamp}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  // ---------- Change Admin Password ----------
  $("#changePassBtn").addEventListener("click", async () => {
    const status = $("#passStatus");
    const a = $("#newPass").value;
    const b = $("#newPass2").value;
    status.hidden = false;
    if (!a || a.length < 4) { status.textContent = "Password must be at least 4 characters."; return; }
    if (a !== b) { status.textContent = "Passwords do not match."; return; }
    const hash = await sha256Hex(a);
    localStorage.setItem(LS.adminHash, hash);
    localStorage.removeItem(LS.adminPass); // clear legacy plain
    $("#newPass").value = ""; $("#newPass2").value = "";
    status.textContent = "Password updated. Hash stored locally.";
  });

  $("#dropMarkerBtn").addEventListener("click", () => {
    if (state.mode !== "INDOOR" || !state.anchor) {
      alert("Enter Indoor mode (tap an NFC anchor) before dropping markers.");
      return;
    }
    const floorInput = parseInt($("#dropFloor").value, 10);
    const floor = Number.isFinite(floorInput) ? floorInput : (state.anchor.floor ?? 1);
    const suggested = `Marker @ F${floor} (${state.pdrOffsetMeters.x.toFixed(1)}, ${state.pdrOffsetMeters.y.toFixed(1)})`;
    const name = prompt("Name this indoor marker:", suggested);
    if (!name || !name.trim()) return;
    const { x, y } = state.pdrOffsetMeters;
    const p = offsetLatLng(state.anchor.lat, state.anchor.lng, x, y);
    const list = loadLandmarks();
    list.push({
      id: "lm_" + Date.now().toString(36),
      name: name.trim(),
      lat: p.lat, lng: p.lng,
      floor,
      source: "training",
      anchor: state.anchor.label || null,
      offset: { x: +x.toFixed(3), y: +y.toFixed(3) },
    });
    saveLandmarks(list);
    // Ensure the floor is in the switcher (auto-register new floors)
    if (!state.availableFloors.includes(floor)) {
      state.availableFloors.push(floor);
      state.availableFloors.sort((a, b) => a - b);
      renderFloorSwitch();
    }
    renderLandmarkMarkers(); renderLandmarkList(); refreshSearch();
  });

  // Restore persisted training mode on boot (applied after boot section below)

  // ---------- Debug ----------
  $("#debugBtn").addEventListener("click", () => openModal("debugModal"));
  $("#simNfcBtn").addEventListener("click", () => {
    handleNfcPayload({ lat: 28.54412, lng: 77.33500, floor: 1, label: "E-BLOCK L1" });
    closeModal("debugModal");
  });
  $("#simUidBtn").addEventListener("click", () => {
    const uid = $("#simUidInput").value.trim();
    if (!uid) { alert("Enter a UID to simulate."); return; }
    const match = findLandmarkByUid(uid);
    if (match) {
      closeModal("debugModal");
      promptAnchorConfirm(
        { lat: match.lat, lng: match.lng, floor: match.floor ?? 1, label: match.name },
        `Matched tag UID ${uid} → "${match.name}"`
      );
    } else {
      alert(`No landmark mapped to UID "${uid}". Add one in Admin first.`);
    }
  });
  $("#simStepBtn").addEventListener("click", () => { if (ensureIndoor()) addStep(); });
  $("#simStep10Btn").addEventListener("click", () => {
    if (!ensureIndoor()) return;
    for (let i = 0; i < 10; i++) addStep();
  });
  $("#simHeading").addEventListener("input", (e) => setHeading(parseInt(e.target.value, 10)));
  $("#simTurnLBtn").addEventListener("click", () => { setHeading(state.heading - 15); $("#simHeading").value = Math.round(state.heading); });
  $("#simTurnRBtn").addEventListener("click", () => { setHeading(state.heading + 15); $("#simHeading").value = Math.round(state.heading); });
  $("#simGpsBtn").addEventListener("click", () => {
    const lm = loadLandmarks().find(x => x.id === state.selectedLandmarkId) || loadLandmarks()[0];
    if (!lm) { alert("Add a landmark first (Admin)."); return; }
    // place user ~3m west of the gate
    const p = offsetLatLng(lm.lat, lm.lng, -3, 0);
    setUserPosition(p.lat, p.lng, { pan: true });
    state.selectedLandmarkId = lm.id;
    searchInput.value = lm.name;
    checkArrival();
    closeModal("debugModal");
  });
  $("#simResetBtn").addEventListener("click", () => {
    exitIndoorMode();
    $("#hudSteps").textContent = "0";
    state.pdrOffsetMeters = { x: 0, y: 0 };
    updateTrainingHud();
    closeModal("debugModal");
  });

  function ensureIndoor() {
    if (state.mode !== "INDOOR") {
      alert("Enter Indoor mode first: tap NFC SCAN or Debug → Simulate NFC Tap.");
      return false;
    }
    return true;
  }

  // ---------- NFC button + Resync ----------
  $("#nfcBtn").addEventListener("click", startNfcScan);
  $("#resyncBtn").addEventListener("click", () => {
    if (state.mode === "INDOOR" && state.anchor) {
      state.pdrOffsetMeters = { x: 0, y: 0 };
      state.stepCount = 0;
      $("#hudSteps").textContent = "0";
      setUserPosition(state.anchor.lat, state.anchor.lng, { pan: true });
    } else if (state.userLatLng) {
      map.setView([state.userLatLng.lat, state.userLatLng.lng], 19);
    } else {
      alert("No position yet. Allow location or use Debug → Jump GPS.");
    }
  });

  // ---------- Boot ----------
  renderLandmarkMarkers();
  renderFloorSwitch();
  refreshSearch();
  setUserPosition(AMITY_NOIDA_CENTER[0], AMITY_NOIDA_CENTER[1], { pan: false });
  startGeoWatch();
  // Restore training mode persistence
  setTrainingMode(localStorage.getItem(LS.training) === "1");
  setHeatmapMode(localStorage.getItem(LS.heatmap) === "1");

  // Expose small debug hook
  window.PCNS = { state, loadLandmarks, saveLandmarks, handleNfcPayload, addStep, setHeading, setTrainingMode, setCurrentFloor, setHeatmapMode };
})();
