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
- Debug menu: simulate NFC tap, +1/+10 steps, heading slider & ±15° turn buttons, jump GPS near selected landmark, reset to outdoor
- HUD: MODE / STEPS / HEADING cards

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
