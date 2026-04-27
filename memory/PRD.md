# PCNS — Precision Campus Navigation System (Amity University)

## Original problem statement
Build a mobile-responsive hybrid navigation web app for Amity University that transitions from outdoor GPS to indoor Pedestrian Dead Reckoning (PDR) via an NFC "Punch-In" handover. Pure vanilla JS + Leaflet + OSM. LocalStorage only (no DB).

## Architecture
- **Frontend**: Vanilla JS (ES6+), HTML5, CSS3 served by `http-server` on :3000
- **Map**: Leaflet.js 1.9.4 + OpenStreetMap tiles (dark CSS filter)
- **Browser APIs**: Geolocation, Web NDEFReader (NFC), DeviceMotionEvent, DeviceOrientationEvent
- **Storage**: localStorage (`pcns.landmarks`, `pcns.adminPass`)
- **Backend**: Minimal FastAPI on :8001 with `/api/health` only (frontend is fully client-side)

## File map
- `/app/frontend/public/index.html` — single-page shell (HUD, search, buttons, modals)
- `/app/frontend/public/pcns.css` — dark / plum (#9B30FF) / neon white theme
- `/app/frontend/public/pcns.js` — all logic (outdoor GPS, NFC, PDR, snapping, admin, debug)
- `/app/frontend/public/demo-floor.geojson` — sample E-Block walls + hallways
- `/app/backend/server.py` — health endpoint

## Core features implemented (Jan 2026)
- Outdoor: live Geolocation `watchPosition`, arrival detection within 5 m
- NFC: `NDEFReader` listener parsing `{lat,lng,floor,label}` JSON payload → resets marker
- Indoor PDR: accelerometer step detection (threshold 11.5 m/s², min 280ms gap), orientation heading; X/Y meter offsets applied via formula `X = X_anchor + Σ step·sin(θ); Y = Y_anchor + Σ step·cos(θ)`
- Path snapping: point-in-polygon wall test + nearest-point-on-hallway-segment projection
- Manual re-sync "I am here" button
- Admin panel (password-protected, default `amity2026`): add landmarks via Google Maps URL or raw lat,lng; delete; persisted in localStorage
- Debug menu: simulate NFC tap, simulate NFC tap by UID, +1/+10 steps, heading slider & ±15° turn buttons, jump GPS near selected landmark, reset to outdoor
- HUD: MODE / STEPS / HEADING cards

## Feature additions (Jan 2026, iteration 2)
### NFC UID Mapping
- Admin form: **NFC UID** text field + **Scan tag** button (uses `NDEFReader` serialNumber)
- On real NFC read, UID match is checked **first** (localStorage lookup, UID normalized — strips `:` and spaces, uppercases); if matched → confirm dialog → anchor to stored landmark lat/lng
- Falls back to JSON payload parsing when UID is unknown (backward compatible)
- Duplicate UID prevention on landmark add
- Landmark list + map popup show **UID** badge when set

### Training Mode (Indoor Mapping)
- Toggle switch in Admin Panel (plum styled, 22px sliding thumb)
- **Persisted** in localStorage (key `pcns.training`) so it survives reloads
- When ON:
  - Pulsing top banner "⚠ TRAINING MODE ACTIVE" (plum glow, impossible to miss)
  - Floating **X/Y HUD card** (plum-bordered) showing live PDR offset in meters
  - **Drop Marker** floating button (only appears when also in INDOOR mode)
- Drop Marker prompts for name → saves landmark with `source:"training"`, `anchor:<label>`, `offset:{x,y}`, computed `lat/lng` from anchor + PDR offset
- Training-sourced landmarks render with neon-white fill on the map and show a "TRAINING" badge in the admin list

### Confirm-before-anchor
- All NFC taps (real or simulated) now prompt a native `confirm()` dialog summarizing the target landmark before switching to Indoor mode — prevents accidental re-anchors

### Floor Awareness (Jan 2026, iteration 3)
- Landmark schema extended with optional `floor` property (integer, 0 = Ground)
- **Drop Marker HUD** now includes a **Floor Number** input (auto-filled from current anchor's floor; editable before dropping)
- Dropped markers save `{lat, lng, floor, x, y, source, ...}` as one unified data point
- **Floor Switcher** — right-side vertical elevator-style button group (G / 1 / 2 / 3 / ALL) in plum purple with neon active state
  - Clicking a floor filters on-map landmarks + GeoJSON floor-plan features to that floor only
  - Landmarks without a floor property (e.g., outdoor gates) always show — treated as "global"
  - `availableFloors` auto-expands when a marker is dropped on a new floor
  - Search results also filtered by current floor selection
- Anchor tap via NFC/UID now auto-switches the elevator to that anchor's floor

### Final MVP (Jan 2026, iteration 4 — symposium-ready)
- **Floor Heatmap toggle** in admin: dims off-floor markers + GeoJSON to 20% opacity instead of hiding them — useful for verifying vertical alignment of stairwell anchors during training. Persisted in `localStorage.pcns.heatmap`.
- **Export to CSV** button in admin: downloads all training markers (`name, lat, lng, floor, anchor, x, y`) as `pcns-training-<timestamp>.csv` for research documentation.
- **Change Admin Password**: SHA-256 hashed (via `crypto.subtle.digest`) stored in `localStorage.pcns.adminPassHash`. Old plain-text key cleared on update. Login transparently uses hash if present, falls back to factory default `amity2026` only when no hash exists.
- **Sanity check passed**: PDR formulas correct (0° heading × 10 steps × 0.7 m = +7 m North verified), NFC anchoring resets PDR offset to (0,0) and pins user marker to anchor lat/lng, all five localStorage keys (`landmarks`, `adminPassHash`, `training`, `heatmap`, `availableFloors via landmarks`) persist across reload.

## MVP FINAL — symposium ready, no further backlog items.

## Verified flows (via Playwright screenshot automation)
1. Admin login ↔ lock
2. Google Maps URL (`?q=lat,lng`) auto-parsed into lat/lng fields
3. Landmark added → appears in search with live distance
4. Sim NFC → INDOOR mode activates with anchor label
5. Sim Steps → HUD increments, marker repositions
6. Floor plan GeoJSON renders (walls filled plum, hallways dashed neon)

## Backlog / P1
- Add real Amity Noida campus landmarks pre-seed set (user chose empty start)
- Step-length calibration screen (currently fixed 0.7 m)
- Multi-floor switcher UI
- Export/import landmark JSON
- PWA offline support

## P2
- Turn-by-turn routing overlay
- Route recording for crowd-sourced hallway graph
- Admin password change UI
