/* ===== helpers ===== */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TZ = () => localStorage.getItem('ag_tz') || Intl.DateTimeFormat().resolvedOptions().timeZone;   // times are stored in UTC, shown in this timezone
const fmt = (d, o = { dateStyle: 'medium', timeStyle: 'short' }) => d ? new Intl.DateTimeFormat('en-GB', { timeZone: TZ(), ...o }).format(new Date(d)) : '—';
const ago = d => { if (!d) return 'never'; const s = (Date.now() - new Date(d)) / 1000; return s < 60 ? 'just now' : s < 3600 ? Math.floor(s / 60) + ' min ago' : s < 86400 ? Math.floor(s / 3600) + ' h ago' : Math.floor(s / 86400) + ' d ago'; };
const TH = () => ({ dry: +localStorage.getItem('ag_dry') || 30, mod: +localStorage.getItem('ag_mod') || 60 });   // demo thresholds - calibrate for your soil
const cond = p => { const t = TH(); return p <= t.dry ? 'Dry' : p <= t.mod ? 'Moderate' : 'Moist'; };
const condKind = c => ({ Dry: 'danger', Moderate: 'warn', Moist: 'ok' }[c]);
const dur = s => s == null ? '—' : s < 3600 ? Math.max(1, Math.round(s / 60)) + ' min' : Math.floor(s / 3600) + ' h ' + Math.round(s % 3600 / 60) + ' min';
const ICONS = {
  layout: '<rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
  rain: '<path d="M4 14.9A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 2.5 8.2"/><path d="M16 14v6"/><path d="M8 14v6"/><path d="M12 16v6"/>',
  drop: '<path d="M12 22a7 7 0 0 0 7-7c0-4-7-13-7-13S5 11 5 15a7 7 0 0 0 7 7z"/>',
  sun: '<path d="M12 2v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="M20 12h2"/><path d="m19.07 4.93-1.41 1.41"/><path d="M15.95 12.65a4 4 0 0 0-5.93-4.13"/><path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  cpu: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  check: '<path d="M20 6 9 17l-5-5"/>'
};
const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</svg>`;
const pill = (t, k) => `<span class="pill ${k}">${esc(t)}</span>`;
const stKind = s => ({ Open: 'danger', Acknowledged: 'warn', Closed: 'ok', Ignored: 'mute' }[s]);
const alertIcon = a => ({ intrusion: 'shield', rain: 'rain', soil: 'drop', offline: 'cpu' }[a.type]);
const empty = (e, t, s) => `<div class="empty"><div class="big">${e}</div><b>${t}</b><p>${s || ''}</p></div>`;
const spark = (a, c = '#4ADE80') => { if (!a || a.length < 2) return ''; const mx = Math.max(...a), mn = Math.min(...a), h = 30, w = 100; return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><polyline points="${a.map((v, i) => `${(i / (a.length - 1) * w).toFixed(1)},${(h - 3 - (v - mn) / ((mx - mn) || 1) * (h - 6)).toFixed(1)}`).join(' ')}" fill="none" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/></svg>`; };
function toast(msg, err) { const t = document.createElement('div'); t.className = 'toast' + (err ? ' err' : ''); t.textContent = msg; $('#toasts').append(t); setTimeout(() => t.remove(), 3500); }
const charts = [];
Chart.defaults.color = '#9DB3A6'; Chart.defaults.font.family = 'Inter';
function chart(id, type, labels, datasets, y = {}) {
  const el = document.getElementById(id); if (!el) return;
  charts.push(new Chart(el, { type, data: { labels, datasets }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: datasets.length > 1 } }, scales: { x: { grid: { display: false } }, y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,.05)' }, ...y } }, elements: { line: { tension: .35, borderWidth: 2 }, point: { radius: 0 } } } }));
}
const killCharts = () => charts.splice(0).forEach(c => c.destroy());
const ds = (label, data, c = '#4ADE80', fill = true) => ({ label, data, borderColor: c, backgroundColor: fill ? c + '33' : c, fill, borderRadius: 6 });
const dev = (list, n) => (list.find(d => d.sensorName === n) || {});

/* ===== pages ===== */
const AL = { page: 1, q: '', sensor: '', status: '', from: '', to: '' };
const PAGES = {
  dashboard: { title: 'Dashboard', live: true, async render() {
    const [d, dv] = await Promise.all([API.get('/dashboard'), API.get('/devices')]);
    let w = null; try { w = await API.get('/weather'); } catch { }
    const ev = d.lastEvent, alert = ev && ev.status === 'Open' && Date.now() - new Date(ev.detectedAt) < 3600e3;
    const us = parseFloat(dev(dv, 'ultrasonic').lastValue) || 0, rd = Math.min(90, us / 200 * 90);
    const online = dv.filter(x => x.online && x.sensorName !== 'esp32').length;
    const kpi = (i, t, v, u, s, sk, sp) => `<div class="card kpi"><div class="top"><span>${t}</span>${ic(i)}</div><div class="val">${v}<small> ${u || ''}</small></div>${pill(s, sk)}${sp || ''}</div>`;
    return `
    <div class="hero ${alert ? 'alert' : ''}">${ic('shield')}<div><h2>${alert ? 'Possible Intrusion Detected' : 'Farm is Secure'}</h2><span class="muted">${ev ? 'Last event: ' + fmt(ev.detectedAt) + ' (' + ago(ev.detectedAt) + ')' : 'No events recorded yet'}</span></div>${ev ? '<a class="btn" href="#/animal">View events</a>' : ''}</div>
    <div class="kpis">
      ${kpi('shield', 'Intrusions today', d.intrusionsToday, '', d.intrusionsToday ? 'Check logs' : 'All clear', d.intrusionsToday ? 'warn' : 'ok', spark(d.intrusionTrend, '#F59E0B'))}
      ${kpi('rain', 'Rain (sensor)', d.rain && d.rain.isActive ? 'Raining' : 'No rain', '', d.rain && d.rain.isActive ? 'Since ' + fmt(d.rain.startedAt, { timeStyle: 'short' }) : 'Dry', d.rain && d.rain.isActive ? 'info' : 'ok')}
      ${d.soil ? kpi('drop', 'Soil moisture', d.soil.moisturePercent, '%', cond(d.soil.moisturePercent), condKind(cond(d.soil.moisturePercent)), spark(d.soilTrend)) : kpi('drop', 'Soil moisture', '—', '', 'No data', 'mute')}
      ${kpi('sun', 'Temperature (API)', w ? w.temperature : '—', '°C', w ? 'Forecast source' : 'Weather unavailable', 'mute')}
      ${kpi('sun', 'Humidity (API)', w ? w.humidity : '—', '%', w ? 'Forecast source' : 'Weather unavailable', 'mute')}
      ${kpi('cpu', 'Controller', d.deviceOnline ? 'Online' : 'Offline', '', 'Seen ' + ago(d.lastSeen), d.deviceOnline ? 'ok' : 'danger')}
    </div>
    <div class="g2">
      <div class="card"><h3>Intrusions &amp; soil moisture – last 24 h</h3><div class="chart"><canvas id="cTrend"></canvas></div></div>
      <div class="card"><h3>Live sensors <span class="live">LIVE</span></h3>
        <svg class="radar" viewBox="0 0 200 110"><g fill="none" stroke="rgba(74,222,128,.25)"><path d="M10 100a90 90 0 0 1 180 0"/><path d="M40 100a60 60 0 0 1 120 0"/><path d="M70 100a30 30 0 0 1 60 0"/></g><circle cx="100" cy="${100 - rd}" r="5" fill="#39FF14"/><text x="100" y="108" text-anchor="middle" font-size="9" fill="#9DB3A6">ultrasonic ${us ? us + ' cm' : '—'}</text></svg>
        <div class="live-grid"><div><small class="muted">IR</small><br><b>${esc(dev(dv, 'ir').lastValue || '—')}</b></div><div><small class="muted">Vibration</small><br><b>${esc(dev(dv, 'vibration').lastValue || '—')}</b></div><div><small class="muted">Buzzer</small><br><b>${esc(dev(dv, 'buzzer').lastValue || '—')}</b></div></div>
        <p class="note">Camera + AI animal identification – future version.</p></div>
    </div>
    <div class="g2">
      <div class="card"><h3>Recent activity <a class="muted" href="#/alerts">View all</a></h3><div class="list">${d.recent.length ? d.recent.map(a => `<div class="item"><span class="dot ${a.severity}">${ic(alertIcon(a))}</span><div>${esc(a.message)}<br><small>${fmt(a.createdAt)}</small></div></div>`).join('') : empty('🌾', 'Nothing yet', 'Events will appear here.')}</div></div>
      <div class="card strip" style="align-content:center"><div><b>${online}/7</b><span class="muted">Sensors online</span></div><div><b>${ago(d.lastSeen)}</b><span class="muted">Last sync</span></div><div><b>${w ? esc(w.condition) : '—'}</b><span class="muted">Weather (API)</span></div></div>
    </div>`;
  }, after: async () => {
    const d = await API.get('/dashboard');
    chart('cTrend', 'bar', d.intrusionTrend.map((_, i) => (i - 23) + 'h'), [{ ...ds('Intrusions', d.intrusionTrend, '#F59E0B', false), yAxisID: 'y' }, { ...ds('Soil %', d.soilTrend.slice(-24).concat(Array(Math.max(0, 24 - d.soilTrend.length)).fill(null)), '#4ADE80', false), type: 'line', yAxisID: 'y1' }].map(x => x), {});
    const c = charts[charts.length - 1]; if (c) { c.options.scales.y1 = { position: 'right', min: 0, max: 100, grid: { display: false } }; c.update(); }
  } },

  animal: { title: 'Animal Entry Logs', async render() {
    return `<div class="card"><div class="tools"><input id="fq" placeholder="Search event ID…" value="${esc(AL.q)}"><select id="fs"><option value="">All sensors</option>${['ultrasonic', 'ir', 'vibration', 'multiple'].map(s => `<option ${AL.sensor === s ? 'selected' : ''}>${s}</option>`).join('')}</select><input id="ff" type="date" value="${AL.from}" aria-label="From"><input id="ft" type="date" value="${AL.to}" aria-label="To"><div class="chips"><button class="chip" data-c="today">Today</button><button class="chip" data-c="7">7 days</button><button class="chip ${AL.status === 'Open' ? 'on' : ''}" data-c="open">Open</button><button class="chip" data-c="clear">Clear</button><button class="btn sm" id="csv">Export CSV</button></div></div>
    <div class="tw" id="alTable"><div class="skel"></div></div><div class="pager" id="alPager"></div></div>
    <aside class="panel" id="panel"></aside>`;
  }, async after() {
    const load = async () => {
      const qs = new URLSearchParams({ page: AL.page, limit: 8, ...Object.fromEntries(['q', 'sensor', 'status', 'from', 'to'].filter(k => AL[k]).map(k => [k, AL[k]])) });
      try {
        const r = await API.get('/animal-entries?' + qs);
        $('#alTable').innerHTML = r.items.length ? `<table><thead><tr><th>#</th><th>Event ID</th><th>Date</th><th>Time</th><th>Sensor</th><th>Reading</th><th>Status</th></tr></thead><tbody>${r.items.map((e, i) => `<tr data-id="${e._id}" tabindex="0"><td>${(r.page - 1) * 8 + i + 1}</td><td class="mono">${esc(e.eventId)}</td><td>${fmt(e.detectedAt, { dateStyle: 'medium' })}</td><td>${fmt(e.detectedAt, { timeStyle: 'medium' })}</td><td>${esc(e.sensorSource)}</td><td>${e.distanceCm != null ? e.distanceCm + ' cm' : 'Triggered'}</td><td>${pill(e.status, stKind(e.status))}</td></tr>`).join('')}</tbody></table>` : empty('🎉', 'No intrusions found', 'Try changing the filters.');
        $('#alPager').innerHTML = `<span>${r.total} events · page ${r.page}/${r.pages}</span><span><button class="btn sm" id="pp" ${r.page <= 1 ? 'disabled' : ''}>Prev</button> <button class="btn sm" id="pn" ${r.page >= r.pages ? 'disabled' : ''}>Next</button></span>`;
        $('#pp').onclick = () => { AL.page--; load(); }; $('#pn').onclick = () => { AL.page++; load(); };
        document.querySelectorAll('#alTable tbody tr').forEach(tr => { const open = () => { document.querySelectorAll('tr.sel').forEach(x => x.classList.remove('sel')); tr.classList.add('sel'); show(r.items.find(x => x._id === tr.dataset.id)); }; tr.onclick = open; tr.onkeydown = e => e.key === 'Enter' && open(); });
      } catch (e) { $('#alTable').innerHTML = `<div class="errbox">⚠ ${esc(e.message)}<br><button class="btn" onclick="route()">Retry</button></div>`; }
    };
    const show = e => {
      $('#panel').innerHTML = `<h3>Possible Intrusion</h3><dl><dt>Event ID</dt><dd class="mono">${esc(e.eventId)}</dd><dt>Date</dt><dd>${fmt(e.detectedAt)}</dd><dt>Sensor</dt><dd>${esc(e.sensorSource)}</dd><dt>Reading</dt><dd>${e.distanceCm != null ? e.distanceCm + ' cm' : 'Triggered'}</dd><dt>Status</dt><dd>${pill(e.status, stKind(e.status))}</dd></dl><p class="note">The sensors cannot tell which animal or person it was. Camera + AI identification is a future version.</p><div class="acts"><button class="btn primary" data-s="Acknowledged">Acknowledge</button><button class="btn" data-s="Ignored">Ignore</button><button class="btn danger" data-s="Closed">Close</button></div><button class="btn ghost" id="pc">Close panel</button>`;
      $('#panel').classList.add('open');
      $('#pc').onclick = () => $('#panel').classList.remove('open');
      $('#panel').querySelectorAll('[data-s]').forEach(b => b.onclick = async () => { try { await API.patch(`/animal-entries/${e._id}/status`, { status: b.dataset.s }); toast('Marked ' + b.dataset.s); $('#panel').classList.remove('open'); load(); } catch (x) { toast(x.message, true); } });
    };
    const bind = (id, k) => $(id).onchange = $(id).oninput = ev => { AL[k] = ev.target.value; AL.page = 1; clearTimeout(bind.t); bind.t = setTimeout(load, 250); };
    bind('#fq', 'q'); bind('#fs', 'sensor'); bind('#ff', 'from'); bind('#ft', 'to');
    document.querySelectorAll('.chip').forEach(c => c.onclick = () => { const iso = d => new Date(d).toISOString().slice(0, 10); const k = c.dataset.c; if (k === 'today') { AL.from = AL.to = iso(Date.now()); } if (k === '7') { AL.from = iso(Date.now() - 6 * 864e5); AL.to = iso(Date.now()); } if (k === 'open') AL.status = AL.status === 'Open' ? '' : 'Open'; if (k === 'clear') Object.assign(AL, { q: '', sensor: '', status: '', from: '', to: '' }); AL.page = 1; route(); });
    $('#csv').onclick = async () => { const r = await API.get('/animal-entries?limit=100'); const rows = [['Event ID', 'Date/Time', 'Sensor', 'Reading', 'Status'], ...r.items.map(e => [e.eventId, fmt(e.detectedAt), e.sensorSource, e.distanceCm ?? 'Triggered', e.status])]; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.map(x => x.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n')], { type: 'text/csv' })); a.download = 'agroguard-events.csv'; a.click(); };
    load();
  } },

  rain: { title: 'Rain Monitoring', live: true, async render() {
    const r = await API.get('/rain-records'), cur = r[0] && r[0].isActive ? r[0] : null, last = r.find(x => !x.isActive);
    return `<div class="g3"><div class="card"><h3>Current status <span class="tag actual">Rain sensor (actual)</span></h3><div class="kpi"><div class="val">${cur ? '🌧 Rain Detected' : '☀️ No Rain'}</div></div><p class="muted">${cur ? 'Started ' + fmt(cur.startedAt) + ' · ' + ago(cur.startedAt) : 'Last rain ended ' + (last ? fmt(last.stoppedAt) : '—')}</p></div>
    <div class="card"><h3>Last completed rain</h3><dl class="list"><div>Started: <b>${last ? fmt(last.startedAt) : '—'}</b></div><div>Stopped: <b>${last ? fmt(last.stoppedAt) : '—'}</b></div><div>Duration: <b>${last ? dur(last.durationSeconds) : '—'}</b></div></dl></div></div>
    <div class="card"><h3>Rainfall history (duration, minutes)</h3><div class="chart"><canvas id="cRain"></canvas></div></div>
    <div class="card"><h3>Previous records</h3><div class="tw">${r.length ? `<table><thead><tr><th>Started</th><th>Stopped</th><th>Duration</th><th>Status</th></tr></thead><tbody>${r.map(x => `<tr><td>${fmt(x.startedAt)}</td><td>${fmt(x.stoppedAt)}</td><td>${x.isActive ? '—' : dur(x.durationSeconds)}</td><td>${x.isActive ? pill('Raining', 'info') : pill('Finished', 'ok')}</td></tr>`).join('')}</tbody></table>` : empty('☀️', 'No rain recorded yet')}</div></div>`;
  }, after: async () => { const r = (await API.get('/rain-records')).filter(x => !x.isActive).reverse(); chart('cRain', 'bar', r.map(x => fmt(x.startedAt, { dateStyle: 'short' })), [ds('Minutes', r.map(x => Math.round(x.durationSeconds / 60)), '#38BDF8', false)]); } },

  soil: { title: 'Soil Monitoring', live: true, async render() {
    const s = await API.get('/soil-data'); if (!s.length) return `<div class="card">${empty('🌱', 'No soil data yet', 'Readings will appear when the ESP32 sends data.')}</div>`;
    const c = s[0], k = cond(c.moisturePercent), circ = 2 * Math.PI * 80;
    return `<div class="g3"><div class="card"><h3>Soil moisture <span class="tag actual">Sensor (actual)</span></h3><div class="gauge"><svg width="200" height="200" viewBox="0 0 200 200"><circle cx="100" cy="100" r="80" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="16"/><circle cx="100" cy="100" r="80" fill="none" stroke="${k === 'Dry' ? '#EF4444' : k === 'Moderate' ? '#F59E0B' : '#22C55E'}" stroke-width="16" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${circ * (1 - c.moisturePercent / 100)}"/></svg><div class="gv">${c.moisturePercent}%<small>${k}</small></div></div><p class="muted" style="text-align:center;margin-top:10px">Last update: ${fmt(c.recordedAt)} (${ago(c.recordedAt)})</p></div>
    <div class="card"><h3>Condition</h3>${pill(k, condKind(k))}<p class="note">Thresholds (demo): Dry ≤ ${TH().dry}%, Moderate ≤ ${TH().mod}%, Moist above. Change them in Settings. Right values depend on soil type and sensor calibration.</p>${k === 'Dry' ? '<div class="banner danger" style="border-radius:10px;margin-top:12px;padding:10px">⚠ Low soil moisture – irrigation may be needed.</div>' : ''}</div></div>
    <div class="card"><h3>Moisture history</h3><div class="chart"><canvas id="cSoil"></canvas></div></div>`;
  }, after: async () => { const s = (await API.get('/soil-data')).slice().reverse(); if (!s.length) return; chart('cSoil', 'line', s.map(x => fmt(x.recordedAt, { timeStyle: 'short' })), [ds('Moisture %', s.map(x => x.moisturePercent)), { label: 'Dry limit', data: s.map(() => TH().dry), borderColor: '#EF4444', borderDash: [6, 6], borderWidth: 1 }], { max: 100 }); } },

  weather: { title: 'Weather Report', async render() {
    let w; try { w = await API.get('/weather'); } catch (e) { return `<div class="card errbox">⚠ ${esc(e.message)}<br><small>Set FARM_LAT and FARM_LON in the backend .env file.</small></div>`; }
    const t = (l, v) => `<div class="card kpi"><div class="top">${l}</div><div class="val">${v}</div></div>`;
    return `<p><span class="tag">Forecast (API – Open-Meteo)</span> <span class="muted">Updated ${fmt(w.updatedAt)}. This is NOT the rain sensor reading.</span></p>
    <div class="kpis">${t('Temperature', w.temperature + '<small> °C</small>')}${t('Humidity', w.humidity + '<small> %</small>')}${t('Wind speed', w.windSpeed + '<small> km/h</small>')}${t('Condition', '<small style="font-size:18px;color:inherit">' + esc(w.condition) + '</small>')}</div>
    <div class="card"><h3>Rain forecast – next hours (probability %)</h3><div class="chart"><canvas id="cW"></canvas></div></div>`;
  }, after: async () => { try { const w = await API.get('/weather'); chart('cW', 'bar', w.rainProbability.map(x => fmt(x.time, { timeStyle: 'short' })), [ds('Rain probability %', w.rainProbability.map(x => x.percent), '#38BDF8', false)], { max: 100 }); } catch { } } },

  alerts: { title: 'Alerts & Notifications', async render() {
    const a = await API.get('/alerts'), f = window.alertFilter || 'all', list = a.filter(x => f === 'all' || x.type === f);
    const tabs = [['all', 'All'], ['intrusion', 'Intrusion'], ['rain', 'Rain'], ['soil', 'Low soil moisture'], ['offline', 'Device offline']];
    return `<div class="card"><div class="tabs">${tabs.map(t => `<button class="chip ${f === t[0] ? 'on' : ''}" data-f="${t[0]}">${t[1]}</button>`).join('')}</div><div class="list">${list.length ? list.map(x => `<div class="item ${x.isRead ? '' : 'unread'}"><span class="dot ${x.severity}">${ic(alertIcon(x))}</span><div style="flex:1">${esc(x.message)}<br><small>${fmt(x.createdAt)}</small></div>${x.isRead ? '' : `<button class="btn sm" data-r="${x._id}">Mark read</button>`}</div>`).join('') : empty('✅', 'No alerts here', 'You are all caught up.')}</div></div>`;
  }, after() {
    document.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { window.alertFilter = b.dataset.f; route(); });
    document.querySelectorAll('[data-r]').forEach(b => b.onclick = async () => { await API.patch(`/alerts/${b.dataset.r}/read`); route(); });
  } },

  sensors: { title: 'Sensor Status', live: true, async render() {
    const d = await API.get('/devices'), names = { esp32: 'ESP32 controller', ultrasonic: 'Ultrasonic', ir: 'IR sensor', vibration: 'Vibration (piezo)', rain: 'Rain sensor', soil: 'Soil moisture', relay: 'Relay / lamp', buzzer: 'Buzzer' };
    if (!d.length) return `<div class="card">${empty('📡', 'No device has reported yet', 'Power the ESP32 and check Wi-Fi.')}</div>`;
    return `<div class="g3">${d.map(x => `<div class="card"><h3>${names[x.sensorName] || esc(x.sensorName)} ${pill(x.online ? 'Online' : 'Offline', x.online ? 'ok' : 'danger')}</h3><div class="kpi"><div class="val" style="font-size:22px">${esc(x.lastValue || '—')}</div></div><small class="muted">Last seen ${ago(x.lastSeen)}</small></div>`).join('')}</div>`;
  } },

  settings: { title: 'Settings', render: async () => `<div class="card" style="max-width:560px"><h3>Preferences</h3><div class="list">
    <label>Timezone (times are stored in UTC)<input id="sTz" value="${esc(TZ())}" list="tzl"></label><datalist id="tzl"><option>Asia/Kolkata</option><option>UTC</option><option>Europe/London</option><option>America/New_York</option></datalist>
    <label>Soil "Dry" up to (%)<input id="sDry" type="number" min="0" max="100" value="${TH().dry}"></label>
    <label>Soil "Moderate" up to (%)<input id="sMod" type="number" min="0" max="100" value="${TH().mod}"></label>
    <p class="note">Mode: <b>${CONFIG.USE_SAMPLE_DATA ? 'Demo (sample data)' : 'Live backend'}</b> · API: ${esc(CONFIG.API_BASE)} (change in js/config.js). The ultrasonic detection distance and the alert thresholds used by the hardware are set in the ESP32 code and backend .env.</p>
    <button class="btn primary" id="sSave">Save</button></div></div>`,
  after() { $('#sSave').onclick = () => { try { new Intl.DateTimeFormat('en-GB', { timeZone: $('#sTz').value }); } catch { return toast('Unknown timezone', true); } localStorage.setItem('ag_tz', $('#sTz').value); localStorage.setItem('ag_dry', $('#sDry').value); localStorage.setItem('ag_mod', $('#sMod').value); toast('Settings saved'); }; } }
};
