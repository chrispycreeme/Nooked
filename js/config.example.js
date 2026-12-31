/* ============================================================================
   tambay. — Optional Deploy-Time Configuration Template
   ----------------------------------------------------------------------------
   Copy this file to `js/config.js` (or generate it during your build/deploy
   step from an environment variable like `MAPBOX_PUBLIC_TOKEN`).
   Use ONLY a URL-restricted *public* Mapbox token (`pk.…`) restricted to your
   app's production domain in the Mapbox dashboard.

   When `mapboxToken` is empty or `js/config.js` is omitted, tambay. uses
   MapLibre GL JS with free OpenFreeMap vector tiles + OSRM routing
   so students NEVER see a developer token setup screen.
   ============================================================================ */

window.TAMBAY_CONFIG = {
  mapboxToken: '', // e.g. injected from process.env.MAPBOX_PUBLIC_TOKEN
};
