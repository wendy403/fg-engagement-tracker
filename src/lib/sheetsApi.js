import { CONFIG } from './googleAuth';

const SID = () => CONFIG.spreadsheetId;

// Sheet names
export const SHEETS = {
  PROPOSALS: 'Proposals',
  ENGAGEMENTS: 'Engagements',
  FOLLOWUPS: 'FollowUps',
};

// Column headers for each sheet
export const PROPOSAL_COLS = [
  'id', 'client', 'contact', 'email', 'stage', 'value', 'submittedDate',
  'proposalDoc', 'lastActivity', 'nextStep', 'notes', 'owner', 'tags',
];

export const ENGAGEMENT_COLS = [
  'id', 'client', 'contact', 'email', 'stage', 'startDate', 'renewalDate',
  'value', 'driveFolder', 'otterLink', 'lastActivity', 'nextStep', 'notes', 'owner', 'tags',
];

export const FOLLOWUP_COLS = [
  'id', 'linkedId', 'linkedType', 'client', 'action', 'owner',
  'dueDate', 'status', 'notes', 'createdDate',
];

function rowToObj(headers, row) {
  const obj = {};
  headers.forEach((h, i) => { obj[h] = row[i] ?? ''; });
  return obj;
}

function objToRow(headers, obj) {
  return headers.map((h) => obj[h] ?? '');
}

async function getRows(sheetName, cols) {
  const res = await window.gapi.client.sheets.spreadsheets.values.get({
    spreadsheetId: SID(),
    range: `${sheetName}!A2:ZZ`,
  });
  const rows = res.result.values || [];
  return rows.map((r) => rowToObj(cols, r));
}

async function appendRow(sheetName, cols, obj) {
  const row = objToRow(cols, obj);
  await window.gapi.client.sheets.spreadsheets.values.append({
    spreadsheetId: SID(),
    range: `${sheetName}!A1`,
    valueInputOption: 'USER_ENTERED',
    resource: { values: [row] },
  });
}

async function updateRow(sheetName, cols, obj, rowIndex) {
  const row = objToRow(cols, obj);
  await window.gapi.client.sheets.spreadsheets.values.update({
    spreadsheetId: SID(),
    range: `${sheetName}!A${rowIndex + 2}`,
    valueInputOption: 'USER_ENTERED',
    resource: { values: [row] },
  });
}

// Proposals
export const getProposals = () => getRows(SHEETS.PROPOSALS, PROPOSAL_COLS);
export const addProposal = (obj) => appendRow(SHEETS.PROPOSALS, PROPOSAL_COLS, obj);
export const updateProposal = (obj, rowIndex) => updateRow(SHEETS.PROPOSALS, PROPOSAL_COLS, obj, rowIndex);

// Engagements
export const getEngagements = () => getRows(SHEETS.ENGAGEMENTS, ENGAGEMENT_COLS);
export const addEngagement = (obj) => appendRow(SHEETS.ENGAGEMENTS, ENGAGEMENT_COLS, obj);
export const updateEngagement = (obj, rowIndex) => updateRow(SHEETS.ENGAGEMENTS, ENGAGEMENT_COLS, obj, rowIndex);

// Follow-ups
export const getFollowUps = () => getRows(SHEETS.FOLLOWUPS, FOLLOWUP_COLS);
export const addFollowUp = (obj) => appendRow(SHEETS.FOLLOWUPS, FOLLOWUP_COLS, obj);
export const updateFollowUp = (obj, rowIndex) => updateRow(SHEETS.FOLLOWUPS, FOLLOWUP_COLS, obj, rowIndex);

// Initialize sheet headers if sheets are empty
export async function initSheetHeaders() {
  const sheets = [
    { name: SHEETS.PROPOSALS, cols: PROPOSAL_COLS },
    { name: SHEETS.ENGAGEMENTS, cols: ENGAGEMENT_COLS },
    { name: SHEETS.FOLLOWUPS, cols: FOLLOWUP_COLS },
  ];
  for (const { name, cols } of sheets) {
    try {
      const res = await window.gapi.client.sheets.spreadsheets.values.get({
        spreadsheetId: SID(),
        range: `${name}!A1:A1`,
      });
      if (!res.result.values) {
        await window.gapi.client.sheets.spreadsheets.values.update({
          spreadsheetId: SID(),
          range: `${name}!A1`,
          valueInputOption: 'RAW',
          resource: { values: [cols] },
        });
      }
    } catch {
      // Sheet may not exist yet — user needs to create tabs manually or via Sheets UI
    }
  }
}
