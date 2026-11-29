const NAV = [['dashboard', 'Dashboard', 'layout'], ['animal', 'Animal Entry Logs', 'shield'], ['rain', 'Rain Monitoring', 'rain'], ['soil', 'Soil Monitoring', 'drop'], ['weather', 'Weather Report', 'sun'], ['alerts', 'Alerts & Notifications', 'bell'], ['sensors', 'Sensor Status', 'cpu'], ['settings', 'Settings', 'sliders']];
let timer;
function buildShell() {
  $('#sidebar').innerHTML = `<div class="brand"><span class="logo">🛡️</span><span class="t">AGRO<b>GUARD</b></span></div><nav class="nav">${NAV.map(n => `<a href="#/${n[0]}" data-p="${n[0]}">${ic(n[2])}<span class="lbl">${n[1]}</span></a>`).join('')}</nav><div class="grow"></div><div class="help"><b>Need help?</b><br>Open the README in the project folder.</div><div class="nav"><button id="logout">${ic('out')}<span class="lbl">Logout</span></button><button id="collapse"><span>◀</span><span class="lbl">Collapse menu</span></button></div>`;
  $('#tabbar').innerHTML = NAV.slice(0, 4).map(n => `<a href="#/${n[0]}" data-p="${n[0]}">${ic(n[2])}${n[1].split(' ')[0]}</a>`).join('') + `<a href="#/alerts" data-p="alerts">${ic('bell')}Alerts</a>`;
  $('#logout').onclick = API.logout;
  $('#collapse').onclick = () => $('#sidebar').classList.toggle('collapsed');
  $('#menuBtn').onclick = () => $('#sidebar').classList.toggle('open');
  $('#sidebar').onclick = e => { if (e.target.closest('a')) $('#sidebar').classList.remove('open'); };
  $('#searchBtn').onclick = palette;
  $('#demoBadge').classList.toggle('hidden', !CONFIG.USE_SAMPLE_DATA);
}
async function route(silent) {
  const id = location.hash.slice(2) || 'dashboard', pg = PAGES[id] || PAGES.dashboard, key = PAGES[id] ? id : 'dashboard';
  document.querySelectorAll('[data-p]').forEach(a => a.classList.toggle('active', a.dataset.p === key));
  $('#title').textContent = $('#crumb').textContent = pg.title; document.title = pg.title + ' · AGROGUARD';
  killCharts();
  if (silent !== true) $('#view').innerHTML = '<div class="skel"></div><div class="skel"></div><div class="skel"></div>';
  try { $('#view').innerHTML = await pg.render(); if (pg.after) await pg.after(); }
  catch (e) { $('#view').innerHTML = `<div class="card errbox">⚠ Could not load data.<br><small>${esc(e.message)}</small><br><br><button class="btn" onclick="route()">Retry</button></div>`; }
  chrome();
  clearInterval(timer); if (pg.live) timer = setInterval(() => route(true), CONFIG.REFRESH_MS);
}
async function chrome() {
  try {
    const [a, d] = await Promise.all([API.get('/alerts'), API.get('/devices')]), n = a.filter(x => !x.isRead).length;
    $('#bellCount').textContent = n; $('#bellCount').classList.toggle('hidden', !n);
    const esp = d.find(x => x.sensorName === 'esp32'); $('#offline').classList.toggle('hidden', !(esp && !esp.online));
  } catch { }
}
function palette() {
  const o = document.createElement('div'); o.className = 'pal';
  o.innerHTML = `<div><input id="pi" placeholder="Go to page…" autofocus><div id="pl"></div></div>`; document.body.append(o);
  const draw = () => { const q = $('#pi').value.toLowerCase(); $('#pl').innerHTML = NAV.filter(n => n[1].toLowerCase().includes(q)).map((n, i) => `<a href="#/${n[0]}" class="${i ? '' : 'f'}">${n[1]}</a>`).join(''); };
  draw(); $('#pi').oninput = draw;
  o.onclick = e => { if (e.target === o || e.target.closest('a')) o.remove(); };
  $('#pi').onkeydown = e => { if (e.key === 'Escape') o.remove(); if (e.key === 'Enter') { const f = $('#pl a'); if (f) { location.hash = f.getAttribute('href'); o.remove(); } } };
}
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!$('.pal') && !$('#app').classList.contains('hidden')) palette(); } if (e.key === 'Escape') { const p = $('#panel'); if (p) p.classList.remove('open'); } });
window.addEventListener('hashchange', () => route());
function start() { $('#login').classList.add('hidden'); $('#app').classList.remove('hidden'); buildShell(); route(); }
$('#loginForm').onsubmit = async e => { e.preventDefault(); $('#lErr').textContent = ''; try { await API.login($('#lEmail').value, $('#lPass').value); start(); } catch (x) { $('#lErr').textContent = x.message; } };
if (CONFIG.USE_SAMPLE_DATA || API.token()) start(); else $('#login').classList.remove('hidden');
