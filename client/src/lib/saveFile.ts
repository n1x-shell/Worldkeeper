import { api } from './api';

/** Save a file the page has made: it goes by way of the app's own address, which works in the desktop app too. */
export async function saveFile(blob: Blob, name: string) {
  const form = new FormData();
  form.append('name', name);
  form.append('file', blob, name);
  const { token } = await api.post<{ token: string }>('/api/plan-files', form);
  const a = document.createElement('a');
  a.href = `/api/plan-files/${token}`;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
