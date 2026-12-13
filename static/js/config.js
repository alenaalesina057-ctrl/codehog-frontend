// Production defaults for the Caddy layout: same site, separate frontend and backend services.
// `npm run dev` replaces this response with local runtime values from environment variables.
window.CODEHOG_CONFIG = Object.freeze({
  apiBaseUrl: "/codehog/hog",
  basePath: "/codehog",
});
