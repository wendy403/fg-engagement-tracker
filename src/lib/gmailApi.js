// Pull recent Gmail threads matching a client name or email
export async function searchGmailThreads(query) {
  const res = await window.gapi.client.gmail.users.threads.list({
    userId: 'me',
    q: query,
    maxResults: 10,
  });
  const threads = res.result.threads || [];
  const detailed = await Promise.all(
    threads.map(async (t) => {
      const detail = await window.gapi.client.gmail.users.threads.get({
        userId: 'me',
        id: t.id,
        format: 'metadata',
        metadataHeaders: ['Subject', 'From', 'Date'],
      });
      const msg = detail.result.messages?.[0];
      const headers = msg?.payload?.headers || [];
      const get = (name) => headers.find((h) => h.name === name)?.value || '';
      return {
        id: t.id,
        subject: get('Subject'),
        from: get('From'),
        date: get('Date'),
        messageCount: detail.result.messages?.length || 1,
        link: `https://mail.google.com/mail/u/0/#all/${t.id}`,
      };
    })
  );
  return detailed;
}

export async function getOtterEmails() {
  // Otter sends transcripts via email — filter by sender
  return searchGmailThreads('from:no-reply@otter.ai');
}
