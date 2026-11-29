// ===== SAMPLE / SIMULATED DATA - NOT from real hardware =====
const SAMPLE = (() => {
  const now = Date.now(), M = 60000, iso = ms => new Date(now - ms).toISOString();
  const src = ['ultrasonic', 'ir', 'vibration', 'multiple'];
  const entries = Array.from({ length: 23 }, (_, i) => ({ _id: 's' + i, eventId: 'EVT-DEMO' + (100 + i), sensorSource: src[i % 4], distanceCm: i % 4 === 0 || i % 4 === 3 ? 40 + i * 3 : null, status: i < 3 ? 'Open' : ['Acknowledged', 'Closed', 'Ignored'][i % 3], detectedAt: iso((i * 97 + 12) * M) }));
  const rain = [{ startedAt: iso(30 * M), isActive: true }, ...[1, 2, 3, 4, 5].map(i => ({ startedAt: iso(i * 1700 * M), stoppedAt: iso(i * 1700 * M - (15 + i * 9) * M), durationSeconds: (15 + i * 9) * 60, isActive: false }))];
  const soil = Array.from({ length: 48 }, (_, i) => { const p = Math.round(55 - i * 0.6 + Math.sin(i / 4) * 6); return { rawValue: 3200 - p * 19, moisturePercent: p, recordedAt: iso((47 - i) * 30 * M) }; }).reverse();
  const al = [['intrusion', 'danger', 'Possible intrusion detected by ultrasonic (52 cm)', 12], ['rain', 'info', 'Rain detected by rain sensor', 30], ['soil', 'warning', 'Low soil moisture: 28%', 190], ['intrusion', 'danger', 'Possible intrusion detected by ir', 260], ['offline', 'danger', 'ESP32 controller is offline (no data received)', 900], ['rain', 'info', 'Rain stopped after 24 min', 1400]];
  const alerts = al.map((a, i) => ({ _id: 'a' + i, type: a[0], severity: a[1], message: a[2], isRead: i > 2, createdAt: iso(a[3] * M) }));
  const devices = [['esp32', 'online'], ['ultrasonic', '64 cm'], ['ir', 'Clear'], ['vibration', 'Clear'], ['rain', 'Raining'], ['soil', '33%'], ['relay', 'OFF'], ['buzzer', 'OFF']].map(d => ({ sensorName: d[0], online: true, lastSeen: iso(5000), lastValue: d[1] === 'online' ? '' : d[1] }));
  const weather = { temperature: 27.4, humidity: 71, windSpeed: 11.2, condition: 'Partly cloudy', updatedAt: iso(2 * M), rainProbability: [10, 20, 45, 60, 35, 15].map((p, i) => ({ time: new Date(now + i * 3600e3).toISOString(), percent: p })) };
  return {
    handle(method, path, body) {
      const [p, qs] = path.split('?'), q = Object.fromEntries(new URLSearchParams(qs || ''));
      if (method === 'PATCH') {
        const id = p.split('/')[2];
        const e = entries.find(x => x._id === id); if (e) e.status = body.status;
        const a = alerts.find(x => x._id === id); if (a) a.isRead = true;
        return Promise.resolve({ ok: true });
      }
      let out;
      switch (p) {
        case '/dashboard': out = { intrusionsToday: 3, lastEvent: entries[0], rain: rain[0], soil: soil[0], deviceOnline: true, lastSeen: iso(5000), soilTrend: soil.slice().reverse().map(s => s.moisturePercent), intrusionTrend: Array.from({ length: 24 }, (_, i) => (i % 5 === 0 ? 2 : i % 3 === 0 ? 1 : 0)), recent: alerts.slice(0, 6) }; break;
        case '/animal-entries': {
          let l = entries.filter(e => (!q.q || e.eventId.toLowerCase().includes(q.q.toLowerCase())) && (!q.sensor || e.sensorSource === q.sensor) && (!q.status || e.status === q.status) && (!q.from || new Date(e.detectedAt) >= new Date(q.from)) && (!q.to || new Date(e.detectedAt) <= new Date(new Date(q.to).getTime() + 864e5)));
          const page = +q.page || 1, lim = +q.limit || 10;
          out = { items: l.slice((page - 1) * lim, page * lim), total: l.length, page, pages: Math.max(1, Math.ceil(l.length / lim)) }; break; }
        case '/rain-records': out = rain; break;
        case '/soil-data': out = soil; break;
        case '/weather': out = weather; break;
        case '/alerts': out = alerts; break;
        case '/devices': out = devices; break;
        default: return Promise.reject(new Error('Unknown sample endpoint'));
      }
      return Promise.resolve(JSON.parse(JSON.stringify(out)));
    }
  };
})();
