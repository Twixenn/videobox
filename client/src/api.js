const BASE = '/api';

async function request(method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || res.statusText);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  // Cards
  getCards: () => request('GET', '/cards'),
  getCard: (uid) => request('GET', `/cards/${uid}`),
  createCard: (data) => request('POST', '/cards', data),
  deleteCard: (uid) => request('DELETE', `/cards/${uid}`),

  // Playlists
  getPlaylists: () => request('GET', '/playlists'),
  getPlaylist: (id) => request('GET', `/playlists/${id}`),
  createPlaylist: (data) => request('POST', '/playlists', data),
  updatePlaylist: (id, data) => request('PUT', `/playlists/${id}`, data),
  deletePlaylist: (id) => request('DELETE', `/playlists/${id}`),

  // Player
  playCard: (uid) => request('POST', `/player/play/${uid}`),
  pause: () => request('POST', '/player/pause'),
  rewind: (uid) => request('POST', `/player/rewind/${uid}`),
  getHistory: () => request('GET', '/player/history'),

  // NFC
  enterProgramMode: () => request('POST', '/nfc/program-mode'),
  exitProgramMode: () => request('DELETE', '/nfc/program-mode'),

  // Status
  getStatus: () => request('GET', '/status'),
};
