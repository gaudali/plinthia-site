import * as THREE from 'three';

// The TV and bar unit, modelled from the dimensions on its shop drawing (sheet A-01, in inches).
export function buildUnit({ real, ink, lines, U, coarse, anisotropy }) {
  const root = new THREE.Group(), parts = [], tags = [], doors = [];
  const oakMap = oak(anisotropy), stoneMap = stone(anisotropy);
  const M = {
    oak: real(new THREE.MeshStandardMaterial({ map: oakMap, roughness: .58 })),
    dim: real(new THREE.MeshStandardMaterial({ map: oakMap, roughness: .7, color: '#cfc4b4' })),
    kick: real(new THREE.MeshStandardMaterial({ color: '#2a2420', roughness: .8 })),
    stone: real(new THREE.MeshStandardMaterial({ map: stoneMap, roughness: .28 })),
    steel: real(new THREE.MeshStandardMaterial({ color: '#c9ccca', metalness: 1, roughness: .24 })),
    black: real(new THREE.MeshStandardMaterial({ color: '#101211', roughness: .35, metalness: .3 })),
    sink: real(new THREE.MeshStandardMaterial({ color: '#2c2e2d', roughness: .6 })),
    glass: real(new THREE.MeshStandardMaterial({ color: '#cfe8dd', roughness: .05, metalness: .1, transparent: true, opacity: .34, depthWrite: false })),
    smoke: real(new THREE.MeshStandardMaterial({ color: '#1b1f1e', roughness: .06, metalness: .4, transparent: true, opacity: .55, depthWrite: false })),
    screen: real(new THREE.MeshStandardMaterial({ color: '#070808', roughness: .22 }), true),
    led: real(new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffdca8', emissiveIntensity: 0 })),
    bottle: real(new THREE.MeshStandardMaterial({ color: '#1d3324', roughness: .15, metalness: .2 })),
    wall: real(new THREE.MeshStandardMaterial({ color: '#2b4239', roughness: .95 })),
    floor: real(new THREE.MeshStandardMaterial({ map: planks(oakMap, anisotropy), color: '#85796c', roughness: .46 })),
  };
  for (const m of Object.values(M)) { m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1; }
  const thin = ink(coarse ? 1 : 1.25), bold = ink(2.6), note = ink(1, { flat: true }), dash = ink(1, { dashed: true });
  let seed = 3; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  // A box between two corners. off: where it goes when the unit comes apart. The grain follows the longest side.
  function box([x0, y0, z0], [x1, y1, z1], mat, off = [0, 0, 0], opt = {}) {
    const s = [x1 - x0, y1 - y0, z1 - z0], c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
    const g = new THREE.BoxGeometry(...s), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    const long = opt.grain ?? (s[1] >= 20 && s[1] > s[0] * .8 ? 1 : s[0] >= s[2] ? 0 : 2), o = [rnd(), rnd()];
    for (let i = 0; i < p.count; i++) {
      const q = [p.getX(i), p.getY(i), p.getZ(i)], nn = [n.getX(i), n.getY(i), n.getZ(i)].findIndex(Math.abs);
      const axes = [0, 1, 2].filter(a => a !== nn), l = axes.includes(long) ? long : axes[1], a = axes.find(k => k !== l);
      uv.setXY(i, q[a] / 26 + o[0], q[l] / 90 + o[1]);
    }
    return add(g, c, mat, off, opt);
  }
  function add(g, c, mat, off = [0, 0, 0], { parent = root, shadow = true, edge = 25, line = thin } = {}) {
    const m = new THREE.Mesh(g, mat);
    m.position.set(...c); m.castShadow = shadow && !mat.transparent; m.receiveShadow = true;
    if (mat.transparent) m.renderOrder = 3;
    if (line) m.add(lines(new THREE.EdgesGeometry(g, edge).attributes.position.array, line));
    parent.add(m); parts.push({ m, c, off });
    return m;
  }
  const tag = (part, text, at = [0, 0, 0], minor) => tags.push({ part, text, at, minor });

  // Room. The bar is recessed 11 inches into the wall.
  const room = { line: null, shadow: false };
  box([-900, -2, -60], [123, 420, 0], M.wall, undefined, room);
  box([175, -2, -60], [1100, 420, 0], M.wall, undefined, room);
  box([123, 62, -60], [175, 420, 0], M.wall, undefined, room);
  box([123, -2, -60], [175, 62, -11], M.wall, undefined, room);
  const ground = add(new THREE.PlaneGeometry(2000, 1400).rotateX(-Math.PI / 2), [100, 0, 640], M.floor, undefined, room);
  ground.geometry.attributes.uv.array.forEach((_, i, a) => { a[i] *= i % 2 ? 1400 / 96 : 2000 / 96; });
  root.add(lines([-12, 0, 14, 187, 0, 14], bold));

  // Low cabinets
  const top = box([0, 30, 0], [123, 32, 14], M.oak, [0, 20, 0]); tag(top, '2" white oak top', [-22, 1, 7], true);
  const end = box([0, 0, 0], [2, 30, 14], M.oak, [-20, 0, 0]); tag(end, '2" end panel', [0, -4, 7], true);
  box([2, 0, .5], [123, 4, 11], M.kick, [0, 0, 0]);
  box([2, 4, .25], [123, 4.75, 13], M.dim, [0, 0, 0]);
  box([2, 4, 0], [123, 30, .25], M.dim, [0, 0, 0]);
  for (let i = 1; i < 6; i++) { const x = 2 + 20.5 * i; box([x - .5, 4.75, .25], [x + .5, 30, 13], M.dim, [0, 0, 0]); }
  for (const i of [0, 1, 2, 5]) for (const y of [12.6, 21.4]) {
    box([2.8 + 20.5 * i, y, .5], [21.7 + 20.5 * i, y + .75, 12], M.dim, [0, 0, 26]);
  }
  box([64, 25, .25], [104, 28, 1], M.dim, [0, 0, 0]);

  // Doors, 7/8" thick. side: -1 hinged on the left, 1 on the right.
  function door(x0, x1, y0, y1, side) {
    const hinge = new THREE.Group(), w = x1 - x0, h = y1 - y0, c = [side < 0 ? x0 : x1, 0, 13.1];
    hinge.position.set(...c); root.add(hinge);
    const a = side < 0 ? 0 : -w;
    const mesh = box([a, y0, 0], [a + w, y1, .875], M.oak, undefined, { parent: hinge });
    const L = -w / 2, R = w / 2, B = -h / 2, T = h / 2, z = .5;
    mesh.add(lines(side < 0 ? [L, 0, z, R, T, z, L, 0, z, R, B, z] : [R, 0, z, L, T, z, R, 0, z, L, B, z], dash));
    parts.push({ m: hinge, c, off: [0, 0, 58] });
    const d = { mesh, hinge, side, open: 0, want: 0, own: null };
    doors.push(d); return d;
  }
  [-1, 1, -1, 1, -1, 1].forEach((s, i) => door(2.5 + 20.5 * i, 22 + 20.5 * i, 4.5, 29.5, s));
  tag(doors[2].mesh, '⅞" doors, finger pull', [0, 0, 1]);
  door(125.4, 148.6, 4.5, 34.25, -1);

  // Floating shelves and screen
  box([0, 78, 0], [48, 80, 14], M.oak, [0, 14, 10]);
  const fl = box([0, 60, 0], [48, 62, 14], M.oak, [0, 8, 10]); tag(fl, '2" floating shelves', [0, 9, 7]);
  box([52.4, 42.2, .5], [118.4, 80, 2.4], M.black, [0, 12, 0], { line: dash });
  const scr = add(new THREE.PlaneGeometry(65, 36.8), [85.4, 61.1, 2.5], M.screen, [0, 12, 0], { line: null, shadow: false });

  // Bar
  for (const [x, o] of [[123, -9], [173, 26]]) {
    const s = box([x, 0, 0], [x + 2, 94, 14], M.oak, [o, 0, 0]);
    box([x, 0, -11], [x + 2, 62, 0], M.oak, [o, 0, 0]);
    if (o > 0) tag(s, '2" white oak sides', [0, 12, 7], true);
  }
  const cap = box([123, 94, 0], [175, 96, 14], M.oak, [0, 18, 0]);
  box([125, 62, 0], [173, 94, .3], M.oak, [0, 0, 0], { grain: 1 });
  box([125, 61.4, -11], [173, 62, 0], M.oak, [0, 0, 0]);
  box([125, 38, -11], [173, 61.4, -10.5], M.oak, [0, 0, 0], { grain: 1 });
  box([125, 36, -11], [173, 38, -10.4], M.stone, [0, 0, 0]);
  for (const y of [61.5, 77.8]) { const g = box([125.1, y, .4], [172.9, y + .5, 14], M.glass, [0, 4, 34]); if (y > 70) tag(g, '½" glass shelves', [0, 5, 7]); }
  const st = [0, 5, 22]; // stone top, cut around the sink
  const front = box([125, 34.75, 7], [173, 36, 14], M.stone, st); tag(front, '1¼" stone top', [8, 0, 8]);
  box([125, 34.75, -10.9], [173, 36, -8], M.stone, st);
  box([125, 34.75, -8], [128, 36, 7], M.stone, st); box([147, 34.75, -8], [173, 36, 7], M.stone, st);
  const sk = [0, 5, 22];
  box([128, 27, -8], [147, 27.4, 7], M.sink, sk); box([127.6, 27, -8], [128, 34.7, 7], M.sink, sk); box([147, 27, -8], [147.4, 34.7, 7], M.sink, sk);
  box([128, 27, -8.4], [147, 34.7, -8], M.sink, sk); box([128, 27, 7], [147, 34.7, 7.4], M.sink, sk);
  const arc = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 8, 0], [0, 10.6, .7], [0, 12.6, 3], [0, 12.4, 5.6], [0, 10.6, 7], [0, 9.4, 7.2]].map(p => new THREE.Vector3(...p)));
  const tap = add(new THREE.TubeGeometry(arc, 48, .42, 14), [137, 36, -9.2], M.steel, sk, { line: null });
  const side = arc.getPoints(24); // round parts have no edges of their own, so the drawing shows the two sides of the pipe
  for (const x of [-.45, .45]) tap.add(lines(side.slice(1).flatMap((p, i) => [x, side[i].y, side[i].z, x, p.y, p.z]), thin));
  add(new THREE.CylinderGeometry(.85, .95, 3, 24), [137, 37.5, -9.2], M.steel, sk, { line: null });
  add(new THREE.CylinderGeometry(.22, .22, 2.6, 12).rotateZ(Math.PI / 2), [138.8, 38, -9.2], M.steel, sk, { line: null });
  box([125, 0, -10.5], [173, 4, 11], M.kick); box([125, 4, -10.9], [149, 4.75, 13], M.dim); box([148.6, 4, -10.9], [149.4, 34.7, 13.1], M.dim);

  // Wine cooler: 24 inches, glass front
  const wc = [0, 0, 40];
  box([149.6, 4.4, -10], [172.8, 5.2, 12.8], M.black, wc); box([149.6, 33.6, -10], [172.8, 34.4, 12.8], M.black, wc);
  box([149.6, 5.2, -10], [150.2, 33.6, 12.8], M.black, wc); box([172.2, 5.2, -10], [172.8, 33.6, 12.8], M.black, wc); box([150.2, 5.2, -10], [172.2, 33.6, -9.6], M.black, wc);
  for (const [a, b] of [[[149.6, 4.4], [172.8, 6.2]], [[149.6, 32.6], [172.8, 34.4]], [[149.6, 6.2], [151.4, 32.6]], [[171, 6.2], [172.8, 32.6]]]) box([...a, 12.9], [...b, 14], M.steel, wc);
  const cooler = box([151.4, 6.2, 13.2], [171, 32.6, 13.6], M.smoke, wc); tag(cooler, '24" wine cooler', [0, -17, 1]);
  for (let r = 0; r < 4; r++) {
    box([150.4, 7.2 + r * 6.2, -8], [172, 7.6 + r * 6.2, 11.6], M.steel, wc, { line: null });
    for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(1.45, 1.45, .1 + 13, 18).rotateX(Math.PI / 2), [152.8 + i * 3.35, 9.1 + r * 6.2, 3.5], M.bottle, wc, { line: null, shadow: false });
  }

  // Light strips hidden behind the front edge of the bar, and under the floating shelves
  for (const [a, b] of [[[125, 38, 12.2], [125.25, 94, 12.8]], [[172.75, 38, 12.2], [173, 94, 12.8]], [[125, 93.75, 12.2], [173, 94, 12.8]], [[2, 59.8, 2], [46, 60, 2.6]], [[2, 77.8, 2], [46, 78, 2.6]]]) box(a, b, M.led, undefined, { line: null, shadow: false });
  const lamps = [[149, 87, 12, 520, 70], [149, 71, 12, 440, 70], [130, 52, 9, 420, 60], [168, 52, 9, 420, 60], [8, 53, 11, 300, 70], [24, 53, 11, 300, 70], [40, 53, 11, 300, 70], [12, 71, 11, 170, 45], [36, 71, 11, 170, 45], [161, 30, 9, 160, 30]]
    .map(([x, y, z, power, far]) => { const l = new THREE.PointLight('#ffdcae', 0, far, 1.7); l.position.set(x, y, z); l.userData.power = power; root.add(l); return l; });

  // Soft contact shadows where the unit meets the floor and the wall
  const shade = (w, h, c, rot) => {
    const g = new THREE.PlaneGeometry(w, h); if (rot) g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, real(new THREE.MeshBasicMaterial({ color: '#000', transparent: true, depthWrite: false, alphaMap: fade(), opacity: .6 })));
    m.position.set(...c); m.renderOrder = 1; root.add(m);
  };
  shade(215, 46, [87.5, .06, 13], true); shade(163, 26, [62, 34, .06], false);

  // Dimensions, exactly as on the sheet
  const dims = new THREE.Group(), seg = [], words = [];
  const T = (x, y, a, b, text) => { // text between two points, horizontal or vertical
    words.push([text, x, y, a]);
  };
  const hor = (y, xs, names, from) => { xs.forEach((x, i) => { seg.push(x, from, 14, x, y + Math.sign(y - from) * 1.5, 14, x - .9, y - .9, 14, x + .9, y + .9, 14); if (i) { seg.push(xs[i - 1], y, 14, x, y, 14); T((x + xs[i - 1]) / 2, y + 1.9, 0, 0, names[i - 1]); } }); };
  const ver = (x, ys, names, from) => { ys.forEach((y, i) => { seg.push(from, y, 14, x + Math.sign(x - from) * 1.5, y, 14, x - .9, y - .9, 14, x + .9, y + .9, 14); if (i) { seg.push(x, ys[i - 1], 14, x, y, 14); T(x - 1.9, (y + ys[i - 1]) / 2, Math.PI / 2, 0, names[i - 1]); } }); };
  hor(110, [0, 48, 123, 175], ['48"', '75"', '52"'], 99);
  hor(-9, [2, 22.5, 43, 63.5, 84, 104.5, 125, 149, 173], ['20½"', '20½"', '20½"', '20½"', '20½"', '20½"', '24"', '24"'], -3);
  hor(-16, [0, 175], ['175"'], -10);
  ver(-10, [0, 32, 62, 80], ['32"', '30"', '18"'], -2); ver(-17, [0, 80], ['80"'], -11);
  ver(185, [0, 36, 61.5, 94], ['36"', '25½"', '32½"'], 177); ver(192, [0, 96], ['8\'-0"'], 186);
  dims.add(lines(seg, note));
  const txt = words.map(w => word(...w)); txt.push(word('TV 76"', 85.4, 61, 0, 3.6)); dims.add(...txt); root.add(dims);
  function word(text, x, y, rot, h = 3.1) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), f = '500 88px "Instrument Sans",Arial,sans-serif';
    g.font = f; c.width = Math.ceil(g.measureText(text).width) + 16; c.height = 112; g.font = f; g.fillStyle = '#16211d'; g.textBaseline = 'middle'; g.fillText(text, 8, 58);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(h * 1.27 * c.width / c.height, h * 1.27), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false }));
    m.position.set(x, y, 14); m.rotation.z = rot; m.renderOrder = 10; m.userData.x = x + y * .35; return m;
  }

  let noteOn = 1, ex = 0, story = 0;
  return {
    root, tags, doors,
    notes(o) { noteOn = o; dims.visible = o > .003; note.opacity = o; txt.forEach(m => m.material.opacity = o * Math.min(1, Math.max(0, (U.uDraw.value - m.userData.x) / 8))); },
    pose(e, open) {
      ex = e;
      if (open !== story) { if (open === 0 || open === 1) doors.forEach(d => d.own = null); story = open; }
      for (const p of parts) p.m.position.set(p.c[0] + p.off[0] * e, p.c[1] + p.off[1] * e, p.c[2] + p.off[2] * e);
      doors.forEach((d, i) => { const k = Math.min(1, Math.max(0, open * 1.8 - i * .13)); d.want = d.own ?? ([0, 2, 3, 5].includes(i) ? k * k * (3 - 2 * k) : 0); });
    },
    tick(dt) { for (const d of doors) { d.open += (d.want - d.open) * Math.min(1, dt * 7); if (Math.abs(d.want - d.open) < .002) d.open = d.want; d.hinge.rotation.y = d.side * d.open * 1.75; } },
    toggle(mesh) { const d = doors.find(d => d.mesh === mesh); d.own = d.want > .5 ? 0 : 1; },
    lights(o) { lamps.forEach(l => l.intensity = l.userData.power * o); M.led.emissiveIntensity = 3 * o; },
    stamp: () => ex.toFixed(4) + doors.map(d => d.open.toFixed(3)).join(),
  };
}

// Materials, painted in code so nothing is borrowed.
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y, px, py) { // repeats every px, py
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), h = (a, b) => hash(((a % px) + px) % px, ((b % py) + py) % py);
  return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
}
function paint(w, h, fn, anisotropy) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), d = g.createImageData(w, h);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const p = fn(x / w, y / h); d.data[i] = p[0]; d.data[i + 1] = p[1]; d.data[i + 2] = p[2]; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anisotropy; return t;
}
function fade() { // black that dissolves towards the edges
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), d = g.createImageData(128, 128);
  for (let y = 0, i = 0; y < 128; y++) for (let x = 0; x < 128; x++, i += 4) { const a = Math.min(1, (1 - Math.abs(x / 63.5 - 1)) * 7), b = 1 - Math.abs(y / 63.5 - 1), k = 255 * a * a * (3 - 2 * a) * b * b; d.data[i] = d.data[i + 1] = d.data[i + 2] = k; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); return new THREE.CanvasTexture(c);
}
const oak = a => paint(512, 1024, (u, v) => {
  const bend = noise(u * 3, v * 2, 3, 2) * 1.5 + noise(u * 7, v * 5, 7, 5) * .35;
  const ring = .5 + .5 * Math.sin((bend * 3.2 + Math.cos(u * Math.PI * 2) * 2.6) * 6.283);
  const fibre = noise(u * 190, v * 9, 190, 9), pore = noise(u * 256, v * 34, 256, 34), tone = noise(u * 2, v * 1, 2, 1);
  const k = .9 - Math.pow(ring, 3) * .055 + (fibre - .5) * .12 - (pore > .86 ? .07 : 0) + (tone - .5) * .08;
  return [222 * k, 197 * k, 160 * k];
}, a);
const stone = a => paint(512, 512, (u, v) => {
  const w = noise(u * 4, v * 4, 4, 4) * 2 + noise(u * 9, v * 9, 9, 9), vein = Math.pow(1 - Math.abs(Math.sin((u + v + w * .33) * 6.283)), 14);
  const k = 232 - vein * 62 + (noise(u * 90, v * 90, 90, 90) - .5) * 14;
  return [k, k * .985, k * .955];
}, a);
function planks(map, a) { // floor boards, 8 inches wide
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
  for (let i = 0; i < 12; i++) {
    const y = i * 1024 / 12, h = 1024 / 12;
    g.save(); g.beginPath(); g.rect(0, y, 1024, h); g.clip(); g.translate(hash(i, 1) * -900, y + h); g.rotate(-Math.PI / 2); g.drawImage(map.image, hash(i, 5) * 300, 0, 200, 1024, 0, 0, h, 1024); g.drawImage(map.image, hash(i, 5) * 300, 0, 200, 1024, 0, 1024, h, 1024); g.restore();
    g.fillStyle = `rgba(40,25,10,${hash(i, 9) * .22})`; g.fillRect(0, y, 1024, h); g.fillStyle = 'rgba(20,12,6,.6)'; g.fillRect(0, y, 1024, 2);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = a; return t;
}
