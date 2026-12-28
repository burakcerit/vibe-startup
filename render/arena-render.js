// Headcount: Office Siege — v7 Three.js presentation layer.
// Pure view: reads simulation state (arena.js) and events, never mutates them.
// Photoreal Polyhaven CC0 office kit + GCD Stylized AAA PBR cast (shared Mixamo clips).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { clone as skeletonClone } from 'three/addons/utils/SkeletonUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ARENA, TUNING, ENEMIES, BOSSES, OFFICE_BY_ID } from '../content.js';

const TAU = Math.PI * 2;
const H = ARENA.hw, D = ARENA.hh;
const CHAR_SCALE = 0.62;
const CAST_DIR = './assets/v7/cast/';
const ENV_DIR = './assets/v7/env/';
// Polyhaven source models are not all authored at the same unit scale; these bring each prop to real-world metres.
const PROP_FIT = {
  steel_frame_shelves_01: 0.095, potted_plant_04: 3.0, classic_laptop: 0.62, cardboard_box_01: 1.45,
  wall_clock: 2.0, Television_01: 1.5, modern_wooden_cabinet: 1.0,
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (cur, target, lambda, dt) => lerp(cur, target, 1 - Math.exp(-lambda * dt));
const dist2 = (ax, az, bx, bz) => { const dx = ax - bx, dz = az - bz; return dx * dx + dz * dz; };

/* deterministic hash noise for particles / skyline */
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/* ------------------------------------------------------------------ */
/* Shared assets: cast models, clips, env textures and props           */
/* ------------------------------------------------------------------ */
async function createLibrary(onProgress) {
  const gltfLoader = new GLTFLoader();
  const hdrLoader = new HDRLoader();
  const texLoader = new THREE.TextureLoader();
  const cast = new Map(), propModels = new Map(), textures = new Map(), envMaps = new Map();
  let clips = null, envInfo = null;

  const loadClipSet = async () => {
    if (clips) return;
    const g = await gltfLoader.loadAsync(CAST_DIR + 'anims.glb');
    clips = g.animations || [];
  };
  const loadCast = async (fileKey) => {
    if (cast.has(fileKey)) return cast.get(fileKey);
    const p = gltfLoader.loadAsync(CAST_DIR + fileKey + '.glb');
    cast.set(fileKey, p);
    const g = await p;
    cast.set(fileKey, g);
    return g;
  };
  const loadEnvInfo = async () => {
    if (envInfo) return envInfo;
    const res = await fetch(ENV_DIR + 'manifest.json');
    envInfo = await res.json();
    return envInfo;
  };
  const loadTex = async (url, srgb) => {
    const key = url + (srgb ? '|s' : '|l');
    if (textures.has(key)) return textures.get(key);
    const p = texLoader.loadAsync(url);
    textures.set(key, p);
    const t = await p;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    textures.set(key, t);
    return t;
  };
  const loadProp = async (id) => {
    if (propModels.has(id)) return propModels.get(id);
    const info = envInfo.props[id];
    const p = gltfLoader.loadAsync(ENV_DIR + info.glb).then((g) => g.scene);
    propModels.set(id, p);
    return p;
  };
  const loadHdr = async (hdriKey, renderer) => {
    if (envMaps.has(hdriKey)) return envMaps.get(hdriKey);
    const url = ENV_DIR + envInfo.hdri[hdriKey];
    const hdr = await hdrLoader.loadAsync(url);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const tex = pmrem.fromEquirectangular(hdr).texture;
    hdr.dispose(); pmrem.dispose();
    envMaps.set(hdriKey, tex);
    return tex;
  };

  // Background warm-up: fetches and parses every cast model, prop and floor/wall texture once after the
  // first screen is up, so opening a later office does not download or decode anything mid-shift.
  let warmPromise = null;
  const warm = () => {
    if (warmPromise) return warmPromise;
    warmPromise = (async () => {
      const pause = (ms) => new Promise((r) => setTimeout(r, ms));
      const castKeys = ['suit', 'hire', 'founder-arjun', 'founder-cto', 'founder-intern', 'founder-closer', 'boss-manager', 'boss-auditor', 'boss-monolith', 'boss-outage', 'boss-model', 'boss-board'];
      for (const k of castKeys) {
        if (!cast.has(k)) { try { await loadCast(k); } catch { /* retried on demand by prepare */ } }
        await pause(30);
      }
      for (const id of Object.keys(envInfo.props || {})) {
        if (!propModels.has(id)) { try { await loadProp(id); } catch { /* missing props are skipped at build time */ } }
        await pause(15);
      }
      const seen = new Set();
      for (const t of Object.values(envInfo.textures || {})) {
        for (const k of ['diff', 'nor', 'rough', 'arm']) {
          if (!t[k]) continue;
          const url = ENV_DIR + t.dir + '/' + t[k];
          const key = url + (k === 'diff' ? '|s' : '|l');
          if (seen.has(key)) continue; seen.add(key);
          try { await loadTex(url, k === 'diff'); } catch { /* retried on demand by prepare */ }
        }
      }
    })();
    return warmPromise;
  };

  await loadClipSet();
  onProgress && onProgress(0.35, 'Cast rig loaded');
  await loadEnvInfo();
  return { loadClipSet, loadCast, loadEnvInfo, loadTex, loadProp, loadHdr, warm, clips: () => clips, info: () => envInfo };
}

/* ------------------------------------------------------------------ */
/* Fighter: skinned GCD character driven by the shared clip set        */
/* ------------------------------------------------------------------ */
class Fighter {
  constructor(gltf, clips, scale) {
    this.root = new THREE.Group();
    this.rig = skeletonClone(gltf.scene);
    this.rig.scale.setScalar(scale);
    this.rig.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false; if (o.material) o.material.envMapIntensity = 1.1; }
    });
    this.root.add(this.rig);
    this.mixer = new THREE.AnimationMixer(this.rig);
    this.actions = {};
    for (const c of clips) {
      const a = this.mixer.clipAction(c);
      a.enabled = true;
      this.actions[c.name] = a;
    }
    this.current = '';
    this.oneShot = false;
    this.oneShotT = 0;
    this.loopNext = 'idle';
    this.play('idle', false, 0);
  }
  play(name, once = false, fade = 0.16, ts = 1) {
    if (!this.actions[name]) return;
    if (this.current === name && !once) { this.actions[name].timeScale = ts; return; }
    const prev = this.actions[this.current];
    const next = this.actions[name];
    next.reset();
    next.timeScale = ts;
    next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity);
    next.clampWhenFinished = once;
    next.enabled = true;
    next.setEffectiveWeight(1);
    if (prev && fade > 0) { next.crossFadeFrom(prev, fade, false); next.play(); } else { if (prev) prev.stop(); next.play(); }
    this.current = name;
    this.oneShot = once;
    this.oneShotT = once ? (next.getClip().duration / Math.max(0.01, ts)) : 0;
  }
  /** Idle / locomotion loop, unless a one-shot is still playing. */
  base(name, ts = 1) {
    this.loopNext = name;
    if (this.oneShot) return;
    this.play(name, false, 0.2, ts);
  }
  update(dt) {
    this.mixer.update(dt);
    if (this.oneShot) {
      this.oneShotT -= dt;
      if (this.oneShotT <= 0) { this.oneShot = false; this.play(this.loopNext || 'idle', false, 0.22); }
    }
  }
}

/* ------------------------------------------------------------------ */
/* Main renderer factory                                               */
/* ------------------------------------------------------------------ */
function detectSoftwareGl() {
  try {
    const c = document.createElement('canvas');
    const g = c.getContext('webgl2') || c.getContext('webgl');
    if (!g) return false;
    const ext = g.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? String(g.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
    const lose = g.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
    return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
  } catch { return false; }
}

export async function createArenaRenderer(canvas, opts = {}) {
  // Software WebGL (SwiftShader, llvmpipe, CI/gate browsers): keep the same scene but drop MSAA,
  // shadows and bloom and render at a lower pixel ratio so the game stays real-time.
  const lowSpec = opts.lowSpec ?? detectSoftwareGl();
  const dprCap = lowSpec ? 0.5 : 2;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowSpec, powerPreference: 'high-performance', alpha: false, stencil: false });
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, dprCap));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = !lowSpec;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07080b);
  const camera = new THREE.PerspectiveCamera(50, 0.5, 0.15, 90);
  camera.position.set(0, 10.3, 8.94);
  camera.lookAt(0, 0.4, 2.04);

  const lib = await createLibrary(opts.onProgress);
  const clips = lib.clips();

  /* ------------- post-processing chain ------------- */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(540, 960), 0.34, 0.6, 0.86);
  if (!lowSpec) composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const GradeShader = {
    uniforms: {
      tDiffuse: { value: null }, uTime: { value: 0 }, uHurt: { value: 0 }, uOver: { value: 0 }, uBoss: { value: 0 },
      uWarm: { value: 0.5 }, uVignette: { value: 0.42 },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform float uTime, uHurt, uOver, uBoss, uWarm, uVignette; varying vec2 vUv;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        vec3 c = texture2D(tDiffuse, vUv).rgb;
        // split-tone: cool ink shadows, warm cream highlights
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        vec3 sh = vec3(-0.010, 0.002, 0.022) * (1.0 - smoothstep(0.0, 0.45, l));
        vec3 hi = vec3(0.022, 0.008, -0.030) * smoothstep(0.45, 1.0, l) * (0.6 + 0.8 * uWarm);
        c += sh + hi;
        c = mix(vec3(l), c, 1.04 + uOver * 0.10);
        c *= mix(vec3(0.985, 0.995, 1.02), vec3(1.035, 1.0, 0.955), uWarm);
        // vignette + top/bottom falloff
        vec2 q = vUv - 0.5;
        float v = smoothstep(0.86, 0.28, length(q * vec2(1.08, 1.2)));
        c *= mix(1.0 - uVignette, 1.0, v);
        // damage / overdrive / boss pulses
        c = mix(c, c * vec3(1.12, 0.52, 0.42) + vec3(0.10, 0.0, 0.0), clamp(uHurt, 0.0, 1.0) * 0.55);
        c = mix(c, c * vec3(1.10, 0.97, 0.88) + vec3(0.030, 0.012, 0.0), uOver * 0.7);
        c = mix(c, c * vec3(0.96, 0.92, 0.94) + vec3(0.028, 0.0, 0.0), uBoss * 0.5);
        float g = (h21(vUv * vec2(1280.0, 720.0) + fract(uTime) * 37.0) - 0.5) * 0.022;
        c += g;
        gl_FragColor = vec4(max(c, 0.0), 1.0);
      }`,
  };
  const gradePass = new ShaderPass(GradeShader);
  composer.addPass(gradePass);

  /* ------------- persistent pools ------------- */
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  // particles
  const PMAX = 420;
  const pGeo = new THREE.OctahedronGeometry(0.075, 0);
  const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
  const pMesh = new THREE.InstancedMesh(pGeo, pMat, PMAX);
  pMesh.frustumCulled = false; pMesh.count = 0; pMesh.renderOrder = 8;
  // instanceColor needs at least one setup call
  for (let i = 0; i < PMAX; i++) pMesh.setColorAt(i, tmpColor.setRGB(1, 1, 1));
  scene.add(pMesh);
  const particles = [];

  function burst(x, y, z, n, color, o = {}) {
    const speed = o.speed ?? 3.2, up = o.up ?? 2.2, life = o.life ?? 0.55, size = o.size ?? 1, grav = o.grav ?? 6.5, spread = o.spread ?? 0.25;
    tmpColor.set(color);
    for (let i = 0; i < n && particles.length < PMAX; i++) {
      const a = Math.random() * TAU, el = Math.random() * 0.9 + 0.1, sp = speed * (0.35 + Math.random() * 0.75);
      particles.push({
        x: x + (Math.random() - 0.5) * spread, y: y + Math.random() * 0.25, z: z + (Math.random() - 0.5) * spread,
        vx: Math.cos(a) * Math.cos(el) * sp, vy: Math.sin(el) * up * (0.5 + Math.random() * 0.8), vz: Math.sin(a) * Math.cos(el) * sp,
        life: life * (0.6 + Math.random() * 0.7), max: life, size: size * (0.55 + Math.random() * 0.8), grav,
        r: tmpColor.r, g: tmpColor.g, b: tmpColor.b, spin: (Math.random() - 0.5) * 9,
      });
    }
  }
  function updateParticles(dt) {
    let n = 0;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles[i] = particles[particles.length - 1]; particles.pop(); continue; }
      p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < 0.04) { p.y = 0.04; p.vy = Math.abs(p.vy) * 0.32; p.vx *= 0.7; p.vz *= 0.7; }
    }
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i], k = clamp(p.life / p.max, 0, 1);
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.life * p.spin, p.life * p.spin * 0.7, 0);
      dummy.scale.setScalar(p.size * (0.25 + 0.75 * k));
      dummy.updateMatrix();
      pMesh.setMatrixAt(n, dummy.matrix);
      tmpColor.setRGB(p.r * (0.6 + k), p.g * (0.6 + k), p.b * (0.6 + k));
      pMesh.setColorAt(n, tmpColor);
      n++;
    }
    pMesh.count = n;
    pMesh.instanceMatrix.needsUpdate = true;
    if (pMesh.instanceColor) pMesh.instanceColor.needsUpdate = true;
  }

  // shared additive glow material factory
  const glowMat = (color, opacity = 0.75) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });

  /* ------------- city canvas for windows ------------- */
  const cityCache = new Map();
  function cityTexture(theme) {
    if (cityCache.has(theme)) return cityCache.get(theme);
    const palettes = {
      garage: ['#0d0b12', '#3a1e18', '#ffb066', '#ff7a3d', '#ffe0b0'],
      openoffice: ['#0a0e1a', '#2a1d2a', '#ffc27a', '#ff8a4d', '#bfe0ff'],
      server: ['#060b16', '#111d33', '#63a7ff', '#ff9a4a', '#bfe0ff'],
      cloud: ['#08101f', '#1d2942', '#a8d4ff', '#ffd2a0', '#ffffff'],
      ailab: ['#0d0a18', '#2a1440', '#ff7ab8', '#8ad8ff', '#ffe0b0'],
      boardroom: ['#0b0a0c', '#2c1c12', '#ffbe78', '#ff8f4a', '#ffe7c2'],
    };
    const [top, bottom, c1, c2, c3] = palettes[theme] || palettes.openoffice;
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
    const g = cv.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 256); grad.addColorStop(0, top); grad.addColorStop(0.72, bottom); grad.addColorStop(1, '#090807');
    g.fillStyle = grad; g.fillRect(0, 0, 512, 256);
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    // distant skyline
    for (let layer = 0; layer < 2; layer++) {
      let x = -10;
      while (x < 522) {
        const w = 18 + rnd() * 42, h = (layer === 0 ? 70 : 100) + rnd() * (layer === 0 ? 70 : 95);
        g.fillStyle = layer === 0 ? 'rgba(8,10,18,0.85)' : 'rgba(5,6,11,0.96)';
        g.fillRect(x, 256 - h, w, h);
        // lit windows
        const cols = Math.max(1, Math.floor(w / 7)), rows = Math.max(1, Math.floor(h / 8));
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          if (rnd() < (layer === 0 ? 0.26 : 0.42)) {
            const p = rnd();
            g.globalAlpha = 0.35 + rnd() * 0.6;
            g.fillStyle = p < 0.55 ? c1 : (p < 0.85 ? c2 : c3);
            g.fillRect(x + 2 + c * 7, 256 - h + 4 + r * 8, 3, 3.6);
          }
        }
        x += w + 2 + rnd() * 8;
      }
    }
    // near bokeh and street glow
    g.globalAlpha = 1;
    for (let i = 0; i < 26; i++) {
      const x = rnd() * 512, y = 150 + rnd() * 100, rad = 3 + rnd() * 9;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad * 2.4);
      const col = rnd() < 0.6 ? c1 : c2;
      gr.addColorStop(0, col); gr.addColorStop(0.35, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = 0.35 + rnd() * 0.5; g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad * 2.4, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    cityCache.set(theme, tex);
    return tex;
  }

  /* ------------- telegraph textures ------------- */
  function canvasTex(w, h, draw) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    draw(cv.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const texCircle = canvasTex(256, 256, (g) => {
    const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,90,50,0.16)'); gr.addColorStop(0.68, 'rgba(255,90,50,0.30)'); gr.addColorStop(0.86, 'rgba(255,140,90,0.85)'); gr.addColorStop(0.95, 'rgba(255,220,190,0.95)'); gr.addColorStop(1, 'rgba(255,90,50,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 127, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,215,185,0.55)'; g.lineWidth = 3; g.beginPath(); g.arc(128, 128, 84, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(255,215,185,0.3)'; g.lineWidth = 2; g.beginPath(); g.arc(128, 128, 44, 0, TAU); g.stroke();
  });
  const texLane = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = 'rgba(255,80,45,0.22)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,190,150,0.9)'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10);
    g.strokeStyle = 'rgba(255,220,190,0.45)'; g.lineWidth = 5;
    for (let x = 20; x < w; x += 46) { g.beginPath(); g.moveTo(x, 18); g.lineTo(x + 24, h / 2); g.lineTo(x, h - 18); g.stroke(); }
  });
  const radTex = canvasTex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.38)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  });
  const texPing = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = 'rgba(90,200,255,0.20)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(150,225,255,0.92)'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10);
    g.strokeStyle = 'rgba(190,240,255,0.5)'; g.lineWidth = 4;
    for (let x = 14; x < w; x += 38) { g.beginPath(); g.moveTo(x, h / 2); g.lineTo(x + 16, h / 2); g.stroke(); }
  });

  /* ------------- per-office scene root ------------- */
  let officeRoot = null, officeDisposables = [], currentOfficeId = null, currentOffice = null, officeTempTex = [];
  let keyLight = null, bossLight = null, playerLight = null;

  async function buildOffice(office, hdriKey) {
    if (officeRoot) { scene.remove(officeRoot); for (const d of officeDisposables) { try { d.dispose && d.dispose(); } catch {} } officeDisposables = []; }
    for (const t of officeTempTex) { try { t.dispose(); } catch {} }
    officeTempTex = [];
    officeRoot = new THREE.Group(); scene.add(officeRoot);
    currentOfficeId = office.id; currentOffice = office;
    const info = lib.info();
    const texKeys = info.textures[office.floor] ? office.floor : 'concrete_floor';
    const wallKeys = info.textures[office.wall] ? office.wall : 'plastered_wall';
    const F = info.textures[texKeys], W = info.textures[wallKeys], C = info.textures.ceiling_interior || W;
    const loadSet = async (dir, files, srgbFor) => {
      const out = {};
      for (const k of ['diff', 'nor', 'rough', 'arm']) {
        if (!files[k]) continue;
        out[k] = await lib.loadTex(ENV_DIR + files.dir + '/' + files[k], k === 'diff');
      }
      return out;
    };
    const [floorTex, wallTex, ceilTex] = await Promise.all([loadSet(F.dir, F), loadSet(W.dir, W), loadSet(C.dir, C)]);
    const rep = (t, rx, ry) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(rx, ry); c.wrapS = c.wrapT = THREE.RepeatWrapping; officeTempTex.push(c); return c; };
    const mkMat = (set, rx, ry, o = {}) => {
      // Software GL uploads every cloned texture and builds mipmaps on the CPU: keep only the colour map there.
      const m = new THREE.MeshStandardMaterial({
        map: rep(set.diff, rx, ry),
        ...(lowSpec ? {} : { normalMap: rep(set.nor, rx, ry), roughnessMap: set.rough && rep(set.rough, rx, ry), metalnessMap: set.arm && rep(set.arm, rx, ry) }),
        roughness: lowSpec ? 0.92 : (o.roughness ?? 1), metalness: lowSpec ? 0.04 : (o.metalness ?? 1), color: o.color ?? 0xffffff, envMapIntensity: o.env ?? 0.85,
      });
      officeDisposables.push(m);
      return m;
    };
    const add = (mesh, cast = false, recv = false) => { mesh.castShadow = cast; mesh.receiveShadow = recv; officeRoot.add(mesh); return mesh; };
    const box = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d); officeDisposables.push(g); return g; };

    // ---- floor ----
    const floorMat = mkMat(floorTex, H * 2 / 2.6, D * 2 / 2.6, { roughness: 1, metalness: 0.85, env: 0.62, color: 0x9a9793 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(H * 2, D * 2), floorMat);
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; officeRoot.add(floor); officeDisposables.push(floor.geometry);
    // floor border inlay
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x17151a, roughness: 0.36, metalness: 0.75, envMapIntensity: 1.1 }); officeDisposables.push(trimMat);
    for (const [w, d, x, z] of [[H * 2, 0.22, 0, -D + 0.11], [H * 2, 0.22, 0, D - 0.11], [0.22, D * 2, -H + 0.11, 0], [0.22, D * 2, H - 0.11, 0]]) add(new THREE.Mesh(box(w, 0.06, d), trimMat)).position.set(x, 0.03, z);

    // ---- walls ----
    const WH = 3.7, WT = 0.3, WALL_TILE = 3.0;
    const wallMatLong = mkMat(wallTex, (D * 2) / WALL_TILE, WH / WALL_TILE, { env: 0.5, roughness: 1, metalness: 0.8 });
    const wallMatBack = mkMat(wallTex, (H * 2) / WALL_TILE, 1.1 / WALL_TILE, { env: 0.5, roughness: 1, metalness: 0.8 });
    const wallMatHead = mkMat(wallTex, (H * 2) / WALL_TILE, 0.85 / WALL_TILE, { env: 0.5, roughness: 1, metalness: 0.8 });
    const wallMatSide = mkMat(wallTex, 1.0 / WALL_TILE, 2.9 / WALL_TILE, { env: 0.5, roughness: 1, metalness: 0.8 });
    // east / west
    for (const s of [-1, 1]) {
      const m = add(new THREE.Mesh(new THREE.BoxGeometry(WT, WH, D * 2 + WT * 2), wallMatLong), true, false);
      m.position.set(s * (H + WT / 2), WH / 2, 0);
    }
    // north wall: lower + header + piers around a window band
    const winL = -3.75, winR = 3.75, winB = 1.0, winT = 2.85;
    let m;
    m = add(new THREE.Mesh(new THREE.BoxGeometry(H * 2 + WT * 2, winB, WT), wallMatBack)); m.position.set(0, winB / 2, -D - WT / 2);
    m = add(new THREE.Mesh(new THREE.BoxGeometry(H * 2 + WT * 2, WH - winT, WT), wallMatHead)); m.position.set(0, winT + (WH - winT) / 2, -D - WT / 2);
    for (const s of [-1, 1]) {
      const pw = (H + WT) - Math.abs(winL) - (H + WT) * 0; const maxEdge = H + WT; // outer edge
      const w0 = s < 0 ? winL : winR, w1 = maxEdge;
      const pierW = Math.abs(w1 - w0);
      const pier = add(new THREE.Mesh(new THREE.BoxGeometry(pierW, winT - winB, WT), wallMatSide));
      pier.position.set((w0 + w1) / 2, (winT + winB) / 2, -D - WT / 2);
    }
    // window frame + mullions
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x14161b, roughness: 0.34, metalness: 0.85, envMapIntensity: 1.2 }); officeDisposables.push(frameMat);
    const fr = (w, h, d, x, y, z) => { const o = add(new THREE.Mesh(box(w, h, d), frameMat)); o.position.set(x, y, z); return o; };
    fr(winR - winL + 0.3, 0.12, 0.42, 0, winT + 0.05, -D - 0.06); fr(winR - winL + 0.3, 0.14, 0.42, 0, winB - 0.05, -D - 0.06);
    fr(0.12, winT - winB + 0.2, 0.42, winL, (winT + winB) / 2, -D - 0.06); fr(0.12, winT - winB + 0.2, 0.42, winR, (winT + winB) / 2, -D - 0.06);
    for (let i = 1; i < 5; i++) fr(0.07, winT - winB, 0.36, winL + (winR - winL) * (i / 5), (winT + winB) / 2, -D - 0.08);
    fr(winR - winL, 0.055, 0.3, 0, (winT + winB) / 2 + 0.22, -D - 0.08);
    // skyline behind the glass
    const city = new THREE.Mesh(new THREE.PlaneGeometry(winR - winL + 4.0, 3.1), new THREE.MeshBasicMaterial({ map: cityTexture(office.theme), toneMapped: true, fog: false }));
    officeDisposables.push(city.geometry, city.material);
    city.position.set(0, 1.95, -D - 0.95); officeRoot.add(city);
    // soft glass sheen
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(winR - winL, winT - winB), new THREE.MeshBasicMaterial({ color: 0x9fc2ff, transparent: true, opacity: 0.045, depthWrite: false }));
    officeDisposables.push(glass.geometry, glass.material); glass.position.set(0, (winT + winB) / 2, -D - 0.04); officeRoot.add(glass);
    // sill
    const sillMat = new THREE.MeshStandardMaterial({ color: 0x23201d, roughness: 0.5, metalness: 0.3 }); officeDisposables.push(sillMat);
    m = add(new THREE.Mesh(box(winR - winL + 0.4, 0.07, 0.5), sillMat), true, true); m.position.set(0, winB, -D + 0.02);
    // skirting boards
    const skirt = new THREE.MeshStandardMaterial({ color: 0x100f10, roughness: 0.42, metalness: 0.35 }); officeDisposables.push(skirt);
    for (const s of [-1, 1]) { const b = add(new THREE.Mesh(box(0.08, 0.18, D * 2), skirt), false, true); b.position.set(s * (H - 0.04), 0.09, 0); }
    const bn = add(new THREE.Mesh(box(H * 2, 0.18, 0.08), skirt), false, true); bn.position.set(0, 0.09, -D + 0.04);
    // side wall trim lines (panel moulding for depth)
    const panel = new THREE.MeshStandardMaterial({ color: 0x1b1815, roughness: 0.5, metalness: 0.4 }); officeDisposables.push(panel);
    for (const s of [-1, 1]) for (const z of [-4.6, -1.6, 1.6, 4.6]) { const p = add(new THREE.Mesh(box(0.06, WH - 0.2, 0.1), panel), true); p.position.set(s * (H - 0.03), WH / 2, z); }

    // ---- cornice above the window wall (the arena stays open to the sky so the chase camera sees the whole floor) ----
    const beamMat = new THREE.MeshStandardMaterial({ color: 0x121114, roughness: 0.42, metalness: 0.7, envMapIntensity: 0.9 }); officeDisposables.push(beamMat);
    for (const z of [-D - 0.05, -D + 0.5]) { const bm = add(new THREE.Mesh(box(H * 2 + 0.34, 0.2, 0.24), beamMat), true); bm.position.set(0, WH - 0.02, z); }

    // ---- obstacle floor discs (help read collision circles) ----
    for (const ob of office.obstacles) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(ob.r + 0.02, ob.r + 0.1, 48), new THREE.MeshBasicMaterial({ color: 0xff6a3d, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false }));
      officeDisposables.push(ring.geometry, ring.material);
      ring.rotation.x = -Math.PI / 2; ring.position.set(ob.x, 0.012, ob.z); officeRoot.add(ring);
    }

    // ---- hanging practical lights (emissive tubes) + vents ----
    const tubeGeo = new THREE.BoxGeometry(1.5, 0.05, 0.16); officeDisposables.push(tubeGeo);
    for (const L of office.lights || []) {
      const c = new THREE.Color(L.c || 0xffb069);
      const mat = new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); officeDisposables.push(mat);
      const tube = new THREE.Mesh(tubeGeo, mat);
      const ty = Math.min(3.25, Math.max(2.1, L.y + 0.9));
      tube.position.set(L.x, ty, L.z); officeRoot.add(tube);
      // suspension wires
      const wireMat = new THREE.MeshBasicMaterial({ color: 0x0c0c0e }); officeDisposables.push(wireMat);
      const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.015, WH - ty, 0.015), wireMat); officeDisposables.push(w1.geometry);
      w1.position.set(L.x - 0.6, ty + (WH - ty) / 2, L.z); officeRoot.add(w1);
      const w2 = w1.clone(); w2.position.x = L.x + 0.6; officeRoot.add(w2);
      // warm pool decal on the floor
      const pool = new THREE.Mesh(new THREE.CircleGeometry(2.1, 36), new THREE.MeshBasicMaterial({ map: radTex, color: c, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); officeDisposables.push(pool.geometry, pool.material);
      pool.rotation.x = -Math.PI / 2; pool.position.set(L.x, 0.014, L.z); officeRoot.add(pool);
    }
    for (const v of office.vents || []) {
      const grate = new THREE.Group();
      const gm = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.5, metalness: 0.8 }); officeDisposables.push(gm);
      const gg = new THREE.CylinderGeometry(0.72, 0.72, 0.035, 28); officeDisposables.push(gg);
      const base = new THREE.Mesh(gg, gm); base.position.y = 0.02; base.receiveShadow = true; grate.add(base);
      for (let i = -2; i <= 2; i++) { const slat = new THREE.Mesh(new THREE.BoxGeometry(1.05 - Math.abs(i) * 0.14, 0.02, 0.075), new THREE.MeshBasicMaterial({ color: 0xff7a3d, transparent: true, opacity: 0.75, toneMapped: false })); officeDisposables.push(slat.geometry, slat.material); slat.position.set(0, 0.045, i * 0.2); grate.add(slat); }
      grate.position.set(v.x, 0, v.z); officeRoot.add(grate);
    }

    // ---- props (Polyhaven CC0) ----
    const propDefs = office.props || [];
    const propTargets = propDefs.map((def) => {
      const p = new THREE.Group(); p.position.set(def.x, def.y || 0, def.z); p.rotation.y = def.yaw || 0; p.scale.setScalar((def.s || 1) * (PROP_FIT[def.id] || 1)); p.userData.propId = def.id;
      officeRoot.add(p); return p;
    });
    const unique = [...new Set(propDefs.map((d) => d.id))];
    await Promise.all(unique.map((id) => lib.loadProp(id).catch(() => null)));
    for (let i = 0; i < propDefs.length; i++) {
      const src = await lib.loadProp(propDefs[i].id).catch(() => null);
      if (!src) continue;
      const obj = src.clone(true);
      const tall = (propDefs[i].y || 0) > 1.8;
      obj.traverse((o) => { if (o.isMesh) { o.castShadow = !tall; o.receiveShadow = true; o.frustumCulled = false; if (o.material) { o.material.envMapIntensity = 0.85; } } });
      propTargets[i].add(obj);
    }

    // ---- lighting: moody night office, warm practical pools + cool moon rim from the window wall ----
    if (lowSpec) {
      // Software GL: skip the HDR PMREM (seconds to build, slow to sample); flat ambient fills the gap.
      scene.environment = null;
    } else {
      const hdrTex = await lib.loadHdr(office.hdri && info.hdri[office.hdri] ? office.hdri : 'office_night', renderer);
      scene.environment = hdrTex;
      scene.environmentIntensity = 0.38;
    }
    scene.background = new THREE.Color(0x06070a);
    for (const L of [keyLight, bossLight, playerLight].concat(officeRoot.userData.lights || [])) if (L) { scene.remove(L); if (L.target) scene.remove(L.target); }
    const owned = [];
    const hemi = new THREE.HemisphereLight(0x5d76ab, 0x1c140e, lowSpec ? 0.78 : 0.2); scene.add(hemi); owned.push(hemi);
    // cool moon key from the window side: long soft shadows fall toward the camera
    keyLight = new THREE.DirectionalLight(0xbfd0f4, 1.0);
    keyLight.position.set(2.4, 12.5, -8.5); keyLight.target.position.set(0.2, 0, 0.6);
    keyLight.castShadow = !lowSpec; keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -7.6; keyLight.shadow.camera.right = 7.6; keyLight.shadow.camera.top = 9.8; keyLight.shadow.camera.bottom = -9.8;
    keyLight.shadow.camera.near = 1; keyLight.shadow.camera.far = 32; keyLight.shadow.bias = -0.0006; keyLight.shadow.normalBias = 0.035;
    scene.add(keyLight, keyLight.target); owned.push(keyLight, keyLight.target);
    // warm room key from above/south-west so faces and tabletops stay readable
    const warmKey = new THREE.DirectionalLight(0xffd3a6, 0.48); warmKey.position.set(-4.8, 9.5, 5.2); warmKey.target.position.set(0.3, 0, -0.4);
    scene.add(warmKey, warmKey.target); owned.push(warmKey, warmKey.target);
    // themed rim glow behind the arena (neon bounce for the later offices)
    const rim = new THREE.DirectionalLight(themeRim(office.theme), 0.7); rim.position.set(-1.2, 6.5, -12); rim.target.position.set(0, 0.6, 0);
    scene.add(rim, rim.target); owned.push(rim, rim.target);
    // faint bounce from the south so backs are not black
    const fill = new THREE.DirectionalLight(0xffb98a, 0.16); fill.position.set(1.5, 4, 9); scene.add(fill); owned.push(fill);
    for (const L of office.lights || []) {
      const pl = new THREE.PointLight(L.c || 0xffb069, Math.min(5.5, (L.i || 4) * 1.1), 9.5, 2);
      pl.position.set(L.x, Math.max(2.05, (L.y || 1.6) + 0.5), L.z); scene.add(pl); owned.push(pl);
    }
    bossLight = new THREE.PointLight(0xff4628, 0, 13, 2); bossLight.position.set(0, 2.4, -4.2); scene.add(bossLight);
    playerLight = new THREE.PointLight(0xff7a45, 0, 7, 2); playerLight.position.set(0, 1.4, 0); scene.add(playerLight);
    owned.push(bossLight, playerLight);
    officeRoot.userData.lights = owned;
    bloom.strength = 0.34;
  }
  function themeRim(theme) {
    return { garage: 0xff9a55, openoffice: 0x9fbcff, server: 0x4f8dff, cloud: 0x8fd0ff, ailab: 0xff5fb4, boardroom: 0xffc27a }[theme] || 0x9fbcff;
  }

  /* ------------- fighter pools ------------- */
  let founderFighter = null, founderModelKey = null;
  const hires = [];
  const suits = [];
  let bossFighter = null, bossModelKey = null;
  const lobby = new THREE.Group(); lobby.visible = false; scene.add(lobby);
  let lobbyF = [];

  function setFounderModel(configFounder) {
    const key = MODEL_FILE[configFounder] || MODEL_FILE.founder;
    if (founderFighter && founderModelKey === key) return;
    if (founderFighter) { scene.remove(founderFighter.root); }
    const g = castCache.get(key);
    founderFighter = g ? new Fighter(g, clips, CHAR_SCALE) : null;
    founderModelKey = key;
    if (founderFighter) {
      scene.add(founderFighter.root);
      // founder marker ring
      founderRing = additiveRing(founderFighter.root, 0.5, 0.045, 0xff6a3d, 0.65, 0.02);
    }
  }
  function additiveRing(parent, radius, tube, color, opacity, y) {
    const g = new THREE.RingGeometry(radius, radius + tube, 44);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = y; parent.add(m); return m;
  }
  let founderRing = null, overRing = null;

  // cast cache keyed by file key ("founder-arjun", "hire", ...)
  const castCache = new Map();
  // MODEL_FILE values are file keys
  const MODEL_FILE = { founder: 'founder-arjun', cto: 'founder-cto', intern: 'founder-intern', closer: 'founder-closer', hire: 'hire', suit: 'suit' };

  function setupPools(maxHires, maxSuits) {
    // hires
    const hg = castCache.get('hire');
    while (hires.length < maxHires && hg) hires.push(new Fighter(hg, clips, CHAR_SCALE * 0.9));
    for (let i = 0; i < hires.length; i++) {
      const f = hires[i];
      if (!f.root.parent) { scene.add(f.root); f.ring = additiveRing(f.root, 0.32, 0.035, 0xffb27a, 0.42, 0.02); f.root.visible = false; }
      f.root.visible = i < maxHires;
    }
    // suits
    const sg = castCache.get('suit');
    while (suits.length < maxSuits && sg) { const f = new Fighter(sg, clips, CHAR_SCALE * 1.02); scene.add(f.root); f.root.visible = false; f.ring = additiveRing(f.root, 0.5, 0.04, 0xff4a32, 0.5, 0.02); suits.push(f); }
  }
  function setupBoss(key) {
    if (!key) { if (bossFighter) bossFighter.root.visible = false; return; }
    if (bossFighter && bossModelKey === key) return;
    if (bossFighter) { scene.remove(bossFighter.root); bossFighter = null; }
    const g = castCache.get('boss-' + key);
    if (!g) return;
    const def = BOSSES[key];
    bossFighter = new Fighter(g, clips, CHAR_SCALE * (def?.scale || 1.45));
    bossModelKey = key; bossFighter.root.visible = false; scene.add(bossFighter.root);
  }

  /* ------------- prepare(office, founderId, bossKey) ------------- */
  let preparedKey = '';
  // Prepares are serialized (and deduped by key): the home attract loop and a fast tap on
  // Play/Daily can both ask for a build while the other is still loading assets.
  let prepareChain = Promise.resolve(), prepareInFlight = null, prepareInFlightKey = null;
  function prepare(officeId, founderId, bossKey, onProgress) {
    const key = [officeId, founderId, bossKey || ''].join('|');
    if (preparedKey === key && officeRoot) return Promise.resolve();
    if (prepareInFlight && prepareInFlightKey === key) return prepareInFlight;
    const prev = prepareChain;
    const job = (async () => {
      await prev.catch(() => {});
      if (preparedKey === key && officeRoot) return;
      const office = OFFICE_BY_ID[officeId] || OFFICE_BY_ID.garage;
      const fKey = MODEL_FILE[founderId] || MODEL_FILE.founder;
      const p = (v, label) => onProgress && onProgress(v, label);
      p(0.05, 'Casting the team');
      const bossFile = bossKey ? 'boss-' + bossKey : null;
      const needSuit = ['server', 'cloud', 'ailab', 'boardroom'].includes(officeId)
        || ['spawn', 'wave2', 'wave3'].some((k) => (office[k]?.types || []).some(([t]) => t === 'suit'));
      const need = ['hire', fKey];
      if (needSuit) need.push('suit');
      if (bossFile) need.push(bossFile);
      await Promise.all(need.map(async (k) => { if (!castCache.has(k)) castCache.set(k, await lib.loadCast(k)); }));
      p(0.35, 'Loading textures');
      // textures + hdri first, then props; buildOffice handles both
      await buildOffice(office, office.hdri);
      p(0.6, 'Hanging lights');
      setFounderModel(founderId);
      // reset special rings
      overRing = null;
      setupPools(Math.min(10, TUNING.hireCap + 2), 3);
      setupBoss(bossKey);
      // lobby cast (rebuilt lazily in startAttract)
      for (const f of lobbyF) lobby.remove(f.root);
      lobbyF = [];
      p(1, 'Office ready');
      preparedKey = key;
      bossFighter && (bossFighter.root.visible = false);
    })();
    prepareChain = job;
    prepareInFlight = job; prepareInFlightKey = key;
    return job.finally(() => { if (prepareInFlight === job) { prepareInFlight = null; prepareInFlightKey = null; } });
  }

  /* ------------- telegraph / effect pools (scene-level) ------------- */
  const circlePool = [], lanePool = [], pingPool = [], ringPool = [];
  function mkDecal(tex, additive = true, opacity = 1) {
    const g = new THREE.PlaneGeometry(1, 1);
    const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, m); mesh.rotation.x = -Math.PI / 2; mesh.visible = false; mesh.renderOrder = 3; scene.add(mesh); return mesh;
  }
  for (let i = 0; i < 20; i++) circlePool.push(mkDecal(texCircle));
  for (let i = 0; i < 20; i++) lanePool.push(mkDecal(texLane));
  for (let i = 0; i < 12; i++) pingPool.push(mkDecal(texPing));
  {
    const gapHalf = 0.46;
    const g = new THREE.RingGeometry(0.9, 1.06, 110, 1, gapHalf, TAU - gapHalf * 2);
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xff8a4d, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 4; scene.add(m); ringPool.push(m);
    }
  }

  // instanced glitch enemies
  const ENEMY_GEO = {
    bug: () => new THREE.IcosahedronGeometry(0.34, 0),
    scope: () => new THREE.DodecahedronGeometry(0.5, 0),
    email: () => new THREE.BoxGeometry(0.66, 0.12, 0.42),
    meeting: () => new THREE.CylinderGeometry(0.44, 0.44, 0.58, 6, 1),
    firewall: () => new THREE.TorusGeometry(0.58, 0.17, 8, 18),
    ping: () => new THREE.ConeGeometry(0.26, 0.8, 4, 1),
    hallucination: () => new THREE.TorusKnotGeometry(0.38, 0.11, 56, 8, 2, 3),
  };
  const ENEMY_LOOK = {
    bug: { color: 0x1a0f12, emissive: 0xff4a28, glow: 0xff5a30, shell: 1.5, spin: 2.2, y: 0.5 },
    scope: { color: 0x1b1410, emissive: 0xff7a3d, glow: 0xff8a4d, shell: 1.35, spin: 1.1, y: 0.62 },
    email: { color: 0x2a2622, emissive: 0xffb27a, glow: 0xffc08a, shell: 1.3, spin: 0.9, y: 0.66 },
    meeting: { color: 0x221820, emissive: 0xff3b2e, glow: 0xff4d3d, shell: 1.4, spin: 0.7, y: 0.6 },
    firewall: { color: 0x1f2228, emissive: 0xff9a3d, glow: 0xffa64a, shell: 1.25, spin: 0.8, y: 0.66 },
    ping: { color: 0x0e1a26, emissive: 0x66d9ff, glow: 0x66d9ff, shell: 1.5, spin: 0.4, y: 0.55 },
    hallucination: { color: 0x1d1026, emissive: 0xff3d8a, glow: 0xff3d8a, shell: 1.45, spin: 1.6, y: 0.64 },
  };
  const enemyMeshes = {};
  for (const [type, look] of Object.entries(ENEMY_LOOK)) {
    const cap = 100;
    const geo = ENEMY_GEO[type]();
    const core = new THREE.MeshStandardMaterial({ color: look.color, emissive: look.emissive, emissiveIntensity: 1.25, roughness: 0.34, metalness: 0.7, envMapIntensity: 0.9 });
    const shell = new THREE.MeshBasicMaterial({ color: look.glow, transparent: true, opacity: 0.20, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const im = new THREE.InstancedMesh(geo, core, cap); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.count = 0; im.frustumCulled = false; im.castShadow = false; scene.add(im);
    const sm = new THREE.InstancedMesh(geo, shell, cap); sm.instanceMatrix.setUsage(THREE.DynamicDrawUsage); sm.count = 0; sm.frustumCulled = false; scene.add(sm);
    enemyMeshes[type] = { im, sm, look, cap };
  }
  // tracers / enemy shots / pickups (instanced)
  const shotGeo = new THREE.CylinderGeometry(0.055, 0.055, 1, 5, 1); shotGeo.rotateX(Math.PI / 2);
  const shotMesh = new THREE.InstancedMesh(shotGeo, new THREE.MeshBasicMaterial({ color: 0xffe2c0, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), 130);
  shotMesh.count = 0; shotMesh.frustumCulled = false; scene.add(shotMesh);
  const orbMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), 100);
  orbMesh.count = 0; orbMesh.frustumCulled = false; scene.add(orbMesh);
  for (let i = 0; i < 100; i++) orbMesh.setColorAt(i, tmpColor.setRGB(1, 0.4, 0.25));
  const tokenMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.15, 0), new THREE.MeshBasicMaterial({ color: 0xffc27a, toneMapped: false, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }), 64);
  tokenMesh.count = 0; tokenMesh.frustumCulled = false; scene.add(tokenMesh);
  const coffeeMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.11, 0.24, 12), new THREE.MeshStandardMaterial({ color: 0xfff2df, emissive: 0xff6a3d, emissiveIntensity: 0.5, roughness: 0.4, metalness: 0.1 }), 8);
  coffeeMesh.count = 0; coffeeMesh.frustumCulled = false; coffeeMesh.castShadow = true; scene.add(coffeeMesh);

  /* ------------- state + effects ------------- */
  const CAM = { pitchH: 9.9, pitchD: 6.9, lead: 1.2, fov: 50 };
  const camState = { x: 0, y: 10.3, z: 8.94, lx: 0, ly: 0.4, lz: 2.04, fov: CAM.fov };
  let time = 0, attract = false, shake = 0, hurtFx = 0, overFx = 0, bossFx = 0;
  const seenBoss = new WeakSet ? new WeakSet() : new WeakSet();
  let lastBoss = null, bossVisible = false;

  function clearFx() {
    particles.length = 0; pMesh.count = 0; shake = 0; hurtFx = 0; overFx = 0; bossFx = 0;
    for (const c of circlePool) c.visible = false; for (const l of lanePool) l.visible = false; for (const p of pingPool) p.visible = false; for (const r of ringPool) r.visible = false;
    for (const k of Object.keys(enemyMeshes)) { enemyMeshes[k].im.count = 0; enemyMeshes[k].sm.count = 0; }
    shotMesh.count = 0; orbMesh.count = 0; tokenMesh.count = 0; coffeeMesh.count = 0;
  }

  function beginRun(state) {
    attract = false; lobby.visible = false; clearFx();
    lastBoss = null; bossVisible = false;
    // reset founder/team/boss pose
    if (founderFighter) { founderFighter.root.visible = true; founderFighter.play('idle', false, 0); founderFighter.root.scale.setScalar(1); }
    for (const h of hires) { h.play('idle', false, 0); h.root.scale.setScalar(1); }
    for (const s of suits) { s.root.visible = false; s.play('idle', false, 0); s.root.scale.setScalar(1); }
    if (bossFighter) { bossFighter.root.visible = false; bossFighter.play('idle', false, 0); bossFighter.root.scale.setScalar(1); }
    // snap camera
    const p = state.player;
    camState.lx = p.x * 0.6; camState.lz = p.z * 0.9 - CAM.lead; camState.ly = 0.4;
    camState.x = camState.lx; camState.y = CAM.pitchH; camState.z = camState.lz + CAM.pitchD; camState.fov = CAM.fov;
  }

  function startAttract(founderId, officeId) {
    attract = true; clearFx();
    if (founderFighter) founderFighter.root.visible = false;
    for (const h of hires) h.root.visible = false;
    for (const s of suits) s.root.visible = false;
    if (bossFighter) bossFighter.root.visible = false;
    lobby.visible = true;
    if (!lobbyF.length) {
      const fKey = MODEL_FILE[founderId] || MODEL_FILE.founder;
      const fg = castCache.get(fKey) || castCache.get('founder-arjun'), hg = castCache.get('hire');
      const mk = (g, x, z, yaw, s) => { if (!g) return; const f = new Fighter(g, clips, CHAR_SCALE * s); f.root.position.set(x, 0, z); f.root.rotation.y = yaw; f.base('idle'); lobby.add(f.root); lobbyF.push(f); return f; };
      mk(fg, -0.7, 1.2, 0.35, 1); mk(hg, 0.55, 0.5, -0.3, 0.9); if (hg) { const f2 = fg && false; void f2; mk(hg, 1.45, 1.45, -0.55, 0.9); }
      // beat: founder 'look' idle variation once in a while handled in updateAttract
    }
    for (const f of lobbyF) { f.base('idle'); f.play('look', true, 0.3, 0.7); }
  }
  function updateAttract(dt) {
    time += dt;
    for (const f of lobbyF) { f.update(dt); if (!f.oneShot && Math.sin(time * 0.45 + f.root.position.x * 2.1) > 0.93) f.play('taunt', true, 0.3, 0.8); }
    // slow hero orbit
    const a = Math.sin(time * 0.16) * 0.5;
    camState.x = 0.45 + a; camState.y = 1.86 + Math.sin(time * 0.11) * 0.16; camState.z = 4.7;
    camState.lx = 0.36; camState.ly = 0.48; camState.lz = 1.0; camState.fov = 38;
    camera.position.set(camState.x, camState.y, camState.z); camera.lookAt(camState.lx, camState.ly, camState.lz);
    if (camera.fov !== camState.fov) { camera.fov = camState.fov; camera.updateProjectionMatrix(); }
    gradePass.uniforms.uTime.value = time;
    gradePass.uniforms.uWarm.value = 0.62; gradePass.uniforms.uHurt.value = 0; gradePass.uniforms.uOver.value = 0; gradePass.uniforms.uBoss.value = 0;
    if (playerLight) playerLight.intensity = 0; if (bossLight) bossLight.intensity = 0;
    bloom.strength = 0.46;
  }

  /* ------------- events → juice ------------- */
  function handleEvents(state, events) {
    if (!events || !events.length) return;
    for (const e of events) {
      switch (e.type) {
        case 'hurt': hurtFx = 1; shake = Math.max(shake, 0.5); burst(e.x, 0.9, e.z, 16, 0xff5a3a, { speed: 3.6, up: 2.4, life: 0.5, size: 1.15 }); if (founderFighter) founderFighter.play('hit', true, 0.06, 1.2); break;
        case 'parachute': shake = Math.max(shake, 0.4); burst(e.x, 0.9, e.z, 26, 0xffe0b0, { speed: 4.2, up: 2.8, life: 0.7, size: 1.2 }); if (founderFighter) founderFighter.play('cheer', true, 0.08, 1.1); break;
        case 'kill': { const look = ENEMY_LOOK[e.enemy]; const col = look ? look.glow : 0xff7a4a; burst(e.x, 0.6, e.z, e.big ? 18 : 10, col, { speed: e.big ? 4.4 : 3.2, up: 2.5, life: 0.48, size: e.big ? 1.2 : 0.95 }); shake = Math.max(shake, e.big ? 0.16 : 0.04); break; }
        case 'hit': if (e.crit) { burst(e.x, 0.75, e.z, 5, 0xfff0d0, { speed: 2.6, up: 1.8, life: 0.3, size: 0.75 }); } break;
        case 'bossHit': if (e.crit) burst(e.x, 1.3, e.z, 6, 0xffe0b8, { speed: 3.2, up: 2.2, life: 0.35, size: 0.85 }); break;
        case 'bossDie': shake = 1.0; burst(e.x, 1.2, e.z, 60, 0xffb070, { speed: 6.5, up: 4.2, life: 1.1, size: 1.6 }); burst(e.x, 1.0, e.z, 40, 0xffe8d0, { speed: 4.2, up: 3.0, life: 1.2, size: 1.3 }); if (bossFighter) bossFighter.play('defeat', true, 0.1, 0.85); break;
        case 'bossIntro': if (bossFighter) { bossFighter.root.visible = true; bossFighter.root.scale.setScalar(1); bossFighter.root.position.set(e.x, 0, e.z); bossFighter.play('taunt', true, 0, 1); } bossFx = 1; shake = Math.max(shake, 0.45); break;
        case 'bossCast': if (bossFighter) { const k = e.k || ''; const clip = k === 'charge' ? 'yell' : k === 'summon' ? 'roar' : k === 'ring' ? 'blast' : 'cast'; bossFighter.play(clip, true, 0.1, 1.15); bossFighter.loopNext = 'idle'; } if (e.x != null) burst(e.x, 1.2, e.z, 8, 0xff7a45, { speed: 2.6, up: 1.8, life: 0.4, size: 0.9 }); break;
        case 'bossPhase': if (bossFighter) { bossFighter.play('roar', true, 0.08, 1); bossFighter.loopNext = 'idle'; } shake = Math.max(shake, 0.6); burst(e.x, 1.2, e.z, 34, 0xff5a3a, { speed: 5.2, up: 3, life: 0.8, size: 1.35 }); break;
        case 'bossShoot': if (e.x != null) burst(e.x, 1.2, e.z, 4, 0xff7a4a, { speed: 2.4, up: 1.2, life: 0.3, size: 0.8 }); break;
        case 'slam': { const col = e.source === 'vent' ? 0xff8a3d : 0xff5236; burst(e.x, 0.25, e.z, 20, col, { speed: 4.4, up: 1.2, life: 0.55, size: 1.2, grav: 3 }); shake = Math.max(shake, 0.3); break; }
        case 'laneFire': { const cx = e.x + Math.cos(e.angle) * e.len * 0.5, cz = e.z + Math.sin(e.angle) * e.len * 0.5; for (let i = 0; i < 5; i++) burst(e.x + Math.cos(e.angle) * e.len * (i / 5) + (Math.random()-0.5), 0.4, e.z + Math.sin(e.angle) * e.len * (i / 5) + (Math.random()-0.5), 7, 0xff6a3d, { speed: 3.2, up: 1.6, life: 0.45, size: 1.1, grav: 2 }); void cx; void cz; shake = Math.max(shake, 0.26); break; }
        case 'overdrive': shake = Math.max(shake, 0.55); burst(e.x, 0.9, e.z, 44, 0xff8a4d, { speed: 6.5, up: 2.6, life: 0.7, size: 1.35, grav: 2.2 }); { const p = state.player; for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; particles.push({ x: p.x + Math.cos(a) * 0.5, y: 0.35, z: p.z + Math.sin(a) * 0.5, vx: Math.cos(a) * 6.8, vy: 0.8, vz: Math.sin(a) * 6.8, life: 0.5, max: 0.5, size: 1.2, grav: 0.5, r: 1, g: 0.55, b: 0.3, spin: 4 }); } } if (founderFighter) founderFighter.play('roar', true, 0.06, 1.35); break;
        case 'overtime': burst(state.player.x, 0.9, state.player.z, 22, 0xff5a2e, { speed: 4, up: 3, life: 0.6, size: 1.1 }); if (founderFighter) founderFighter.play('yell', true, 0.06, 1.3); break;
        case 'standup': burst(state.player.x, 0.4, state.player.z, 30, 0xffb27a, { speed: 5.2, up: 1.2, life: 0.5, size: 1.05, grav: 1 }); break;
        case 'shatter': burst(e.x, 0.5, e.z, 6, 0xffc08a, { speed: 2.4, up: 2, life: 0.4, size: 0.8 }); break;
        case 'split': burst(e.x, 0.5, e.z, 8, 0xff7a3d, { speed: 2.8, up: 2, life: 0.4, size: 0.9 }); break;
        case 'pickup': if (e.kind === 'coffee') { burst(e.x, 0.6, e.z, 14, 0xfff0d8, { speed: 3, up: 2.6, life: 0.5, size: 1 }); } else burst(e.x, 0.45, e.z, 3, 0xffc27a, { speed: 1.6, up: 2, life: 0.28, size: 0.65, grav: 2 }); break;
        case 'telegraph': burst(e.x, 0.15, e.z, 4, 0xff5a3a, { speed: 2.2, up: 0.9, life: 0.3, size: 0.8, grav: 1 }); break;
        case 'summon': burst(e.x, 0.8, e.z, 14, e.enemy && ENEMY_LOOK[e.enemy] ? ENEMY_LOOK[e.enemy].glow : 0xff7a4a, { speed: 3.6, up: 2, life: 0.5, size: 1 }); break;
        case 'win': shake = Math.max(shake, 0.3); if (founderFighter) founderFighter.play('victory', true, 0.12, 1); for (const h of hires) if (h.root.visible) h.play('cheer', true, 0.15, 1.05); break;
        case 'lose': if (founderFighter) founderFighter.play('defeat', true, 0.1, 0.8); shake = 0.6; break;
        case 'enemyShoot': burst(e.x, 0.7, e.z, 3, 0xff9a6a, { speed: 1.8, up: 1.2, life: 0.25, size: 0.7 }); break;
        default: break;
      }
    }
  }

  /* ------------- main per-frame view sync ------------- */
  function frame(dt, state, events) {
    dt = clamp(dt || 0, 0, 0.05);
    if (attract || !state || !officeRoot) { updateAttract(dt || 0.016); return; }
    time += dt;
    handleEvents(state, events || []);
    const p = state.player, s = state.stats;

    // --- camera ---
    const overK = state.overdriveT > 0 ? 1 : 0;
    overFx = damp(overFx, overK, 4, dt);
    hurtFx = Math.max(0, hurtFx - dt * 2.4);
    const bossK = state.boss && state.boss.st !== 'dead' && state.boss.st !== 'enter' ? 0.6 + 0.4 * Math.sin(time * 4) * 0.4 : 0;
    bossFx = damp(bossFx, state.bossIntroT > 0 ? 1 : 0, 3.2, dt);
    if (!(state.status === 'won' || state.status === 'lost')) {
      const tx = p.x * 0.6 + p.vx * 0.07, ty = CAM.pitchH - overFx * 0.75, tz = p.z * 0.9 - CAM.lead + CAM.pitchD - overFx * 0.55;
      camState.x = damp(camState.x, tx, 5.0, dt); camState.z = damp(camState.z, tz, 4.6, dt); camState.y = damp(camState.y, ty, 3.4, dt);
      camState.lx = damp(camState.lx, p.x * 0.6 + p.vx * 0.13, 4.8, dt); camState.lz = damp(camState.lz, p.z * 0.9 - CAM.lead, 4.6, dt); camState.ly = damp(camState.ly, 0.4, 4, dt);
    }
    shake = Math.max(0, shake - dt * 2.2);
    const sh = shake * shake * 0.34;
    const sx = (hash(time * 91.7) - 0.5) * sh, sy = (hash(time * 57.3 + 3) - 0.5) * sh * 0.6;
    camera.position.set(camState.x + sx, camState.y + Math.abs(sy), camState.z + sx * 0.5);
    camera.lookAt(camState.lx + sx * 0.4, camState.ly + bossFx * 0.2, camState.lz + sy);
    const fovT = CAM.fov - overFx * 2.4;
    if (Math.abs(camera.fov - fovT) > 0.01) { camera.fov = damp(camera.fov, fovT, 5, dt); camera.updateProjectionMatrix(); }

    // --- founder ---
    if (founderFighter) {
      const f = founderFighter, root = f.root;
      root.position.set(p.x, 0, p.z);
      if (state.status !== 'won' && state.status !== 'lost') root.rotation.y = Math.atan2(p.faceX, p.faceZ);
      const sp = Math.hypot(p.vx, p.vz);
      if (state.status === 'playing') f.base(sp > 0.6 ? 'run' : 'idle', sp > 0.6 ? clamp(0.75 + sp * 0.085, 0.8, 1.25) * (overFx > 0.5 ? 1.25 : 1) : 1);
      else if (state.status === 'card' && !f.oneShot) f.play('idle', false, 0.2, 0.5);
      f.update(dt);
      root.visible = !(p.iframe > 0 && state.iframe < TUNING.iframes && Math.sin(time * 46) > 0.2 && state.status === 'playing');
      if (founderRing) { founderRing.material.opacity = 0.5 + 0.2 * Math.sin(time * 3); founderRing.material.color.setHex(state.overdriveT > 0 ? 0xffb27a : 0xff6a3d); founderRing.rotation.z = time * (state.overdriveT > 0 ? 2.4 : 0.5); }
      if (state.overdriveT > 0) {
        if (!overRing) overRing = additiveRing(scene, 1, 0.05, 0xff8a4d, 0.7, 0.05);
        const dur = Math.max(1, s.overdriveDur), prog = clamp(state.overdriveT / dur, 0, 1);
        overRing.visible = true; overRing.position.set(p.x, 0.05, p.z); overRing.rotation.z = time * 3.4;
        const rr = 1.1 + (1 - prog) * 2.6 + Math.sin(time * 9) * 0.08; overRing.scale.setScalar(rr); overRing.material.opacity = 0.25 + prog * 0.5;
      } else if (overRing) overRing.visible = false;
      if (playerLight) { playerLight.position.set(p.x, 1.5, p.z); playerLight.intensity = damp(playerLight.intensity, state.overdriveT > 0 ? 7 : 0, 8, dt); }
    }

    // --- hires (shared skinned pool; at most 10) ---
    const teamN = Math.min(state.teamPos.length, hires.length);
    for (let i = 0; i < hires.length; i++) {
      const h = hires[i];
      if (i >= teamN) { h.root.visible = false; continue; }
      h.root.visible = state.status !== 'lost';
      const tp = state.teamPos[i];
      h.root.position.set(tp.x, 0, tp.z);
      // face movement or the player's facing
      const dx = tp.x - p.x, dz = tp.z - p.z;
      h.root.rotation.y = Math.atan2(dx !== 0 || dz !== 0 ? dx : p.faceX, dx !== 0 || dz !== 0 ? dz : p.faceZ);
      const hvx = dt > 0 ? (tp.x - (h._px ?? tp.x)) / dt : 0, hvz = dt > 0 ? (tp.z - (h._pz ?? tp.z)) / dt : 0;
      h._px = tp.x; h._pz = tp.z;
      const hsp = Math.hypot(hvx, hvz);
      h.base(hsp > 0.8 ? 'run' : 'idle', hsp > 0.8 ? clamp(0.7 + hsp * 0.08, 0.75, 1.2) : 1);
      h.update(dt);
    }

    // --- boss ---
    const b = state.boss;
    if (bossFighter) {
      if (b && (!b.dead || b.deathT == null) && b.st !== 'dead') {
        bossFighter.root.visible = true;
        bossFighter.root.position.set(b.x, 0, b.z);
        bossFighter.root.rotation.y = Math.atan2(p.x - b.x, p.z - b.z);
        bossFighter.base('idle', b.phase === 2 ? 1.15 : 1);
        bossFighter.update(dt);
        if (bossLight) { bossLight.position.set(b.x, 2.5, b.z - 0.4); bossLight.intensity = damp(bossLight.intensity, b.phase === 2 ? 12 : 7, 3, dt); }
        bossVisible = true; lastBoss = b;
      } else {
        if (bossVisible) {
          // sink and fade out after defeat
          bossFighter.update(dt);
          if (b) { bossFighter.root.position.set(b.x, 0, b.z); bossFighter.root.rotation.y = Math.atan2(p.x - b.x, p.z - b.z); }
          const k = clamp(1 - (state.t - (b ? b.deadT || state.t : state.t)) * 0.5, 0, 1);
          bossFighter.root.scale.setScalar(Math.max(0.55, k));
        }
        if (bossLight) bossLight.intensity = damp(bossLight.intensity, 0, 4, dt);
      }
    }

    // --- suits (skinned pool) + enemy instancing for glitch types ---
    const counts = {}; for (const k of Object.keys(enemyMeshes)) counts[k] = 0;
    let suitN = 0;
    for (const e of state.enemies) {
      if (e.dead) continue;
      if (e.type === 'suit') {
        if (suitN < suits.length) {
          const f = suits[suitN++];
          f.root.visible = true;
          const grow = e.spawnT > 0 ? clamp(1 - e.spawnT / 0.35, 0.2, 1) : 1;
          f.root.scale.setScalar(grow);
          f.root.position.set(e.x, 0, e.z);
          f.root.rotation.y = Math.atan2(p.x - e.x, p.z - e.z);
          const wind = e.st === 'windup', dash = e.st === 'dash';
          if (wind && !f.wind) { f.play('roar', true, 0.1, 1.2); f.wind = true; }
          if (!wind) f.wind = false;
          if (dash) f.base('run', 1.7); else if (!f.oneShot) f.base('idle', 1.1);
          f.update(dt);
        }
        continue;
      }
      const m = enemyMeshes[e.type]; if (!m) continue;
      const idx = counts[e.type]; if (idx >= m.cap) continue; counts[e.type] = idx + 1;
      const look = m.look;
      const grow = e.spawnT > 0 ? clamp(1 - e.spawnT / 0.35, 0.15, 1) : 1;
      const rr = (e.r / 0.4) * grow;
      const hover = Math.sin(time * 3.2 + e.id * 1.7) * 0.07;
      const bob = e.st === 'windup' ? Math.sin(time * 42) * 0.05 : 0;
      const y = look.y * (e.r / 0.4) + hover + bob;
      // core
      dummy.position.set(e.x, y, e.z);
      dummy.scale.setScalar(rr * (e.type === 'firewall' ? 1.02 : 1));
      // rotation by type
      if (e.type === 'bug') dummy.rotation.set(time * 2.1 + e.id, time * 2.8 + e.id * 1.3, 0);
      else if (e.type === 'scope') dummy.rotation.set(0.3, time * 0.9 + e.id, 0.2);
      else if (e.type === 'email') dummy.rotation.set(Math.sin(time * 2.2 + e.id) * 0.25, time * 0.6 + e.id * 0.4, Math.sin(time * 1.8 + e.id) * 0.35);
      else if (e.type === 'meeting') dummy.rotation.set(0, time * 0.7 + e.id, 0);
      else if (e.type === 'firewall') dummy.rotation.set(0, -e.face - Math.PI / 2 + Math.PI / 2, 0);
      else if (e.type === 'ping') dummy.rotation.set(e.st === 'windup' ? 0 : Math.PI / 2, -e.face + Math.PI / 2, 0);
      else dummy.rotation.set(time * 0.8 + e.id, time * 1.1, time * 0.5);
      if (e.type === 'ping') { dummy.rotation.set(0, 0, 0); dummy.rotation.y = -e.face; dummy.rotation.x = Math.sin(time * 6 + e.id) * 0.15; dummy.position.y = 0.62 + hover; }
      if (e.type === 'firewall') { dummy.rotation.set(0, -e.face, 0); }
      dummy.updateMatrix();
      m.im.setMatrixAt(idx, dummy.matrix);
      // glow shell
      dummy.scale.setScalar(rr * look.shell * (e.st === 'windup' ? 1.25 + Math.sin(time * 30) * 0.12 : 1));
      dummy.updateMatrix(); m.sm.setMatrixAt(idx, dummy.matrix);
      // subtle hit flash (shell pops), slow tint
      if (m.im.instanceColor) {
        const k = e.flash > 0 ? 1 : 0;
        // instanceColor multiplies the material color, so keep near white and brighten on flash
        tmpColor.setScalar(1 + k * 1.6);
        m.sm.setColorAt(idx, tmpColor.setRGB(1 + k * 2.2, 1 + k * 2.2, 1 + k * 2.2));
      }
    }
    for (const k of Object.keys(enemyMeshes)) {
      const m = enemyMeshes[k];
      m.im.count = counts[k]; m.sm.count = counts[k];
      m.im.instanceMatrix.needsUpdate = true; m.sm.instanceMatrix.needsUpdate = true;
      if (m.sm.instanceColor) m.sm.instanceColor.needsUpdate = true;
    }
    for (let i = suitN; i < suits.length; i++) suits[i].root.visible = false;

    // --- projectiles ---
    let sn = 0;
    for (const sh of state.shots) {
      if (sn >= 130) break;
      dummy.position.set(sh.x, 0.92, sh.z);
      dummy.rotation.set(0, Math.atan2(sh.vx, sh.vz), 0);
      dummy.scale.set(sh.crit ? 1.5 : 1, sh.crit ? 1.5 : 1, 1.05);
      dummy.updateMatrix(); shotMesh.setMatrixAt(sn++, dummy.matrix);
    }
    shotMesh.count = sn; shotMesh.instanceMatrix.needsUpdate = true;
    let on = 0;
    for (const o of state.enemyShots) {
      if (on >= 100) break;
      const pr = (o.r || 0.22) * 1.35 + Math.sin(time * 14 + on) * 0.03;
      dummy.position.set(o.x, 0.85, o.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(pr); dummy.updateMatrix();
      orbMesh.setMatrixAt(on, dummy.matrix);
      const boss = o.kind === 'boss';
      orbMesh.setColorAt(on, tmpColor.setRGB(boss ? 1.0 : 1.0, boss ? 0.28 : (o.kind === 'email' ? 0.55 : 0.75), boss ? 0.2 : 0.5));
      on++;
    }
    orbMesh.count = on; orbMesh.instanceMatrix.needsUpdate = true; if (orbMesh.instanceColor) orbMesh.instanceColor.needsUpdate = true;

    // --- pickups ---
    let tn = 0, cn = 0;
    for (const k of state.pickups) {
      const bob = Math.sin(time * 3 + k.spin) * 0.06;
      if (k.type === 'coffee') {
        if (cn >= 8) continue;
        dummy.position.set(k.x, 0.32 + bob, k.z); dummy.rotation.set(0, k.spin + time * 1.2, 0); dummy.scale.setScalar(1.15); dummy.updateMatrix(); coffeeMesh.setMatrixAt(cn++, dummy.matrix);
      } else {
        if (tn >= 64) continue;
        dummy.position.set(k.x, 0.42 + bob, k.z); dummy.rotation.set(0, k.spin + time * 2.4, 0.3); dummy.scale.setScalar(k.value > 1 ? 1.25 : 1); dummy.updateMatrix(); tokenMesh.setMatrixAt(tn++, dummy.matrix);
      }
    }
    tokenMesh.count = tn; tokenMesh.instanceMatrix.needsUpdate = true;
    coffeeMesh.count = cn; coffeeMesh.instanceMatrix.needsUpdate = true;

    // --- telegraphs: strikes (circles + lanes), windups, rings ---
    let ci = 0, li = 0, pi = 0, ri = 0;
    for (const st of state.strikes) {
      if (st.dead) continue;
      const waiting = st.wait > 0;
      const prog = waiting ? 0 : clamp(st.t / Math.max(0.05, st.dur), 0, 1);
      const alpha = waiting ? 0.12 : 0.35 + prog * 0.55 + Math.sin(time * 24) * 0.06 * prog;
      if (st.kind === 'circle') {
        if (ci >= circlePool.length) continue;
        const mesh = circlePool[ci++];
        mesh.visible = true; mesh.position.set(st.x, 0.035, st.z); mesh.scale.set(st.r * 2, st.r * 2, 1);
        mesh.material.opacity = alpha; mesh.rotation.z = -time * 0.4;
      } else {
        if (li >= lanePool.length) continue;
        const mesh = lanePool[li++];
        mesh.visible = true; mesh.position.set(st.x + Math.cos(st.angle) * st.len * 0.5, 0.036, st.z + Math.sin(st.angle) * st.len * 0.5);
        mesh.scale.set(st.len, st.width, 1); mesh.rotation.set(-Math.PI / 2, 0, -(st.angle), 'YXZ');
        // note: rotation order is set below via setFromEuler replacement
        mesh.rotation.set(-Math.PI / 2, 0, 0); mesh.rotateZ(-st.angle);
        mesh.material.opacity = alpha;
      }
    }
    for (const e of state.enemies) {
      if (e.dead || e.st !== 'windup') continue;
      if (e.type !== 'ping' && e.type !== 'suit') continue;
      if (pi >= pingPool.length) continue;
      const w = e.type === 'suit' ? 1.5 : 0.82, len = e.type === 'suit' ? (e.def.chargeLen || 7.5) : (e.def.dashLen || 5.5);
      const mesh = pingPool[pi++];
      mesh.visible = true; mesh.position.set(e.x + Math.cos(e.aimAngle) * len * 0.5, 0.038, e.z + Math.sin(e.aimAngle) * len * 0.5);
      mesh.scale.set(len, w, 1); mesh.rotation.set(-Math.PI / 2, 0, 0); mesh.rotateZ(-e.aimAngle);
      mesh.material.opacity = 0.45 + 0.4 * Math.abs(Math.sin(time * 16));
      mesh.material.color.setHex(e.type === 'suit' ? 0xff6a4a : 0x9fdcff);
    }
    for (const r of state.rings) {
      if (r.hit || ri >= ringPool.length) continue;
      const mesh = ringPool[ri++];
      mesh.visible = true; mesh.position.set(r.x, 0.05, r.z);
      mesh.scale.setScalar(r.r);
      mesh.rotation.set(-Math.PI / 2, 0, 0); mesh.rotateZ(-(r.gap - r.gapHalf));
      mesh.material.opacity = 0.9;
    }
    for (; ci < circlePool.length; ci++) circlePool[ci].visible = false;
    for (; li < lanePool.length; li++) lanePool[li].visible = false;
    for (; pi < pingPool.length; pi++) pingPool[pi].visible = false;
    for (; ri < ringPool.length; ri++) ringPool[ri].visible = false;

    updateParticles(dt);

    // --- grade uniforms ---
    const u = gradePass.uniforms;
    u.uTime.value = time; u.uHurt.value = hurtFx; u.uOver.value = overFx; u.uBoss.value = bossFx * bossK * 0.6;
    u.uVignette.value = 0.5;
    bloom.strength = 0.34 + overFx * 0.12 + bossFx * 0.07;
  }

  /* ------------- render + resize ------------- */
  function render() { if (lowSpec) renderer.render(scene, camera); else composer.render(); }
  function resize() {
    const w = Math.max(2, canvas.clientWidth || 400), h = Math.max(2, canvas.clientHeight || 800);
    const dpr = Math.min(globalThis.devicePixelRatio || 1, dprCap);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(dpr);
    composer.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }

  return {
    lib, warm: lib.warm, prepare, beginRun, startAttract, frame, render, resize, clearFx,
    /** debug surface for QA (not exposed on window by this module) */
    getInfo: () => ({
      office: currentOfficeId, model: founderModelKey, boss: bossModelKey, attract,
      hires: hires.filter((h) => h.root.visible).length,
      bossVisible: !!(bossFighter && bossFighter.root.visible),
      particles: particles.length, prepared: preparedKey, images: castCache.size, lowSpec,
    }),
    _setShake: (v) => { shake = v; },
  };
}
