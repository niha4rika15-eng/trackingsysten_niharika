# PCNS Test Credentials

## Admin Dashboard
- **Password**: `amity2026`
- Location: Click the ⚙ cog icon (top-right of search bar)
- Can be overridden at runtime by setting `localStorage.setItem("pcns.adminPass", "your-new-pass")`

## Notes
- No user accounts — client-side only
- All data (landmarks) stored in browser localStorage
- Backend exposes only `/api/health` (no auth required)
