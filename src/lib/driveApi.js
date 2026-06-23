// Search Google Drive for proposal documents linked to a client name
export async function searchDriveFiles(query) {
  const res = await window.gapi.client.drive.files.list({
    q: `name contains '${query}' and trashed = false`,
    fields: 'files(id, name, webViewLink, modifiedTime, mimeType)',
    orderBy: 'modifiedTime desc',
    pageSize: 10,
  });
  return res.result.files || [];
}

export async function getRecentDriveFiles() {
  const res = await window.gapi.client.drive.files.list({
    q: "trashed = false and (mimeType = 'application/vnd.google-apps.document' or mimeType = 'application/vnd.google-apps.presentation' or mimeType = 'application/pdf')",
    fields: 'files(id, name, webViewLink, modifiedTime, mimeType)',
    orderBy: 'modifiedTime desc',
    pageSize: 20,
  });
  return res.result.files || [];
}

export function mimeTypeLabel(mimeType) {
  if (mimeType?.includes('document')) return 'Doc';
  if (mimeType?.includes('presentation')) return 'Slides';
  if (mimeType?.includes('spreadsheet')) return 'Sheet';
  if (mimeType?.includes('pdf')) return 'PDF';
  return 'File';
}
