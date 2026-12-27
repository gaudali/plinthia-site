import * as THREE from 'three';
import { LineSegments2 } from './vendor/LineSegments2.js';
import { LineSegmentsGeometry } from './vendor/LineSegmentsGeometry.js';
import { LineMaterial } from './vendor/LineMaterial.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { buildUnit } from './model.js';
import { buildSpace, SHEETS } from './space.js';
import { openProject } from './portfolio.js';

// One scene unit is one inch. x runs along the wall, y up, z out of the wall.
const $ = s => document.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const step = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const PAPER = new THREE.Color('#f3f4f1');

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('#fail').hidden = false; throw e; }
// Full sharpness at rest. While the page moves the picture is lighter, and lighter still if the device cannot keep up (see frame).
let sharp = Math.min(devicePixelRatio, coarse ? 2.6 : 2), moving = Math.min(sharp, 2), ratio = sharp;
renderer.setPixelRatio(sharp);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;

const scene = new THREE.Scene();
scene.background = PAPER;
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.32;

// Shared uniforms: where the materials have reached, how much is drawn, the picture on the screen.
const U = {
  uSweep: { value: -999 }, uDraw: { value: -999 }, uInk: { value: 1 },
  uPaper: { value: PAPER.clone().convertLinearToSRGB() },
  uPortal: { value: null }, uOn: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) },
};

// A surface is blank paper until the sweep passes over it, then it takes its real material.
function real(material, portal) {
  material.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvAt=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAt;uniform float uSweep,uOn;uniform vec3 uPaper;uniform sampler2D uPortal;uniform vec2 uRes;')
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        float m=1.-smoothstep(uSweep-30.,uSweep,vAt.x+vAt.y*.35);
        ${portal ? 'gl_FragColor.rgb=mix(gl_FragColor.rgb,sRGBTransferOETF(texture2D(uPortal,gl_FragCoord.xy/uRes)).rgb,uOn);' : ''}
        ${material.transparent ? 'gl_FragColor.a*=m;' : 'gl_FragColor.rgb=mix(uPaper,gl_FragColor.rgb,m);'}`);
  };
  material.customProgramCacheKey = () => material.type + !!portal + material.transparent;
  return material;
}

// Ink lines appear from left to right and disappear where the materials arrive.
function ink(width, { color = '#16211d', flat = false, dashed = false, keep = false } = {}) {
  const m = new LineMaterial({ color, linewidth: width, transparent: true, dashed, dashSize: 2.2, gapSize: 1.4, depthTest: !flat, depthWrite: false });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uSweep: U.uSweep, uDraw: U.uDraw, uInk: keep ? { value: 1 } : U.uInk });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvAt=(modelMatrix*vec4(position.y<.5?instanceStart:instanceEnd,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;uniform float uSweep,uDraw,uInk;')
      .replace('#include <tonemapping_fragment>', `float w=vAt.x+vAt.y*.35;
        gl_FragColor.a*=smoothstep(uSweep-34.,uSweep-10.,w)*(1.-smoothstep(uDraw-6.,uDraw,w))*uInk;`);
  };
  m.toneMapped = false;
  return m;
}
function lines(points, material) {
  const l = new LineSegments2(new LineSegmentsGeometry().setPositions(points), material);
  if (material.dashed) l.computeLineDistances();
  l.renderOrder = material.depthTest ? 5 : 9;
  return l;
}

const unit = buildUnit({ real, ink, lines, U, coarse, anisotropy: renderer.capabilities.getMaxAnisotropy() });
scene.add(unit.root);

const key = new THREE.SpotLight('#fff1dc', 2.6, 0, 0.62, 0.75, 0);
key.position.set(250, 260, 330); key.target.position.set(80, 36, 0);
key.castShadow = true;
key.shadow.mapSize.setScalar(coarse ? 1024 : 2048);
key.shadow.camera.near = 150; key.shadow.camera.far = 900;
key.shadow.bias = -0.0004; key.shadow.normalBias = 0.5; key.shadow.radius = 5;
scene.add(key, key.target, new THREE.HemisphereLight('#dfe9e4', '#5a4a38', 0.35));

const space = buildSpace(renderer, coarse);
const portal = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
U.uPortal.value = portal.texture;

// Past the screen the same picture fills the whole window, so the change cannot be seen.
const screen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: { map: { value: portal.texture } }, depthTest: false, toneMapped: false,
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: 'varying vec2 u;uniform sampler2D map;void main(){gl_FragColor=texture2D(map,u);\n#include <colorspace_fragment>\n}',
}));
screen.frustumCulled = false;

// Camera stops. at: point looked at; az, el: degrees; w, h: inches that must fit; sx, sy: shift of the picture on screen.
const STOPS = [
  { t: 0,    at: [87, 47, 14],  az: 0,   el: 0,  w: 226, h: 218, fov: 2.2, sy: .07 },
  { t: .10,  at: [87, 42, 4],   az: -34, el: 15, w: 236, h: 185, fov: 24,  sx: .08, sy: .06 },
  { t: .20,  at: [87, 42, 4],   az: -40, el: 17, w: 236, h: 185, fov: 26,  sx: .08, sy: .06 },
  { t: .27,  at: [87, 48, 16],  az: 30,  el: 17, w: 290, h: 215, fov: 26,  sx: .10, sy: .05 },
  { t: .335, at: [87, 48, 16],  az: 38,  el: 15, w: 290, h: 215, fov: 26,  sx: .10, sy: .05 },
  { t: .41,  at: [87, 46, 0],   az: 12,  el: 5,  w: 236, h: 170, fov: 30,  sx: .04, sy: .07 },
  { t: .475, at: [87, 46, 0],   az: -10, el: 4,  w: 226, h: 165, fov: 30,  sx: .04, sy: .07 },
  { t: .515, at: [52, 24, 8],   az: 34,  el: 17, w: 118, h: 92,  fov: 34,  sx: .14, sy: .06 },
  { t: .565, at: [62, 22, 8],   az: 26,  el: 15, w: 112, h: 90,  fov: 34,  sx: .14, sy: .06 },
  { t: .61,  at: [149, 58, 0],  az: -26, el: 3,  w: 70,  h: 84,  fov: 34,  sx: .15, sy: .0 },
  { t: .655, at: [149, 60, 0],  az: -13, el: 6,  w: 62,  h: 74,  fov: 34,  sx: .15, sy: .0 },
  { t: .69,  at: [85.4, 61, 3], az: 0,   el: 0,  w: 84,  h: 60,  fov: 34 },
  { t: .725, at: [85.4, 61, 3], az: 0,   el: 0,  w: 10,  h: 8,   fov: 34 },
].map(s => ({ sx: 0, sy: 0, ...s }));
// One smooth curve through all the stops: the camera answers to the first pixel of scroll and does not brake at each stop.
const LANES = STOPS.map(s => [...s.at, s.az, s.el, s.sx, s.sy, Math.log(s.fov), Math.log(s.w), Math.log(s.h)]);
const SPEED = LANES.map((lane, i) => lane.map((_, j) => {
  const slope = n => (LANES[n + 1][j] - LANES[n][j]) / (STOPS[n + 1].t - STOPS[n].t);
  if (i === 0) return slope(0);
  if (i === LANES.length - 1) return 0;
  const p = slope(i - 1), q = slope(i);
  return p * q <= 0 ? 0 : 2 * p * q / (p + q);
}));
const ENTER = .71;
const camera = new THREE.PerspectiveCamera(30, 1, 1, 12000);
let W = 1, H = 1;
const px = { x: 0, y: 0, tx: 0, ty: 0 };

function pose(t) {
  let i = 0; while (i < STOPS.length - 2 && t > STOPS[i + 1].t) i++;
  const span = STOPS[i + 1].t - STOPS[i].t, k = clamp((t - STOPS[i].t) / span), k2 = k * k, k3 = k2 * k;
  const [atX, atY, atZ, turn, rise, sX, sY, lf, lw, lh] = LANES[i].map((p, j) => (2 * k3 - 3 * k2 + 1) * p + (k3 - 2 * k2 + k) * span * SPEED[i][j]
    + (3 * k2 - 2 * k3) * LANES[i + 1][j] + (k3 - k2) * span * SPEED[i + 1][j]);
  const tall = W / H < .9, fov = Math.exp(lf), tv = Math.tan(fov * Math.PI / 360);
  const depth = clamp((fov - 2.2) / 20), calm = 1 - step(.66, .69, t);
  const az = (turn + px.x * 5 * depth * calm) * Math.PI / 180, el = (rise + px.y * 2.5 * depth * calm) * Math.PI / 180;
  const d = Math.max(Math.exp(lh) / 2 / tv, Math.exp(lw) / 2 / (tv * W / H));
  const at = [atX, atY, atZ];
  camera.fov = fov; camera.aspect = W / H;
  camera.position.set(at[0] + Math.sin(az) * Math.cos(el) * d, Math.max(3, at[1] + Math.sin(el) * d), at[2] + Math.cos(az) * Math.cos(el) * d);
  camera.near = Math.max(.5, d * .04); camera.far = d + 2500;
  camera.lookAt(...at);
  const sx = tall ? 0 : sX, sy = tall ? sY * .9 + (.06 + .07 * step(.57, .61, t)) * calm : sY;
  camera.setViewOffset(W, H, -sx * W, sy * H, W, H);
  camera.updateProjectionMatrix();
}

// Words
$('.tip').textContent = coarse ? 'Tap a door.' : 'Click a door.';
const first = .755, each = (.965 - first) / SHEETS.length;
$('#works').innerHTML = SHEETS.map((s, i) => `<section class="cap ${i % 2 ? 'r' : ''}" data-in="${first + i * each}" data-out="${first + (i + .78) * each}"><h2>${s.name}</h2><p>${s.text}</p><button type="button" class="sets" data-id="${s.id}">${s.sheets > 1 ? `Open the ${s.sheets} sheets` : 'Open the sheet'}</button></section>`).join('');
const texts = [...document.querySelectorAll('.cap')].map(e => ({ e, a: +e.dataset.in, b: +e.dataset.out }));
const part1 = $('#part1'), part2 = $('#part2');
// The page has two speeds: the unit first, then the drawings, which get more time each.
// Heights are measured only when the window changes: reading them on every frame makes the scroll stutter.
let len1 = 1, len2 = 1, folio = 1;
const measure = () => { len1 = part1.offsetHeight; len2 = part2.offsetHeight - H * .7; folio = $('#portfolio').offsetTop; };
const toT = y => y < len1 ? y / len1 * first : first + clamp((y - len1) / len2) * (.965 - first);
const toY = t => t < first ? t / first * len1 : len1 + (t - first) / (.965 - first) * len2;
const go = y => scrollTo({ top: y, behavior: still ? 'auto' : 'smooth' });
const CH = [['Drawing', 0], ['Parts', .3], ['Built', .44], ['Portfolio', '#portfolio']];
$('#rail').innerHTML = CH.map(c => `<button type="button">${c[0]}</button>`).join('');
const rail = [...$('#rail').children];
const place = c => typeof c === 'number' ? toY(c) : $(c).offsetTop;
rail.forEach((b, i) => b.onclick = () => go(place(CH[i][1])));
$('.logo').onclick = e => { e.preventDefault(); go(0); };
$('.start a').onclick = e => { e.preventDefault(); go(place('#portfolio')); };
$('#go').onclick = () => go(toY(.17));
$('#more').onclick = () => { const n = [.17, .3, .44, .54, .63, ...SHEETS.map((_, i) => first + (i + .3) * each)].find(t => t > cur + .02); go(n ? toY(n) : place('#portfolio')); };
$('#works').onclick = e => { const b = e.target.closest('.sets'); if (b) openProject(b.dataset.id); };
const tags = unit.tags.map(g => { const e = document.createElement('span'); e.textContent = g.text; if (g.minor) e.className = 'd'; $('#tags').append(e); return { ...g, e }; });

const v = new THREE.Vector3();
let lastPose = '';
function draw(t, words) { // words: update the text only
  const explode = step(.215, .27, t) * (1 - step(.335, .385, t));
  U.uSweep.value = t < .345 ? -999 : t > .425 ? 1e5 : -190 + (t - .345) / .08 * 620;
  U.uInk.value = 1;
  U.uOn.value = step(.655, .685, t);
  unit.notes(1 - step(.025, .07, t));
  unit.pose(explode, step(.485, .525, t) * (1 - step(.60, .64, t)));
  unit.lights(step(.40, .44, t));
  const inside = t > ENTER;
  if (t > .65) space.update(clamp((t - .69) / (.965 - .69)), W, H, px, t);
  document.body.classList.toggle('dark', t > .372);

  if (words) { /* the canvas is out of sight */ } else if (!inside) {
    pose(t);
    const now = unit.stamp();
    if (now !== lastPose) { renderer.shadowMap.needsUpdate = true; lastPose = now; }
    if (U.uOn.value > 0) { renderer.setRenderTarget(portal); renderer.render(space.scene, space.camera); renderer.setRenderTarget(null); }
    renderer.render(scene, camera);
  } else { renderer.setRenderTarget(portal); renderer.render(space.scene, space.camera); renderer.setRenderTarget(null); renderer.render(screen, camera); }

  for (const x of texts) {
    const o = Math.min(x.a < 0 ? 1 : step(x.a, x.a + .012, t), 1 - step(x.b, x.b + .012, t));
    if (o !== x.o) { x.o = o; x.e.style.opacity = o; x.e.style.visibility = o > .01 ? 'visible' : 'hidden'; }
  }
  const show = step(.255, .275, t) * (1 - step(.33, .345, t));
  for (const g of tags) {
    if (g.show !== show) g.e.style.opacity = g.show = show;
    if (show) { g.part.localToWorld(v.set(...g.at)).project(camera); g.e.style.transform = `translate(${((v.x + 1) / 2 * W).toFixed(1)}px,${((1 - v.y) / 2 * H).toFixed(1)}px) translate(-50%,-50%)`; }
  }
  let c = t < .22 ? 0 : t < .37 ? 1 : 2;
  if (t > first - .05) c = 3;
  const past = scrollY > folio - 40;
  $('header').classList.toggle('solid', past); $('#rail').hidden = past || t > first - .05;
  rail.forEach((b, i) => i === c ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
}

function buffers(n) {
  ratio = n; renderer.setPixelRatio(n);
  renderer.setSize(W, H, false);
  renderer.getDrawingBufferSize(U.uRes.value);
  portal.setSize(U.uRes.value.x, U.uRes.value.y);
}
function size() {
  // On a phone the address bar comes and goes while you scroll. The canvas is as tall as the window without it, so that changes nothing here.
  const w = innerWidth, h = $('#gl').clientHeight;
  if (w !== W || h !== H) { W = w; H = h; buffers(ratio); }
  measure();
}
addEventListener('resize', size); addEventListener('load', size); size();
if (location.hash === '#portfolio') scrollTo(0, folio);

// Doors answer to a click once the unit is built.
const ray = new THREE.Raycaster(), at = new THREE.Vector2();
const pick = e => {
  if (cur < .43 || cur > .655) return null;
  at.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); ray.setFromCamera(at, camera);
  return ray.intersectObjects(unit.doors.map(d => d.mesh), false)[0]?.object;
};
$('#gl').addEventListener('click', e => {
  const m = pick(e); if (m) return unit.toggle(m);
  const i = Math.floor((cur - first) / each);
  if (cur > first && SHEETS[i] && Math.abs(e.clientY - H / 2) < H * .4) openProject(SHEETS[i].id);
});
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  px.tx = e.clientX / W * 2 - 1; px.ty = e.clientY / H * 2 - 1;
  $('#gl').style.cursor = pick(e) ? 'pointer' : '';
});

let cur = toT(scrollY), prev = performance.now(), born = 0, hold = false, last = '', slow = 0, moved = prev, seen = scrollY;
function frame(now) {
  const gap = now - prev, dt = Math.min(.05, gap / 1000); prev = now;
  born ||= now;
  if (scrollY !== seen) { seen = scrollY; moved = now; }
  const goal = toT(scrollY);
  cur = still ? goal : cur + (goal - cur) * (1 - Math.exp(-dt * (coarse ? 11 : 7)));
  if (Math.abs(goal - cur) < 1e-5) cur = goal;
  if (!still) for (const a of ['x', 'y']) { px[a] += (px['t' + a] - px[a]) * Math.min(1, dt * 3); if (Math.abs(px['t' + a] - px[a]) < .0005) px[a] = px['t' + a]; }
  U.uDraw.value = still || cur > .08 ? 1e5 : -40 + 330 * Math.max(step(0, 3.2, (now - born) / 1000), clamp(cur / .04)); // scrolling finishes the drawing
  unit.tick(still ? 1 : dt);
  $('#more').classList.toggle('on', now - moved > 3500 && cur > .06 && cur < .95);

  // Draw only when something changed, and never behind the portfolio.
  const rest = now - moved > 350 && cur === goal;
  const state = [cur, px.x, px.y, U.uDraw.value, W, H, rest && sharp !== moving, unit.stamp(), scrollY > folio].join();
  if (state !== last && scrollY <= folio && !$('#view').open) {
    const want = rest ? sharp : moving;
    if (want !== ratio) buffers(want);
    draw(cur);
    slow = slow * .92 + (gap > 21 ? 1 : 0) * .08;
    if (slow > .6 && moving > 1 && now - born > 2500) { moving = Math.max(1, moving * .8); slow = 0; }
  } else if (state !== last) draw(cur, true);
  last = state;
  if (!hold) requestAnimationFrame(frame);
}
// Prepare every shader now, so nothing stutters later in the scroll.
unit.tick(0); draw(.5); draw(.68); draw(.8);
Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1200))]).then(() => requestAnimationFrame(frame));

// For checks: freeze the page on one moment.
window.plinthia = { toY, still(t) { hold = true; U.uDraw.value = 1e5; cur = t; unit.tick(1); draw(t); return renderer.info.render; } };
