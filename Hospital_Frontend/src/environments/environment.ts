/**
 * Application environment configuration.
 * Change `apiUrl` if your ASP.NET Core API runs on a different port/host.
 */
export const environment = {
  production: false,
  /** Base URL of the ASP.NET Core Web API (see Properties/launchSettings.json) */
  apiUrl: 'http://localhost:5169/api',
  /** Root of the API server (used for static files in wwwroot, e.g. profile images) */
  serverUrl: 'http://localhost:5169',
};
