// Tiny fetch wrapper for the REST API (server/). Sends cookies so the JWT
// HTTP-only cookie rides along, and throws a clean Error(message) on failure.
const BASE = import.meta.env.VITE_API_URL || '';

async function fetchApi(url, options) {
  try {
    return await fetch(url, options);
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(`Cannot reach the API at ${url}. Start the backend server and check that it is accessible.`);
    }
    throw error;
  }
}

async function request(path, { method = 'GET', body, headers } = {}) {
  const res = await fetchApi(`${BASE}${path}`, {
    method,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...headers },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* empty / non-JSON response */
  }
  if (!res.ok) {
    throw new Error(data?.message || `Request failed (${res.status})`);
  }
  return data;
}

// The server origin (API base without the trailing /api), used to turn the
// upload endpoint's '/uploads/..' paths into absolute URLs the storefront can load.
const ORIGIN = BASE.replace(/\/api\/?$/, '');

// Upload one or more image files to /admin/upload. Returns absolute image URLs.
async function uploadImages(files) {
  const fd = new FormData();
  [...files].forEach((f) => fd.append('images', f));
  const res = await fetchApi(`${BASE}/admin/upload`, { method: 'POST', credentials: 'include', body: fd });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.message || `Upload failed (${res.status})`);
  return (data.files || []).map((f) => `${ORIGIN}${f.url}`);
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body }),
  put: (path, body) => request(path, { method: 'PUT', body }),
  del: (path) => request(path, { method: 'DELETE' }),
  uploadImages,
  origin: ORIGIN,
  // True when an API base is configured (otherwise the app runs on bundled data).
  enabled: Boolean(BASE),
};
