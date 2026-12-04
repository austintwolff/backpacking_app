/**
 * Extends app.json. A site served from a sub-path needs to know it: GitHub Pages serves
 * this app at /backpacking_app, so the Pages build sets WEB_BASE_PATH to that. Left unset,
 * the app is built to be served from the root, as it is in development.
 */
module.exports = ({ config }) => {
  const basePath = process.env.WEB_BASE_PATH;
  if (!basePath) return config;
  return { ...config, experiments: { ...config.experiments, baseUrl: basePath } };
};
