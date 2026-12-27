import * as THREE from 'three';
import { PROJECTS, SHEET_DIR, TOUR } from './projects.js';

export const SHEETS = TOUR.map(id => PROJECTS.find(p => p.id === id));

// Beyond the screen: the drawings float as light lines, and the camera passes through them.
export function buildSpace(renderer, coarse) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, .1, 400), GAP = 34;
  scene.background = new THREE.Color('#10231d');
  const load = new THREE.TextureLoader();
  const sheets = SHEETS.map((s, i) => {
    const map = load.load(`${SHEET_DIR}${s.id}-h.webp`, t => renderer.initTexture(t));
    map.colorSpace = THREE.NoColorSpace; map.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, toneMapped: false,
      uniforms: { map: { value: map }, o: { value: 0 } },
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u;uniform sampler2D map;uniform float o;
        void main(){float a=clamp((1.-texture2D(map,u,-.6).r)*1.5,0.,1.);gl_FragColor=vec4(vec3(.93,.97,.94),a*o);
        #include <colorspace_fragment>
        }`,
    }));
    m.position.z = -(i + 1) * GAP; scene.add(m);
    return m;
  });
  // Drafting grid of points for a sense of speed
  const n = coarse ? 900 : 2200, p = new Float32Array(n * 3);
  let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { p[i * 3] = Math.round((r() - .5) * 60) * 1.5; p[i * 3 + 1] = Math.round((r() - .5) * 36) * 1.5; p[i * 3 + 2] = 20 - r() * (SHEETS.length + 2.5) * GAP; }
  const pts = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3)), new THREE.PointsMaterial({ color: '#7fae9b', size: .09, transparent: true, opacity: .75, toneMapped: false }));
  scene.add(pts); scene.fog = new THREE.Fog('#10231d', 20, 90);

  return {
    scene, camera,
    // k: 0 at the screen, 1 past the last sheet
    update(k, W, H, px) {
      const N = SHEETS.length, tall = W / H < .9, tv = Math.tan(21 * Math.PI / 180);
      camera.aspect = W / H;
      // The camera slows down in front of each sheet, then goes through it.
      const start = .236, q = Math.max(0, (k - start) / (1 - start)) * N, i = Math.floor(q), f = q - i;
      const ease = f < .62 ? f / .62 * .05 : .05 + .95 * ((f - .62) / .38) ** 1.7;
      const VIEW = 15, z = k < start ? VIEW * 1.35 + (-GAP + VIEW - VIEW * 1.35) * (1 - (1 - k / start) ** 2) : -(i + 1) * GAP + VIEW - ease * GAP;
      camera.position.set(px.x * .9, -px.y * .5, z);
      camera.rotation.set(0, 0, 0); camera.updateProjectionMatrix();
      const vh = 2 * VIEW * tv, vw = vh * W / H;
      sheets.forEach((m, j) => {
        const R = SHEETS[j].ratio, w = Math.min(tall ? vw * .86 : vw * .53, vh * (tall ? .52 : .72) * R), side = j % 2 ? -1 : 1;
        m.scale.set(w, w / R, 1);
        m.position.x = tall ? 0 : side * (vw - w) / 2 * .72; m.position.y = tall ? vh * .13 : -vh * .02;
        const d = z - m.position.z;
        const near = Math.min(1, Math.max(0, (d - 1) / 8)), far = 1 - Math.min(1, Math.max(0, (d - VIEW * 1.25) / (GAP * .8)));
        m.material.uniforms.o.value = near * (far * .92 + .05 * (d < GAP * 2 ? 1 : 0)); m.visible = d > .5 && d < GAP * 2.4;
        m.rotation.y = tall ? 0 : -side * .10 - px.x * .03;
      });
      if (k < start) for (const [j, m] of sheets.entries()) if (!j) m.material.uniforms.o.value = Math.max(m.material.uniforms.o.value, .35);
    },
  };
}
