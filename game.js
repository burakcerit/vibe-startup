import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  START_ARMY, MAX_ARMY, TRAP_RATIO, OVERDRIVE_MS, OVERDRIVE_PER_GATE,
  applyHazard, gateResult, isTrap, makeRun, battleOutcome, gradeFor, floorReward,
  UPGRADES, upgradeCost, startArmyFor, undoCountFor, startOverdriveFor, previewMode, logicSelfTests,
  defaultSave, normalizeSave, rankInfo, RANKS, streakBonus, makeMissions, syncMissions,
  evaluateAchievements, ACHIEVEMENTS, dateKey, daySeed,
} from './logic.js';

/* =====================================================================
   DOM + helpers
   ===================================================================== */
const $ = (id) => document.getElementById(id);
const app = $('app'), canvas = $('stage'), root = document.documentElement;
const hudEl = $('hud'), hudFloor = $('hud-floor'), hudRank = $('hud-rank'), hudTheme = $('hud-theme'), hudBoss = $('hud-boss'), bossChip = $('boss-chip');
const hudArmy = $('hud-army'), hudNext = $('hud-next'), undoBtn = $('btn-undo'), hudUndo = $('hud-undo');
const streakChip = $('streak-chip'), hudStreak = $('hud-streak');
const odBtn = $('btn-overdrive'), odFill = $('od-fill'), odLabelEl = $('od-label');
const banner = $('battle-banner'), bbArmy = $('bb-army'), bbInc = $('bb-inc'), bbBonus = $('bb-bonus'), bbFill = $('bb-fill');
const popsEl = $('pops'), flashEl = $('flash'), toastsEl = $('toasts');
const scrLoad = $('scr-load'), scrHome = $('scr-home'), scrLab = $('scr-lab'), scrBook = $('scr-book'), scrRecords = $('scr-records');
const scrSettings = $('scr-settings'), scrDaily = $('scr-daily'), scrPause = $('scr-pause'), scrWin = $('scr-win'), scrLoss = $('scr-loss');
const PAGES = { lab: scrLab, book: scrBook, records: scrRecords, settings: scrSettings, daily: scrDaily };
const soundBtn = $('btn-sound');

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = (n) => Math.round(n).toLocaleString('en-US');

/* ---------- one line-icon set (1.6 stroke, no emoji anywhere) ---------- */
const ICON_PATHS = {
  play: '<path d="M7.5 4.8v14.4L19 12z"/>',
  pause: '<path d="M8.5 5v14M15.5 5v14"/>',
  undo: '<path d="M4 9h10a4.5 4.5 0 0 1 0 9h-3"/><path d="M8 5L4 9l4 4"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.6 10.1c.4-.7 1.3-1.1 2.4-1.1 1.4 0 2.4.7 2.4 1.7 0 2.3-4.8 1.3-4.8 3.6 0 1.1 1.1 1.7 2.4 1.7 1.1 0 2-.4 2.4-1.1"/>',
  speaker: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M15.5 9.2a4 4 0 0 1 0 5.6"/><path d="M18.2 6.6a7.6 7.6 0 0 1 0 10.8"/>',
  mute: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  settings: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  tune: '<path d="M5 6h14M5 12h14M5 18h14"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  book: '<path d="M5 4.5h9.5a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h9.5"/><path d="M9 8.5h5"/>',
  trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4.5a2.5 2.5 0 0 0 2.5 4M17 6h2.5a2.5 2.5 0 0 1-2.5 4"/><path d="M12 14v3.5M8.5 20.5h7M9.5 17.5h5"/>',
  back: '<path d="M14.5 6l-6 6 6 6"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  lock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  bolt: '<path d="M13 3L5.5 13.5H11L10 21l7.5-10.5H12z"/>',
  flame: '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.2 2-4.2.2 1.6.9 2.5 2 3.2C11.5 8.5 12 6 12 3z"/>',
  bug: '<rect x="7.5" y="7.5" width="9" height="11" rx="4.5"/><path d="M12 4.5v3M9 5l1.2 2.5M15 5l-1.2 2.5M7.5 11H4M7.5 15H4M16.5 11H20M16.5 15H20M9.5 18.5L8 21M14.5 18.5L16 21"/>',
  rocket: '<path d="M12 3.5c3 1.5 5 4.8 5 8.5 0 2-.6 3.8-1.6 5.3h-6.8C7.6 15.8 7 14 7 12c0-3.7 2-7 5-8.5z"/><circle cx="12" cy="10.5" r="1.6"/><path d="M9.2 17.8L8 21l3-1.4M14.8 17.8L16 21l-3-1.4"/>',
  sprout: '<path d="M12 20v-8"/><path d="M12 12c0-4 2.8-6.5 7-6.5 0 4-2.8 6.5-7 6.5z"/><path d="M12 14c0-3-2.2-5-5.5-5 0 3 2.2 5 5.5 5z"/>',
  coffee: '<path d="M5 8.5h11v5.5a4.5 4.5 0 0 1-4.5 4.5h-2A4.5 4.5 0 0 1 5 14z"/><path d="M16 9.5h1.8a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3.5v2.5M11 3.5v2.5M14 3.5v2.5"/>',
  terminal: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.2"/><path d="M7.5 9.5l3 2.5-3 2.5M12.5 14.5h4"/>',
  doc: '<path d="M6.5 3.5h7l4 4V20.5h-11z"/><path d="M13.5 3.5v4h4M9.5 12h5M9.5 15.5h5"/>',
  equity: '<path d="M4 19.5h16"/><path d="M5 16l5-5 3.5 3 5.5-6.5"/><path d="M15.5 7.5H19v3.5"/>',
  star: '<path d="M12 4l2.4 5 5.6.8-4 3.9 1 5.6-5-2.7-5 2.7 1-5.6-4-3.9 5.6-.8z"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
  shield: '<path d="M12 3.5l7 2.8v5.5c0 4.4-3 7.6-7 8.7-4-1.1-7-4.3-7-8.7V6.3z"/><path d="M9 12l2.2 2.2L15 10.5"/>',
  home: '<path d="M4 11.5L12 4.5l8 7"/><path d="M6.5 10v9.5h11V10"/>',
  info: '<circle cx="12" cy="12" r="8"/><path d="M12 11v5M12 7.8v.2"/>',
  users: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M16 5.8a3 3 0 0 1 0 5.4M17.5 19a5.5 5.5 0 0 0-2.2-4.4"/>',
};
function icon(name) {
  const p = ICON_PATHS[name] || ICON_PATHS.info;
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
}
const UP_ICON = { seed: 'sprout', coffee: 'coffee', undo: 'undo', term: 'doc', docs: 'book', equity: 'equity' };
const ACH_ICON = { first_ship: 'rocket', streak5: 'flame', clean: 'shield', grade_s: 'star', daily_ship: 'calendar', rich: 'coin', maxed: 'tune', ipo: 'trophy' };

/* =====================================================================
   audio bridge + settings (window.VibeAudio is optional; every call is guarded)
   ===================================================================== */
let musicMode = '', musicStarted = false;
const VA = () => (typeof window !== 'undefined' ? window.VibeAudio : null);
function sfx(name, arg) { try { const a = VA(); if (a && typeof a.sfx === 'function') a.sfx(name, arg); } catch {} }
function setMusic(mode) {
  if (musicMode === mode) return;
  musicMode = mode;
  try { const a = VA(); if (a && typeof a.playMusic === 'function' && musicStarted) a.playMusic(mode); } catch {}
}
function unlockAudio() {
  try {
    const a = VA();
    if (a && typeof a.unlock === 'function') {
      a.unlock();
      if (!musicStarted) { musicStarted = true; try { a.playMusic(musicMode || 'menu'); } catch {} }
    }
  } catch {}
}
function isMuted() { return !save.settings.sound; }
function applySettings() {
  const st = save.settings;
  try {
    const a = VA();
    if (a) {
      if (typeof a.setMuted === 'function') a.setMuted(!st.sound);
      if (typeof a.setMusicOn === 'function') a.setMusicOn(!!st.music);
      if (typeof a.setFxOn === 'function') a.setFxOn(!!st.fx);
    }
  } catch {}
  root.classList.toggle('rm', !!st.reduceMotion);
  updateSoundBtn();
}
function updateSoundBtn() {
  const m = !save.settings.sound;
  soundBtn.classList.toggle('off', m);
  soundBtn.innerHTML = icon(m ? 'mute' : 'speaker');
  soundBtn.setAttribute('aria-label', m ? 'Turn sound on' : 'Turn sound off');
}
function haptic(ms) {
  if (!save.settings.haptics) return;
  try { if (navigator.vibrate) navigator.vibrate(ms); } catch {}
}

/* =====================================================================
   save data + game state
   ===================================================================== */
const SAVE_KEY = 'vibe-startup:save', LEGACY_KEY = 'vibe-startup:best';
let save = defaultSave();
let best = 0, coins = 0, upgrades = {};
let loaded = false, page = null, paused = false, testing = false, shiftEarned = 0;
let missions = makeMissions(1), missionCounters = blankCounters(), runTokens = 0, runTokensTotal = 0, runFirewallHit = false, curStreak = 0, runBestStreak = 0;
function blankCounters() { return { floors: 0, tokens: 0, streak: 0, clean: 0, gradeB: 0, crew: 0 }; }

const getSdk = () => globalThis.OpenDesignGameSDK;
function storeGet(k) {
  try {
    const host = globalThis.__ogSdkStorage;
    if (host && typeof host.getItem === 'function') return host.getItem(k);
    const storage = getSdk()?.storage;
    if (storage) return null;
    const ls = globalThis.localStorage;
    return ls && typeof ls.getItem === 'function' ? ls.getItem(k) : null;
  } catch { return null; }
}
function storeSet(k, v) {
  try {
    const host = globalThis.__ogSdkStorage;
    if (host && typeof host.setItem === 'function') { host.setItem(k, v); return; }
    const storage = getSdk()?.storage;
    if (storage) return;
    const ls = globalThis.localStorage;
    if (ls && typeof ls.setItem === 'function') ls.setItem(k, v);
  } catch {}
}
function loadSave() {
  let raw = null, legacy = 0;
  raw = storeGet(SAVE_KEY); legacy = parseInt(storeGet(LEGACY_KEY) || '0', 10) || 0;
  save = normalizeSave(raw, legacy);
  best = save.best; coins = save.credits; upgrades = { ...save.upgrades };
  if (!raw && legacy > 0 && !testing) storeSet(SAVE_KEY, JSON.stringify(save));
}
function persist() {
  save.credits = coins; save.upgrades = { ...upgrades }; save.best = Math.max(save.best, best);
  if (testing) return;
  storeSet(SAVE_KEY, JSON.stringify(save));
  storeSet(LEGACY_KEY, String(save.best));
}

let phase = 'ready', battle = false, battleClock = 0, elapsed = 0, time = 0, scroll = 0;
let floor = 0, run = null, curTheme = null;
let army = 0, incidents = 0, gateIdx = 0, overdriveCharge = 0, overdriveUntil = 0, undoLeft = 1, tokenBonus = 0, tapBonus = 0;
let score = 0, newBest = false, lastResult = null, endT = 0;
let heroX = 0, heroTarget = 0, heroVX = 0, prevHeroX = 0, keyDir = 0, activePointer = null, dragStartX = 0, dragStartHero = 0;
let history = [], visCount = 0, overlayTimer = 0;
let shake = 0, flashAmt = 0, flashColor = '255,255,255', camBattle = 0, tapReadyAt = 0, lastBossSfx = 0, popN = 0;
let heroPop = 0, crowdPulse = 0, bossHit = 0, deployBeam = null, heroHop = 0;
let gates = [], hazards = [], tokens = [], boss = null, debris = null;
let armyShown = 0, lastArmyTxt = '', lastOdTxt = '', lastNextTxt = '', nextHintAt = 0, lastStreakTxt = '';
const HERO_MAX = 2.2, LANE_X = 1.75, PLAYER_Z = 0.2, GATE_W = 2.72, GATE_H = 2.92, FIRST_GATE_Z = -15, GATE_GAP = 8.5;
const BATTLE_MS = 3.2, BOSS_FAR_Z = -46, BOSS_BATTLE_Z = -8.4;
const gateZ = (i) => FIRST_GATE_Z - i * GATE_GAP;

const THEMES = {
  office:     { sky: 0x1c1612, fog: 0x1c1612, a: 0xffb38a, b: 0xff6a3d, label: 'Office' },
  server:     { sky: 0x12161a, fog: 0x12161a, a: 0x9fd8c0, b: 0xf0b95a, label: 'Server room' },
  datacenter: { sky: 0x1b1612, fog: 0x1b1612, a: 0xf0b95a, b: 0xff6a3d, label: 'Datacenter' },
  cloud:      { sky: 0x121a21, fog: 0x121a21, a: 0xb9d4ee, b: 0x9fd8c0, label: 'Cloud' },
  ailab:      { sky: 0x1b1419, fog: 0x1b1419, a: 0xe8a7c8, b: 0xf0b95a, label: 'AI lab' },
};

const termLevel = () => Math.max(0, Math.min(2, upgrades.term || 0));
const overdriveActive = () => overdriveUntil > elapsed && phase === 'playing';

/* =====================================================================
   DOM feedback: pops, flash, toasts, screens
   ===================================================================== */
function popText(text, cls = 'cyan', small = false) {
  const d = document.createElement('div');
  d.className = 'pop ' + cls + (small ? ' small' : '');
  d.textContent = text;
  d.style.top = (small ? 24 + (popN % 3) * 4 : 29 + (popN % 3) * 5) + '%';
  popN++;
  popsEl.appendChild(d);
  while (popsEl.children.length > 4) popsEl.removeChild(popsEl.firstChild);
  setTimeout(() => { if (d.parentNode) d.parentNode.removeChild(d); }, 1100);
}
function flash(color, amt) { flashColor = color; flashAmt = Math.max(flashAmt, save.settings.reduceMotion ? amt * 0.35 : amt); }
function toast(html, ms = 2600) {
  const d = document.createElement('div');
  d.className = 'toast';
  d.innerHTML = html;
  toastsEl.appendChild(d);
  while (toastsEl.children.length > 3) toastsEl.removeChild(toastsEl.firstChild);
  setTimeout(() => { d.classList.add('out'); setTimeout(() => { if (d.parentNode) d.parentNode.removeChild(d); }, 260); }, ms);
}
function updateScreens() {
  const show = (el, on) => el.classList.toggle('hidden', !on);
  show(scrLoad, !loaded);
  show(scrHome, loaded && phase === 'ready' && !page);
  show(hudEl, loaded && phase === 'playing' && !page);
  for (const k of Object.keys(PAGES)) show(PAGES[k], loaded && page === k);
  show(scrPause, loaded && phase === 'playing' && paused && !page);
  show(scrWin, loaded && phase === 'win' && !page && !paused);
  show(scrLoss, loaded && phase === 'loss' && !page);
}
/* =====================================================================
   ===================================================================== */
let renderer = null, scene = null, camera = null, composer = null, bloomPass = null;
let env = null, railL = null, railR = null, dust = null, dustData = [], dustGeo = null, heroLight = null, bossLight = null, horizonRing = null;
let groundTex = null, groundMat = null, groundMesh = null, gridMat = null, groundTileLen = 4.2, groundFloorSet = null, envRT = null, envTex = null;
let hemiLight = null, dirLight = null, fillLight = null, keyLight = null;
let hero = null, aura = null, crowdShadows = null, heroAnim = null, crowdActors = [];
let bossEyeMat = null, bossLights = null, bossUfos = [];
let particles = null, pData = [], pPos = null, pCol = null;
let appW = 360, appH = 640, curThemeName = 'office';
const ENV_SPACING = 7.5, ENV_COUNT = 16, DUST_N = 110, PART_N = 150, CROWD_MAX = 44, HERO_SCALE = 2.5, CROWD_SCALE = 1.16;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _e = new THREE.Euler(), _c = new THREE.Color(), _v = new THREE.Vector3();
const texCache = new Map();
const canRender = (() => {
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); return true; }
  catch (e) { renderer = null; return false; }
})();

/* ---------- Kenney CC0 models + textures (assets/models/CREDITS.md) ---------- */
const MINI_NAMES = ['robot', 'worker', 'male-a', 'male-b', 'male-c', 'female-a', 'female-b', 'female-c', 'male-d'];
const CROWD_TYPES = ['worker', 'male-a', 'male-b', 'male-c', 'female-a', 'female-b', 'female-c', 'male-d'];
const KIT_FILES = {
  tower: ['tower-square-bottom-b', 'tower-square-build-a', 'tower-square-build-c', 'tower-square-middle-c', 'tower-square-top-a', 'tower-square-roof-c', 'tower-round-crystals', 'detail-crystal', 'enemy-ufo-a', 'enemy-ufo-b', 'enemy-ufo-c', 'enemy-ufo-d'],
  space: ['computer', 'computer-wide', 'computer-system', 'display-wall-wide', 'container', 'container-tall', 'table-display-planet', 'wall-pillar', 'wall-window', 'pipe', 'pipe-ring-colored'],
  factory: ['machine', 'conveyor-long', 'box-small', 'box-large', 'crane', 'hopper-square'],
};
const MK = { mini: {}, kit: { tower: {}, space: {}, factory: {} }, key: {}, ready: false };
const KIT_MATS = {};
let MINI_MAT = null, bossMat = null, tokenMat = null;
const gltfLoader = new GLTFLoader();
const texLoader = new THREE.TextureLoader();
const PBR = { wood: null, tile: null, hdr: null, woodSet: null, tileSet: null };
// Real-scale PBR props (Polyhaven CC0, 1k glTF) that dress the corridor edges beside the Kenney kit
const REAL = { chair: null, barrel: null, plant: null };
const REAL_PROPS = [
  { key: 'chair', s: 2.6, ax: 5.05 },
  { key: 'barrel', s: 2.9, ax: 4.8 },
  { key: 'plant', s: 7.0, ax: 4.85 },
];
function buildRealProps() {
  if (!env) return;
  let idx = 0;
  for (let i = 0; i < ENV_COUNT; i++) {
    const zc = 4 - i * ENV_SPACING;
    for (const side of [-1, 1]) {
      if ((i + (side > 0 ? 1 : 0)) % 2 === 0) continue; // one side per bay, alternating
      const p = REAL_PROPS[idx % REAL_PROPS.length];
      const src = REAL[p.key]; if (!src) { idx++; continue; }
      const o = src.scene.clone(true);
      o.traverse((c) => {
        if (!c.isMesh) return;
        c.frustumCulled = false; c.castShadow = true; c.receiveShadow = true;
        const ms = Array.isArray(c.material) ? c.material : [c.material];
        for (const m of ms) if (m) { m.envMapIntensity = 1.05; m.needsUpdate = true; }
      });
      o.position.set(side * p.ax, 0, zc + (idx % 2 ? 1.6 : -1.9));
      o.rotation.y = -side * Math.PI / 2 + ((idx % 3) - 1) * 0.32;
      o.scale.setScalar(p.s);
      env.add(o); idx++;
    }
  }
}
const GROUND_STYLE = {
  office:     { set: 'wood', tint: 0xffffff, env: 0.42 },
  server:     { set: 'tile', tint: 0x8ea6a2, env: 0.36 },
  datacenter: { set: 'tile', tint: 0xc7ab8c, env: 0.36 },
  cloud:      { set: 'tile', tint: 0x92a8bf, env: 0.36 },
  ailab:      { set: 'wood', tint: 0xe2c2b2, env: 0.4 },
};

let loadTotal = 0, loadDone = 0, loadFailed = 0, loadPctShown = -1;
function setLoadProgress(pct, label) {
  pct = clamp(Math.round(pct), 0, 100);
  const f = $('load-fill'); if (f) f.style.width = pct + '%';
  const p = $('load-pct'); if (p) p.textContent = pct + '%';
  const s = $('load-status'); if (s && label) s.textContent = label;
  loadPctShown = pct;
}
function tickLoad() {
  const pct = loadTotal ? Math.round((loadDone / loadTotal) * 100) : 0;
  setLoadProgress(pct, pct < 45 ? 'Loading models' : pct < 90 ? 'Filling the office' : 'Warming up');
}
function loadGLB(url, done) {
  loadTotal++;
  return gltfLoader.loadAsync(url).then((g) => {
    try { done(g); } catch (e) { loadFailed++; console.warn('[asset]', url, (e && e.message) || e); }
    loadDone++; tickLoad();
  }, (e) => { loadFailed++; console.warn('[asset]', url, (e && e.message) || e); loadDone++; tickLoad(); });
}
function loadPbrTexture(url, srgb) {
  loadTotal++;
  return texLoader.loadAsync(url).then((t) => {
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
    loadDone++; tickLoad(); return t;
  }, (e) => { console.warn('[texture]', url, (e && e.message) || e); loadDone++; tickLoad(); return null; });
}
function loadPbrSet(name) {
  return Promise.all([
    loadPbrTexture('./assets/textures/' + name + '_diff.jpg', true),
    loadPbrTexture('./assets/textures/' + name + '_nor.jpg', false),
    loadPbrTexture('./assets/textures/' + name + '_rough.jpg', false),
    loadPbrTexture('./assets/textures/' + name + '_ao.jpg', false),
  ]).then(([diff, nor, rough, ao]) => ({ diff, nor, rough, ao }));
}
function loadHdr(url) {
  loadTotal++;
  return new HDRLoader().loadAsync(url).then((t) => { loadDone++; tickLoad(); return t; },
    (e) => { console.warn('[hdr]', url, (e && e.message) || e); loadDone++; tickLoad(); return null; });
}

function applyPbrAssets() {
  if (!renderer) return;
  if (PBR.hdr && !envRT) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      envRT = pmrem.fromEquirectangular(PBR.hdr).texture;
      pmrem.dispose();
      PBR.hdr.dispose();
      envTex = envRT;
      scene.environment = envRT;
      scene.background = envRT;
      scene.backgroundBlurriness = 0.74;
      scene.backgroundIntensity = 0.26;
    } catch (e) { console.warn('[env]', (e && e.message) || e); }
  }
  const prep = (set, rx, ry) => {
    if (!set || !set.diff) return null;
    for (const k of ['diff', 'nor', 'rough', 'ao']) if (set[k]) { set[k].repeat.set(rx, ry); set[k].needsUpdate = true; }
    return set;
  };
  PBR.woodSet = prep(PBR.wood, 10, 60);
  PBR.tileSet = prep(PBR.tile, 11, 62);
  applyGroundForTheme(curThemeName);
}
function applyGroundForTheme(name) {
  const st = GROUND_STYLE[name] || GROUND_STYLE.office;
  const set = st.set === 'wood' ? PBR.woodSet : PBR.tileSet;
  groundFloorSet = (set && set.diff) ? set : null;
  groundTileLen = st.set === 'wood' ? 250 / 60 : 250 / 62;
  if (!groundMat || !groundFloorSet) return;
  groundMat.map = set.diff; groundMat.normalMap = set.nor || null; groundMat.roughnessMap = set.rough || null; groundMat.aoMap = set.ao || null;
  groundMat.color.setHex(st.tint);
  groundMat.normalScale.set(1.15, 1.15);
  groundMat.needsUpdate = true;
  if (scene && scene.environment) scene.environmentIntensity = st.env;
}
function normalizeFootprint(obj) {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj), c = box.getCenter(new THREE.Vector3());
  const wrap = new THREE.Group();
  obj.position.x -= c.x; obj.position.z -= c.z; obj.position.y -= box.min.y;
  wrap.add(obj);
  return wrap;
}
function firstMaterial(obj) { let m = null; obj.traverse((o) => { if (!m && o.isMesh && o.material) m = o.material; }); return m; }

async function loadAssets() {
  const fontsP = (document.fonts && document.fonts.load)
    ? Promise.all([document.fonts.load('800 40px "Bricolage Grotesque"'), document.fonts.load('700 40px "Bricolage Grotesque"'), document.fonts.load('600 40px "Instrument Sans"'), document.fonts.load('700 40px "Instrument Sans"')]).catch(() => {})
    : Promise.resolve();
  const jobs = [];
  const job = (url, done) => jobs.push(loadGLB(url, done));
  setLoadProgress(0, 'Loading models');
  for (const n of MINI_NAMES) job('./assets/models/mini/character-' + n + '.glb', (g) => { MK.mini[n] = g; });
  for (const kit of Object.keys(KIT_FILES)) for (const n of KIT_FILES[kit]) job('./assets/models/' + kit + '/' + n + '.glb', (g) => { MK.key[kit + '/' + n] = g; });
  loadTotal++;
  fontsP.then(() => { loadDone++; tickLoad(); });
  loadTotal += 3;
  const realP = (path, key) => gltfLoader.loadAsync(path).then((g) => { REAL[key] = g; loadDone++; tickLoad(); },
    (e) => { console.warn('[real]', path, (e && e.message) || e); loadDone++; tickLoad(); });
  const pbrP = Promise.all([
    loadPbrSet('floor_wood'), loadPbrSet('floor_tile'), loadHdr('./assets/env/studio_warm_1k.hdr'),
    realP('./assets/models/real/modern_arm_chair_01/modern_arm_chair_01_1k.gltf', 'chair'),
    realP('./assets/models/real/Barrel_01/Barrel_01_1k.gltf', 'barrel'),
    realP('./assets/models/real/potted_plant_04/potted_plant_04_1k.gltf', 'plant'),
  ]);
  const [, , pbrRes] = await Promise.all([Promise.all(jobs), fontsP, pbrP]);
  if (pbrRes) { PBR.wood = pbrRes[0]; PBR.tile = pbrRes[1]; PBR.hdr = pbrRes[2]; }
  clearTexCache();
  for (const kit of Object.keys(KIT_FILES)) {
    if (!KIT_MATS[kit]) {
      let base = null;
      for (const n of KIT_FILES[kit]) { const g = MK.key[kit + '/' + n]; if (g) { base = base || firstMaterial(g.scene); MK.kit[kit][n] = g; } }
      if (!base) continue;
      base.roughness = 0.66; base.metalness = 0.14; base.envMapIntensity = 0.85;
      base.color.setHex(0xd9c9b8); // warm paper-grade tint: mutes the pastel kit so gate cards and the hero read first
      base.emissiveMap = base.map; base.emissive = new THREE.Color(0xffffff); base.emissiveIntensity = 0.03;
      base.needsUpdate = true;
      KIT_MATS[kit] = base;
      for (const n of KIT_FILES[kit]) {
        const g = MK.kit[kit][n]; if (!g) continue;
        g.scene.traverse((o) => { if (o.isMesh) o.material = base; });
        MK.kit[kit][n] = normalizeFootprint(g.scene);
      }
    }
  }
  if (!MINI_MAT) {
    let mb = null;
    for (const n of MINI_NAMES) { const g = MK.mini[n]; if (g) mb = mb || firstMaterial(g.scene); }
    if (mb) {
      mb.roughness = 0.64; mb.metalness = 0.06; mb.envMapIntensity = 0.85;
      mb.color.setHex(0xcfc2b2); // muted warm paper tint so gate cards and the hero silhouette read first
      mb.emissiveMap = mb.map; mb.emissive = new THREE.Color(0xffffff); mb.emissiveIntensity = 0.02;
      mb.needsUpdate = true;
      MINI_MAT = mb;
      for (const n of MINI_NAMES) { const g = MK.mini[n]; if (g) g.scene.traverse((o) => { if (o.isMesh) { o.material = mb; o.frustumCulled = false; } }); }
    }
  }
  MK.ready = Object.keys(MK.mini).length > 0;
  if (MK.ready && !bossMat) bossMat = tintKitMat('tower', 0xe6d4c6, 0xff6a3d, 0.1);
  if (KIT_MATS.factory && !tokenMat) tokenMat = tintKitMat('factory', 0xfff0d2, 0xf0b95a, 0.3);
  applyPbrAssets();
  buildRealProps();
}
function tintKitMat(kit, colorHex, emissiveHex, intensity) {
  const b = KIT_MATS[kit]; if (!b) return null;
  const m = b.clone();
  if (colorHex != null) m.color.set(colorHex);
  if (emissiveHex != null) m.emissive.set(emissiveHex);
  if (intensity != null) m.emissiveIntensity = intensity;
  return m;
}
function kitClone(cloneKit, name, mat) {
  const src = MK.kit[cloneKit] && MK.kit[cloneKit][name]; if (!src) return null;
  const o = src.clone(true);
  o.traverse((c) => { if (c.isMesh) { c.material = mat || KIT_MATS[cloneKit]; c.frustumCulled = false; } });
  return o;
}
function addPiece(parent, cloneKit, name, x, y, z, s, ry, mat) {
  const o = kitClone(cloneKit, name, mat); if (!o) return null;
  o.position.set(x, y, z); o.scale.setScalar(s == null ? 1 : s); if (ry) o.rotation.y = ry;
  parent.add(o); return o;
}
function bakeKit(kit, items) {
  const mat = KIT_MATS[kit]; if (!mat) return null;
  const geos = [], q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3(), local = new THREE.Matrix4(), world = new THREE.Matrix4();
  for (const it of items) {
    const src = MK.kit[kit][it.n]; if (!src) continue;
    const s = it.s == null ? 1 : it.s; sc.set(it.sx == null ? s : it.sx, it.sy == null ? s : it.sy, it.sz == null ? s : it.sz);
    e.set(it.rx || 0, it.ry || 0, it.rz || 0); q.setFromEuler(e); p.set(it.x, it.y, it.z);
    local.compose(p, q, sc);
    src.updateMatrixWorld(true);
    src.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      let g = o.geometry.clone();
      world.multiplyMatrices(local, o.matrixWorld);
      g.applyMatrix4(world);
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
      g.morphAttributes = {};
      if (g.index) g = g.toNonIndexed();
      geos.push(g);
    });
  }
  if (!geos.length) return null;
  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  if (!merged) return null;
  merged.computeBoundingSphere();
  const mesh = new THREE.Mesh(merged, mat);
  mesh.frustumCulled = false;
  return mesh;
}

function makeGroundTexture() {
  // transparent motion grid laid over the PBR floor: thin seams, stronger every 4th cell
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const g = cv.getContext('2d');
  g.clearRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(245,239,228,0.26)'; g.lineWidth = 2;
  for (let i = 64; i < 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
  g.strokeStyle = 'rgba(245,239,228,0.6)'; g.lineWidth = 4;
  g.strokeRect(2, 2, 252, 252);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(11, 62); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

function buildStaticWorld() {
  hemiLight = new THREE.HemisphereLight(0xfff1dd, 0x2c241d, 0.55); scene.add(hemiLight);
  dirLight = new THREE.DirectionalLight(0xffe6c8, 2.6); dirLight.position.set(-5.5, 10, -11); dirLight.target.position.set(0, 0, -3); scene.add(dirLight); scene.add(dirLight.target);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(1024, 1024);
  const shc = dirLight.shadow.camera; shc.left = -9; shc.right = 9; shc.top = 14; shc.bottom = -10; shc.near = 1; shc.far = 36; shc.updateProjectionMatrix();
  dirLight.shadow.bias = -0.0006; dirLight.shadow.normalBias = 0.035; dirLight.shadow.radius = 2.5;
  fillLight = new THREE.DirectionalLight(0xa9c0d0, 0.32); fillLight.position.set(-7, 5, -4); scene.add(fillLight);
  keyLight = new THREE.PointLight(0xffe9d2, 10, 30, 1.3); keyLight.position.set(0, 5.2, 6.5); scene.add(keyLight);
  heroLight = new THREE.PointLight(0xffc9a8, 2.2, 8, 1.8); heroLight.position.set(0, 2.4, 1.9); scene.add(heroLight);
  bossLight = new THREE.PointLight(0xff6a3d, 22, 28, 1.4); bossLight.position.set(0, 5, -6); scene.add(bossLight);

  // PBR floor: real wood / stone maps, lit and shadowed; transparent motion grid on top
  groundTex = makeGroundTexture();
  groundMat = new THREE.MeshStandardMaterial({ color: 0x2a211b, roughness: 0.82, metalness: 0.04, envMapIntensity: 0.55 });
  const groundGeo = new THREE.PlaneGeometry(44, 250);
  groundGeo.setAttribute('uv1', groundGeo.attributes.uv);
  groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.rotation.x = -Math.PI / 2; groundMesh.position.set(0, 0, -82); groundMesh.receiveShadow = true; scene.add(groundMesh);
  const grid = new THREE.Mesh(new THREE.PlaneGeometry(44, 250), new THREE.MeshBasicMaterial({ map: groundTex, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false }));
  grid.rotation.x = -Math.PI / 2; grid.position.set(0, 0.012, -82); grid.renderOrder = 1; scene.add(grid); gridMat = grid.material;

  // horizon ring
  const ring = new THREE.Mesh(new THREE.RingGeometry(7.2, 7.85, 72), new THREE.MeshBasicMaterial({ color: 0xff6a3d, side: THREE.DoubleSide, transparent: true, opacity: 0.32, toneMapped: false, fog: false, depthWrite: false }));
  ring.position.set(0, 7.5, -64); scene.add(ring);
  horizonRing = ring;

  // scrolling world group: lane rails live here; merged station/factory/tower props join it once models load
  env = new THREE.Group(); scene.add(env);
  const railGeo = new THREE.BoxGeometry(0.12, 0.1, 250);
  railL = new THREE.Mesh(railGeo, new THREE.MeshStandardMaterial({ color: 0xffb38a, emissive: 0xffb38a, emissiveIntensity: 1.5, roughness: 0.35, metalness: 0.1 })); railL.position.set(-3.95, 0.16, -82); env.add(railL);
  railR = new THREE.Mesh(railGeo, new THREE.MeshStandardMaterial({ color: 0xff6a3d, emissive: 0xff6a3d, emissiveIntensity: 1.5, roughness: 0.35, metalness: 0.1 })); railR.position.set(3.95, 0.16, -82); env.add(railR);

  // floating dust / speed motes
  const dp = new Float32Array(DUST_N * 3);
  for (let i = 0; i < DUST_N; i++) {
    const d = { x: (Math.random() * 2 - 1) * 7.5, y: 0.3 + Math.random() * 6.5, z: 4 - Math.random() * 74, sp: 0.4 + Math.random() * 0.9, ph: Math.random() * 6.28 };
    dustData.push(d); dp[i * 3] = d.x; dp[i * 3 + 1] = d.y; dp[i * 3 + 2] = d.z;
  }
  dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xf5dcc8, size: 0.11, transparent: true, opacity: 0.4, depthWrite: false, sizeAttenuation: true }));
  dust.frustumCulled = false; scene.add(dust);
}

/* ---------- scrolling corridor: station wall bays, factory machines, tower crystals ---------- */
function buildEnvironment() {
  if (!env) return;
  const S = { space: [], factory: [], tower: [] };
  const add = (kit, n, side, ax, y, z, s, extra) => {
    const o = { n, x: side * ax, y, z, s, ry: -side * Math.PI / 2 };
    if (extra) Object.assign(o, extra);
    S[kit].push(o);
  };
  for (let i = 0; i < ENV_COUNT; i++) {
    const zc = 4 - i * ENV_SPACING;
    for (const side of [-1, 1]) {
      const face = -side * Math.PI / 2;
      // station wall bay (3 tiles x 2 rows) + overhead pipe run
      for (const dz of [-2.5, 0, 2.5]) {
        add('space', dz === 0 ? 'wall-pillar' : 'wall-window', side, 10.7, 0, zc + dz, 2.5);
        add('space', dz === 0 ? 'wall-pillar' : 'wall-window', side, 10.7, 2.5, zc + dz, 2.5);
      }
      for (let k = 0; k < 6; k++) add('space', k % 3 === 1 ? 'pipe-ring-colored' : 'pipe', side, 9.55, 5.35, zc - 3.1 + k * 1.24, 2.3, { rx: Math.PI / 2, ry: 0 });
      // crystal lamp on the lane edge
      add('tower', 'detail-crystal', side, 4.32, 0, zc + 3.05, 1.9, { ry: 0.6 });
      const v = (i + (side > 0 ? 2 : 0)) % 4;
      if (v === 0) { // dev bay
        add('space', 'computer-system', side, 5.5, 0, zc - 1.9, 2.5);
        add('space', 'computer-wide', side, 5.5, 0, zc + 1.3, 2.6);
        add('space', 'container-tall', side, 7.55, 0, zc + 2.55, 2.3, { ry: face + 0.25 });
        add('space', 'container', side, 7.5, 2.07, zc + 2.55, 2.1, { ry: face - 0.3 });
        add('factory', 'box-small', side, 4.95, 0, zc - 3.25, 1.8, { ry: face + 0.35 });
      } else if (v === 1) { // billboard + machine
        add('space', 'display-wall-wide', side, 5.75, 0, zc - 1.5, 3.3, { ry: face + 0.08 });
        add('factory', 'machine', side, 6.2, 0, zc + 1.8, 2.3);
        add('factory', 'box-small', side, 4.95, 0, zc - 3.25, 1.7, { ry: face - 0.3 });
      } else if (v === 2) { // holo-planet console bay
        add('space', 'container', side, 5.5, 0, zc - 2.1, 2.3);
        add('space', 'table-display-planet', side, 5.5, 1.38, zc - 2.1, 2.9);
        add('space', 'computer', side, 5.4, 0, zc + 0.9, 2.8, { ry: face + 0.25 });
        add('space', 'computer', side, 5.4, 0, zc + 1.95, 2.8, { ry: face - 0.25 });
        add('factory', 'hopper-square', side, 7.7, 0, zc - 2.5, 2.2, { ry: face + 0.4 });
      } else { // conveyor line + crane
        add('factory', 'conveyor-long', side, 5.9, 0, zc + 0.2, 2.2);
        add('factory', 'box-large', side, 5.9, 0.88, zc - 1.3, 1.55, { ry: face + 0.15 });
        add('factory', 'box-small', side, 5.9, 0.88, zc + 0.7, 1.9, { ry: face + 0.5 });
        add('factory', 'box-large', side, 5.9, 0.88, zc + 2.3, 1.35, { ry: face - 0.2 });
        add('factory', 'crane', side, 8.9, 0, zc - 0.6, 2.0);
      }
    }
  }
  for (const kit of Object.keys(S)) {
    const mesh = bakeKit(kit, S[kit]);
    if (mesh) env.add(mesh);
  }
}

/* =====================================================================
   Actors: hero, animated crowd, PROD tower boss, debris, particles
   ===================================================================== */
function setHeroAnim(name, fade = 0.16) {
  if (!heroAnim) return;
  const next = heroAnim.actions[name]; if (!next || heroAnim.cur === name) return;
  const prev = heroAnim.actions[heroAnim.cur];
  next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1);
  if (prev && fade > 0) prev.fadeOut(fade);
  else if (prev) prev.stop();
  next.fadeIn(fade > 0 ? fade : 0.0001).play();
  heroAnim.cur = name;
}

function buildHero() {
  const g = new THREE.Group();
  const src = MK.mini.robot;
  if (src) {
    const model = skClone(src.scene);
    model.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.material = MINI_MAT || o.material; o.castShadow = true; } });
    model.scale.setScalar(HERO_SCALE);
    g.add(model);
    const mixer = new THREE.AnimationMixer(model);
    const actions = {};
    for (const nm of ['idle', 'sprint', 'emote-yes', 'die']) {
      const clip = THREE.AnimationClip.findByName(src.animations, nm);
      if (!clip) continue;
      const a = mixer.clipAction(clip);
      if (nm === 'die') { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
      actions[nm] = a;
    }
    heroAnim = { mixer, actions, cur: '' };
    setHeroAnim('idle', 0);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffb38a, toneMapped: false, fog: false }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.07; g.add(ring);
  const glow = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.055, 8, 40), new THREE.MeshBasicMaterial({ color: 0xf0b95a, toneMapped: false, fog: false }));
  glow.rotation.x = Math.PI / 2; glow.position.y = 0.1; glow.visible = false; g.add(glow);
  g.userData.ring = ring; g.userData.glow = glow;
  return g;
}

const crowdSlots = (() => {
  const rows = [3, 4, 5, 5, 6, 6, 5, 5, 5];
  const out = [];
  rows.forEach((n, r) => {
    const z = 0.98 + r * 0.32;
    const sp = Math.min(0.58, 2.55 / Math.max(1, n - 1));
    for (let c = 0; c < n && out.length < CROWD_MAX; c++) out.push({ x: (c - (n - 1) / 2) * sp + (r % 2 ? sp * 0.42 : 0), z, p: out.length * 1.71, s: 0.94 + ((out.length * 37) % 11) * 0.016 });
  });
  return out;
})();

function buildCrowd() {
  if (!crowdActors.length) {
    for (let i = 0; i < CROWD_MAX; i++) {
      const type = CROWD_TYPES[i % CROWD_TYPES.length];
      const src = MK.mini[type]; if (!src) continue;
      const model = skClone(src.scene);
      model.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.material = MINI_MAT || o.material; o.castShadow = true; } });
      model.scale.setScalar(CROWD_SCALE);
      const root = new THREE.Group(); root.add(model); root.visible = false;
      const mixer = new THREE.AnimationMixer(model);
      const clip = THREE.AnimationClip.findByName(src.animations, 'sprint') || src.animations[0];
      let act = null;
      if (clip) { act = mixer.clipAction(clip); act.play(); act.time = Math.random() * clip.duration; act.timeScale = 0.92 + (i % 5) * 0.07; mixer.update(0); }
      scene.add(root);
      crowdActors.push({ root, mixer, act });
    }
  }
  if (!crowdShadows) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const shTex = new THREE.CanvasTexture(cv);
    crowdShadows = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.25, 0.8), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, toneMapped: false, fog: false }), CROWD_MAX + 1);
    crowdShadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage); crowdShadows.frustumCulled = false; crowdShadows.renderOrder = 1;
    _m.makeScale(0, 0, 0); for (let i = 0; i <= CROWD_MAX; i++) crowdShadows.setMatrixAt(i, _m);
    scene.add(crowdShadows);
  }
}

function buildBoss() {
  const g = new THREE.Group();
  const U = 1.62, U2 = 1.05, by = 0.95, mat = bossMat || KIT_MATS.tower;
  // base platform
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x2b241e, roughness: 0.6, metalness: 0.2, emissive: 0x3a1c0e, emissiveIntensity: 0.35 });
  const p1 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.5, 4.0), baseMat); p1.position.y = 0.25; g.add(p1);
  const p2 = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.45, 3.2), baseMat); p2.position.y = 0.72; g.add(p2);
  const trimMat = new THREE.MeshBasicMaterial({ color: 0xff6a3d, toneMapped: false, fog: false });
  const trim = new THREE.Mesh(new THREE.BoxGeometry(7.26, 0.07, 0.07), trimMat); trim.position.set(0, 0.5, 2.02); g.add(trim);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.07, 8, 48), trimMat); halo.rotation.x = Math.PI / 2; halo.position.y = 0.05; g.add(halo);
  // centre keep
  addPiece(g, 'tower', 'tower-square-bottom-b', 0, by, 0, U, 0, mat);
  addPiece(g, 'tower', 'tower-square-build-a', 0, by + 0.5 * U, 0, U, 0, mat);
  addPiece(g, 'tower', 'tower-square-build-c', 0, by + 1.5 * U, 0, U, 0, mat);
  addPiece(g, 'tower', 'tower-square-middle-c', 0, by + 2.5 * U, 0, U, 0, mat);
  addPiece(g, 'tower', 'tower-square-top-a', 0, by + 3.0 * U, 0, U, 0, mat);
  addPiece(g, 'tower', 'tower-square-roof-c', 0, by + 3.5 * U, 0, U, 0, mat);
  const crown = addPiece(g, 'tower', 'tower-round-crystals', 0, by + 4.71 * U, 0, 1.3, 0, mat);
  if (crown) g.userData.crown = crown;
  // side spires
  for (const sx of [-1, 1]) {
    const x = sx * 2.08;
    addPiece(g, 'tower', 'tower-square-bottom-b', x, by, 0, U2, 0, mat);
    addPiece(g, 'tower', 'tower-square-build-c', x, by + 0.5 * U2, 0, U2, 0, mat);
    addPiece(g, 'tower', 'tower-square-top-a', x, by + 1.5 * U2, 0, U2, 0, mat);
    addPiece(g, 'tower', 'tower-square-roof-c', x, by + 2.0 * U2, 0, U2, 0, mat);
    addPiece(g, 'tower', 'detail-crystal', sx * 2.62, 0.5, 1.3, 1.9, sx * 0.4, mat);
    addPiece(g, 'tower', 'detail-crystal', sx * 2.62, 0.5, -1.3, 1.9, -sx * 0.4, mat);
    addPiece(g, 'tower', 'tower-round-crystals', sx * 3.12, 0.5, 0.2, 1.1, sx * 0.5, mat);
  }
  // angry eyes on the keep
  bossEyeMat = new THREE.MeshBasicMaterial({ color: 0xff6a3d, toneMapped: false, fog: false });
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.2, 0.08), bossEyeMat);
    eye.position.set(sx * 0.34, by + 2.12 * U, 0.62 * U); eye.rotation.z = sx * -0.34; g.add(eye);
  }
  // PROD server LED matrix
  const cols = [0xff6a3d, 0xf0b95a, 0x7fd1b4, 0xf5efe4];
  const cells = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) cells.push({ r, c });
  bossLights = new THREE.InstancedMesh(new THREE.BoxGeometry(0.125, 0.125, 0.06), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), cells.length);
  _q.identity(); _s.set(1, 1, 1);
  cells.forEach((cell, i) => {
    _p.set(-0.5 + cell.c * 0.167, by + 0.3 * U + 0.28 + cell.r * 0.27, 0.64 * U);
    _m.compose(_p, _q, _s);
    bossLights.setMatrixAt(i, _m); bossLights.setColorAt(i, _c.setHex(cols[(cell.r * 3 + cell.c) % 4]));
  });
  bossLights.instanceColor.needsUpdate = true; g.add(bossLights);
  // PROD nameplate on the base
  const pcv = document.createElement('canvas'); pcv.width = 512; pcv.height = 192;
  const pg = pcv.getContext('2d');
  pg.fillStyle = 'rgba(23,20,15,0.94)'; roundRectPath(pg, 6, 6, 500, 180, 40); pg.fill();
  pg.lineWidth = 10; pg.strokeStyle = '#ff6a3d'; roundRectPath(pg, 10, 10, 492, 172, 36); pg.stroke();
  pg.fillStyle = '#f5efe4'; pg.textAlign = 'center'; pg.textBaseline = 'middle';
  pg.font = '800 122px ' + FONT_D; pg.fillText('PROD', 256, 104);
  const ptex = new THREE.CanvasTexture(pcv); ptex.colorSpace = THREE.SRGBColorSpace;
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.0), new THREE.MeshBasicMaterial({ map: ptex, transparent: true, toneMapped: false, fog: false, depthWrite: false }));
  plaque.position.set(0, 1.02, 2.06); plaque.rotation.x = -0.5; plaque.renderOrder = 2; g.add(plaque);
  // UFO squadron
  ['enemy-ufo-a', 'enemy-ufo-b', 'enemy-ufo-c', 'enemy-ufo-d'].forEach((un, i) => {
    const u = kitClone('tower', un, KIT_MATS.tower); if (!u) return;
    u.scale.setScalar(1.25); g.add(u);
    bossUfos.push({ obj: u, a: i * Math.PI / 2 + 0.4, r: 3.3 + (i % 2) * 0.55, y: 4.6 + (i % 2) * 0.9, sp: (i % 2 ? -1 : 1) * (0.55 + i * 0.07) });
  });
  // deploy beam: only lit during the clash
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 1.7, 17, 14, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xff6a3d, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false })
  );
  beam.position.set(0, 8.4, 2.15); beam.visible = false; g.add(beam); g.userData.beam = beam;
  g.traverse((o) => { if (o.isMesh && o.material && o.material.isMeshStandardMaterial) o.castShadow = true; });
  g.position.set(0, 0, BOSS_FAR_Z);
  return g;
}

const DEBRIS_N = 46;
function buildDebris() {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.36, 0.36, 0.36),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0.1, emissive: 0x2a160c, emissiveIntensity: 0.35 }), DEBRIS_N);
  const cols = [0xc9b8a0, 0xf5efe4, 0xff6a3d, 0xb63a2f, 0xf0b95a, 0x1e6b56];
  for (let i = 0; i < DEBRIS_N; i++) { mesh.setColorAt(i, _c.setHex(cols[i % cols.length])); _m.makeScale(0, 0, 0); mesh.setMatrixAt(i, _m); }
  mesh.instanceColor.needsUpdate = true; mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh);
  return { mesh, items: [], t: 0, active: 0 };
}

function buildParticles() {
  pPos = new Float32Array(PART_N * 3); pCol = new Float32Array(PART_N * 3);
  for (let i = 0; i < PART_N; i++) { pData.push({ life: 0, max: 1, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, r: 0, g: 0, b: 0 }); pPos[i * 3 + 1] = -999; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  particles = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.26, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, sizeAttenuation: true }));
  particles.frustumCulled = false; scene.add(particles);
}
let pCursor = 0;
function burst(x, y, z, count, hex, speed, up = 1) {
  if (!particles) return;
  if (save.settings.reduceMotion) count = Math.max(2, count >> 2);
  _c.setHex(hex);
  for (let k = 0; k < count; k++) {
    const p = pData[pCursor]; const i = pCursor; pCursor = (pCursor + 1) % PART_N;
    const a = Math.random() * Math.PI * 2, el = (Math.random() - 0.3) * 1.2, sp = speed * (0.35 + Math.random() * 0.85);
    p.x = x; p.y = y; p.z = z; p.vx = Math.cos(a) * sp; p.vy = Math.abs(Math.sin(el)) * sp * up + 0.4; p.vz = Math.sin(a) * sp * 0.5;
    p.life = p.max = 0.45 + Math.random() * 0.45; p.r = _c.r; p.g = _c.g; p.b = _c.b;
    pCol[i * 3] = p.r; pCol[i * 3 + 1] = p.g; pCol[i * 3 + 2] = p.b;
  }
}
function stepParticles(dt) {
  if (!particles) return;
  let any = false;
  for (let i = 0; i < PART_N; i++) {
    const p = pData[i];
    if (p.life <= 0) continue;
    any = true;
    p.life -= dt;
    if (p.life <= 0) { pPos[i * 3 + 1] = -999; continue; }
    p.vy -= 5.5 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    if (p.y < 0.05) { p.y = 0.05; p.vy *= -0.4; }
    pPos[i * 3] = p.x; pPos[i * 3 + 1] = p.y; pPos[i * 3 + 2] = p.z;
  }
  particles.geometry.attributes.position.needsUpdate = true;
  particles.geometry.attributes.color.needsUpdate = true;
  if (any) particles.material.opacity = 0.95;
}

/* =====================================================================
   Gate, token and firewall visuals
   ===================================================================== */
const FONT_D = '"Bricolage Grotesque", "Arial Black", system-ui, sans-serif';
const FONT_B = '"Instrument Sans", system-ui, sans-serif';
let gatesGroup = null, tokenGroup = null, hazardGroup = null;
let panelGeo = null, pillarGeo = null, beamGeo = null, frameMat = null;
let goldMat = null, goldGlowMat = null, firewallTex = null, firewallMat = null, hazardRingMat = null;

function roundRectPath(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

function gateTex(op, trap, sub, hidden) {
  const key = op + '|' + (trap ? 1 : 0) + '|' + (hidden ? '?' : sub);
  let t = texCache.get(key); if (t) return t;
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const g = cv.getContext('2d');
  // printed paper card: cream stock, one solid header band, ink type. No glow, no gradient.
  const paper = '#f8f2e6', ink = '#17140f', band = hidden ? '#1b1916' : (trap ? '#b63a2f' : '#1e6b56');
  roundRectPath(g, 10, 10, 492, 492, 46); g.fillStyle = paper; g.fill();
  g.save(); roundRectPath(g, 10, 10, 492, 492, 46); g.clip();
  g.fillStyle = band; g.fillRect(0, 0, 512, 132);
  g.restore();
  roundRectPath(g, 10, 10, 492, 492, 46); g.lineWidth = 12; g.strokeStyle = ink; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#f8f2e6'; g.font = '700 50px ' + FONT_D;
  g.fillText(hidden ? 'GATE' : (trap ? 'TRAP' : 'BOOST'), 256, 70);
  if (hidden) {
    g.fillStyle = ink; g.font = '800 280px ' + FONT_D;
    g.fillText('?', 256, 322);
  } else {
    const fs = op.length <= 2 ? 196 : 150;
    g.font = '800 ' + fs + 'px ' + FONT_D;
    g.fillStyle = trap ? '#8e2a20' : '#143d35';
    g.fillText(op, 256, sub ? 286 : 310);
    if (sub) {
      g.fillStyle = ink; g.font = '700 82px ' + FONT_D;
      g.fillText(sub, 256, 438);
    }
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  texCache.set(key, tex); return tex;
}
function clearTexCache() { for (const t of texCache.values()) { try { t.dispose(); } catch {} } texCache.clear(); }

function makeFirewallTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const g = cv.getContext('2d');
  g.fillStyle = 'rgba(182,58,47,0.2)'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6; i++) {
    g.strokeStyle = 'rgba(255,107,97,0.8)'; g.lineWidth = 6;
    const y = 44 + i * 34; g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
  }
  for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(255,107,97,0.55)'; g.fillRect(26 + i * 52, 36, 4, 184); }
  g.fillStyle = '#b63a2f'; g.fillRect(0, 0, 256, 34); g.fillRect(0, 222, 256, 34);
  g.fillStyle = '#1a0d0b';
  for (let i = -40; i < 300; i += 32) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 16, 0); g.lineTo(i + 4, 34); g.lineTo(i - 12, 34); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(i, 222); g.lineTo(i + 16, 222); g.lineTo(i + 4, 256); g.lineTo(i - 12, 256); g.closePath(); g.fill();
  }
  g.fillStyle = 'rgba(23,20,15,0.72)'; g.fillRect(18, 84, 220, 88);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#f8f2e6'; g.font = '700 34px ' + FONT_D;
  g.fillText('OUTAGE', 128, 112);
  g.font = '800 40px ' + FONT_D; g.fillStyle = '#ffb0a8';
  g.fillText('-12%', 128, 150);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}

function initGateAssets() {
  panelGeo = new THREE.PlaneGeometry(GATE_W, GATE_H);
  pillarGeo = new THREE.BoxGeometry(0.08, 3.24, 0.08);
  beamGeo = new THREE.BoxGeometry(6.68, 0.08, 0.08);
  frameMat = new THREE.MeshBasicMaterial({ color: 0xd9d0bf, toneMapped: false, fog: false });
  gatesGroup = new THREE.Group(); scene.add(gatesGroup);
  tokenGroup = new THREE.Group(); scene.add(tokenGroup);
  hazardGroup = new THREE.Group(); scene.add(hazardGroup);
  goldMat = new THREE.MeshStandardMaterial({ color: 0xf0b95a, metalness: 0.35, roughness: 0.45, emissive: 0x8f5a12, emissiveIntensity: 0.45 });
  goldGlowMat = new THREE.MeshBasicMaterial({ color: 0xf0b95a, toneMapped: false, fog: false });
  firewallTex = makeFirewallTexture();
  firewallMat = new THREE.MeshBasicMaterial({ map: firewallTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
  hazardRingMat = new THREE.MeshBasicMaterial({ color: 0xff6b61, toneMapped: false, fog: false });
}

function clearChildren(group) { if (!group) return; while (group.children.length) group.remove(group.children[0]); }

function buildGates() {
  clearChildren(gatesGroup);
  gates = run.rows.map((ops, i) => {
    const g = { i, ops, z: gateZ(i), passed: false, offsetX: 0, flash: 0, fade: 1, grp: null, panels: [], fmat: null, deco: [] };
    if (!renderer || !MK.ready) return g;
    const grp = new THREE.Group(); grp.position.z = g.z;
    const fmat = frameMat.clone(); fmat.transparent = true; g.fmat = fmat;
    for (const px of [-3.36, 3.36]) { const p = new THREE.Mesh(pillarGeo, fmat); p.position.set(px, 1.62, 0); grp.add(p); }
    const beam = new THREE.Mesh(beamGeo, fmat); beam.position.set(0, 3.24, 0); grp.add(beam);
    for (let lane = 0; lane < 2; lane++) {
      const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: true, side: THREE.DoubleSide, fog: false, toneMapped: false });
      const mesh = new THREE.Mesh(panelGeo, mat); mesh.position.set(lane === 0 ? -1.74 : 1.74, 1.62, 0); mesh.renderOrder = 4; grp.add(mesh);
      g.panels.push({ mesh, mat, key: '' });
    }
    gatesGroup.add(grp); g.grp = grp;
    return g;
  });
  updateGateLabels();
}

function buildTokens() {
  clearChildren(tokenGroup); tokens = [];
  for (let i = 0; i < run.tokens.length; i++) {
    const tk = run.tokens[i];
    const z = gateZ(tk.afterGate) - GATE_GAP * 0.5;
    const t = { lane: tk.lane, afterGate: tk.afterGate, z, grp: null, resolved: false, i };
    if (renderer && MK.ready) {
      const grp = new THREE.Group(); grp.position.set(tk.lane === 0 ? -LANE_X : LANE_X, 1.08, z);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 28), goldGlowMat); ring.rotation.x = Math.PI / 2; ring.position.y = -0.95; grp.add(ring);
      const box = kitClone('factory', 'box-small', tokenMat || undefined);
      if (box) { box.scale.setScalar(1.9); box.position.y = -0.52; grp.add(box); }
      else { const oct = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), goldMat); oct.scale.set(1, 1.35, 1); grp.add(oct); }
      tokenGroup.add(grp); t.grp = grp;
    }
    tokens.push(t);
  }
}

function buildHazards() {
  clearChildren(hazardGroup); hazards = [];
  for (let i = 0; i < run.hazards.length; i++) {
    const hz = run.hazards[i];
    const lane = hz.gap;
    const z = gateZ(hz.afterGate) - GATE_GAP * 0.5;
    const h = { lane, afterGate: hz.afterGate, z, grp: null, resolved: false, hit: false, i, ufo: null, halo: null };
    if (renderer && MK.ready) {
      const grp = new THREE.Group(); grp.position.set(lane === 0 ? -LANE_X : LANE_X, 1.35, z);
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), firewallMat); wall.position.y = 0.1; wall.renderOrder = 3; grp.add(wall);
      const ufo = kitClone('tower', 'enemy-ufo-b', KIT_MATS.tower);
      if (ufo) { ufo.scale.setScalar(2.1); ufo.position.y = 0.78; grp.add(ufo); h.ufo = ufo; }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.055, 8, 30), hazardRingMat); ring.rotation.x = Math.PI / 2; ring.position.y = -1.3; grp.add(ring);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.045, 8, 30), hazardRingMat); halo.position.y = 0.15; grp.add(halo); h.halo = halo;
      hazardGroup.add(grp); h.grp = grp;
    }
    hazards.push(h);
  }
}

/* =====================================================================
   Theme + resize + world init
   ===================================================================== */
function applyTheme(name) {
  curThemeName = THEMES[name] ? name : 'office';
  curTheme = THEMES[curThemeName];
  if (!renderer) return;
  if (!scene.background.isTexture) scene.background.set(curTheme.sky);
  scene.fog.color.set(curTheme.fog);
  railL.material.color.set(curTheme.a); railL.material.emissive.set(curTheme.a);
  railR.material.color.set(curTheme.b); railR.material.emissive.set(curTheme.b);
  horizonRing.material.color.set(curTheme.b);
  heroLight.color.set(curTheme.a);
  applyGroundForTheme(curThemeName);
  const ca = new THREE.Color(curTheme.a), cb = new THREE.Color(curTheme.b);
  for (const kit of ['space', 'factory']) {
    const m = KIT_MATS[kit]; if (!m) continue;
    m.emissive.setRGB(1, 1, 1).lerp(ca, 0.2).lerp(cb, 0.06); m.emissiveIntensity = 0.1;
  }
}

function resize() {
  const r = app.getBoundingClientRect();
  appW = Math.max(1, r.width); appH = Math.max(1, r.height);
  root.style.setProperty('--s', (appW / 100) + 'px');
  if (!renderer) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.8);
  renderer.setPixelRatio(dpr); renderer.setSize(appW, appH, false);
  if (composer) { composer.setPixelRatio(dpr); composer.setSize(appW, appH); }
  if (camera) { camera.aspect = appW / appH; camera.updateProjectionMatrix(); }
}
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 60));

/* =====================================================================
   Renderer + world bootstrap
   ===================================================================== */
if (canRender) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  scene = new THREE.Scene(); scene.background = new THREE.Color(THEMES.office.sky); scene.fog = new THREE.Fog(THEMES.office.fog, 36, 98);
  camera = new THREE.PerspectiveCamera(58, 9 / 16, 0.1, 240); camera.position.set(0, 4.6, 8.2); camera.lookAt(0, 1.05, -4);
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  bloomPass = new UnrealBloomPass(new THREE.Vector2(360, 640), 0.16, 0.22, 0.94);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
  buildStaticWorld();
  initGateAssets();
  buildParticles();
  debris = buildDebris();
}
function buildWorldActors() {
  if (!canRender || !MK.ready || hero) return;
  buildEnvironment();
  hero = buildHero(); hero.position.set(0, 0, PLAYER_Z); scene.add(hero); aura = hero.userData.glow;
  buildCrowd();
  boss = buildBoss(); scene.add(boss);
  deployBeam = boss.userData.beam || null;
}
function finishLoading(err) {
  if (loaded) return; // assets arriving after the timeout must never reset a live run
  if (err) console.warn('[assets]', err);
  if (!canRender) {
    const le = $('load-error'); if (le) le.classList.remove('hidden');
    const ls = $('load-status'); if (ls) ls.textContent = 'WebGL unavailable';
    return;
  }
  if (!MK.ready) {
    // Required 3D models are not ready yet (slow network, failed request, or blocked CDN/files)
    const slow = !!(err && /timeout/i.test(String(err.message || err)));
    const le = $('load-error');
    if (le) { le.textContent = slow ? 'Still loading the 3D models. This connection is slow.' : 'Some 3D models did not load. Check your connection and retry.'; le.classList.remove('hidden'); }
    const ls = $('load-status'); if (ls) ls.textContent = slow ? 'Still loading' : 'Models failed to load';
    const rb = $('load-retry'); if (rb) rb.classList.remove('hidden');
    return;
  }
  buildWorldActors();
  applyTheme('office');
  // compile-time materials created before the shadow pass exist keep their old program; refresh once
  scene.traverse((o) => { if (o.isMesh && o.material && o.material.isMeshStandardMaterial) o.material.needsUpdate = true; });
  loaded = true;
  setLoadProgress(100, 'Ready');
  window.__vibeReady = true;
  goHome();
}
/* =====================================================================
   HUD
   ===================================================================== */
function refreshHUD() {
  if (!run) return;
  const r = rankInfo(save.highestCleared);
  hudFloor.textContent = run.daily ? 'Daily' : 'Floor ' + (floor + 1);
  hudRank.textContent = r.name;
  hudTheme.textContent = curTheme ? curTheme.label : '';
  hudBoss.textContent = String(incidents);
  hudUndo.textContent = String(undoLeft);
  undoBtn.disabled = !(phase === 'playing' && !paused && !battle && undoLeft > 0 && history.length > 0);
  bossChip.classList.toggle('danger', battle);
  hudEl.classList.toggle('battle', battle);
  banner.classList.toggle('hidden', !(battle && phase === 'playing' && !paused));
  bbArmy.textContent = String(army);
  bbInc.textContent = String(incidents);
  lastOdTxt = ''; lastNextTxt = ''; lastStreakTxt = '';
  if (streakChip && hudStreak) {
    const on = curStreak >= 2;
    streakChip.classList.toggle('on', on);
    if (on) hudStreak.textContent = curStreak + ' streak';
  }
}

function updateHudLive(dt) {
  if (phase === 'ready' || !run) return;
  armyShown += (army - armyShown) * Math.min(1, dt * 11);
  if (Math.abs(armyShown - army) < 0.6) armyShown = army;
  const n = String(Math.round(armyShown));
  if (n !== lastArmyTxt) { lastArmyTxt = n; hudArmy.textContent = n; hudArmy.classList.toggle('big', n.length >= 4); }

  const odActive = overdriveActive();
  let odFrac = overdriveCharge, odTxt;
  if (odActive) { odFrac = Math.max(0, (overdriveUntil - elapsed) / (OVERDRIVE_MS / 1000)); odTxt = 'Momentum active · ' + Math.max(0, overdriveUntil - elapsed).toFixed(1) + 's'; }
  else if (overdriveCharge >= 1) odTxt = 'Momentum ready · tap';
  else odTxt = 'Momentum ' + Math.round(overdriveCharge * 100) + '%';
  odFill.style.width = Math.round(clamp(odFrac, 0, 1) * 100) + '%';
  if (odTxt !== lastOdTxt) {
    lastOdTxt = odTxt; odLabelEl.textContent = odTxt;
    odBtn.classList.toggle('ready', !odActive && overdriveCharge >= 1 && phase === 'playing' && !battle);
    odBtn.classList.toggle('active', odActive);
  }
  odBtn.disabled = !(phase === 'playing' && !paused && !battle && (odActive === false && overdriveCharge >= 1));

  const streakTxt = curStreak >= 2 ? curStreak + ' streak' : '';
  if (streakTxt !== lastStreakTxt) {
    lastStreakTxt = streakTxt;
    streakChip.classList.toggle('on', curStreak >= 2);
    if (streakTxt) hudStreak.textContent = streakTxt;
  }

  if (time - nextHintAt > 0.05) {
    nextHintAt = time;
    let hint = '';
    if (battle) hint = 'Prod ' + incidents + (tapBonus > 0 ? '  +' + Math.floor(tapBonus) : '');
    else if (phase === 'playing') {
      const g = gates.find((x) => !x.passed);
      if (g) {
        const lane = (heroX - g.offsetX) < 0 ? 0 : 1;
        const sp = gateLabelSpec(g, lane);
        if (sp.hidden) hint = (lane === 0 ? 'Left' : 'Right') + ' lane · hidden';
        else {
          const val = gateResult(run.rows[g.i][lane], army, { term: termLevel(), overdrive: odActive });
          hint = run.rows[g.i][lane] + (sp.showResult ? ' → ' + val : '');
        }
      }
    }
    if (hint !== lastNextTxt) {
      lastNextTxt = hint; hudNext.textContent = hint;
      hudNext.className = '';
      if (hint && gates.length) {
        const g = gates.find((x) => !x.passed);
        if (g && !battle) { const lane = (heroX - g.offsetX) < 0 ? 0 : 1; hudNext.className = isTrap(run.rows[g.i][lane]) ? 'bad' : 'good'; }
      }
    }
  }
  if (battle) {
    bbArmy.textContent = String(army);
    bbInc.textContent = String(incidents);
    bbBonus.textContent = '+' + Math.floor(tapBonus);
    bbFill.style.width = clamp(((army + tapBonus) / Math.max(1, incidents)) * 100, 0, 100) + '%';
    bbFill.classList.toggle('ahead', army + tapBonus > incidents);
  }
}

/* =====================================================================
   Home, lab, handbook, records, settings, daily pages
   ===================================================================== */
function updateWalletUI() {
  const a = $('home-credits'), b = $('lab-credits');
  if (a) a.textContent = fmt(coins);
  if (b) b.textContent = fmt(coins);
}
function renderHome() {
  const r = rankInfo(save.highestCleared);
  updateWalletUI();
  $('home-rank').textContent = r.name;
  $('home-rank-next').textContent = r.next ? 'Next: ' + r.next.name + ' at ' + r.next.need + (r.next.need === 1 ? ' floor' : ' floors') : 'Top of the ladder';
  $('home-rank-fill').style.width = Math.round(r.pct * 100) + '%';
  const need = r.next ? Math.max(1, r.next.need - save.highestCleared) : 0;
  $('home-goal').textContent = r.next
    ? 'Goal: clear ' + need + (need === 1 ? ' more floor' : ' more floors') + ' to reach ' + r.next.name + ' (+' + r.next.reward + ' credits).'
    : 'Goal: you took it public. Chase a higher best team next.';
  $('home-best').textContent = fmt(best);
  $('home-top').textContent = String(save.highestCleared);
  $('home-runs').textContent = fmt(save.runs);
  $('home-log').textContent = r.name + ' \u00b7 ' + save.highestCleared + (save.highestCleared === 1 ? ' floor cleared' : ' floors cleared') + ' \u00b7 ' + fmt(coins) + ' credits';
  $('btn-play').innerHTML = icon('play') + '<span>Play</span>';
}

function upgradeEffectText(id, owned) {
  const def = UPGRADES.find((u) => u.id === id);
  const next = Math.min(def.max, owned + 1);
  const maxed = owned >= def.max;
  const pair = (a, b) => '<b>' + a + ' \u2192 ' + b + '</b>';
  switch (id) {
    case 'seed': return 'Start team ' + (maxed ? '<b>' + startArmyFor({ seed: owned }) + '</b> (max)' : pair(startArmyFor({ seed: owned }), startArmyFor({ seed: next })));
    case 'coffee': return 'Momentum start ' + (maxed ? '<b>' + Math.round(startOverdriveFor({ coffee: owned }) * 100) + '%</b> (max)' : pair(Math.round(startOverdriveFor({ coffee: owned }) * 100) + '%', Math.round(startOverdriveFor({ coffee: next }) * 100) + '%'));
    case 'undo': return 'Rewinds per floor ' + (maxed ? '<b>' + undoCountFor({ undo: owned }) + '</b> (max)' : pair(undoCountFor({ undo: owned }), undoCountFor({ undo: next })));
    case 'term': {
      const pct = (l) => (20 * l) + '%';
      return 'Trap losses cut ' + (maxed ? '<b>' + pct(owned) + '</b> (max)' : pair(pct(owned), pct(next)));
    }
    case 'docs': {
      const lab = (l) => l >= 2 ? 'Both lanes, always' : l === 1 ? 'Your lane, always' : 'Fades after floor 5';
      return 'Gate previews: <b>' + lab(owned) + '</b>' + (maxed ? ' (max)' : ' \u2192 <b>' + lab(next) + '</b>');
    }
    case 'equity': return 'Floor credits ' + (maxed ? '<b>+' + (15 * owned) + '%</b> (max)' : pair('+' + (15 * owned) + '%', '+' + (15 * next) + '%'));
  }
  return def ? def.desc : '';
}

function renderLab() {
  updateWalletUI();
  const grid = $('lab-grid');
  grid.innerHTML = '';
  for (const u of UPGRADES) {
    const owned = upgrades[u.id] || 0, cost = upgradeCost(u.id, owned);
    const can = cost !== null && coins >= cost;
    let pips = '';
    for (let k = 0; k < u.max; k++) pips += '<i class="' + (k < owned ? 'on' : '') + '"></i>';
    const el = document.createElement('div');
    el.className = 'up' + (cost === null ? ' owned-all' : '');
    el.innerHTML = '<div class="up-top"><span class="up-ic">' + icon(UP_ICON[u.id] || 'tune') + '</span><span class="pips">' + pips + '</span></div>'
      + '<div class="up-name">' + u.name + '</div>'
      + '<div class="up-eff">' + upgradeEffectText(u.id, owned) + '</div>'
      + '<button class="up-buy' + (can ? ' can' : '') + '"' + (can ? '' : ' disabled') + '>'
      + '<span>' + (cost === null ? 'Maxed' : owned ? 'Upgrade' : 'Buy') + '</span>'
      + '<span class="cost">' + (cost === null ? icon('check') : icon('coin') + '<span>' + cost + '</span>') + '</span></button>';
    const btn = el.querySelector('.up-buy');
    btn.setAttribute('aria-label', cost === null ? u.name + ' is maxed' : 'Buy ' + u.name + ' for ' + cost + ' credits');
    btn.addEventListener('click', () => { unlockAudio(); if (!buyUpgrade(u.id)) sfx('click'); });
    grid.appendChild(el);
  }
  const note = $('lab-note');
  if (note && $('lab-credits')) note.textContent = 'You have ' + fmt(coins) + ' credits and ' + UPGRADES.reduce((n, u) => n + (upgrades[u.id] || 0), 0) + ' upgrades owned. Everything carries across shifts.';
}

function renderLadder(el) {
  if (!el) return;
  const cur = rankInfo(save.highestCleared).index;
  let html = '';
  for (let i = 0; i < RANKS.length; i++) {
    const r = RANKS[i];
    const cls = i < cur ? 'done' : i === cur ? 'now' : 'locked';
    html += '<div class="ladder-row ' + cls + '"><b>' + r.name + '</b><span>' + (r.need === 0 ? 'Start' : r.need + (r.need === 1 ? ' floor' : ' floors')) + (r.reward ? ' · +' + r.reward : '') + '</span></div>';
  }
  el.innerHTML = html;
}

function renderRecords() {
  const ev = evaluateAchievements(save);
  $('rec-count').textContent = ev.count + ' / ' + ACHIEVEMENTS.length;
  const cells = [
    ['Best team', fmt(best)], ['Floors cleared', fmt(save.highestCleared)], ['Credits earned', fmt(save.totalCoins)],
    ['Daily wins', fmt(save.dailyWins)], ['Best streak', fmt(save.bestStreak)], ['Shifts started', fmt(save.runs)],
  ];
  $('rec-grid').innerHTML = cells.map((c) => '<div class="rec-cell"><span>' + c[0] + '</span><b>' + c[1] + '</b></div>').join('');
  renderLadder($('rec-ranks'));
  $('rec-ach').innerHTML = ev.list.map((a) =>
    '<div class="ach ' + (a.unlocked ? 'on' : 'off') + '"><span class="ach-ic">' + icon(a.unlocked ? 'check' : (ACH_ICON[a.id] || 'star')) + '</span>'
    + '<div class="ach-txt"><b>' + a.name + '</b><span>' + a.desc + '</span></div></div>').join('');
}

function renderSettings() {
  for (const t of document.querySelectorAll('.toggle[data-set]')) t.setAttribute('aria-pressed', String(!!save.settings[t.dataset.set]));
  $('reset-actions').classList.remove('hidden');
  $('reset-confirm').classList.add('hidden');
}
function setSetting(key, val) {
  save.settings[key] = !!val;
  applySettings();
  if (page === 'settings') renderSettings();
  persist();
  return save.settings[key];
}
function toggleSound() { return setSetting('sound', !save.settings.sound); }

function resetProgress() {
  const keptSettings = { ...save.settings };
  save = normalizeSave(JSON.stringify({ settings: keptSettings }), 0);
  best = 0; coins = 0; upgrades = {}; paused = false; page = null; shiftEarned = 0; lastResult = null;
  missions = makeMissions(1); missionCounters = blankCounters(); runTokens = 0; runTokensTotal = 0; runFirewallHit = false; curStreak = 0; runBestStreak = 0; history = []; tokenBonus = 0;
  applySettings(); persist(); goHome();
  toast(icon('check') + '<span>Progress reset. Settings kept.</span>');
  return true;
}

function renderDaily() {
  const key = dateKey();
  const d = new Date();
  $('daily-date').textContent = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  $('daily-seed').textContent = '#' + daySeed(key).toString(16).slice(-6).toUpperCase();
  const today = save.daily && save.daily.date === key ? save.daily : null;
  $('daily-best').textContent = today && today.cleared ? fmt(today.score) + ' team · cleared' : today && today.score ? fmt(today.score) + ' team' : 'Not played yet';
  $('btn-daily-play').textContent = today && today.cleared ? 'Play daily floor again' : 'Play daily floor';
}

function openPage(name) {
  if (!PAGES[name]) return false;
  page = name;
  if (name === 'lab') renderLab();
  if (name === 'book') renderLadder($('book-ladder'));
  if (name === 'records') renderRecords();
  if (name === 'settings') renderSettings();
  if (name === 'daily') renderDaily();
  updateScreens();
  return true;
}
function closePage() {
  if (!page) return false;
  page = null;
  if (phase === 'ready') renderHome();
  sfx('click');
  updateScreens();
  return true;
}

function renderMissions(ul) {
  if (!ul) return;
  if (!missions || !missions.length) { ul.innerHTML = ''; ul.classList.add('hidden'); return; }
  ul.classList.remove('hidden');
  ul.innerHTML = missions.map((m) =>
    '<li class="' + (m.done ? 'done' : '') + '"><span class="m-ic">' + icon(m.done ? 'check' : 'target') + '</span>'
    + '<span class="m-txt">' + m.text + '</span>'
    + '<span class="m-prog">' + Math.min(m.target, m.progress) + '/' + m.target + '</span>'
    + '<b>+' + m.reward + '</b></li>').join('');
}

function checkAchievements() {
  const ev = evaluateAchievements(save);
  if (ev.gained.length) {
    save.achievements = ev.unlocked;
    for (const a of ev.gained) toast(icon('star') + '<span>Achievement · ' + a.name + '</span>');
  }
  return ev.gained;
}
function syncMissionProgress() {
  const res = syncMissions(missions, missionCounters);
  // Missions already completed and paid this shift stay done even after an attempt reset
  res.list = res.list.map((m) => (m.done || !missions.some((p) => p.id === m.id && p.done)) ? m : { ...m, progress: m.target, done: true, justDone: false });
  missions = res.list;
  let added = 0;
  if (res.newlyDone.length) {
    for (const m of res.newlyDone) {
      coins += m.reward; save.totalCoins += m.reward; added += m.reward;
      toast(icon('check') + '<span>' + m.text + '</span><b>+' + m.reward + '</b>');
    }
    sfx('coin'); updateWalletUI();
  }
  return added;
}

/* =====================================================================
   Game flow: floors, gates, hazards, tokens, undo, overdrive, battle
   ===================================================================== */
function clearTransientFx() {
  if (particles) {
    for (let i = 0; i < PART_N; i++) { pData[i].life = 0; pPos[i * 3 + 1] = -999; }
    particles.geometry.attributes.position.needsUpdate = true;
  }
  if (debris) { debris.active = 0; debris.mesh.visible = false; debris.t = 0; }
  shake = 0; flashAmt = 0; endT = 0; heroPop = 0; crowdPulse = 0; bossHit = 0; heroHop = 0;
}
function resetBoss() {
  if (!boss) return;
  boss.visible = true; boss.position.set(0, 0, BOSS_FAR_Z); boss.rotation.set(0, 0, 0); boss.scale.setScalar(1);
  if (boss.userData.beam) { boss.userData.beam.visible = false; boss.userData.beam.material.opacity = 0; }
  if (debris) { debris.active = 0; debris.t = 0; debris.mesh.visible = false; }
}

function beginFloor(f, opts = {}) {
  clearTimeout(overlayTimer);
  paused = false; page = null;
  phase = 'playing'; battle = false; battleClock = 0; elapsed = 0; endT = 0; lastResult = null; tapBonus = 0;
  floor = Math.max(0, f | 0);
  if (opts.daily) {
    const key = opts.daily === true ? dateKey() : String(opts.daily);
    run = makeRun(0, upgrades, { daily: key });
    floor = 0;
  } else {
    run = makeRun(floor, upgrades);
  }
  applyTheme(run.theme);
  army = run.start; incidents = run.incidents; gateIdx = 0;
  overdriveCharge = startOverdriveFor(upgrades); overdriveUntil = 0; undoLeft = undoCountFor(upgrades); tokenBonus = 0;
  // Start the hero in the lane of the better first choice so an idle player is never auto-trapped
  const firstA = gateResult(run.rows[0][0], run.start), firstB = gateResult(run.rows[0][1], run.start);
  const firstLane = firstA >= firstB ? 0 : 1;
  heroX = firstLane === 0 ? -LANE_X : LANE_X; heroTarget = heroX; heroVX = 0; prevHeroX = heroX; keyDir = 0; activePointer = null;
  history = []; scroll = 0; camBattle = 0; tapReadyAt = 0;
  runTokens = 0; runFirewallHit = false; curStreak = 0; runBestStreak = 0;
  visCount = Math.min(army, CROWD_MAX); armyShown = army; lastArmyTxt = '';
  clearTransientFx(); clearTexCache();
  buildGates(); buildTokens(); buildHazards(); resetBoss();
  if (!opts.showcase) updateScreens();
  if (!opts.showcase && !opts.quiet) popText(run.daily ? 'Daily floor' : 'Floor ' + (floor + 1), 'cyan');
  refreshHUD();
  updateGateLabels();
}

function resetAttemptMissions() {
  // Called when a floor is retried: unfinished mission progress restarts, completed ones stay earned
  missionCounters = blankCounters(); runTokens = 0; runTokensTotal = 0;
  missions = missions.map((m) => (m.done ? m : { ...m, progress: 0, justDone: false }));
}

function start() {
  if (!loaded || !MK.ready || phase !== 'ready') return false;
  unlockAudio(); sfx('start');
  save.runs++; shiftEarned = 0; runFirewallHit = false;
  missions = makeMissions(((save.runs * 2654435761) ^ daySeed(dateKey())) >>> 0);
  missionCounters = blankCounters();
  persist();
  beginFloor(0);
  setMusic('run');
  return true;
}

function playDaily() {
  if (!loaded || !MK.ready || phase !== 'ready') return false;
  unlockAudio(); sfx('start');
  shiftEarned = 0; page = null; missionCounters = blankCounters(); runTokens = 0; runTokensTotal = 0;
  save.runs++; persist();
  beginFloor(0, { daily: dateKey() });
  setMusic('run');
  return true;
}

function goHome() {
  clearTimeout(overlayTimer);
  phase = 'ready'; paused = false; page = null; battle = false; score = 0; newBest = false; endT = 0; lastResult = null; floor = 0;
  runTokens = 0; runTokensTotal = 0;
  beginFloor(0, { showcase: true });
  phase = 'ready'; battle = false;
  applyTheme('office');
  renderHome(); updateScreens(); refreshHUD(); setMusic('menu');
  return true;
}
function restart() { return goHome(); }

function setPaused(p) {
  if (phase !== 'playing') return false;
  paused = !!p;
  if (paused) { activePointer = null; keyDir = 0; }
  $('pause-floor').textContent = (run && run.daily ? 'Daily challenge' : 'Floor ' + (floor + 1)) + ' · ' + (curTheme ? curTheme.label : '');
  updateScreens();
  if (!paused) last = performance.now();
  return paused;
}

function nextFloor() {
  if (phase !== 'win') return false;
  sfx('click');
  if (run && run.daily) return goHome();
  beginFloor(floor + 1); setMusic('run'); return true;
}
function retryFloor() {
  if (phase !== 'loss') return false;
  sfx('click');
  const wasDaily = !!(run && run.daily);
  // A fresh attempt starts with empty mission counters, same as start()
  resetAttemptMissions();
  if (wasDaily) beginFloor(0, { daily: true }); else beginFloor(floor);
  setMusic('run'); return true;
}

/* ---------- preview labels ---------- */
function gateLabelSpec(g, lane) {
  const mode = run ? run.preview : 'both';
  if (mode === 'both') return { hidden: false, showResult: true };
  const near = g.z > -3.4;
  const heroLane = (heroX - g.offsetX) < 0 ? 0 : 1;
  if (mode === 'selected') {
    if (lane === heroLane) return { hidden: false, showResult: true };
    if (near) return { hidden: false, showResult: false };
    return { hidden: true, showResult: false };
  }
  if (near) return { hidden: false, showResult: false };
  return { hidden: true, showResult: false };
}
function updateGateLabels() {
  if (!run || !gates.length) return;
  const od = overdriveActive(), term = termLevel();
  for (const g of gates) {
    if (g.passed || !g.grp || !g.grp.visible) continue;
    for (let lane = 0; lane < 2; lane++) {
      const panel = g.panels[lane]; if (!panel) continue;
      const op = run.rows[g.i][lane], trap = isTrap(op);
      const sp = gateLabelSpec(g, lane);
      const sub = sp.hidden || !sp.showResult ? '' : '→ ' + gateResult(op, army, { term, overdrive: od });
      const key = op + '|' + (trap ? 1 : 0) + '|' + (sp.hidden ? '?' : sub);
      if (key === panel.key) continue;
      panel.key = key;
      panel.mat.map = gateTex(op, trap, sub, sp.hidden);
      panel.mat.needsUpdate = true;
    }
  }
}

/* ---------- crossing events ---------- */
function bumpArmy() {
  if (!hudArmy) return;
  hudArmy.classList.remove('bump');
  void hudArmy.offsetWidth;
  hudArmy.classList.add('bump');
}
function passGate(g, lane) {
  if (!run || g.passed) return;
  g.passed = true;
  const op = run.rows[g.i][lane];
  const trap = isTrap(op);
  const before = army;
  const od = overdriveActive();
  const after = gateResult(op, army, { term: termLevel(), overdrive: od });
  history.push({ army: before, gate: g, charge: overdriveCharge, overdriveUntil, elapsed, curStreak, runBestStreak, runFirewallHit, tokenBonus, runTokens, runTokensTotal, counters: { ...missionCounters } });
  army = after;
  gateIdx = Math.max(gateIdx, g.i + 1);
  if (!od) overdriveCharge = Math.min(1, overdriveCharge + OVERDRIVE_PER_GATE);
  g.flash = 1; g.fade = 1; g.trapPassed = trap && after < before;
  for (const p of g.panels) { p.mat.opacity = 0; p.mesh.visible = false; } // passed cards must never ghost over the next row
  heroPop = 1; crowdPulse = 1; bumpArmy();
  if (g.fmat) g.fmat.color.setHex(g.trapPassed ? 0xb63a2f : 0x1e6b56);
  if (trap && od) { /* overdrive shrugs the trap off: streak untouched */ }
  else if (after > before) { curStreak++; runBestStreak = Math.max(runBestStreak, curStreak); }
  else curStreak = 0;
  const fx = (lane === 0 ? -1.78 : 1.78) + g.offsetX;
  if (trap && after === before) {
    burst(fx, 1.7, PLAYER_Z + 0.3, 16, 0xf0b95a, 5); shake = Math.max(shake, 0.3); flash('240,185,90', 0.14);
    sfx('gateGood', 0.6); popText(op + ' blocked', 'gold');
  } else if (after <= before) {
    burst(fx, 1.7, PLAYER_Z + 0.3, 18, 0xff6b61, 4.8); shake = Math.max(shake, 0.6); flash('255,107,97', 0.26);
    sfx('gateBad'); popText(op + ' → ' + after, 'red'); haptic(18);
  } else {
    const gain = Math.abs(after - before) >= Math.max(10, before * 0.3);
    burst(fx, 1.7, PLAYER_Z + 0.3, gain ? 24 : 13, trap ? 0xf0b95a : 0xff8a5c, gain ? 6.2 : 4.4);
    shake = Math.max(shake, gain ? 0.5 : 0.22); flash('255,170,130', gain ? 0.18 : 0.08);
    sfx('gateGood', clamp(gateIdx / Math.max(1, gates.length), 0, 1)); popText(op + ' → ' + after, gain ? 'cyan' : 'gold', !gain);
  }
  if (after <= 0) { loseNow(); return; }
  if (gateIdx >= gates.length) startBattle();
  refreshHUD();
}

function resolveHazard(h) {
  if (h.resolved) return;
  h.resolved = true;
  const hx = h.lane === 0 ? -LANE_X : LANE_X;
  const hit = Math.abs(heroX - hx) < 1.25;
  h.hit = hit;
  if (h.grp && hit) h.grp.visible = false;
  if (!hit) { popText('Dodged', 'cyan', true); curStreak++; runBestStreak = Math.max(runBestStreak, curStreak); return; }
  runFirewallHit = true;
  curStreak = 0; // an outage hit breaks the gate streak
  const before = army;
  army = applyHazard(army, TRAP_RATIO);
  burst(hx, 1.3, PLAYER_Z + 0.3, 20, 0xff6b61, 5.4); shake = Math.max(shake, 0.95); flash('255,107,97', 0.36); sfx('gateBad'); haptic(30);
  popText('Outage ' + before + ' → ' + army, 'red');
  if (army <= 0) { loseNow(); return; }
  refreshHUD();
}

function resolveToken(t) {
  if (t.resolved) return;
  t.resolved = true;
  const tx = t.lane === 0 ? -LANE_X : LANE_X;
  if (Math.abs(heroX - tx) < 1.15) {
    tokenBonus += 10; runTokens++; runTokensTotal++; if (!(run && run.daily)) missionCounters.tokens = Math.max(missionCounters.tokens, runTokensTotal);
    t.collected = true; t.fly = 0.001;
    burst(tx, 1.1, PLAYER_Z + 0.3, 12, 0xf0b95a, 4.2); sfx('coin'); popText('+10 bonus', 'gold', true); heroPop = Math.max(heroPop, 0.6);
    refreshHUD();
  } else if (t.grp) t.grp.visible = false;
}

function finalizeLoss() {
  save.bestStreak = Math.max(save.bestStreak, runBestStreak);
  save.tokensCollected += runTokens;
  let added = 0;
  if (!(run && run.daily)) {
    missionCounters.streak = Math.max(missionCounters.streak, runBestStreak);
    const before = JSON.stringify(missions);
    added += syncMissionProgress();
    if (before !== JSON.stringify(missions) && lastResult) lastResult.missionsDone = missions.filter((m) => m.done).map((m) => m.id);
  }
  const gained = checkAchievements();
  if (lastResult) { lastResult.achievements = gained.map((a) => a.name); lastResult.earned = shiftEarned + added; }
  shiftEarned += added;
  persist();
}

function loseNow() {
  if (phase !== 'playing') return;
  battle = false; phase = 'loss'; score = 0; newBest = false; endT = 0;
  lastResult = { win: false, noCrew: true, army: 0, incidents, bonus: 0, need: incidents, grade: null, reward: 0, streakBonus: 0, bestStreak: runBestStreak, daily: !!(run && run.daily) };
  finalizeLoss();
  flash('255,107,97', 0.4); shake = 1.2; sfx('lose'); setMusic('lose'); popText('Team wiped out', 'red'); haptic(40);
  if (!testing) overlayTimer = setTimeout(() => { if (phase === 'loss') { showLossOverlay(); updateScreens(); } }, 700);
  else { showLossOverlay(); updateScreens(); }
  refreshHUD();
  setTimeout(() => { if (phase === 'loss') setMusic('menu'); }, 2600);
}

function undoLastGate() {
  if (phase !== 'playing' || paused || battle || undoLeft <= 0 || !history.length) return false;
  const h = history.pop(), g = h.gate;
  army = h.army; overdriveCharge = h.charge;
  // Momentum that was running when the gate was crossed keeps its remaining time instead of vanishing
  const odLeft = h.overdriveUntil && h.elapsed != null ? Math.max(0, h.overdriveUntil - h.elapsed) : 0;
  overdriveUntil = odLeft > 0 ? elapsed + odLeft : 0;
  curStreak = h.curStreak || 0; runBestStreak = h.runBestStreak || 0; runFirewallHit = !!h.runFirewallHit;
  tokenBonus = h.tokenBonus || 0; runTokens = h.runTokens || 0; runTokensTotal = h.runTokensTotal || 0; missionCounters = { ...blankCounters(), ...(h.counters || {}) };
  g.passed = false; g.flash = 0; g.offsetX = 0; g.fade = 1; g.trapPassed = false;
  // Put the undone gate back at the front of the queue and push everything behind it one slot back,
  // so the next gate the player meets is the one they rewound.
  const nextGate = gates[g.i + 1];
  g.z = nextGate ? nextGate.z : PLAYER_Z - 6.2;
  for (let k = g.i + 1; k < gates.length; k++) {
    gates[k].z -= GATE_GAP;
    if (gates[k].grp) gates[k].grp.position.z = gates[k].z;
  }
  // Re-arm every hazard and token behind the undone gate so the rewound stretch plays out again
  for (const hz of hazards) if (hz.afterGate >= g.i) {
    hz.z -= GATE_GAP; hz.resolved = false; hz.hit = false;
    if (hz.grp) { hz.grp.position.set(hz.lane === 0 ? -LANE_X : LANE_X, 1.35, hz.z); hz.grp.visible = true; hz.grp.scale.setScalar(1); }
  }
  for (const tk of tokens) if (tk.afterGate >= g.i) {
    tk.z -= GATE_GAP; tk.resolved = false; tk.collected = false; tk.fly = 0;
    if (tk.grp) { tk.grp.position.set(tk.lane === 0 ? -LANE_X : LANE_X, 1.08, tk.z); tk.grp.visible = true; tk.grp.scale.setScalar(1); }
  }
  if (g.grp) {
    g.grp.visible = true; g.grp.position.set(0, 0, g.z); g.grp.scale.setScalar(1);
    for (const p of g.panels) { p.mat.opacity = 1; p.mesh.visible = true; p.key = ''; }
    if (g.fmat) { g.fmat.opacity = 1; g.fmat.color.setHex(0xd9d0bf); }
  }
  gateIdx = g.i; undoLeft--;
  sfx('undo'); popText('Rewind', 'cyan'); flash('245,239,228', 0.12); shake = Math.max(shake, 0.25);
  refreshHUD(); updateGateLabels();
  return true;
}

function activateOverdrive() {
  if (phase !== 'playing' || paused || battle || overdriveCharge < 1 || overdriveActive()) return false;
  overdriveCharge = 0; overdriveUntil = elapsed + OVERDRIVE_MS / 1000;
  sfx('overdrive'); popText('Momentum', 'gold'); flash('240,185,90', 0.2); shake = Math.max(shake, 0.4); heroPop = 1; crowdPulse = 1; haptic(15);
  burst(heroX, 1.2, PLAYER_Z, 26, 0xf0b95a, 6.5);
  for (const g of gates) if (!g.passed) for (const p of g.panels) p.key = '';
  refreshHUD(); return true;
}

/* ---------- PROD battle ---------- */
function startBattle() {
  battle = true; battleClock = 0; tapBonus = tokenBonus; tapReadyAt = 0; keyDir = 0; activePointer = null; bossHit = 0;
  setMusic('battle'); shake = Math.max(shake, 0.7); flash('255,107,97', 0.16); haptic(20);
  refreshHUD();
}
function battleTap() {
  if (phase !== 'playing' || paused || !battle) return;
  const now = performance.now();
  if (now - tapReadyAt < 55 || battleClock >= BATTLE_MS - 0.12) return;
  tapReadyAt = now; tapBonus += 1; sfx('tap'); bossHit = 1; heroPop = Math.max(heroPop, 0.5);
  if (renderer && boss) burst((Math.random() - 0.5) * 2.4, 1.6 + Math.random() * 3.2, boss.position.z + 1.1, 3, 0xf0b95a, 5);
  shake = Math.max(shake, 0.16);
  if (now - lastBossSfx > 110) { lastBossSfx = now; sfx('bossHit'); }
}
function resolveBattle() {
  if (!battle) return;
  battle = false;
  const bonus = Math.floor(tapBonus);
  const out = battleOutcome(army, incidents, bonus);
  endT = 0;
  if (out.win) {
    const grade = gradeFor(out.survivors, incidents);
    const isDaily = !!(run && run.daily);
    const base = floorReward(isDaily && run && run.config && run.config.index != null ? run.config.index : floor, out.survivors, grade, upgrades, isDaily && run && run.config ? run.config.reward : null);
    const sBonus = streakBonus(runBestStreak);
    const reward = (base + sBonus) * (isDaily ? 2 : 1);
    coins += reward; score = out.survivors;
    let gainedTotal = reward;
    newBest = false; if (score > best) { best = score; newBest = true; }
    phase = 'win';
    lastResult = { win: true, grade, base, streakBonus: sBonus, reward, doubled: isDaily, survivors: out.survivors, army, incidents, bonus, bestStreak: runBestStreak, newBest, rankUp: null, achievements: [], missionsDone: [], daily: isDaily };
    save.totalCoins += reward;
    if (isDaily) {
      const key = (run && run.daily) || dateKey();
      const today = save.daily && save.daily.date === key ? save.daily : { date: key, score: 0, cleared: 0 };
      const firstClear = today.cleared === 0;
      save.daily = { date: key, score: Math.max(today.score, out.survivors), cleared: today.cleared + 1 };
      if (firstClear) save.dailyWins++;
      save.tokensCollected += runTokens;
    } else {
      const prevIdx = rankInfo(save.highestCleared).index;
      save.highestCleared = Math.max(save.highestCleared, floor + 1);
      const nr = rankInfo(save.highestCleared);
      if (nr.index > prevIdx) {
        let rb = 0; for (let i = prevIdx + 1; i <= nr.index; i++) rb += RANKS[i].reward;
        coins += rb; gainedTotal += rb; save.totalCoins += rb;
        lastResult.rankUp = { name: nr.name, bonus: rb };
        toast(icon('trophy') + '<span>Rank up · ' + nr.name + '</span><b>+' + rb + '</b>');
      }
      if (grade === 'S') save.sRanks++;
      if (!runFirewallHit) save.cleanFloors++;
      save.tokensCollected += runTokens;
      save.bestStreak = Math.max(save.bestStreak, runBestStreak);
      missionCounters.floors++;
      if (grade !== 'C') missionCounters.gradeB++; // B or better clears the grade mission
      if (!runFirewallHit) missionCounters.clean++;
      missionCounters.crew = Math.max(missionCounters.crew, out.survivors);
      missionCounters.streak = Math.max(missionCounters.streak, runBestStreak);
      gainedTotal += syncMissionProgress();
      lastResult.missionsDone = missions.filter((m) => m.done).map((m) => m.id);
    }
    const gained = checkAchievements();
    if (gained.length) lastResult.achievements = gained.map((a) => a.name);
    shiftEarned += gainedTotal;
    persist();
    shatterBoss();
    if (renderer) burst(0, 3, boss ? boss.position.z + 1 : -8, 36, 0xf0b95a, 8, 1.3);
    flash('240,185,90', 0.26); shake = Math.max(shake, 0.8); heroHop = 1;
    sfx('shatter'); sfx('win'); setMusic('win'); popText('Cleared', 'gold'); haptic(30);
    updateWalletUI();
    if (!testing) overlayTimer = setTimeout(() => { if (phase === 'win') { showWinOverlay(); updateScreens(); } }, 780);
    else { showWinOverlay(); updateScreens(); }
  } else {
    score = 0; newBest = false; phase = 'loss';
    lastResult = { win: false, army, incidents, bonus, survivors: 0, need: incidents - army - bonus, grade: null, reward: 0, streakBonus: 0, bestStreak: runBestStreak, daily: !!(run && run.daily) };
    finalizeLoss();
    sfx('lose'); setMusic('lose'); shake = Math.max(shake, 1.3); flash('255,107,97', 0.36); popText('Prod wins', 'red'); haptic(40);
    if (renderer) burst(0, 1.2, PLAYER_Z + 0.6, 26, 0xff6b61, 6);
    if (!testing) overlayTimer = setTimeout(() => { if (phase === 'loss') { showLossOverlay(); updateScreens(); } }, 820);
    else { showLossOverlay(); updateScreens(); }
  }
  refreshHUD();
  setTimeout(() => { if (phase === 'win' || phase === 'loss') setMusic('menu'); }, 2800);
}

function shatterBoss() {
  if (!boss || !debris) return;
  const bz = boss.position.z, by = boss.position.y;
  boss.visible = false; debris.mesh.visible = true; debris.active = 2.3; debris.t = 0;
  if (boss.userData.beam) boss.userData.beam.visible = false;
  for (let i = 0; i < DEBRIS_N; i++) {
    const it = debris.items[i] || (debris.items[i] = {});
    it.x = (Math.random() * 2 - 1) * 1.9; it.y = by + 0.4 + Math.random() * 4.8; it.z = bz + (Math.random() * 2 - 1) * 0.8;
    it.vx = (it.x / 1.9) * (2 + Math.random() * 3.5) + (Math.random() - 0.5) * 2;
    it.vy = 2.5 + Math.random() * 5.5; it.vz = 1.5 + Math.random() * 4.5 + (Math.random() - 0.5) * 2;
    it.rx = Math.random() * 6; it.ry = Math.random() * 6; it.s = 0.6 + Math.random() * 1.1;
  }
  stepDebris(0.0001);
}
function stepDebris(dt) {
  if (!debris || !debris.mesh.visible) return;
  debris.t += dt;
  const left = debris.active - debris.t;
  for (let i = 0; i < DEBRIS_N; i++) {
    const it = debris.items[i]; if (!it) continue;
    it.vy -= 10 * dt; it.x += it.vx * dt; it.y += it.vy * dt; it.z += it.vz * dt; it.rx += dt * 5; it.ry += dt * 4;
    if (it.y < 0.15) { it.y = 0.15; it.vy = Math.abs(it.vy) * 0.35; it.vx *= 0.7; it.vz *= 0.7; }
    const sc = it.s * clamp(left / 0.6, 0, 1);
    _e.set(it.rx, it.ry, 0); _q.setFromEuler(_e); _p.set(it.x, it.y, it.z); _s.setScalar(Math.max(0.001, sc));
    _m.compose(_p, _q, _s); debris.mesh.setMatrixAt(i, _m);
  }
  debris.mesh.instanceMatrix.needsUpdate = true;
  if (left <= 0) { debris.mesh.visible = false; debris.active = 0; }
}

/* ---------- upgrade lab + overlays ---------- */
function buyUpgrade(id) {
  const owned = upgrades[id] || 0, cost = upgradeCost(id, owned);
  if (cost === null || coins < cost) return false;
  coins -= cost; upgrades[id] = owned + 1; sfx('coin');
  save.credits = coins; save.upgrades = { ...upgrades };
  persist();
  if (page === 'lab') renderLab();
  updateWalletUI(); refreshHUD();
  return true;
}
function showWinOverlay() {
  if (!lastResult || !lastResult.win) return;
  $('win-floor').textContent = lastResult.daily ? 'Daily challenge cleared' : (curTheme ? curTheme.label : 'Office') + ' \u00b7 Floor ' + (floor + 1);
  $('win-title').textContent = lastResult.daily ? 'Daily cleared' : 'Floor cleared';
  $('win-rank-line').classList.toggle('hidden', !!lastResult.daily);
  $('win-daily').classList.toggle('hidden', !lastResult.daily);
  const gradeEl = $('win-grade'); gradeEl.textContent = lastResult.grade;
  gradeEl.style.setProperty('--gc', { S: '#8f5a12', A: '#1e6b56', B: '#3f5875', C: '#6b6458' }[lastResult.grade] || '#6b6458');
  $('win-surv').textContent = fmt(lastResult.survivors);
  $('win-coins').textContent = '+' + fmt(lastResult.reward);
  $('win-streak').textContent = '+' + fmt(lastResult.streakBonus);
  $('win-streak-n').textContent = String(lastResult.bestStreak || 0);
  const r = rankInfo(save.highestCleared);
  $('win-rank').textContent = r.name;
  $('win-rank-next').textContent = r.next ? 'Next: ' + r.next.name + ' at ' + r.next.need + (r.next.need === 1 ? ' floor' : ' floors') : 'Top of the ladder';
  $('win-rank-fill').style.width = Math.round(r.pct * 100) + '%';
  renderMissions($('win-missions'));
  $('win-missions').classList.toggle('hidden', !!lastResult.daily);
  $('btn-next').innerHTML = (lastResult.daily ? icon('home') : icon('play')) + '<span>' + (lastResult.daily ? 'Home' : 'Next floor') + '</span>';
  $('btn-win-home').textContent = lastResult.daily ? 'Play again' : 'Home';
  updateScreens();
}
function showLossOverlay() {
  const res = lastResult || { win: false, army, incidents, bonus: 0, need: 0, earned: 0 };
  const isDaily = !!res.daily;
  $('loss-floor').textContent = isDaily ? 'Daily challenge' : 'Floor ' + (floor + 1);
  $('loss-daily').classList.toggle('hidden', !isDaily);
  $('loss-title').textContent = res.noCrew ? 'Team wiped out' : 'Prod wins this round';
  const line = $('loss-line');
  if (res.noCrew) line.innerHTML = 'Your team hit <b>0</b> before reaching Prod. Pick boost gates!';
  else line.innerHTML = 'Your <b>' + fmt(res.army + res.bonus) + '</b> power vs Prod\'s <b>' + fmt(res.incidents) + '</b>. You needed <b>+' + fmt(Math.max(1, res.need)) + '</b> more.';
  $('loss-army').textContent = fmt(res.army + res.bonus);
  $('loss-inc').textContent = fmt(res.incidents);
  const maxV = Math.max(1, res.incidents, res.army + res.bonus);
  $('loss-bar-crew').style.width = Math.round(clamp((res.army + res.bonus) / maxV, 0, 1) * 100) + '%';
  $('loss-bar-inc').style.width = Math.round(clamp(res.incidents / maxV, 0, 1) * 100) + '%';
  $('loss-kept').textContent = fmt(res.earned || 0);
  $('loss-missions').classList.toggle('hidden', isDaily);
  if (isDaily) $('loss-missions').innerHTML = ''; else renderMissions($('loss-missions'));
  $('btn-retry').innerHTML = icon('play') + '<span>' + (isDaily ? 'Retry daily' : 'Retry floor') + '</span>';
  updateScreens();
}
/* =====================================================================
   Per-frame updates: run simulation step, world animation, camera
   ===================================================================== */
function updateRun(dt) {
  const speed = run.config.speed;
  scroll += speed * dt;
  if (keyDir !== 0) heroTarget = clamp(heroTarget + keyDir * 8.0 * dt, -HERO_MAX, HERO_MAX);
  prevHeroX = heroX;
  heroX += (heroTarget - heroX) * Math.min(1, dt * 14);
  heroVX = dt > 0 ? (heroX - prevHeroX) / dt : 0;

  for (const g of gates) {
    if (g.passed) {
      g.z += speed * dt;
      if (g.grp) { g.grp.position.z = g.z; if (g.grp.visible && g.z > 4.6) g.grp.visible = false; }
      continue;
    }
    g.z += speed * dt;
    g.offsetX = Math.sin(elapsed * 1.1 + g.i * 1.3) * run.config.sway * 0.35;
    if (g.grp) { g.grp.position.z = g.z; g.grp.position.x = g.offsetX; }
    if (g.z >= PLAYER_Z) {
      const lane = heroX < g.offsetX ? 0 : 1;
      passGate(g, lane);
      if (phase !== 'playing') return;
    }
  }
  for (const h of hazards) {
    if (h.resolved) {
      if (h.hit || !h.grp || !h.grp.visible) continue;
      h.z += speed * dt; h.grp.position.z = h.z; if (h.z > 4.6) h.grp.visible = false;
      continue;
    }
    h.z += speed * dt; if (h.grp) h.grp.position.z = h.z;
    if (h.z >= PLAYER_Z) { resolveHazard(h); if (phase !== 'playing') return; }
  }
  for (const t of tokens) {
    if (t.resolved) {
      if (t.grp && t.grp.visible && !t.collected) { t.z += speed * dt; t.grp.position.z = t.z; if (t.z > 4.6) t.grp.visible = false; }
      continue;
    }
    t.z += speed * dt; if (t.grp) t.grp.position.z = t.z;
    if (t.z >= PLAYER_Z) resolveToken(t);
  }
  if (battle) {
    battleClock += dt;
    heroTarget *= Math.max(0, 1 - dt * 6);
    if (battleClock >= BATTLE_MS) resolveBattle();
  }
  if (overdriveUntil > 0 && elapsed >= overdriveUntil) { overdriveUntil = 0; refreshHUD(); }
  updateGateLabels();
}

function updateCrowd(dt, inBattle, odActive) {
  if (!crowdActors.length) return;
  const target = clamp(army, 0, CROWD_MAX);
  visCount += (target - visCount) * Math.min(1, dt * 7);
  if (Math.abs(visCount - target) < 0.15) visCount = target;
  const dead = phase === 'loss', cheer = phase === 'win';
  const n = dead ? 0 : Math.min(CROWD_MAX, Math.ceil(visCount));
  _e.set(-Math.PI / 2, 0, 0); _q.setFromEuler(_e);
  for (let i = 0; i < CROWD_MAX; i++) {
    const a = crowdActors[i]; if (!a) continue;
    if (i >= n) {
      if (a.root.visible) a.root.visible = false;
      if (crowdShadows) { _m.makeScale(0, 0, 0); crowdShadows.setMatrixAt(i, _m); }
      continue;
    }
    a.root.visible = true;
    const slot = crowdSlots[i];
    const pop = clamp(visCount - i, 0, 1);
    const sc = 0.78 + 0.22 * pop;
    const wave = (inBattle || cheer) ? 0 : Math.max(0, Math.sin(time * 2.8 + slot.p - i * 0.22) - 0.55) * 0.16;
    const hop = (inBattle || cheer) ? Math.abs(Math.sin(time * 7.5 + slot.p)) * (inBattle ? 0.2 : 0.34) : wave;
    const rx = clamp(heroX * 0.84, -0.92, 0.92) + slot.x + Math.sin(time * 3 + slot.p) * 0.1;
    const rz = PLAYER_Z + slot.z + Math.cos(time * 2.3 + slot.p) * 0.07 - (inBattle ? Math.abs(Math.sin(time * 5 + i * 0.7)) * 0.12 : 0);
    a.root.position.set(rx, hop, rz);
    a.root.rotation.y = ((inBattle || cheer) ? Math.sin(time * 7 + slot.p) * 0.12 : Math.sin(time * 2.2 + slot.p) * 0.2);
    a.root.rotation.z = Math.sin(time * 6.5 + slot.p) * 0.07;
    const pulse = 1 + (crowdPulse > 0 ? crowdPulse * 0.07 * pop : 0);
    const s = sc * slot.s * (odActive ? 1.07 : 1) * pulse;
    a.root.scale.setScalar(s);
    if (crowdShadows) {
      _p.set(rx, 0.035, rz); _s.set(s * 0.95, s * (0.8 + hop * 0.5), 1);
      _m.compose(_p, _q, _s); crowdShadows.setMatrixAt(i, _m);
    }
    if (dt > 0) a.mixer.update(dt * (inBattle ? 1.45 : cheer ? 1.3 : 1.05));
  }
  if (crowdShadows) crowdShadows.instanceMatrix.needsUpdate = true;
}

function updateBoss(dt) {
  if (!boss) return;
  let targetZ = BOSS_FAR_Z;
  if (battle) targetZ = BOSS_BATTLE_Z;
  else if (phase === 'playing') targetZ = BOSS_FAR_Z + 12 * (gateIdx / Math.max(1, gates.length));
  else if (phase === 'win') targetZ = BOSS_BATTLE_Z;
  else if (phase === 'loss') targetZ = (lastResult && lastResult.noCrew) ? boss.position.z : BOSS_BATTLE_Z + 3.2;
  const rate = battle ? 4.5 : (phase === 'win' || phase === 'loss') ? 4 : 1.2;
  boss.position.z += (targetZ - boss.position.z) * Math.min(1, dt * rate);
  if (phase === 'win' || phase === 'loss') endT += dt;
  const beam = boss.userData.beam || deployBeam;
  if (boss.visible) {
    const hit = bossHit;
    boss.position.y = Math.sin(time * (battle ? 6 : 1.8)) * (battle ? 0.1 : 0.06);
    boss.rotation.y = (battle ? Math.sin(time * 7) * 0.045 : Math.sin(time * 0.9) * 0.03) + hit * Math.sin(time * 70) * 0.025;
    boss.rotation.z = (battle ? Math.sin(time * 3.3) * 0.02 : Math.sin(time * 1.2) * 0.01) + hit * Math.sin(time * 88) * 0.05;
    const pulse = 0.8 + Math.sin(time * (battle ? 15 : 4)) * 0.2 + hit * 0.4;
    if (bossEyeMat) bossEyeMat.color.setRGB(pulse, 0.38 * pulse, 0.2 * pulse);
    const breathe = 1 + (battle ? 0.02 * Math.sin(time * 9) : 0.01 * Math.sin(time * 1.6)) + hit * 0.045;
    boss.scale.setScalar(breathe);
    for (let i = 0; i < bossUfos.length; i++) {
      const u = bossUfos[i];
      u.a += dt * u.sp * (battle ? 2.4 : 1);
      u.obj.position.set(Math.cos(u.a) * u.r, u.y + Math.sin(time * 2.2 + i * 1.7) * 0.24, Math.sin(u.a) * u.r * 0.5 + 0.55);
      u.obj.rotation.y = time * 1.4 + i;
      u.obj.rotation.z = Math.sin(time * 2 + i) * 0.12;
    }
    const crown = boss.userData.crown;
    if (crown) crown.rotation.y += dt * (battle ? 2.2 : 0.9);
    if (beam) {
      const on = battle && phase === 'playing';
      beam.visible = on;
      if (on) {
        beam.material.opacity = (save.settings.reduceMotion ? 0.04 : 0.07) + 0.03 * Math.sin(time * 14);
        beam.rotation.y += dt * 1.9;
      }
    }
  } else if (beam) beam.visible = false;
  if (bossLight) bossLight.position.set(0, 5.2, boss.position.z + 4.2);
}

function updateCamera(dt) {
  const bt = battle ? 1 : 0;
  camBattle += (bt - camBattle) * Math.min(1, dt * 3.2);
  const ready = phase === 'ready';
  let tx, ty, tz, lx, ly, lz;
  if (ready) {
    tx = Math.sin(time * 0.33) * 1.25; ty = 4.35 + Math.sin(time * 0.21) * 0.16; tz = 8.6; lx = 0; ly = 2.05; lz = -4.5;
  } else {
    tx = heroX * 0.36 * (1 - camBattle); ty = 4.95 + camBattle * 0.9; tz = 8.9 + camBattle * 2.4;
    lx = heroX * 0.28 * (1 - camBattle); ly = 1.0 + camBattle * 1.15; lz = -4.6 - camBattle * 0.6;
  }
  const k = Math.min(1, dt * (ready ? 1.5 : 4.5));
  camera.position.x += (tx - camera.position.x) * k;
  camera.position.y += (ty - camera.position.y) * k;
  camera.position.z += (tz - camera.position.z) * k;
  camera.lookAt(lx, ly, lz);
  const sm = save.settings.reduceMotion ? 0.25 : 1;
  if (shake > 0) {
    camera.position.x += (Math.random() - 0.5) * shake * 0.34 * sm;
    camera.position.y += (Math.random() - 0.5) * shake * 0.28 * sm;
    camera.rotation.z += (Math.random() - 0.5) * shake * 0.02 * sm;
  }
  const fv = 58 + camBattle * 2.2 - Math.min(1, shake) * 2.2 * sm;
  if (Math.abs(camera.fov - fv) > 0.01) { camera.fov = fv; camera.updateProjectionMatrix(); }
}

function updateVisuals(dt) {
  if (!renderer) return;
  const playing = phase === 'playing';
  const speed = run ? run.config.speed : 8;
  const odActive = overdriveActive();
  const adv = (playing && !paused ? speed : (phase === 'ready' ? 1.5 : 0)) * dt;

  if (heroPop > 0) heroPop = Math.max(0, heroPop - dt * 4.2);
  if (crowdPulse > 0) crowdPulse = Math.max(0, crowdPulse - dt * 3.4);
  if (bossHit > 0) bossHit = Math.max(0, bossHit - dt * 6);
  if (heroHop > 0) heroHop = Math.max(0, heroHop - dt * 2.4);

  if (env) {
    env.position.z = ((env.position.z + adv) % ENV_SPACING + ENV_SPACING) % ENV_SPACING;
    if (groundTex) groundTex.offset.y = (groundTex.offset.y - adv / 4.03) % 1;
    if (groundFloorSet) {
      const off = ((groundFloorSet.diff.offset.y - adv / groundTileLen) % 1 + 1) % 1;
      for (const k of ['diff', 'nor', 'rough', 'ao']) { const t = groundFloorSet[k]; if (t) t.offset.y = off; }
    }
    const pos = dustGeo.attributes.position.array;
    for (let i = 0; i < DUST_N; i++) {
      const d = dustData[i];
      d.z += adv * 0.55 * (0.45 + d.sp);
      if (d.z > 4.5) { d.z -= 76; d.x = (Math.random() * 2 - 1) * 7.5; d.y = 0.3 + Math.random() * 6.5; }
      pos[i * 3] = d.x + Math.sin(time * 0.8 + d.ph) * 0.3;
      pos[i * 3 + 1] = d.y + Math.sin(time * 1.1 + d.ph) * 0.25;
      pos[i * 3 + 2] = d.z;
    }
    dustGeo.attributes.position.needsUpdate = true;
    dust.material.opacity = odActive ? 0.7 : 0.4;
  }

  if (hero) {
    const st = phase === 'ready' ? 'idle' : phase === 'win' ? 'emote-yes' : phase === 'loss' ? 'die' : battle ? 'emote-yes' : 'sprint';
    setHeroAnim(st);
    const pop = Math.sin(clamp(heroPop, 0, 1) * Math.PI);
    const jump = heroHop > 0 ? Math.abs(Math.sin(clamp(heroHop, 0, 1) * Math.PI * 1.5)) * 0.5 : 0;
    const battleHop = battle ? Math.abs(Math.sin(time * 11)) * 0.12 : 0;
    hero.position.set(heroX, jump + battleHop, PLAYER_Z);
    const sy = 1 - pop * 0.11 + pop * 0.11 * 0;
    hero.scale.set(1 + pop * 0.07, sy * (1 - battleHop * 0.3), 1 + pop * 0.07);
    hero.rotation.y = clamp(-heroVX * 0.05, -0.3, 0.3) + (battle ? Math.sin(time * 10) * 0.05 : 0);
    hero.rotation.z = clamp(-heroVX * 0.035, -0.24, 0.24) + (battle ? Math.sin(time * 13) * 0.035 : 0) + clamp(heroVX * 0.02, -0.14, 0.14);
    hero.rotation.x = clamp(heroVX * 0.012, -0.08, 0.08);
    const u = hero.userData;
    const od = overdriveActive();
    u.ring.scale.setScalar(1 + Math.sin(time * 8) * 0.05 + (od ? 0.35 : 0));
    u.ring.material.color.setHex(od ? 0xf0b95a : (curTheme ? curTheme.a : 0xffb38a));
    u.glow.visible = od;
    if (od) u.glow.rotation.z += dt * 3.2;
    if (heroAnim && dt > 0) heroAnim.mixer.update(dt * (st === 'sprint' ? 1.12 : 1));
    if (heroLight) heroLight.position.set(heroX, 2.3, 1.7);
    if (crowdShadows) {
      _e.set(-Math.PI / 2, 0, 0); _q.setFromEuler(_e);
      _p.set(heroX, 0.04, PLAYER_Z + 0.05); _s.set(2.0, 1.3, 1);
      _m.compose(_p, _q, _s); crowdShadows.setMatrixAt(CROWD_MAX, _m); crowdShadows.instanceMatrix.needsUpdate = true;
    }
  }

  updateCrowd(dt, battle, odActive);

  for (const g of gates) {
    if (!g.grp) continue;
    if (g.flash > 0) { g.flash = Math.max(0, g.flash - dt * 3.2); g.grp.scale.setScalar(1 + g.flash * 0.07); }
    else if (g.grp.scale.x !== 1) g.grp.scale.setScalar(1);
    if (!g.passed && playing && !paused && g.z > -5.4 && g.z < -2.6) {
      const k = (g.z + 5.4) / 2.8;
      g.grp.scale.setScalar(1 + k * 0.02 + Math.sin(time * 16) * 0.004 * k);
    }
    if (g.passed && g.fade > 0) {
      g.fade = Math.max(0, g.fade - dt * 12);
      const o = g.fade;
      for (const p of g.panels) p.mat.opacity = o;
      if (g.fmat) g.fmat.opacity = o;
      if (g.deco) for (const d of g.deco) d.visible = o > 0.08;
      if (g.fade <= 0 && g.z > PLAYER_Z) g.grp.visible = false;
    } else if (!g.passed) {
      // Swing the two cards outward over the last stretch so they never cover the hero at the crossing
      const near = clamp((g.z + 1.7) / 1.7, 0, 1);
      const open = near * near * (3 - 2 * near) * 2.0;
      // Dim gate rows further than ~2 ahead so far cards never pile into an unreadable wall
      const far = clamp((-g.z - 22) / 14, 0, 1);
      const baseOp = 1 - far * 0.72;
      const showFar = baseOp > 0.24;
      for (const p of g.panels) {
        p.mat.opacity = baseOp; p.mesh.visible = showFar; p.mesh.position.x = (p === g.panels[0] ? -1.74 - open : 1.74 + open);
      }
      if (g.fmat) g.fmat.opacity = baseOp;
    }
  }
  for (const t of tokens) {
    if (!t.grp) continue;
    if (t.collected && t.grp.visible) {
      t.fly += dt * 3.2;
      const k = Math.min(1, t.fly);
      t.grp.position.y = 1.08 + k * 4.4;
      t.grp.position.z = t.z + k * 2.2;
      t.grp.rotation.y += dt * 16;
      t.grp.scale.setScalar(Math.max(0.02, 1 - k * 0.82));
      if (k >= 1) t.grp.visible = false;
      continue;
    }
    if (t.grp.visible && !t.resolved) { t.grp.rotation.y += dt * 2.6; t.grp.position.y = 1.08 + Math.sin(time * 4 + t.i) * 0.14; }
  }
  for (const h of hazards) if (h.grp && h.grp.visible && !h.resolved) {
    h.grp.position.y = 1.35 + Math.sin(time * 3 + h.i) * 0.1;
    if (h.ufo) h.ufo.rotation.y += dt * 1.8;
    if (h.halo) h.halo.rotation.z -= dt * 2.4;
  }

  updateBoss(dt);
  stepDebris(dt);
  stepParticles(dt);
  updateCamera(dt);

  if (flashAmt > 0) flashAmt = Math.max(0, flashAmt - dt * 2.4);
  if (shake > 0) shake = Math.max(0, shake - dt * 3.2);
  flashEl.style.opacity = flashAmt.toFixed(3);
  flashEl.style.background = 'radial-gradient(120% 85% at 50% 55%, rgba(' + flashColor + ',.9), rgba(' + flashColor + ',0) 72%)';
}

function render() {
  if (!renderer) return;
  if (composer) composer.render(); else renderer.render(scene, camera);
}

/* =====================================================================
   Input
   ===================================================================== */
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault(); unlockAudio();
  if (phase !== 'playing' || paused) return;
  if (battle) { battleTap(); return; }
  if (activePointer !== null) return;
  activePointer = e.pointerId; dragStartX = e.clientX; dragStartHero = heroTarget;
  try { canvas.setPointerCapture(e.pointerId); } catch {}
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== activePointer || battle || phase !== 'playing' || paused) return;
  heroTarget = clamp(dragStartHero + ((e.clientX - dragStartX) / appW) * 7.2, -HERO_MAX, HERO_MAX);
});
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  canvas.addEventListener(ev, (e) => { if (e.pointerId === activePointer) activePointer = null; });
}
addEventListener('keydown', (e) => {
  const k = e.key;
  const onButton = e.target && e.target.tagName === 'BUTTON';
  if (k === 'Escape') {
    if (page) { closePage(); return; }
    if (phase === 'playing' && !paused) { setPaused(true); return; }
    if (paused) { setPaused(false); return; }
  }
  if (k === 'p' || k === 'P') {
    if (phase === 'playing' && !page) { setPaused(!paused); return; }
  }
  if (page) return;
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault(); unlockAudio(); if (phase === 'playing' && !paused && !battle) keyDir = -1; }
  else if (k === 'ArrowRight' || k === 'd' || k === 'D') { e.preventDefault(); unlockAudio(); if (phase === 'playing' && !paused && !battle) keyDir = 1; }
  else if (k === ' ' || k === 'Enter') {
    if (onButton) return;
    e.preventDefault(); unlockAudio();
    if (phase === 'ready') start();
    else if (phase === 'playing' && paused) setPaused(false);
    else if (phase === 'playing' && battle) battleTap();
    else if (phase === 'loss' && !scrLoss.classList.contains('hidden')) retryFloor();
    else if (phase === 'win' && !scrWin.classList.contains('hidden')) nextFloor();
  }
  else if (k === 'q' || k === 'Q' || k === 'e' || k === 'E') activateOverdrive();
  else if (k === 'z' || k === 'Z' || k === 'u' || k === 'U') undoLastGate();
  else if (k === 'm' || k === 'M') { unlockAudio(); toggleSound(); }
});
addEventListener('keyup', (e) => {
  const k = e.key;
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') { if (keyDir === -1) keyDir = 0; }
  else if (k === 'ArrowRight' || k === 'd' || k === 'D') { if (keyDir === 1) keyDir = 0; }
});

function wireUI() {
  const lrb = $('load-retry');
  if (lrb) lrb.addEventListener('click', () => { try { location.reload(); } catch {} });
  document.querySelectorAll('[data-ic]').forEach((el) => {
    const n = el.dataset.ic;
    if (el.classList.contains('nav-btn')) el.insertAdjacentHTML('afterbegin', icon(n));
    else el.innerHTML = icon(n);
  });
  const click = (id, fn) => {
    const el = $(id); if (!el) return;
    el.addEventListener('click', (e) => { e.currentTarget.blur(); unlockAudio(); sfx('click'); fn(e); });
  };
  click('btn-play', () => start());
  click('btn-pause', () => setPaused(true));
  click('btn-resume', () => setPaused(false));
  click('btn-pause-restart', () => {
    setPaused(false);
    resetAttemptMissions();
    if (run && run.daily) beginFloor(0, { daily: true }); else beginFloor(floor);
    setMusic('run');
  });
  click('btn-pause-book', () => openPage('book'));
  click('btn-pause-settings', () => openPage('settings'));
  click('btn-pause-quit', () => goHome());
  click('btn-settings', () => openPage('settings'));
  click('btn-lab', () => openPage('lab'));
  click('btn-book', () => openPage('book'));
  click('btn-records', () => openPage('records'));
  click('btn-daily', () => openPage('daily'));
  for (const id of ['btn-lab-back', 'btn-book-back', 'btn-records-back', 'btn-settings-back', 'btn-daily-back']) click(id, () => closePage());
  click('btn-daily-play', () => { if (!playDaily()) { /* phase guard */ } });
  click('btn-next', () => nextFloor());
  click('btn-win-lab', () => openPage('lab'));
  click('btn-win-home', () => { if (phase === 'win' && lastResult && lastResult.daily) { sfx('click'); beginFloor(0, { daily: dateKey() }); setMusic('run'); } else goHome(); });
  click('btn-retry', () => retryFloor());
  click('btn-loss-home', () => goHome());
  click('btn-reset', () => { $('reset-actions').classList.add('hidden'); $('reset-confirm').classList.remove('hidden'); });
  click('btn-reset-no', () => renderSettings());
  click('btn-reset-yes', () => resetProgress());
  soundBtn.addEventListener('click', (e) => { e.currentTarget.blur(); unlockAudio(); sfx('click'); toggleSound(); });
  undoBtn.addEventListener('click', (e) => { e.currentTarget.blur(); unlockAudio(); undoLastGate(); });
  odBtn.addEventListener('click', (e) => { e.currentTarget.blur(); unlockAudio(); activateOverdrive(); });
  document.querySelectorAll('.toggle[data-set]').forEach((t) => {
    t.addEventListener('click', (e) => {
      e.currentTarget.blur(); unlockAudio(); sfx('click');
      const k = t.dataset.set;
      setSetting(k, !save.settings[k]);
    });
  });
  document.addEventListener('visibilitychange', () => {
    last = performance.now();
    if (document.hidden && phase === 'playing' && !paused && !page && !testing) setPaused(true);
  });
}

/* =====================================================================
   OpenGame hook + self tests
   ===================================================================== */
const omState = () => {
  const speed = run ? run.config.speed : 0;
  const r = rankInfo(save.highestCleared);
  return {
    phase, running: phase === 'playing' && !paused, tick: Math.round(elapsed * 60), score,
    elapsed: Number(elapsed.toFixed(2)), muted: isMuted(), selfId: 'player-1',
    players: { 'player-1': { connected: true, x: Math.round(heroX * 100) / 100, z: Math.round(elapsed * speed * 10) / 10 } },
    army, incidents, targetIncidents: incidents, gatesPassed: gateIdx, gateIndex: gateIdx, totalGates: gates.length,
    floor, coins, battle, overdrive: Number(overdriveCharge.toFixed(2)), best, upgrades: { ...upgrades },
    paused, page, daily: (run && run.daily) || null, streak: curStreak, bestStreak: runBestStreak,
    rank: r.id, rankName: r.name, credits: coins, highestCleared: save.highestCleared,
    missions: missions.map((m) => ({ id: m.id, progress: m.progress, done: m.done })),
  };
};

function runSelfTests() {
  const logic = logicSelfTests();
  const logicKeys = Object.keys(logic), logicBad = logicKeys.filter((k) => !logic[k].pass);
  const checks = { logicSuite: { pass: logicBad.length === 0, detail: (logicKeys.length - logicBad.length) + '/' + logicKeys.length + ' logic checks pass' + (logicBad.length ? ' — failed: ' + logicBad.join(', ') : '') } };
  const ok = (name, pass, detail) => { checks[name] = { pass: Boolean(pass), detail: String(detail ?? (pass ? 'ok' : 'failed')) }; };
  const savedTesting = testing, savedLoaded = loaded;
  const snap = { save: JSON.parse(JSON.stringify(save)), best, coins, upgrades: { ...upgrades } };
  testing = true; loaded = true;
  try {
    save = normalizeSave(null, 0); best = 0; coins = 0; upgrades = {}; missions = makeMissions(7); missionCounters = blankCounters(); shiftEarned = 0;
    goHome();
    ok('readyState', phase === 'ready' && omState().phase === 'ready' && omState().running === false && army === START_ARMY && !scrHome.classList.contains('hidden') && hudEl.classList.contains('hidden'), 'phase=' + phase + ' army=' + army);
    start();
    ok('startBegins', phase === 'playing' && omState().running === true && omState().phase === 'playing' && gates.length === 6 && omState().totalGates === 6, 'phase=' + phase + ' gates=' + gates.length);
    ok('startsInSafeLane', heroX === -LANE_X && heroTarget === -LANE_X, 'heroX=' + heroX);
    passGate(gates[0], 0);
    ok('leftGateApplies', army === 18 && gates[0].passed === true && gateIdx === 1 && gates[0].ops[0] === '+8', 'army=' + army);
    ok('passedCardsHidden', gates[0].panels.every((p) => p.mesh.visible === false), 'passed panels hidden');
    passGate(gates[1], 1);
    ok('rightGateApplies', army === 36 && gates[1].passed === true && gateIdx === 2, 'army=' + army);
    ok('undoRewinds', undoLastGate() === true && army === 18 && gates[1].passed === false && gateIdx === 1 && undoLeft === 0, 'army=' + army);
    ok('undoBlockedWhenEmpty', undoLastGate() === false && army === 18, 'army=' + army);
    restart(); start();
    passGate(gates[0], 0); passGate(gates[1], 1);
    const wipedUndo = undoLastGate();
    ok('undoRestoresStreak', wipedUndo === true && army === 18 && curStreak === 1 && runBestStreak === 1 && gateIdx === 1 && gates[1].passed === false, 'army=' + army + ' streak=' + curStreak + ' best=' + runBestStreak);
    ok('undoReordersGates', gates[1].z > gates[2].z && Math.abs((gates[2].z - gates[3].z) - GATE_GAP) < 0.01 && gates[1].z < -3, 'rewound gate leads: z1=' + gates[1].z.toFixed(1) + ' z2=' + gates[2].z.toFixed(1));
    ok('steerClamp', clamp(99, -HERO_MAX, HERO_MAX) === 2.2 && clamp(-99, -HERO_MAX, HERO_MAX) === -2.2, 'HERO_MAX=' + HERO_MAX);
    ok('previewBothEarly', gateLabelSpec(gates[3], 0).hidden === false && gateLabelSpec(gates[3], 0).showResult === true && gateLabelSpec(gates[3], 1).showResult === true, 'tutorial shows both lanes');

    restart(); start(); army = 100; overdriveCharge = 1;
    ok('overdriveActivates', activateOverdrive() === true && overdriveActive() === true && overdriveCharge === 0, 'active=' + overdriveActive());
    passGate(gates[0], 1);
    ok('overdriveBlocksTrap', army === 100, 'army=' + army);
    passGate(gates[1], 1);
    ok('overdriveBoostsGrowth', army === 240, 'army=' + army + ' expected=240');

    restart(); start();
    const tk = tokens[0]; heroX = tk.lane === 0 ? -LANE_X : LANE_X; resolveToken(tk);
    ok('tokenCollected', tk.resolved === true && tk.collected === true && tokenBonus === 10 && runTokens === 1 && missionCounters.tokens === 1, 'bonus=' + tokenBonus);

    beginFloor(2); const hz = hazards[0]; army = 100; heroX = hz.lane === 0 ? -LANE_X : LANE_X; resolveHazard(hz);
    ok('firewallHits', !!hz && hz.resolved === true && hz.hit === true && army === applyHazard(100) && runFirewallHit === true, 'army=' + army + ' expected=' + applyHazard(100));

    restart(); start(); coins = 100;
    const bought = buyUpgrade('seed');
    ok('shopBuy', bought === true && coins === 40 && upgrades.seed === 1 && startArmyFor(upgrades) === 14, 'coins=' + coins + ' seed=' + upgrades.seed);
    ok('shopRejectsPoor', buyUpgrade('seed') === false && coins === 40 && upgrades.seed === 1, 'coins=' + coins);

    restart(); save.highestCleared = 0; save.achievements = {}; start(); best = 0; newBest = false; coins = 0; upgrades = {};
    army = 300; incidents = 0; battle = true; tapBonus = 0; resolveBattle();
    ok('winScores', phase === 'win' && score === 300 && best === 300 && newBest === true && coins > 0 && lastResult && lastResult.win === true, 'score=' + score + ' best=' + best);
    ok('winPhase', omState().phase === 'win' && !('result' in omState()), 'phase=' + omState().phase);
    ok('winRankUp', !!lastResult.rankUp && lastResult.rankUp.name === 'Garage' && lastResult.rankUp.bonus === 80 && save.highestCleared === 1 && save.achievements.first_ship === true, 'rankUp=' + JSON.stringify(lastResult.rankUp) + ' cleared=' + save.highestCleared);
    const c0 = coins; missionCounters.floors = 2; const mAdd = syncMissionProgress();
    ok('missionGrant', mAdd >= 60 && missions[0].done === true && coins === c0 + mAdd && $('win-missions').children.length === 3, 'added=' + mAdd + ' coins=' + coins);

    restart(); start(); best = 300; newBest = false;
    army = 2; incidents = 50; battle = true; tapBonus = 0; resolveBattle();
    ok('lossScoresZero', phase === 'loss' && score === 0 && best === 300 && newBest === false && omState().phase === 'loss', 'score=' + score + ' best=' + best);
    ok('lossPhase', omState().phase === 'loss', 'phase=' + omState().phase);

    restart(); start(); army = 3; passGate(gates[0], 1);
    ok('crewWipeLoses', phase === 'loss' && lastResult && lastResult.noCrew === true, 'phase=' + phase);

    restart(); start();
    const p1 = setPaused(true);
    ok('pauseFlow', p1 === true && paused === true && omState().running === false && !scrPause.classList.contains('hidden') && !hudEl.classList.contains('hidden'), 'paused=' + paused);
    setPaused(false);
    ok('resumeFlow', paused === false && omState().running === true && scrPause.classList.contains('hidden'), 'paused=' + paused);

    restart(); openPage('book');
    ok('pageOpenClose', page === 'book' && !scrBook.classList.contains('hidden') && scrHome.classList.contains('hidden'), 'page=' + page);
    closePage();
    ok('pageBackHome', page === null && !scrHome.classList.contains('hidden') && scrBook.classList.contains('hidden'), 'page=' + page);
    openPage('lab');
    ok('labRenders', $('lab-grid').children.length === UPGRADES.length, 'cards=' + $('lab-grid').children.length);
    closePage(); openPage('records');
    ok('recordsRenders', $('rec-ach').children.length === ACHIEVEMENTS.length && $('rec-grid').children.length === 6, 'ach=' + $('rec-ach').children.length);
    closePage();

    goHome(); const dk = dateKey(); const dOk = playDaily();
    ok('dailyStarts', dOk === true && run.daily === dk && phase === 'playing' && omState().daily === dk && gates.length === 9 && run.preview === 'both' && hudFloor.textContent === 'Daily', 'daily=' + (run && run.daily) + ' gates=' + gates.length);
    const rowsA = JSON.stringify(run.rows); beginFloor(0, { daily: dk }); const rowsB = JSON.stringify(run.rows);
    ok('dailyDeterministic', rowsA === rowsB && run.rows.length === 9, 'rows=' + run.rows.length);
    save.daily = { date: '', score: 0, cleared: 0 }; save.dailyWins = 0; coins = 0; upgrades = {};
    beginFloor(0, { daily: dk }); army = 500; incidents = 0; battle = true; tapBonus = 0; resolveBattle();
    ok('dailyDouble', phase === 'win' && lastResult.daily === true && lastResult.reward === (lastResult.base + lastResult.streakBonus) * 2 && lastResult.base === floorReward(3, 500, 'S', {}, 140) && save.daily.date === dk && save.daily.cleared === 1 && save.dailyWins === 1, 'reward=' + (lastResult && lastResult.reward) + ' base=' + (lastResult && lastResult.base));

    save.highestCleared = 5; goHome();
    ok('homeRank', $('home-rank').textContent === 'Seed' && $('home-top').textContent === '5' && $('btn-play').innerHTML.indexOf('<svg') >= 0, 'rank=' + $('home-rank').textContent);

    goHome(); const m0 = save.settings.music; setSetting('music', !m0);
    const va = VA();
    ok('settingsToggle', save.settings.music === !m0 && (!va || va.musicOn === save.settings.music), 'music=' + save.settings.music);
    setSetting('music', m0); openPage('settings');
    ok('settingsRenders', document.querySelector('.toggle[data-set="sound"]').getAttribute('aria-pressed') === String(save.settings.sound), 'toggle ok');
    setSetting('reduceMotion', true);
    ok('reduceMotionClass', root.classList.contains('rm') === true, 'rm=' + root.classList.contains('rm'));
    setSetting('reduceMotion', false); closePage();

    save.highestCleared = 18; save.cleanFloors = 1; save.sRanks = 1; save.dailyWins = 1; save.totalCoins = 1200; save.bestStreak = 6;
    save.upgrades = { seed: 3, coffee: 3, undo: 2, term: 2, docs: 2, equity: 2 }; save.achievements = {};
    const g1 = checkAchievements();
    ok('achUnlock', g1.length === 8 && save.achievements.ipo === true, 'gained=' + g1.length);

    coins = 999; upgrades = { seed: 2 }; save.settings.music = false; save.best = 5000; best = 5000;
    resetProgress();
    ok('resetProgress', coins === 0 && Object.keys(upgrades).length === 0 && best === 0 && save.highestCleared === 0 && save.settings.music === false && phase === 'ready', 'coins=' + coins + ' music=' + save.settings.music);
    ok('resetClearsMissions', missions.length === 3 && missions.every((m) => m.progress === 0 && !m.done) && missionCounters.floors === 0 && runTokens === 0, 'missions reset with progress');
    restart(); start(); updateVisuals(0.016);
    const hFace = hero && Math.abs(hero.rotation.y) < 0.6;
    const cFace = crowdActors[0] && crowdActors[0].root.visible && Math.abs(crowdActors[0].root.rotation.y) < 0.6;
    ok('facingPlayer', !!hFace && !!cFace && !!boss && Math.abs(boss.rotation.y) < 0.2, 'hero and crowd face the camera');

    start(); army = 50; passGate(gates[0], 0); restart();
    ok('restartResets', phase === 'ready' && battle === false && army === START_ARMY && floor === 0 && score === 0 && gates.length === 6 && gates.every((g) => !g.passed), 'phase=' + phase + ' army=' + army);
    ok('hookShape', typeof window.__omGame.start === 'function' && typeof window.__omGame.getState === 'function' && typeof window.__omGame.restart === 'function'
      && typeof window.__omGame.runSelfTests === 'function' && omState().selfId === 'player-1' && omState().players['player-1'].connected === true, 'hook ok');
    ok('debugShape', typeof window.__omGame.debug.home === 'function' && typeof window.__omGame.debug.playDaily === 'function' && typeof window.__omGame.debug.pause === 'function' && typeof window.__omGame.debug.openPage === 'function', 'debug ok');
  } catch (err) {
    ok('selfTestException', false, String((err && err.stack) || err));
  } finally {
    save = snap.save; best = snap.best; coins = snap.coins; upgrades = snap.upgrades;
    testing = savedTesting; loaded = savedLoaded;
    applySettings(); goHome();
    toastsEl.replaceChildren(); popsEl.replaceChildren();
    for (const k of Object.keys(checks)) if (!checks[k].pass) console.warn('[selftest fail]', k, checks[k].detail);
  }
  return checks;
}

window.__omGame = {
  getState: omState, state: omState,
  getStats: () => ({ tick: Math.round(elapsed * 60), score, level: gateIdx, phase, floor }),
  start, restart, runSelfTests,
  debug: {
    setHero: (x) => { heroTarget = clamp(Number(x) || 0, -HERO_MAX, HERO_MAX); heroX = heroTarget; },
    hero: () => ({ x: heroX, target: heroTarget }),
    gateInfo: () => gates.map((g) => ({ z: Number(g.z.toFixed(2)), passed: g.passed, i: g.i, ops: g.ops })),
    best: () => (run && run.best ? run.best.slice() : []),
    tap: () => battleTap(), overdrive: () => activateOverdrive(), undo: () => undoLastGate(),
    nextFloor: () => nextFloor(), retryFloor: () => retryFloor(), buyUpgrade: (id) => buyUpgrade(id),
    addCoins: (n) => { coins += Math.max(0, Math.floor(Number(n) || 0)); save.credits = coins; persist(); if (page === 'lab') renderLab(); renderHome(); refreshHUD(); },
    gotoFloor: (f) => { beginFloor(Number(f) || 0); setMusic('run'); return true; },
    info: () => ({ anim: heroAnim ? heroAnim.cur : null, crowd: crowdActors.filter((a) => a.root.visible).length, boss: !!boss, env: !!env, world: !!window.__vibeReady }),
    home: () => goHome(), play: () => start(), playDaily: () => playDaily(),
    pause: () => setPaused(true), resume: () => setPaused(false),
    openPage: (n) => openPage(n), closePage: () => closePage(),
    missions: () => missions.map((m) => ({ id: m.id, text: m.text, progress: m.progress, target: m.target, done: m.done, reward: m.reward })),
    rank: () => rankInfo(save.highestCleared),
    streak: () => ({ cur: curStreak, best: runBestStreak }),
    save: () => JSON.parse(JSON.stringify(save)),
    get paused() { return paused; },
  },
};

/* =====================================================================
   Main loop + boot
   ===================================================================== */
let last = performance.now();
function frame(ms) {
  const dt = Math.min(0.05, Math.max(0, (ms - last) / 1000)) || 0;
  last = ms;
  const step = document.hidden ? 0 : dt;
  time += step;
  if (phase === 'playing' && !paused && !page && loaded) { elapsed += step; updateRun(step); }
  updateVisuals(paused || !loaded || page ? 0 : step);
  updateHudLive(step);
  render();
  requestAnimationFrame(frame);
}

async function boot() {
  // Host SDK storage hydrates asynchronously; wait for it (bounded) so a returning player's save is never overwritten by defaults
  try {
    const ready = globalThis.__ogSdkStorage && globalThis.__ogSdkStorage.ready;
    if (ready && typeof ready.then === 'function') await Promise.race([ready.catch(() => {}), new Promise((r) => setTimeout(r, 2500))]);
  } catch {}
  loadSave();
  applySettings();
  wireUI();
  updateSoundBtn();
  resize();
  if (canRender) {
    applyTheme('office');
    loadAssets().then(() => finishLoading(), (e) => finishLoading(e));
    setTimeout(() => { if (!loaded) finishLoading(new Error('asset timeout')); }, 15000);
  } else {
    finishLoading(new Error('no webgl'));
  }
  requestAnimationFrame(frame);
}
boot();
