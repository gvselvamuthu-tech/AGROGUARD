const API = {
  token: () => localStorage.getItem('ag_token'),
  logout() { localStorage.removeItem('ag_token'); location.reload(); },
  async req(method, path, body) {
    if (CONFIG.USE_SAMPLE_DATA) return SAMPLE.handle(method, path, body);
    const r = await fetch(CONFIG.API_BASE + path, { method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + API.token() }, body: body ? JSON.stringify(body) : undefined });
    if (r.status === 401 && path !== '/auth/login') { API.logout(); throw new Error('Session expired'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Request failed');
    return j;
  },
  get: p => API.req('GET', p),
  patch: (p, b) => API.req('PATCH', p, b),
  async login(email, password) {
    const r = await fetch(CONFIG.API_BASE + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Login failed');
    localStorage.setItem('ag_token', j.token);
  }
};
