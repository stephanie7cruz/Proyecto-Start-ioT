export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080',
  // Feed pÃºblico del CRM (Apps Script v27, `?action=productos`): Ãºnica fuente del catÃ¡logo. VacÃ­o en el repo;
  // en local se pone la URL de Secret Manager `startiot-staging-crm-url` (proyecto startiot-staging) sin commitearla.
  crmUrl: '',
  // Edifica (AgentWallet) del mismo ambiente: en local se usa su staging.
  edificaUrl: 'https://aw-landing-staging-714734247929.us-central1.run.app',
};
