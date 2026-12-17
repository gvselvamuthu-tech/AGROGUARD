// ===== AGROGUARD settings =====
// true  = show SAMPLE / SIMULATED data (for UI testing, no backend needed)
// false = use the real backend (needs the login and the Node.js server running)
// Local dev (Live Server / file in browser on localhost) -> backend on :5000.
// Deployed on Vercel -> API lives on the same domain under /api.
window.CONFIG = { USE_SAMPLE_DATA: false, API_BASE: (location.hostname === 'localhost' || location.hostname === '127.0.0.1') ? 'http://localhost:5000/api' : '/api', REFRESH_MS: 10000 };
