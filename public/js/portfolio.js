import { PROJECTS, SHEET_DIR } from './projects.js';

const $ = s => document.querySelector(s), view = $('#view'), stage = $('#stage'), img = $('#sheet');
const count = n => n > 1 ? `${n} sheets` : '1 sheet';

// Cards
const kinds = ['All', ...new Set(PROJECTS.map(p => p.type))];
$('#kinds').innerHTML = kinds.map((k, i) => `<button type="button" aria-pressed="${!i}">${k}</button>`).join('');
$('#cards').innerHTML = PROJECTS.map(p => `<button type="button" data-id="${p.id}"><span class="pic"><img src="${SHEET_DIR}${p.id}-h-t.webp" alt="" loading="lazy"></span><b><span>${p.name}</span><span>${count(p.sheets)}</span></b><small>${p.type}</small></button>`).join('');
$('#kinds').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  for (const x of $('#kinds').children) x.setAttribute('aria-pressed', x === b);
  for (const c of $('#cards').children) c.hidden = b.textContent !== 'All' && PROJECTS.find(p => p.id === c.dataset.id).type !== b.textContent;
};
$('#cards').onclick = e => { const b = e.target.closest('button'); if (b) openProject(b.dataset.id); };

// Viewer: drag to move, wheel or pinch to zoom, double click to zoom in
let now = null, n = 1, z = 1, fit = 1, x = 0, y = 0;
const put = () => {
  const w = img.naturalWidth * z, h = img.naturalHeight * z, W = stage.clientWidth, H = stage.clientHeight;
  x = w < W ? (W - w) / 2 : Math.min(0, Math.max(W - w, x)); y = h < H ? (H - h) / 2 : Math.min(0, Math.max(H - h, y));
  img.style.transform = `translate(${x}px,${y}px) scale(${z})`;
};
const fitAll = () => { fit = Math.min((stage.clientWidth - 24) / img.naturalWidth, (stage.clientHeight - 24) / img.naturalHeight); z = fit; x = y = 0; put(); };
const zoom = (k, cx = stage.clientWidth / 2, cy = stage.clientHeight / 2) => {
  const to = Math.min(Math.max(fit, 1.6), Math.max(fit, z * k)); x = cx - (cx - x) * to / z; y = cy - (cy - y) * to / z; z = to; put();
};
function show(k) {
  n = k; img.style.visibility = 'hidden'; $('#wait').hidden = false; $('#wait').textContent = 'Loading sheet';
  img.onload = () => { fitAll(); img.style.visibility = 'visible'; $('#wait').hidden = true; };
  img.onerror = () => { $('#wait').textContent = 'This sheet did not load. Close it and try again.'; };
  img.src = `${SHEET_DIR}${now.id}-${n}.webp`; img.alt = `${now.name}, sheet ${n} of ${now.sheets}`;
  [...$('#tabs').children].forEach((b, i) => b.setAttribute('aria-pressed', i + 1 === n));
}
export function openProject(id) {
  now = PROJECTS.find(p => p.id === id); if (!now) return;
  $('#vname').textContent = now.name; $('#vtext').textContent = now.text;
  $('#tabs').innerHTML = now.sheets > 1 ? Array.from({ length: now.sheets }, (_, i) => `<button type="button" aria-label="Sheet ${i + 1}">${i + 1}</button>`).join('') : '';
  if (!view.open) { view.showModal(); document.documentElement.style.overflow = 'hidden'; }
  if (location.hash !== '#set-' + id) location.hash = 'set-' + id;
  show(1);
}
const shut = () => view.close();
view.addEventListener('close', () => { document.documentElement.style.overflow = ''; if (location.hash.startsWith('#set-')) history.replaceState(null, '', '#portfolio'); });
const route = () => { const id = location.hash.slice(5); if (location.hash.startsWith('#set-')) { if (!view.open || now?.id !== id) openProject(id); } else if (view.open) shut(); };
addEventListener('hashchange', route); route();

$('#shut').onclick = shut;
$('#next').onclick = () => openProject(PROJECTS[(PROJECTS.indexOf(now) + 1) % PROJECTS.length].id);
$('#tabs').onclick = e => { const i = [...$('#tabs').children].indexOf(e.target); if (i >= 0) show(i + 1); };
$('#tools').addEventListener('click', e => { const k = e.target.dataset.z; if (k) +k ? zoom(+k) : fitAll(); });
stage.addEventListener('wheel', e => { e.preventDefault(); const r = stage.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * .0016), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
stage.addEventListener('dblclick', e => { const r = stage.getBoundingClientRect(); z > fit * 1.2 ? fitAll() : zoom(3.2, e.clientX - r.left, e.clientY - r.top); });
const hands = new Map();
stage.addEventListener('pointerdown', e => { hands.set(e.pointerId, e); stage.setPointerCapture(e.pointerId); });
stage.addEventListener('pointermove', e => {
  const old = hands.get(e.pointerId); if (!old) return;
  const r = stage.getBoundingClientRect(), other = [...hands].find(([id]) => id !== e.pointerId)?.[1];
  if (other) { const d = p => Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY); zoom(d(e) / Math.max(1, d(old)), (e.clientX + other.clientX) / 2 - r.left, (e.clientY + other.clientY) / 2 - r.top); }
  else { x += e.clientX - old.clientX; y += e.clientY - old.clientY; put(); }
  hands.set(e.pointerId, e);
});
for (const t of ['pointerup', 'pointercancel']) stage.addEventListener(t, e => hands.delete(e.pointerId));
addEventListener('keydown', e => { if (!view.open) return; if (e.key === 'ArrowRight' && n < now.sheets) show(n + 1); if (e.key === 'ArrowLeft' && n > 1) show(n - 1); });
addEventListener('resize', () => view.open && img.naturalWidth && fitAll());
