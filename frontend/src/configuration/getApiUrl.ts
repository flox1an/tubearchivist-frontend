// Dev server proxies /api and /media to the backend (see vite.config.ts), so always same-origin.
const getApiUrl = () => window.location.origin;

export default getApiUrl;
