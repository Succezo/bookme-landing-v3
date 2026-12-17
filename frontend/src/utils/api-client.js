/**
 * API Client — frontend helper for authenticated API calls
 */
const BASE = import.meta.env.VITE_API_URL || '/api';

async function request(path, options = {}) {
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('bookme_token') : null;
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${BASE}${path}`, { ...options, headers });

  if (res.status === 401) {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('bookme_token');
      localStorage.removeItem('bookme_admin');
      window.location.href = '/login';
    }
    throw new Error('Unauthorized');
  }

  const data = res.status === 204 ? null : await res.json();
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return { data, status: res.status };
}

export const api = {
  get:    (path)  => request(path),
  post:   (path, body) => request(path, { method: 'POST', body: JSON.stringify(body) }),
  put:    (path, body) => request(path, { method: 'PUT',  body: JSON.stringify(body) }),
  del:    (path)  => request(path, { method: 'DELETE' }),
  delete: (path) => request(path, { method: 'DELETE' }),
  upload: (path, formData) => {
    const token = typeof localStorage !== 'undefined' ? localStorage.getItem('bookme_token') : null;
    return fetch(`${BASE}${path}`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
  },
};
