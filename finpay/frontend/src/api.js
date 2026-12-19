const KEY = 'finpay_auth';
export const auth = {
  get: () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } },
  set: (v) => localStorage.setItem(KEY, JSON.stringify(v)),
  clear: () => localStorage.removeItem(KEY),
};

async function raw(path, opts = {}, token) {
  const res = await fetch('/api' + path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { res, json };
}

export async function api(path, opts = {}) {
  const a = auth.get();
  let { res, json } = await raw(path, opts, a?.tokens?.accessToken);
  if (res.status === 401 && a?.tokens?.refreshToken && !path.startsWith('/auth')) {
    const r = await raw('/auth/refresh', { method: 'POST', body: { refreshToken: a.tokens.refreshToken } });
    const t = r.json?.data?.tokens || r.json?.data;
    if (r.res.ok && t?.accessToken) {
      auth.set({ ...a, tokens: t });
      ({ res, json } = await raw(path, opts, t.accessToken));
    } else { auth.clear(); location.reload(); }
  }
  if (!res.ok && res.status !== 202) {
    const detail = json?.errors?.[0]?.message || json?.errors?.[0]?.msg;
    throw new Error(detail || json?.message || `Request failed (${res.status})`);
  }
  return { status: res.status, ...json };
}
