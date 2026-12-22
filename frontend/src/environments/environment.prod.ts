export const environment = {
  production: true,
  // URL pública del backend Java; el pipeline la reemplaza por la del ambiente (variable API_URL)
  apiUrl: 'https://api.startiot.co',
  // Feed público del CRM (Apps Script, `?action=productos`); el pipeline la reemplaza (variable CRM_URL)
  crmUrl: '',
  // Landing de Edifica (AgentWallet) del mismo ambiente; el pipeline la reemplaza (variable EDIFICA_URL)
  edificaUrl: 'https://agentwallet.co',
};
