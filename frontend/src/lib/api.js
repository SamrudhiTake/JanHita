import { io } from 'socket.io-client';

export const API_URL = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? '' : 'http://localhost:5000')
).replace(/\/+$/, '');
const TOKEN_KEY = 'civicpulse_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export async function apiFetch(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function uploadPhoto(file) {
  const formData = new FormData();
  formData.append('photo', file);
  const data = await apiFetch('/api/upload', {
    method: 'POST',
    body: formData,
  });
  return data.url;
}

export async function uploadAudio(blob, filename = 'voice-note.webm') {
  const formData = new FormData();
  formData.append('audio', blob, filename);
  const data = await apiFetch('/api/upload/audio', {
    method: 'POST',
    body: formData,
  });
  return data.url;
}

let socketInstance = null;

export function getSocket() {
  if (!socketInstance) {
    const socketUrl = API_URL || (typeof window !== 'undefined' ? window.location.origin : '');
    socketInstance = io(socketUrl, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });
  }
  return socketInstance;
}
