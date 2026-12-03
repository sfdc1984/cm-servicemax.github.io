(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ---------- Totals & marquee ---------- */
const uniq = k => new Set(rawData.map(r => r[k]));
const totals = {
  'k-del': rawData.length,
  'k-par': rawData.reduce((a, r) => a + r.trainees, 0),
  'k-cit': uniq('city').size,
  'k-cou': uniq('country').size
};
const names = [...uniq('company')].sort((a, b) => a.localeCompare(b));
$('#marquee').innerHTML = [...names, ...names].map(n => `<span>${n}</span>`).join('');

/* ---------- Counters ---------- */
const countUp = (el, to) => {
  if (reduce) return (el.textContent = to);
  const t0 = performance.now();
  const tick = t => {
    const p = clamp((t - t0) / 1500);
    el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { countUp(e.target, totals[e.target.id]); io.unobserve(e.target); }
}), { threshold: .6 });
Object.keys(totals).forEach(id => io.observe($('#' + id)));

/* ---------- Scroll-lit statement ---------- */
const wEl = $('.words'), key = ['Eighteen', 'Sixty-nine', 'ServiceMax'];
wEl.innerHTML = wEl.dataset.text.split(' ').map(w => `<span class="${key.some(k => w.startsWith(k)) ? 'k' : ''}">${w}</span>`).join(' ');
const ws = $$('span', wEl);
const lightWords = () => {
  const r = wEl.getBoundingClientRect(), p = clamp((innerHeight * .78 - r.top) / (r.height + innerHeight * .1));
  const n = Math.round(p * ws.length);
  ws.forEach((s, i) => s.classList.toggle('lit', i < n));
};
addEventListener('scroll', lightWords, { passive: true }); lightWords();

/* ---------- Cursor spotlight, card glow, 3D tilt, magnetic buttons ---------- */
const spot = $('.spot');
addEventListener('pointermove', e => {
  spot.style.setProperty('--cx', e.clientX + 'px');
  spot.style.setProperty('--cy', e.clientY + 'px');
}, { passive: true });
$$('.fx').forEach(el => el.addEventListener('pointermove', e => {
  const r = el.getBoundingClientRect();
  el.style.setProperty('--mx', e.clientX - r.left + 'px');
  el.style.setProperty('--my', e.clientY - r.top + 'px');
}));
if (!reduce && matchMedia('(hover:hover)').matches) {
  $$('.tilt').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.transform = `rotateX(${(.5 - y) * 9}deg) rotateY(${(x - .5) * 11}deg) translateZ(6px)`;
      el.style.setProperty('--gx', x * 100 + '%');
      el.style.setProperty('--gy', y * 100 + '%');
    });
    el.addEventListener('pointerleave', () => (el.style.transform = ''));
  });
  $$('.magnetic').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .22}px,${(e.clientY - r.top - r.height / 2) * .3}px)`;
    });
    el.addEventListener('pointerleave', () => (el.style.transform = ''));
  });
}

/* ---------- Dock: active section ---------- */
const links = $$('.dock a[href^="#"]');
const so = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
}), { rootMargin: '-45% 0px -50% 0px' });
['top', 'footprint', 'expertise', 'industries'].forEach(id => {
  const el = $('#' + id);
  if (el) so.observe(el);
});

/* ---------- Ambient Hero Wireframe Globe ---------- */
(function heroGlobe() {
  const cv = $('#hero-globe'), ctx = cv.getContext('2d');
  let W, H, R, dpr = Math.min(devicePixelRatio || 1, 2);
  const size = () => {
    const b = cv.getBoundingClientRect();
    W = b.width; H = b.height; R = Math.min(W, H) * .42;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  size(); addEventListener('resize', size);
  const v3 = (lat, lng) => {
    const a = lat * Math.PI / 180, o = lng * Math.PI / 180;
    return [Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)];
  };
  const dots = []; const N = 1200;
  for (let i = 0; i < N; i++) {
    const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), t = i * 2.399963;
    dots.push([Math.cos(t) * r, y, Math.sin(t) * r]);
  }
  const home = v3(12.9716, 77.5946);
  const seen = {};
  rawData.forEach(r => { const k = r.lat + '_' + r.lng; (seen[k] = seen[k] || { lat: r.lat, lng: r.lng, n: 0 }).n += r.trainees; });
  const sites = Object.values(seen).map(s => ({ ...s, v: v3(s.lat, s.lng) }));
  const arcs = sites.filter(s => Math.hypot(s.v[0] - home[0], s.v[1] - home[1], s.v[2] - home[2]) > .08).map((s, i) => {
    const a = home, b = s.v, d = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1)), pts = [];
    for (let k = 0; k <= 36; k++) {
      const t = k / 36, w1 = Math.sin((1 - t) * d) / Math.sin(d), w2 = Math.sin(t * d) / Math.sin(d);
      const h = 1 + .22 * Math.sin(Math.PI * t) * (d / 3);
      pts.push([(a[0] * w1 + b[0] * w2) * h, (a[1] * w1 + b[1] * w2) * h, (a[2] * w1 + b[2] * w2) * h]);
    }
    return { pts, off: (i * .137) % 1, sp: .09 + (i % 5) * .012 };
  });
  let yaw = -77.6 * Math.PI / 180, pitch = .42, run = true, last = performance.now();
  const rot = p => {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    let x = p[0] * c + p[2] * s, z = -p[0] * s + p[2] * c, cp = Math.cos(pitch), sp = Math.sin(pitch);
    return [x, p[1] * cp - z * sp, p[1] * sp + z * cp];
  };
  const pr = q => [W / 2 + q[0] * R, H / 2 - q[1] * R];
  new IntersectionObserver(e => {
    run = e[0].isIntersecting;
    if (run) { last = performance.now(); requestAnimationFrame(frame); }
  }).observe(cv);
  function frame(now) {
    if (!run) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!reduce) yaw += .055 * dt;
    ctx.clearRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W / 2, H / 2, R * .2, W / 2, H / 2, R * 1.25);
    g.addColorStop(0, 'rgba(79,124,255,.10)'); g.addColorStop(.8, 'rgba(79,124,255,.04)'); g.addColorStop(1, 'transparent');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(W / 2, H / 2, R * 1.25, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.beginPath(); ctx.arc(W / 2, H / 2, R, 0, 7); ctx.stroke();
    for (const d of dots) {
      const q = rot(d); if (q[2] < 0) continue;
      const [x, y] = pr(q);
      ctx.fillStyle = `rgba(190,205,255,${.1 + q[2] * .36})`;
      ctx.fillRect(x, y, 1.5, 1.5);
    }
    const T = now / 1000;
    for (const a of arcs) {
      const P = a.pts.map(rot), hp = ((T * a.sp + a.off) % 1) * 1.25;
      ctx.strokeStyle = 'rgba(245,165,36,.10)'; ctx.lineWidth = 1; ctx.beginPath(); let pen = false;
      P.forEach(q => { if (q[2] < -.02) return (pen = false); const [x, y] = pr(q); pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y); pen = true; });
      ctx.stroke();
      const i1 = Math.floor(clamp(hp, 0, 1) * 36), i0 = Math.max(0, i1 - 8);
      ctx.strokeStyle = 'rgba(255,196,90,.92)'; ctx.lineWidth = 1.6; ctx.beginPath(); pen = false;
      for (let k = i0; k <= i1; k++) { const q = P[k]; if (q[2] < -.02) { pen = false; continue; } const [x, y] = pr(q); pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y); pen = true; }
      ctx.stroke();
    }
    for (const s of sites) {
      const q = rot(s.v); if (q[2] < 0) continue;
      const [x, y] = pr(q), r = 2 + Math.sqrt(s.n) * .5;
      ctx.fillStyle = '#f5a524'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    if (!reduce) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

/* ---------- Interactive 3D Zoomable Globe + Ledger (Zero Map API Keys) ---------- */
const APAC = ['India', 'China', 'Malaysia', 'Singapore', 'Japan', 'South Korea', 'Thailand', 'Indonesia', 'Vietnam', 'Philippines', 'Australia', 'New Zealand'];
const NA = ['USA', 'Canada', 'Mexico'];
const EMEA = ['UK', 'Romania', 'Netherlands', 'Sweden', 'Spain', 'Belgium', 'Poland', 'Iceland', 'Saudi Arabia'];
const povs = {
  All: { lat: 22, lng: 35, altitude: 2.15 },
  APAC: { lat: 18, lng: 102, altitude: 1.35 },
  'North America': { lat: 39, lng: -98, altitude: 1.25 },
  EMEA: { lat: 47, lng: 14, altitude: 1.25 }
};

let year = 'All', region = 'All', q = '', locs = [], selectedKey = null, autoSpin = !reduce;
const stage = $('#globe-stage'), tip = $('#globe-tip');

const world = Globe()(stage)
  .backgroundColor('rgba(0,0,0,0)')
  .globeImageUrl('https://unpkg.com/three-globe/example/img/earth-night.jpg')
  .bumpImageUrl('https://unpkg.com/three-globe/example/img/earth-topology.png')
  .atmosphereColor('#4f7cff')
  .atmosphereAltitude(0.18)
  .showGraticules(true)
  .pointsMerge(false)
  .pointLat('lat')
  .pointLng('lng')
  .pointAltitude(d => Math.min(0.28, 0.025 + Math.sqrt(d.trainees) * 0.015))
  .pointRadius(d => Math.max(0.45, Math.min(1.5, Math.sqrt(d.trainees) * 0.16)))
  .pointColor(d => d.k === selectedKey ? '#ffffff' : '#f5a524')
  .pointLabel(d => `<div class="g-hover"><strong>${d.city}, ${d.country}</strong><span>${d.n} deliver${d.n > 1 ? 'ies' : 'y'} &middot; ${d.trainees} trainees</span></div>`)
  .ringsData([{ lat: 12.9716, lng: 77.5946 }])
  .ringColor(() => t => `rgba(245, 165, 36, ${1 - t})`)
  .ringMaxRadius(4.5)
  .ringPropagationSpeed(1.8)
  .ringRepeatPeriod(1400)
  .arcLat('startLat')
  .arcStartLat('startLat')
  .arcStartLng('startLng')
  .arcEndLat('endLat')
  .arcEndLng('endLng')
  .arcColor(() => ['rgba(245,165,36,0.55)', 'rgba(255,196,90,0.12)'])
  .arcStroke(0.35)
  .arcDashLength(0.45)
  .arcDashGap(0.6)
  .arcDashAnimateTime(reduce ? 0 : 2800)
  .onPointClick(d => focusLocation(d, true))
  .onGlobeClick(() => {
    selectedKey = null;
    tip.hidden = true;
    world.pointColor(world.pointColor());
  });

const ctrl = world.controls();
ctrl.autoRotate = autoSpin;
ctrl.autoRotateSpeed = 0.55;
ctrl.enableDamping = true;
ctrl.dampingFactor = 0.08;
ctrl.minDistance = 135;
ctrl.maxDistance = 460;

// Pause auto-spin when user grabs the globe so zooming/inspecting feels effortless
stage.addEventListener('pointerdown', () => {
  if (autoSpin) {
    autoSpin = false;
    ctrl.autoRotate = false;
    $('#toggle-spin').textContent = 'Resume spin';
  }
});

function resizeGlobe() {
  const r = stage.getBoundingClientRect();
  if (r.width && r.height) world.width(r.width).height(r.height);
}
resizeGlobe();
addEventListener('resize', resizeGlobe);
world.pointOfView(povs.All, 0);

function showTip(l) {
  tip.hidden = false;
  tip.innerHTML = `<button class="tip-close" aria-label="Close">&times;</button>
    <b>${l.city}, ${l.country}</b>
    <div><span>Deliveries</span><em>${l.n}</em></div>
    <div><span>Participants</span><em>${l.trainees}</em></div>
    <div><span>Years</span><em>${[...l.yrs].sort().join(', ')}</em></div>
    <p>${[...l.co].sort().join(', ')}</p>`;
  tip.querySelector('.tip-close').addEventListener('click', () => {
    tip.hidden = true;
    selectedKey = null;
    world.pointColor(world.pointColor());
  });
}

function focusLocation(l, scrollIntoView = false) {
  selectedKey = l.k;
  autoSpin = false;
  ctrl.autoRotate = false;
  $('#toggle-spin').textContent = 'Resume spin';
  world.pointColor(world.pointColor());
  world.pointOfView({ lat: l.lat, lng: l.lng, altitude: 0.72 }, reduce ? 0 : 950);
  showTip(l);
  if (scrollIntoView) {
    stage.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
  }
}

function render() {
  const by = {}, clients = new Set();
  rawData.forEach(r => {
    if (year !== 'All' && r.year !== +year) return;
    if (region === 'APAC' && !APAC.includes(r.country)) return;
    if (region === 'North America' && !NA.includes(r.country)) return;
    if (region === 'EMEA' && !EMEA.includes(r.country)) return;
    clients.add(r.company);
    const k = r.lat + '_' + r.lng;
    const o = by[k] = by[k] || { ...r, k, trainees: 0, n: 0, co: new Set(), yrs: new Set() };
    o.trainees += r.trainees;
    o.n++;
    o.co.add(r.company);
    o.yrs.add(r.year);
  });

  locs = Object.values(by);
  $('#led-clients').textContent = clients.size;
  $('#led-cities').textContent = locs.length;

  const arcs = locs
    .filter(l => Math.hypot(l.lat - 12.9716, l.lng - 77.5946) > 1.5)
    .map(l => ({ startLat: 12.9716, startLng: 77.5946, endLat: l.lat, endLng: l.lng }));

  world.pointsData(locs).arcsData(arcs);
  ledger();
}

function ledger() {
  const box = $('#ledger-list');
  const f = locs
    .filter(l => !q || `${l.city} ${l.country} ${[...l.co].join(' ')}`.toLowerCase().includes(q))
    .sort((a, b) => b.n - a.n || b.trainees - a.trainees);

  box.innerHTML = f.length ? '' : '<p class="legend">No matching records.</p>';
  f.forEach(l => {
    const d = document.createElement('div');
    d.className = 'led';
    d.tabIndex = 0;
    d.innerHTML = `<header><span>${l.city}, ${l.country}</span><em>${l.n} deliver${l.n > 1 ? 'ies' : 'y'}</em></header><small>${l.trainees} trainees &middot; ${[...l.yrs].sort().join(', ')}</small><small>${[...l.co].sort().join(', ')}</small>`;
    const go = () => focusLocation(l, true);
    d.addEventListener('click', go);
    d.addEventListener('keydown', e => e.key === 'Enter' && go());
    box.appendChild(d);
  });
}

const seg = (sel, attr, set) => $$(sel + ' button').forEach(b => b.addEventListener('click', () => {
  $$(sel + ' button').forEach(x => x.classList.remove('on'));
  b.classList.add('on');
  set(b.dataset[attr]);
}));

seg('#regions', 'region', v => {
  region = v;
  selectedKey = null;
  tip.hidden = true;
  render();
  world.pointOfView(povs[v], reduce ? 0 : 900);
});
seg('#years', 'year', v => {
  year = v;
  selectedKey = null;
  tip.hidden = true;
  render();
});

$('#zoom-in').addEventListener('click', () => {
  const cur = world.pointOfView();
  world.pointOfView({ ...cur, altitude: Math.max(0.35, cur.altitude * 0.72) }, 350);
});
$('#zoom-out').addEventListener('click', () => {
  const cur = world.pointOfView();
  world.pointOfView({ ...cur, altitude: Math.min(3.2, cur.altitude * 1.38) }, 350);
});
$('#toggle-spin').addEventListener('click', e => {
  autoSpin = !autoSpin;
  ctrl.autoRotate = autoSpin;
  e.target.textContent = autoSpin ? 'Pause spin' : 'Resume spin';
});
$('#recenter').addEventListener('click', () => {
  selectedKey = null;
  tip.hidden = true;
  world.pointColor(world.pointColor());
  world.pointOfView(povs[region], reduce ? 0 : 900);
});
$('#city-search').addEventListener('input', e => {
  q = e.target.value.toLowerCase().trim();
  ledger();
});

render();

/* ---------- Export ---------- */
$('#export').addEventListener('click', () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(rawData, null, 2)], { type: 'application/json' }));
  a.download = 'chaitanya_mehandru_training_footprint.json';
  a.click();
  URL.revokeObjectURL(a.href);
});
})();
