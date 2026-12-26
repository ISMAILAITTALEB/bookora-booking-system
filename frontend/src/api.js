const BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';
export const getToken = () => localStorage.getItem('bookora_token');
export const setToken = (t) => t ? localStorage.setItem('bookora_token', t) : localStorage.removeItem('bookora_token');
export async function api(path, options = {}) {
  const res = await fetch(BASE + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data.message || Object.values(data.errors || {}).flat()[0] || `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data;
}
export const listFrom = (data) => Array.isArray(data) ? data : (data.data || []);
