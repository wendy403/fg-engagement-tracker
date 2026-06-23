// Google OAuth2 using GAPI + GIS (Google Identity Services)
// Scopes needed: Sheets, Drive, Gmail

export const SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/gmail.readonly',
].join(' ');

export const CONFIG = {
  clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
  apiKey: import.meta.env.VITE_GOOGLE_API_KEY || '',
  spreadsheetId: import.meta.env.VITE_SPREADSHEET_ID || '',
  discoveryDocs: [
    'https://sheets.googleapis.com/$discovery/rest?version=v4',
    'https://www.googleapis.com/discovery/v1/apis/drive/v3/rest',
    'https://www.googleapis.com/discovery/v1/apis/gmail/v1/rest',
  ],
};

let tokenClient = null;
let gapiInited = false;
let gisInited = false;

export function loadGapi() {
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://apis.google.com/js/api.js';
    script.onload = () => {
      window.gapi.load('client', async () => {
        await window.gapi.client.init({
          apiKey: CONFIG.apiKey,
          discoveryDocs: CONFIG.discoveryDocs,
        });
        gapiInited = true;
        resolve();
      });
    };
    document.body.appendChild(script);
  });
}

export function loadGis() {
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.onload = () => {
      tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: CONFIG.clientId,
        scope: SCOPES,
        callback: '',
      });
      gisInited = true;
      resolve();
    };
    document.body.appendChild(script);
  });
}

export function signIn() {
  return new Promise((resolve, reject) => {
    if (!gapiInited || !gisInited) {
      reject(new Error('Google APIs not initialized'));
      return;
    }
    tokenClient.callback = (resp) => {
      if (resp.error) reject(resp);
      else resolve(resp);
    };
    if (window.gapi.client.getToken() === null) {
      tokenClient.requestAccessToken({ prompt: 'consent' });
    } else {
      tokenClient.requestAccessToken({ prompt: '' });
    }
  });
}

export function signOut() {
  const token = window.gapi.client.getToken();
  if (token) {
    window.google.accounts.oauth2.revoke(token.access_token);
    window.gapi.client.setToken('');
  }
}

export function isSignedIn() {
  return !!window.gapi?.client?.getToken();
}
