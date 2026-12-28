/* Headcount — pure rules (no DOM, no timers).
   Loaded by index.html as an ES module and by Node for tests. */

export const START_ARMY = 10;
export const MAX_ARMY = 999;
export const GATE_COUNT = 8; // fixed contract size used by the rule-observation module
export const GATE_ROWS = GATE_COUNT;
export const TRAP_RATIO = 0.12; // share lost when an outage hits the team
export const UNDO_BASE = 1;
export const OVERDRIVE_MS = 5500;
// 0.2 per gate means Momentum is reachable before the last gate on every floor:
// floor 0 (6 gates) is charged after the 5th gate, with one reaction gate left.
export const OVERDRIVE_PER_GATE = 0.2;

/* ---------- operations ---------- */

const OP_RE = /^\s*([+\-−×xX*÷/])\s*(\d+)\s*$/;

export function parseOp(op) {
  const m = OP_RE.exec(String(op ?? ''));
  if (!m) return null;
  const sym = m[1];
  const kind = sym === '+' ? '+' : sym === '-' || sym === '−' ? '-' : sym === '×' || sym === 'x' || sym === 'X' || sym === '*' ? '×' : '÷';
  return { kind, n: Math.max(1, parseInt(m[2], 10)) };
}

export function isTrap(op) {
  const p = parseOp(op);
  return !!p && (p.kind === '-' || p.kind === '÷');
}

export function applyOp(op, army) {
  const p = parseOp(op);
  const a = Math.max(0, Math.floor(Number(army) || 0));
  if (!p) return a;
  if (p.kind === '+') return Math.min(MAX_ARMY, a + p.n);
  if (p.kind === '-') return Math.max(0, a - p.n);
  if (p.kind === '×') return Math.min(MAX_ARMY, a * p.n);
  return Math.floor(a / p.n);
}

// Gate result with upgrade/Momentum modifiers folded in.
// opts.overdrive: traps do nothing, growth gates get +20%.
// opts.term: Severance level (each level softens trap losses by 20%).
export function gateResult(op, army, opts = {}) {
  const a = Math.max(0, Math.floor(Number(army) || 0));
  const base = applyOp(op, a);
  if (isTrap(op)) {
    if (opts.overdrive || base >= a) return a;
    const soften = 1 - 0.2 * Math.max(0, Math.min(2, opts.term || 0));
    return Math.max(0, a - Math.round((a - base) * soften));
  }
  if (opts.overdrive) return Math.min(MAX_ARMY, Math.round(base * 1.2));
  return base;
}

export function applyHazard(army, ratio = TRAP_RATIO) {
  const a = Math.max(0, Math.floor(Number(army) || 0));
  if (a <= 1) return 0;
  return Math.max(1, a - Math.max(1, Math.round(a * ratio)));
}

/* ---------- floors ---------- */

export const FLOOR_THEMES = ['office', 'office', 'server', 'server', 'datacenter', 'datacenter', 'cloud', 'cloud', 'ailab', 'ailab'];

const BASE_FLOORS = [
  { rows: 6, speed: 7.5, sway: 0.0, hazards: 0, tokens: 1, bossRatio: 0.50, reward: 40 },
  { rows: 7, speed: 8.0, sway: 0.0, hazards: 0, tokens: 1, bossRatio: 0.52, reward: 55 },
  { rows: 7, speed: 8.4, sway: 0.0, hazards: 1, tokens: 2, bossRatio: 0.53, reward: 70 },
  { rows: 8, speed: 8.9, sway: 0.45, hazards: 1, tokens: 2, bossRatio: 0.54, reward: 90 },
  { rows: 8, speed: 9.3, sway: 0.7, hazards: 2, tokens: 2, bossRatio: 0.55, reward: 110 },
  { rows: 9, speed: 9.8, sway: 0.7, hazards: 2, tokens: 2, bossRatio: 0.56, reward: 140 },
  { rows: 9, speed: 10.2, sway: 1.0, hazards: 3, tokens: 3, bossRatio: 0.57, reward: 170 },
  { rows: 10, speed: 10.6, sway: 1.0, hazards: 3, tokens: 3, bossRatio: 0.57, reward: 210 },
  { rows: 10, speed: 11.0, sway: 1.25, hazards: 4, tokens: 3, bossRatio: 0.58, reward: 260 },
  { rows: 11, speed: 11.4, sway: 1.25, hazards: 4, tokens: 4, bossRatio: 0.58, reward: 320 },
];

export function floorConfig(floor) {
  const f = Math.max(0, Math.floor(floor));
  if (f < BASE_FLOORS.length) return { index: f, theme: FLOOR_THEMES[f], ...BASE_FLOORS[f] };
  const extra = f - BASE_FLOORS.length + 1;
  return {
    index: f,
    theme: FLOOR_THEMES[(f - BASE_FLOORS.length) % FLOOR_THEMES.length],
    rows: 11 + Math.floor(extra / 3),
    speed: 11.4 + 0.35 * extra,
    sway: 1.25 + 0.08 * extra,
    hazards: 4 + Math.min(3, Math.floor(extra / 2)),
    tokens: 4,
    bossRatio: Math.min(0.62, 0.58 + 0.005 * extra),
    reward: 320 + 45 * extra,
    endless: true,
  };
}

/* ---------- upgrades ---------- */

export const UPGRADES = [
  { id: 'seed', name: 'Head start', desc: 'Start each floor with 4 extra people.', max: 3, costs: [60, 140, 280], icon: 'sprout' },
  { id: 'coffee', name: 'Espresso bar', desc: 'Start each floor with 30% more Momentum.', max: 3, costs: [50, 110, 220], icon: 'coffee' },
  { id: 'undo', name: 'Rewind', desc: '+1 rewind per floor.', max: 2, costs: [80, 200], icon: 'undo' },
  { id: 'term', name: 'Severance', desc: 'Trap gates cut 20% fewer people per level.', max: 2, costs: [90, 220], icon: 'doc' },
  { id: 'docs', name: 'Roadmap', desc: 'Keeps gate projections visible on later floors.', max: 2, costs: [70, 190], icon: 'book' },
  { id: 'equity', name: 'Profit share', desc: '+15% credits from every floor.', max: 2, costs: [100, 240], icon: 'equity' },
];

export function upgradeCost(id, owned) {
  const u = UPGRADES.find((x) => x.id === id);
  if (!u || owned >= u.max) return null;
  return u.costs[owned];
}

export function startArmyFor(upgrades = {}) {
  return START_ARMY + 4 * Math.max(0, Math.min(3, upgrades.seed || 0));
}

export function undoCountFor(upgrades = {}) {
  return UNDO_BASE + Math.max(0, Math.min(2, upgrades.undo || 0));
}

export function startOverdriveFor(upgrades = {}) {
  return Math.min(1, Math.round(0.3 * Math.max(0, Math.min(3, upgrades.coffee || 0)) * 10) / 10);
}

// 'both' | 'selected' | 'none'
export function previewMode(floor, upgrades = {}) {
  const f = Math.max(0, Math.floor(floor));
  const docs = Math.max(0, Math.min(2, upgrades.docs || 0));
  if (f <= 1 || docs >= 2) return 'both';
  if (f <= 4 || docs >= 1) return 'selected';
  return 'none';
}

/* ---------- rows & runs ---------- */

// Floor 0 teaches lane reading: eight rows of boost-vs-trap and mixed growth pairs.
// The first six rows cap at 242 and gate the tutorial battle; all eight rows reach 564.
export const TUTORIAL_ROWS = [
  ['+8', '-4'],
  ['÷2', '×2'],
  ['-10', '+12'],
  ['×2', '+5'],
  ['+25', '÷2'],
  ['-30', '×2'],
  ['+40', '÷3'],
  ['÷3', '×2'],
];

const ROW_POOL = [
  ['+8', '-4'], ['×2', '÷2'], ['+12', '-10'], ['×2', '+5'], ['+25', '÷2'], ['×2', '-30'],
  ['+40', '÷3'], ['×2', '+15'], ['+6', '-8'], ['×3', '÷3'], ['+20', '÷2'], ['-12', '+9'],
  ['×2', '-25'], ['+30', '÷4'], ['×2', '+7'], ['+18', '-9'], ['×2', '-40'], ['+50', '÷2'],
  ['+14', '÷2'], ['×2', '+22'], ['-18', '+11'], ['+9', '-6'],
];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rowSeed(floor) {
  return (0x51f15e + Math.imul(Math.max(0, Math.floor(floor)) + 1, 7919)) >>> 0;
}

export function makeRows(floor, count) {
  const f = Math.max(0, Math.floor(floor));
  if (f === 0) return TUTORIAL_ROWS.slice(0, count).map((r) => [...r]);
  const rng = mulberry32(rowSeed(f));
  const rows = [];
  // Every generated floor opens with two readable growth-vs-trap choices.
  const openers = [['+8', '-4'], ['×2', '÷2'], ['+12', '-10'], ['+25', '÷2'], ['+6', '-8'], ['×3', '÷3']];
  rows.push([...openers[Math.floor(rng() * openers.length)]]);
  rows.push([...openers[Math.floor(rng() * openers.length)]]);
  let last = -1;
  while (rows.length < count) {
    let i = Math.floor(rng() * ROW_POOL.length);
    if (i === last) i = (i + 1 + Math.floor(rng() * (ROW_POOL.length - 1))) % ROW_POOL.length;
    last = i;
    rows.push([...ROW_POOL[i]]);
  }
  // Alternate which lane holds the growth gate. Without this, every generated
  // floor put the boost on the left and holding left won without reading a gate.
  for (const row of rows) if (rng() < 0.5) row.reverse();
  return rows;
}

// Greedy is optimal because every op is monotone non-decreasing in army.
export function maxArmyPath(rows, start = START_ARMY) {
  let n = start;
  for (const row of rows) n = Math.max(applyOp(row[0], n), applyOp(row[1], n));
  return n;
}

export function bestChoices(rows, start = START_ARMY) {
  let n = start;
  return rows.map((row) => {
    const a = applyOp(row[0], n), b = applyOp(row[1], n);
    n = Math.max(a, b);
    return a >= b ? 0 : 1;
  });
}

export function worstArmyPath(rows, start = START_ARMY) {
  let n = start;
  for (const row of rows) n = Math.min(applyOp(row[0], n), applyOp(row[1], n));
  return n;
}

export function incidentTarget(maxArmy, ratio) {
  return Math.max(1, Math.round(maxArmy * ratio));
}

export function makeRun(floor, upgrades = {}, opts = {}) {
  if (opts && opts.daily) return makeDailyRun(opts.daily, upgrades);
  const cfg = floorConfig(floor);
  const rows = makeRows(cfg.index, cfg.rows);
  const start = startArmyFor(upgrades);
  const maxArmy = maxArmyPath(rows, start);
  const incidents = incidentTarget(maxArmy, cfg.bossRatio);
  const rng = mulberry32(rowSeed(cfg.index) ^ 0x9e3779b9);
  const hazards = [];
  if (cfg.hazards > 0 && rows.length >= 4) {
    const slots = [];
    for (let k = 1; k < rows.length - 1; k++) slots.push(k);
    for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
    const picked = slots.slice(0, Math.min(cfg.hazards, slots.length)).sort((a, b) => a - b);
    for (const afterGate of picked) hazards.push({ afterGate, gap: rng() < 0.5 ? 0 : 1 });
  }
  const tokens = [];
  if (cfg.tokens > 0 && rows.length >= 3) {
    const used = new Set(hazards.map((h) => h.afterGate));
    const slots = [];
    for (let k = 0; k < rows.length - 1; k++) if (!used.has(k)) slots.push(k);
    for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
    for (const afterGate of slots.slice(0, Math.min(cfg.tokens, slots.length)).sort((a, b) => a - b)) tokens.push({ afterGate, lane: rng() < 0.5 ? 0 : 1 });
  }
  return { floor: cfg.index, theme: cfg.theme, config: cfg, rows, maxArmy, incidents, hazards, tokens, best: bestChoices(rows, start), start, preview: previewMode(cfg.index, upgrades) };
}

/* ---------- daily challenge (same gates for everyone on a date) ---------- */

export function dateKey(d = new Date()) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

export function daySeed(dateStr) {
  let h = 2166136261;
  const s = String(dateStr || '');
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function makeDailyRun(dateStr, upgrades = {}) {
  const seed = daySeed(dateStr);
  const rng = mulberry32(seed);
  const cfg = { index: 3, theme: 'datacenter', rows: 9, speed: 8.7, sway: 0.5, hazards: 2, tokens: 3, bossRatio: 0.54, reward: 140, daily: true };
  const openers = [['+8', '-4'], ['×2', '÷2'], ['+12', '-10'], ['+25', '÷2'], ['+6', '-8'], ['×3', '÷3']];
  const rows = [[...openers[Math.floor(rng() * openers.length)]]];
  let last = -1;
  while (rows.length < cfg.rows) {
    let i = Math.floor(rng() * ROW_POOL.length);
    if (i === last) i = (i + 1 + Math.floor(rng() * (ROW_POOL.length - 1))) % ROW_POOL.length;
    last = i;
    const r = [...ROW_POOL[i]];
    if (rng() < 0.5) r.reverse();
    rows.push(r);
  }
  const start = startArmyFor(upgrades);
  const maxArmy = maxArmyPath(rows, start);
  const incidents = incidentTarget(maxArmy, cfg.bossRatio);
  const hazPool = [];
  for (let k = 1; k < rows.length - 1; k++) hazPool.push(k);
  for (let i = hazPool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [hazPool[i], hazPool[j]] = [hazPool[j], hazPool[i]]; }
  const hazSlots = hazPool.slice(0, Math.min(cfg.hazards, hazPool.length)).sort((a, b) => a - b);
  const hazards = hazSlots.map((afterGate) => ({ afterGate, gap: rng() < 0.5 ? 0 : 1 }));
  const free = [];
  for (let k = 0; k < rows.length - 1; k++) if (hazSlots.indexOf(k) < 0) free.push(k);
  for (let i = free.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [free[i], free[j]] = [free[j], free[i]]; }
  const tokens = free.slice(0, Math.min(cfg.tokens, free.length)).sort((a, b) => a - b).map((afterGate) => ({ afterGate, lane: rng() < 0.5 ? 0 : 1 }));
  return { floor: 0, theme: cfg.theme, config: cfg, rows, maxArmy, incidents, hazards, tokens, best: bestChoices(rows, start), start, preview: 'both', daily: dateStr };
}

/* ---------- startup ranks, credits bonus, missions ---------- */

export const RANKS = [
  { id: 'side', name: 'Side project', need: 0, reward: 0 },
  { id: 'garage', name: 'Garage', need: 1, reward: 80 },
  { id: 'preseed', name: 'Pre-seed', need: 3, reward: 120 },
  { id: 'seed', name: 'Seed', need: 5, reward: 180 },
  { id: 'seriesa', name: 'Series A', need: 8, reward: 260 },
  { id: 'seriesb', name: 'Series B', need: 11, reward: 360 },
  { id: 'unicorn', name: 'Unicorn', need: 14, reward: 500 },
  { id: 'ipo', name: 'IPO', need: 18, reward: 800 },
];

// cleared = floors cleared across the career so far.
export function rankInfo(cleared) {
  const c = Math.max(0, Math.floor(Number(cleared) || 0));
  let idx = 0;
  for (let i = 0; i < RANKS.length; i++) if (c >= RANKS[i].need) idx = i;
  const cur = RANKS[idx], next = RANKS[idx + 1] || null;
  const into = c - cur.need;
  const span = next ? next.need - cur.need : 0;
  return { index: idx, id: cur.id, name: cur.name, need: cur.need, cleared: c, next: next ? { name: next.name, need: next.need, reward: next.reward } : null, into, span, pct: next ? Math.min(1, into / span) : 1 };
}

export function streakBonus(streak) {
  return Math.min(100, Math.max(0, Math.floor(Number(streak) || 0)) * 4);
}

export const MISSION_DEFS = [
  { id: 'floors', text: 'Clear 2 floors in one run', metric: 'floors', target: 2, reward: 60 },
  { id: 'tokens', text: 'Collect 3 ship tokens in one run', metric: 'tokens', target: 3, reward: 45 },
  { id: 'streak', text: 'Build a 5-gate streak', metric: 'streak', target: 5, reward: 50 },
  { id: 'clean', text: 'Clear a floor without an outage hit', metric: 'clean', target: 1, reward: 55 },
  { id: 'gradeb', text: 'Clear a floor with grade B or better', metric: 'gradeB', target: 1, reward: 50 },
  { id: 'crew', text: 'Finish a floor with 150+ team', metric: 'crew', target: 150, reward: 65 },
];

export function makeMissions(seed) {
  const rng = mulberry32((Number(seed) >>> 0) ^ 0x5bd1e995);
  const rest = MISSION_DEFS.filter((m) => m.id !== 'floors');
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  return [MISSION_DEFS[0], rest[0], rest[1]].map((m) => ({ id: m.id, text: m.text, metric: m.metric, target: m.target, reward: m.reward, progress: 0, done: false }));
}

export function syncMissions(missions, counters) {
  const newlyDone = [];
  const list = (missions || []).map((m) => {
    const raw = Math.max(0, Math.floor(Number(counters && counters[m.metric]) || 0));
    const progress = Math.min(m.target, raw);
    const done = progress >= m.target;
    const justDone = done && !m.done;
    if (justDone) newlyDone.push({ id: m.id, text: m.text, reward: m.reward });
    return { ...m, progress, done, justDone };
  });
  return { list, newlyDone };
}

/* ---------- achievements, save data, migration ---------- */

export const SAVE_VERSION = 5;

export const ACHIEVEMENTS = [
  { id: 'first_ship', name: 'First ship', desc: 'Clear floor 1', test: (c) => c.highestCleared >= 1 },
  { id: 'streak5', name: 'Hot hand', desc: 'Build a 5-gate streak', test: (c) => c.bestStreak >= 5 },
  { id: 'clean', name: 'No outages', desc: 'Clear a floor without touching an outage', test: (c) => c.cleanFloors >= 1 },
  { id: 'grade_s', name: 'Top grade', desc: 'Clear a floor with grade S', test: (c) => c.sRanks >= 1 },
  { id: 'daily_ship', name: 'Daily win', desc: 'Win the daily challenge', test: (c) => c.dailyWins >= 1 },
  { id: 'rich', name: 'War chest', desc: 'Earn 1,000 credits in total', test: (c) => c.totalCoins >= 1000 },
  { id: 'maxed', name: 'Fully staffed', desc: 'Max out every upgrade', test: (c) => UPGRADES.every((u) => (c.upgrades && c.upgrades[u.id] ? c.upgrades[u.id] : 0) >= u.max) },
  { id: 'ipo', name: 'Going public', desc: 'Reach IPO at 18 floors cleared', test: (c) => c.highestCleared >= 18 },
];

export function evaluateAchievements(save) {
  const unlocked = { ...((save && save.achievements) || {}) };
  const gained = [];
  for (const a of ACHIEVEMENTS) {
    if (!unlocked[a.id] && a.test(save || {})) { unlocked[a.id] = true; gained.push({ id: a.id, name: a.name, desc: a.desc }); }
  }
  return {
    unlocked, gained,
    list: ACHIEVEMENTS.map((a) => ({ id: a.id, name: a.name, desc: a.desc, unlocked: !!unlocked[a.id] })),
    count: ACHIEVEMENTS.filter((a) => unlocked[a.id]).length,
  };
}

export function defaultSave() {
  return {
    v: SAVE_VERSION, best: 0, credits: 0, upgrades: {}, highestCleared: 0, runs: 0, bestStreak: 0,
    sRanks: 0, cleanFloors: 0, dailyWins: 0, totalCoins: 0, tokensCollected: 0,
    daily: { date: '', score: 0, cleared: 0 }, achievements: {},
    settings: { sound: true, fx: true, music: true, haptics: true, reduceMotion: false }, log: '',
  };
}

export function normalizeUpgrades(u) {
  const out = {};
  if (!u || typeof u !== 'object') return out;
  for (const def of UPGRADES) {
    const n = Math.max(0, Math.min(def.max, Math.floor(Number(u[def.id]) || 0)));
    if (n > 0) out[def.id] = n;
  }
  return out;
}

export function normalizeSave(raw, legacyBest = 0) {
  let s = raw;
  if (typeof s === 'string') { try { s = JSON.parse(s); } catch { s = null; } }
  if (!s || typeof s !== 'object') s = {};
  const base = defaultSave();
  const out = { ...base, ...s };
  out.v = SAVE_VERSION;
  const legacy = Math.max(0, Math.floor(Number(legacyBest) || 0));
  out.best = Math.max(0, Math.floor(Number(out.best) || 0), legacy);
  out.credits = Math.max(0, Math.floor(Number(out.credits) || 0));
  out.upgrades = normalizeUpgrades(out.upgrades);
  for (const k of ['highestCleared', 'runs', 'bestStreak', 'sRanks', 'cleanFloors', 'dailyWins', 'totalCoins', 'tokensCollected']) {
    out[k] = Math.max(0, Math.floor(Number(out[k]) || 0));
  }
  const d = s.daily && typeof s.daily === 'object' ? s.daily : {};
  out.daily = { date: typeof d.date === 'string' ? d.date : '', score: Math.max(0, Math.floor(Number(d.score) || 0)), cleared: Math.max(0, Math.floor(Number(d.cleared) || 0)) };
  out.achievements = s.achievements && typeof s.achievements === 'object' ? { ...s.achievements } : {};
  const st = s.settings && typeof s.settings === 'object' ? s.settings : {};
  out.settings = { ...base.settings, ...st };
  for (const k of Object.keys(base.settings)) out.settings[k] = typeof st[k] === 'boolean' ? st[k] : base.settings[k];
  if (typeof out.log !== 'string') out.log = '';
  return out;
}

/* ---------- battle, grade, rewards ---------- */

export function battleOutcome(army, incidents, bonus = 0) {
  const a = Math.max(0, Math.floor(Number(army) || 0));
  const inc = Math.max(0, Math.floor(Number(incidents) || 0));
  const total = a + Math.max(0, Math.floor(Number(bonus) || 0));
  if (total > inc) return { win: true, survivors: total - inc, incidentsLeft: 0 };
  return { win: false, survivors: 0, incidentsLeft: inc - total };
}

export function gradeFor(survivors, incidents) {
  if (survivors <= 0) return 'C';
  const r = survivors / Math.max(1, incidents);
  if (r >= 0.6) return 'S';
  if (r >= 0.35) return 'A';
  if (r >= 0.12) return 'B';
  return 'C';
}

export function floorReward(floor, survivors, grade, upgrades = {}, baseReward = null) {
  const cfg = floorConfig(floor);
  const mult = { S: 1.4, A: 1.2, B: 1.0, C: 0.8 }[grade] || 1;
  const equity = 1 + 0.15 * Math.max(0, Math.min(2, upgrades.equity || 0));
  const base = baseReward != null ? Math.max(0, Number(baseReward) || 0) : (cfg.reward || 40);
  return Math.max(5, Math.round((base + Math.sqrt(Math.max(0, survivors)) * 4) * mult * equity));
}

/* ---------- full-run simulation (for balance tests) ---------- */

// policy: 'best' | 'worst' | 'first' | 'second'; opts: { tapBonus }.
// Idealised balance path: assumes every outage is dodged and no ship tokens are picked up.
export function simulateRun(floor, upgrades = {}, policy = 'best', opts = {}) {
  const run = makeRun(floor, upgrades);
  const term = Math.max(0, Math.min(2, upgrades.term || 0));
  let army = run.start;
  let passed = 0;
  for (let i = 0; i < run.rows.length; i++) {
    const row = run.rows[i];
    let lane;
    if (policy === 'best') lane = run.best[i];
    else if (policy === 'worst') lane = run.best[i] === 0 ? 1 : 0;
    else if (policy === 'first') lane = 0;
    else lane = 1;
    army = gateResult(row[lane], army, { term });
    if (army <= 0) return { win: false, army: 0, passed, incidents: run.incidents, survivors: 0, run, grade: 'C', reason: 'The team hit zero' };
    passed++;
  }
  const battle = battleOutcome(army, run.incidents, opts.tapBonus || 0);
  const grade = battle.win ? gradeFor(battle.survivors, run.incidents) : 'C';
  return { win: battle.win, army, passed, incidents: run.incidents, survivors: battle.survivors, run, grade, reason: battle.win ? null : 'Not enough team to beat Prod' };
}

/* ---------- self tests ---------- */

export function logicSelfTests() {
  const checks = {};
  const ok = (name, pass, detail) => { checks[name] = { pass: !!pass, detail: String(detail) }; };

  ok('applyAdd', applyOp('+8', 10) === 18, '+8 on 10 = ' + applyOp('+8', 10));
  ok('applySubClamp', applyOp('-30', 10) === 0, '-30 on 10 = ' + applyOp('-30', 10));
  ok('applyMul', applyOp('×2', 18) === 36, '×2 on 18 = ' + applyOp('×2', 18));
  ok('applyDivFloor', applyOp('÷2', 15) === 7, '÷2 on 15 = ' + applyOp('÷2', 15));
  ok('applyCap', applyOp('×2', 900) === MAX_ARMY, 'cap enforced = ' + MAX_ARMY);
  ok('applyAsciiOps', applyOp('x2', 12) === 24 && applyOp('/2', 12) === 6 && applyOp('-4', 12) === 8, 'ascii - / x normalized');
  ok('opKinds', isTrap('-8') && isTrap('÷2') && !isTrap('+8') && !isTrap('×2'), 'trap detection');

  ok('gateResultBase', gateResult('×2', 50) === 100 && gateResult('-30', 50) === 20, 'plain gate');
  ok('gateResultTerm', gateResult('-30', 100, { term: 1 }) === 76 && gateResult('-30', 100, { term: 2 }) === 82, 'Severance softens traps');
  ok('gateResultOverdriveTrap', gateResult('-30', 100, { overdrive: true }) === 100, 'overdrive blocks trap loss');
  ok('gateResultOverdriveGood', gateResult('×2', 100, { overdrive: true }) === 240, 'overdrive boosts growth by 20%');
  ok('hazardLoss', applyHazard(100) === 88 && applyHazard(5) === 4 && applyHazard(0) === 0, 'an outage takes 12%');

  ok('tutorialWin', maxArmyPath(TUTORIAL_ROWS) === 564, 'max reachable = ' + maxArmyPath(TUTORIAL_ROWS));
  ok('tutorialIncidents', incidentTarget(564, 0.52) === 293, 'incident target = ' + incidentTarget(564, 0.52));
  const perfect0 = simulateRun(0, {}, 'best');
  ok('floor0PerfectWins', perfect0.win && perfect0.army === 242, 'floor 0 max 242, survivors ' + perfect0.survivors);
  ok('floor0WorstLoses', !simulateRun(0, {}, 'worst').win, 'all traps loses on floor 0');

  let allWinnable = true; let allWorstLose = true; let slipWinnable = true; let detail = '';
  for (let f = 0; f < 16; f++) {
    const best = simulateRun(f, {}, 'best');
    if (!best.win) { allWinnable = false; detail += ` floor ${f} perfect lost`; }
    if (simulateRun(f, {}, 'worst').win) allWorstLose = false;
  }
  ok('allFloorsWinnable', allWinnable, detail || 'floors 0-15 perfect play wins');
  ok('allFloorsWorstLoses', allWorstLose, 'all-trap loses every floor 0-15');
  // A trap on the last gate of floor 0 is fatal: the last-gate choice has to be read.
  const run0 = makeRun(0, {});
  let preLast = run0.start;
  for (let i = 0; i < run0.rows.length - 1; i++) preLast = applyOp(run0.rows[i][run0.best[i]], preLast);
  const slip = gateResult(run0.rows[run0.rows.length - 1][1 - run0.best[run0.rows.length - 1]], preLast, {});
  ok('lateTrapLoses', !battleOutcome(slip, run0.incidents).win && battleOutcome(preLast * 2, run0.incidents).win, 'floor 0 last-gate trap loses; clean gate wins');

  ok('previewModes', previewMode(0) === 'both' && previewMode(3) === 'selected' && previewMode(7) === 'none', 'tutorial both / mid selected / late none');
  ok('previewDocs', previewMode(3, { docs: 2 }) === 'both' && previewMode(7, { docs: 1 }) === 'selected' && previewMode(7, { docs: 2 }) === 'both', 'Roadmap upgrade');
  ok('startArmyUpgrade', startArmyFor({ seed: 2 }) === 18 && startArmyFor({}) === 10, 'Head start upgrade');
  ok('undoUpgrade', undoCountFor({}) === 1 && undoCountFor({ undo: 2 }) === 3, 'Rewind upgrade');
  ok('overdriveUpgrade', startOverdriveFor({ coffee: 1 }) === 0.3 && startOverdriveFor({ coffee: 3 }) === 0.9, 'Espresso bar upgrade');
  ok('upgradeCosts', upgradeCost('seed', 0) === 60 && upgradeCost('seed', 3) === null && upgradeCost('undo', 1) === 200, 'shop pricing');
  ok('runDeterministic', JSON.stringify(makeRun(4, {}).rows) === JSON.stringify(makeRun(4, {}).rows), 'same floor = same run');
  ok('runShapes', [0, 1, 5, 12].every((f) => { const r = makeRun(f, {}); return r.rows.length === floorConfig(f).rows && r.hazards.length === floorConfig(f).hazards && r.incidents > 0; }), 'rows/hazards/incidents populated');
  ok('hazardSlots', makeRun(4, {}).hazards.every((h) => h.afterGate >= 1 && h.afterGate <= makeRun(4, {}).rows.length - 2), 'hazards sit between gates');
  ok('gradeS', gradeFor(60, 100) === 'S' && gradeFor(40, 100) === 'A' && gradeFor(25, 100) === 'B' && gradeFor(10, 100) === 'C', 'grade thresholds');
  ok('rewardScales', floorReward(3, 100, 'S', {}) > floorReward(0, 20, 'C', {}) && floorReward(3, 100, 'S', { equity: 2 }) > floorReward(3, 100, 'S', {}), 'rewards grow with floor, grade, equity');
  const crushed = battleOutcome(20, 50);
  ok('crushed', !crushed.win && crushed.survivors === 0 && crushed.incidentsLeft === 30, 'incidents left = margin');
  const tapped = battleOutcome(20, 50, 31);
  ok('tapBonusCanFlip', tapped.win && tapped.survivors === 1, 'tap-to-ship bonus counts');

  ok('ruleResolveGate', ruleResolve(18, 0, 1, false, false).score === 18 && ruleResolve(18, 0, 1, false, false).phase === 'gates' && ruleResolve(18, 0, 1, false, false).result === null, 'gate observation');
  ok('ruleResolveZero', ruleResolve(0, 0, 2, false, false).result === 'loss', 'zero crew loses');
  ok('ruleResolveBattle', ruleResolve(54, 0, 8, true, false).phase === 'battle' && ruleResolve(54, 0, 8, true, false).result === null, 'battle starts');
  ok('ruleResolveWin', ruleResolve(30, 10, 8, true, true).result === 'win' && ruleResolve(30, 10, 8, true, true).score === 30, 'win observation');
  ok('ruleResolveLoss', ruleResolve(10, 30, 8, true, true).result === 'loss', 'loss observation');
  const route = referenceRoute();
  const last = route.reduce((st, step) => ruleResolve(...step.action.facts), {});
  ok('referenceRouteWins', route.length >= 2 && last.result === 'win', 'reference route ends in win');
  const idle = setup({}, ['player-1']);
  ok('idleNotWin', idle.result === null && !isGameOver(idle).over, 'idle state never wins');

  // v4: solvability, daily, ranks, missions, achievements, save migration
  let growthEveryRow = true;
  for (let f = 0; f < 30; f++) {
    const r = makeRun(f, {});
    for (const row of r.rows) if (isTrap(row[0]) && isTrap(row[1])) growthEveryRow = false;
    if (r.maxArmy <= r.start) growthEveryRow = false;
  }
  ok('everyRowHasGrowth', growthEveryRow, 'floors 0-29: every row has a growth gate and max army grows');
  ok('runFloorsWinnableUpgraded', [0, 3, 6, 9, 12, 18, 25].every((f) => simulateRun(f, { seed: 3, term: 2 }, 'best').win), 'upgraded perfect runs win through floor 25');

  const d1 = makeDailyRun('2026-12-28', {}), d2 = makeDailyRun('2026-12-28', {}), d3 = makeDailyRun('2026-12-29', {});
  ok('dailyDeterministic', JSON.stringify(d1.rows) === JSON.stringify(d2.rows) && d1.incidents === d2.incidents, 'same date = same daily');
  ok('dailyVaries', JSON.stringify(d1.rows) !== JSON.stringify(d3.rows), 'next date = new gates');
  ok('dailyShape', d1.rows.length === 9 && d1.hazards.length === 2 && d1.tokens.length === 3 && d1.config.daily === true && d1.preview === 'both' && d1.daily === '2026-12-28', 'daily has 9 rows, 2 hazards, 3 tokens, both previews');
  const dsim = simulateRun(3, {}, 'best', {});
  ok('dailyWinnable', maxArmyPath(d1.rows, d1.start) > 0 && battleOutcome(maxArmyPath(d1.rows, d1.start), d1.incidents).win && d1.best.length === 9, 'daily best path clears Prod');
  ok('dailyHazardSlots', d1.hazards.every((h) => h.afterGate >= 1 && h.afterGate <= d1.rows.length - 2) && d1.tokens.every((t) => t.afterGate >= 0 && t.afterGate <= d1.rows.length - 2), 'daily hazards and tokens sit between gates');
  ok('makeRunDailyOpt', makeRun(0, {}, { daily: '2026-12-28' }).daily === '2026-12-28', 'makeRun forwards daily option');
  ok('dateKeyShape', /^\d{4}-\d{2}-\d{2}$/.test(dateKey(new Date(2026, 11, 28))), 'dateKey = local YYYY-MM-DD');
  ok('daySeedStable', daySeed('2026-12-28') === daySeed('2026-12-28') && daySeed('2026-12-28') !== daySeed('2026-12-29'), 'day seed hash is stable');

  ok('rankStart', rankInfo(0).id === 'side' && rankInfo(0).next.name === 'Garage', 'career start = Side project');
  ok('rankLadder', rankInfo(4).id === 'preseed' && rankInfo(5).id === 'seed' && rankInfo(18).id === 'ipo' && rankInfo(99).next === null, 'Garage/Pre-seed/Seed/IPO thresholds');
  ok('rankProgress', rankInfo(6).into === 1 && rankInfo(6).span === 3 && Math.abs(rankInfo(6).pct - 1 / 3) < 1e-9 && rankInfo(20).pct === 1, 'progress into next rank');
  ok('rankRewards', RANKS.every((r, i) => i === 0 || r.reward > RANKS[i - 1].reward) && RANKS.every((r, i) => i === 0 || r.need > RANKS[i - 1].need), 'rank rewards and floors strictly increase');
  ok('streakBonusPure', streakBonus(0) === 0 && streakBonus(5) === 20 && streakBonus(99) === 100, 'streak bonus capped at 100');

  const m1 = makeMissions(42), m2 = makeMissions(42);
  ok('missionGen', m1.length === 3 && m1[0].id === 'floors' && new Set(m1.map((m) => m.id)).size === 3 && JSON.stringify(m1) === JSON.stringify(m2), '3 distinct missions, deterministic');
  ok('missionGenVaried', new Set([1, 2, 3, 4, 5, 6, 7, 8].map((s) => makeMissions(s).map((m) => m.id).join(','))).size > 1, 'mission sets vary by seed');
  const counters = { floors: 1, tokens: 9, streak: 9, clean: 0, gradeB: 9, crew: 999 };
  const synced = syncMissions(m1, counters);
  const byId = Object.fromEntries(synced.list.map((m) => [m.id, m]));
  const expectDone = synced.list.every((m) => m.id === 'floors' ? (!m.done && m.progress === 1) : (m.done === (m.metric !== 'clean') && m.progress === Math.min(m.target, counters[m.metric])));
  ok('missionSync', expectDone && synced.newlyDone.length === synced.list.filter((m) => m.id !== 'floors' && m.metric !== 'clean').length, 'progress clamps to target and flags new completions');
  const synced2 = syncMissions(synced.list, counters);
  ok('missionNoDouble', synced2.newlyDone.length === 0, 'completed missions do not pay twice');

  const save0 = defaultSave();
  const ach0 = evaluateAchievements(save0);
  ok('achStartLocked', ach0.count === 0 && ach0.list.length === ACHIEVEMENTS.length && ach0.gained.length === 0, 'fresh save has no achievements');
  const save1 = { ...save0, highestCleared: 5, bestStreak: 6, cleanFloors: 1, sRanks: 1, dailyWins: 1, totalCoins: 1200, upgrades: { seed: 3, coffee: 3, undo: 2, term: 2, docs: 2, equity: 2 } };
  const ach1 = evaluateAchievements(save1);
  ok('achUnlock', ach1.count === 7 && ach1.gained.length === 7 && !ach1.unlocked.ipo, '7 achievements unlock together, IPO still locked');
  const ach2 = evaluateAchievements({ ...save1, achievements: ach1.unlocked, highestCleared: 18 });
  ok('achIdempotent', ach2.gained.length === 1 && ach2.gained[0].id === 'ipo' && ach2.count === 8, 'only the new achievement is reported once');

  const mig = normalizeSave('{"best":420,"credits":"75","upgrades":{"seed":9,"bogus":2,"undo":-3}}', 100);
  ok('saveMigrate', mig.v === SAVE_VERSION && mig.best === 420 && mig.credits === 75 && mig.upgrades.seed === 3 && mig.upgrades.bogus === undefined && mig.upgrades.undo === undefined, 'bad fields clamped, unknown upgrades dropped');
  const migLegacy = normalizeSave(null, 310);
  ok('saveLegacyBest', migLegacy.best === 310 && migLegacy.v === SAVE_VERSION && migLegacy.settings.sound === true, 'legacy best score carries into current save');
  const migBroken = normalizeSave('{oops', 0);
  ok('saveBrokenJson', migBroken.v === SAVE_VERSION && migBroken.credits === 0 && migBroken.highestCleared === 0 && migBroken.settings.sound === true, 'corrupt JSON falls back to defaults');
  ok('upgradeEffectsStack', startArmyFor({ seed: 3 }) === 22 && undoCountFor({ undo: 2 }) === 3 && startOverdriveFor({ coffee: 2 }) === 0.6, 'upgrade totals combine');

  // v5: Momentum is reachable before the last gate, boost lanes alternate, daily slots stay clean, daily reward has its own base
  let momentumOk = true;
  for (let f = 0; f < 30; f++) if ((floorConfig(f).rows - 1) * OVERDRIVE_PER_GATE < 1 - 1e-9) momentumOk = false;
  ok('momentumBeforeLastGate', momentumOk && (floorConfig(0).rows - 1) * OVERDRIVE_PER_GATE >= 1, 'floor 0 charges Momentum by gate ' + Math.ceil(1 / OVERDRIVE_PER_GATE) + ' of ' + floorConfig(0).rows);
  let laneLeft = 0, laneRight = 0, laneBalanced = true;
  for (let f = 1; f < 30; f++) {
    const r = makeRun(f, {}); let l = 0;
    for (let i = 0; i < r.best.length; i++) if (r.best[i] === 0) l++;
    if (l === 0 || l === r.best.length) laneBalanced = false;
    if (r.best[0] === 0) laneLeft++; else laneRight++;
  }
  ok('boostLanesAlternate', laneBalanced && laneLeft >= 8 && laneRight >= 8, 'floors 1-29 first gate boost: left ' + laneLeft + ', right ' + laneRight + '; every floor mixes lanes');
  const dSlots = (d) => d.tokens.every((t) => t.afterGate >= 0 && t.afterGate <= d.rows.length - 2) && d.hazards.every((h) => h.afterGate >= 1 && h.afterGate <= d.rows.length - 2) && d.tokens.every((t) => !d.hazards.some((h) => h.afterGate === t.afterGate));
  let dailyOk = true, dailyStable = true;
  for (let i = 0; i < 20; i++) { const d = makeDailyRun('2026-12-' + String(10 + i)); if (!dSlots(d)) dailyOk = false; }
  const da = makeDailyRun('2026-12-28'), db = makeDailyRun('2026-12-28');
  dailyStable = JSON.stringify(da.hazards) === JSON.stringify(db.hazards) && JSON.stringify(da.tokens) === JSON.stringify(db.tokens);
  ok('dailySlotsClean', dailyOk && dailyStable, 'daily tokens and outages never overlap and sit between gates');
  ok('dailyRewardBase', floorReward(3, 0, 'C', {}, 140) === 112 && floorReward(3, 100, 'S', {}, 140) === 252 && floorReward(3, 0, 'C', {}) === 72, 'daily reward uses its own 140 base');

  return checks;
}

/* ---------- multiplayer rule-module contract (single-player, observations only) ---------- */

export const meta = { minPlayers: 1, maxPlayers: 1, simulationScope: 'rule-observations' };

export function ruleResolve(army, incidents, gatesPassed, battle, finished) {
  const a = Math.max(0, Number(army) || 0);
  const inc = Math.max(0, Number(incidents) || 0);
  const inBattle = Boolean(battle);
  const done = Boolean(finished);
  return {
    score: done && inBattle ? (a > inc ? a : 0) : a,
    phase: inBattle ? 'battle' : 'gates',
    result: done ? (a > inc ? 'win' : 'loss') : (a <= 0 ? 'loss' : null),
    gatesPassed: Math.max(0, Math.min(GATE_COUNT, Number(gatesPassed) || 0)),
  };
}

export function setup(_ctx, players) {
  const player = Array.isArray(players) ? players[0] : 'player-1';
  return { player, score: 0, phase: 'gates', result: null, gatesPassed: 0 };
}

export function validateAction(state, player, action) {
  return player === state.player && state.result === null && action?.type === 'resolve'
    && Array.isArray(action.facts) && action.facts.length === 5
    && Number.isFinite(action.facts[0]) && Number.isFinite(action.facts[1])
    && Number.isFinite(action.facts[2])
    && typeof action.facts[3] === 'boolean' && typeof action.facts[4] === 'boolean';
}

// Facts are observations the browser supplies: [army, incidents, gatesPassed, battle, finished].
export function applyAction(state, _player, action) {
  if (action?.type !== 'resolve') return state;
  return { ...state, ...ruleResolve(...action.facts) };
}

export function viewFor({ score, phase, result, gatesPassed }) {
  return { score, phase, result, gatesPassed };
}

export function isGameOver({ result, player }) {
  return { over: result !== null, winners: result === 'win' ? [player] : [] };
}

export function referenceRoute() {
  return [
    [10, 0, 0, false, false],
    [18, 0, 1, false, false],
    [36, 0, 2, false, false],
    [54, 0, 8, true, false],
    [30, 10, 8, true, true],
  ].map((facts, i) => ({ fromTick: i + 1, toTick: i + 1, action: { type: 'resolve', facts } }));
}

export const runSelfTests = logicSelfTests;
