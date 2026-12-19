// The Crate Vault: plays pre-rendered camera moves between crates.
const D = [
  ['Where is it?', 'Building 19', 'A 3D twin of the warehouse. Find an item, follow an order and replay a whole working day.', 'https://a-a-a124.github.io/building100/'],
  ['Is it still healthy?', 'Material Health Card', 'Shows the real age of a stored part, not only its age on paper, and prints a certificate.', 'https://a-a-a124.github.io/material-health-card/'],
  ['What could stop us?', 'SPOF Finder', 'Finds the single part that could stop a critical machine on a normal day, and explains why.', 'https://a-a-a124.github.io/spof-finder/'],
  ['What if the sea closes?', 'Resilience Shield', 'Simulates a crisis such as Hormuz or Bab el-Mandeb closing, and shows which parts run out first.', 'https://a-a-a124.github.io/resilience-shield/'],
  ['What else could work?', 'Materials Brain', 'Finds other parts that can do the same job, rated proven, tested or theoretical.', 'https://a-a-a124.github.io/materials-brain/'],
  ['How do we get it?', 'Procurement Advisor', 'Compares suppliers, routes and order dates, then gives the buying team one clear decision.', '../procurement-advisor/out/advisor.html'],
  ['Is there enough foam?', 'FoamIntel', 'Follows firefighting foam supply, prices and site readiness, from public sources.', 'https://a-a-a124.github.io/foamintel/'],
];
// crate outlines in the home picture (1600 x 900), from the render camera
const HIT = [[[-53.1,426.7],[203,420],[263.8,427.8],[271.1,642.1],[-16.7,685.4],[-41.7,637]],[[249.3,414.1],[435.5,411.1],[468.2,417.3],[471.9,592.5],[260.3,611.4],[255,577.4]],[[496.9,413.8],[501.2,408],[655.9,406.9],[674.8,412.2],[676.1,568.7],[500.1,576]],[[716.4,411.2],[727.3,405.9],[872.7,405.9],[883.6,411.2],[882.8,563.5],[717.2,563.5]],[[923.9,568.7],[925.2,412.2],[944.1,406.9],[1098.8,408],[1103.1,413.8],[1099.9,576]],[[1128.1,592.5],[1131.8,417.3],[1164.5,411.1],[1350.7,414.1],[1345,577.4],[1339.7,611.4]],[[1328.9,642.1],[1336.2,427.8],[1397,420],[1653.1,426.7],[1641.7,637],[1616.7,685.4]]];
const outline = i => HIT[i].map(p => p.join(',')).join(' ');
const $ = s => document.querySelector(s), B = document.body, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const Q = 'media/1080/'; // the vault is rendered at 1920 x 1080
const online = location.protocol == 'https:'; // one project only exists on the author's computer
let at = -1, hover = 3, busy = false, touring = 0, cur = null;

const homes = D.map((_, i) => { const m = new Image(); m.alt = ''; $('#homes').append(m); return m; });
const showHome = i => { hover = i; homes.forEach((m, k) => m.classList.toggle('on', k == i)); };
const mode = m => { B.className = m; };
const wait = ms => new Promise(r => setTimeout(r, ms));

// clips are fetched whole, so a move never stalls half way
const cache = {};
// the two long films start while they are still downloading; the farewell first collects 12 seconds so it never stalls
const stream = n => new Promise(res => { const v = document.createElement('video'); v.muted = v.playsInline = true; v.preload = 'auto'; let ready = false; const ok = () => { clearInterval(t); v.oncanplaythrough = v.onsuspend = v.onerror = null; res(v); }, t = setInterval(() => { const b = v.buffered; if (ready && (n != 'bye' || b.length && b.end(b.length - 1) >= 12 || performance.now() - ready > 12000)) ok(); }, 100); v.onerror = ok; v.oncanplaythrough = () => { ready = ready || performance.now(); }; v.onsuspend = () => { if (ready) ok(); }; v.src = Q + n + '.mp4' + (n == 'bye' ? '?v=3' : ''); v.load(); });
const load = n => cache[n] || (n == 'intro' || n == 'bye') && (cache[n] = stream(n)) || (cache[n] = fetch(Q + n + '.mp4').then(r => { if (!r.ok) throw n; return r.blob(); }).then(b => URL.createObjectURL(b)).catch(() => { delete cache[n]; return Q + n + '.mp4'; }));
// same as load, but tells the visitor when the wait is noticeable
const need = async n => { const t = setTimeout(() => { $('#wait').hidden = false; }, 450); try { return await load(n); } finally { clearTimeout(t); $('#wait').hidden = true; } };
const warm = async l => { for (const n of l) { while (B.classList.contains('bye')) await wait(500); await load(n); } };

// plays one clip above whatever is on screen; its last frame stays visible
async function play(n, fallback, tick) {
  const old = cur;
  if (still) { const m = new Image(); m.alt = ''; m.src = fallback; await m.decode().catch(() => {}); $('#vids').append(m); cur = m; if (old) old.remove(); return; }
  const got = await load(n), v = got.play ? got : document.createElement('video'); if (got.play) delete cache[n]; else { v.muted = v.playsInline = true; v.preload = 'auto'; v.src = got; } v.style.opacity = 0; $('#vids').append(v);
  const ok = await new Promise(res => {
    let shown = false; const show = () => { if (shown) return; shown = true; v.style.opacity = 1; cur = v; if (old) setTimeout(() => old.remove(), 60); };
    v.requestVideoFrameCallback ? v.requestVideoFrameCallback(show) : v.addEventListener('timeupdate', show, { once: true });
    v.addEventListener('playing', () => Mood.cue(n), { once: true }); if (tick) { const f = () => { tick(v.currentTime); if (!v.ended && v.isConnected) requestAnimationFrame(f); }; f(); } v.onended = () => { show(); res(true); }; v.onerror = () => res(false); v.play().catch(() => res(false)); skipNow = () => { if (v.duration) v.currentTime = v.duration - .02; };
  });
  if (!ok) { const m = new Image(); m.alt = ''; m.src = fallback; await m.decode().catch(() => {}); $('#vids').append(m); v.remove(); if (old) old.remove(); cur = m; }
}
let skipNow = () => {};
const doorPic = i => `media/door-${i}.jpg`, homePic = i => `media/home-${i}.jpg`;

function fill(i) {
  const [q, n, t, u] = D[i], p = $('#panel'), local = u.startsWith('..'); p.querySelector('.num').textContent = '0' + (i + 1); p.querySelector('h2').textContent = q; p.querySelector('h3').textContent = n; p.querySelector('.txt').textContent = t;
  const a = p.querySelector('a.open'); a.href = u; a.setAttribute('aria-label', 'Open ' + n + ' in a new tab'); a.hidden = local && online; p.querySelector('.where').textContent = local ? online ? 'Not published online yet' : 'Opens the copy saved on this computer' : 'Opens in a new tab'; $('#prev').disabled = i == 0; $('#next').disabled = i == 6;
}
async function arrive(i) { at = i; fill(i); mode('door'); busy = false; scrollTo(0, 0); warm([i < 6 && 'step-' + i, 'leave-' + i, i > 0 && 'pets-' + (i - 1)].filter(Boolean)); }
async function enter(i) {
  if (busy || at >= 0) return; busy = true; const ch = hover != i; showHome(i); mode('home move'); const l = need('enter-' + i); await Promise.all([Mood.settle(), ch && wait(380), l]); mode('move'); scrollTo(0, 0); await play('enter-' + i, doorPic(i)); await arrive(i);
}
async function leave() {
  if (busy || at < 0) return; Brief.close(); busy = true; const i = at; mode('move'); await need('leave-' + i); await wait(250); showHome(i); await play('leave-' + i, homePic(i)); at = -1; mode('home'); await wait(80); if (cur) cur.remove(); cur = null; busy = false;
}
async function step(d) {
  const i = at, j = i + d; if (busy || i < 0 || j < 0 || j > 6) return; Brief.close(); busy = true; mode('move'); const n = d > 0 ? 'step-' + i : 'pets-' + j; await need(n); await wait(250); await play(n, doorPic(j)); await arrive(j);
}
// tour: every door in turn, then back; any input stops it
function stopTour() { touring++; $('#tour').textContent = 'Play tour'; }
async function tour() {
  if ($('#tour').textContent != 'Play tour') return stopTour(); const id = ++touring, go = () => id == touring; $('#tour').textContent = 'Stop tour';
  while (busy && go()) await wait(100); if (!go()) return; if (at < 0) await enter(0);
  Brief.close(); while (go()) { await wait(4800); if (!go()) return; if (at == 6) { stopTour(); return farewell(); } await step(1); }
}
async function film() {
  mode('film'); $('#skip').hidden = still; showHome(3); if (!still) await play('intro', homePic(3)); $('#skip').hidden = true; mode('home'); await wait(80); if (cur) cur.remove(); cur = null;
  warm([...[3, 2, 4, 1, 5, 0, 6].map(i => 'enter-' + i), 'bye']);
}

D.forEach(([q], i) => {
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'polygon'); g.setAttribute('points', outline(i)); g.onpointerenter = () => { if (!busy) { showHome(i); load('enter-' + i); } }; g.onclick = () => { stopTour(); enter(i); }; $('#hit').append(g);
  const b = document.createElement('button'); b.innerHTML = `<span>0${i + 1}</span>`; b.append(q); b.onclick = () => { stopTour(); enter(i); }; $('#list').append(b);
});
$('#back').onclick = () => { stopTour(); leave(); }; $('#prev').onclick = () => { stopTour(); step(-1); }; $('#next').onclick = () => { stopTour(); step(1); }; $('#tour').onclick = tour; $('#skip').onclick = () => skipNow();
const sound = v => { Mood.set(v); $('#snd').textContent = v ? 'Sound on' : 'Sound off'; $('#snd').setAttribute('aria-pressed', v); }; $('#snd').onclick = () => sound(!Mood.sound);
$('#full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {});
document.addEventListener('fullscreenchange', () => { $('#full').textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen'; });
addEventListener('keydown', e => {
  if (B.classList.contains('boot') || e.ctrlKey || e.metaKey || e.altKey) return; if (B.classList.contains('ended')) return; if (B.classList.contains('film')) { if (e.key == 'Escape' || e.key == 'Enter' || e.key == ' ') skipNow(); return; }
  if (Brief.on) { if (Brief.key(e.key)) e.preventDefault(); return; }
  const k = e.key, home = at < 0; if (/^[1-7]$/.test(k) && home) { stopTour(); enter(k - 1); } else if (k == 'ArrowRight' || k == 'ArrowLeft') { stopTour(); const d = k == 'ArrowRight' ? 1 : -1; home ? busy || showHome(Math.max(0, Math.min(6, hover + d))) : step(d); } else if (k == 'Enter' && home && e.target == B) { stopTour(); enter(hover); } else if (k == 'Escape' && !home) { stopTour(); leave(); }
});
(async () => {
  homes.forEach((m, i) => { m.src = homePic(i); }); await Promise.all([homes[3].decode().catch(() => {}), still || load('intro')]);
  const g = $('#go'), z = $('#gos'); g.disabled = z.hidden = false; g.textContent = 'Enter'; g.onclick = film; z.onclick = () => { sound(true); film(); }; g.focus({ preventScroll: true });
})();
