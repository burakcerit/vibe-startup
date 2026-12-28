/**
 * Headcount v7 "Office Siege" — deterministic 60 Hz arena simulation.
 * No DOM, no Three.js, no wall-clock reads. `step(state, input, dt)` returns events for the
 * renderer/audio and mutates only the state object it is given.
 */
import {
  TUNING, ARENA, OFFICE_BY_ID, OFFICES, ENEMIES, BOSSES, CARD_BY_ID, FOUNDER_BY_ID,
} from './content.js';
import { buildStats, cardOffer, xpForLevel, hiresFor, clamp, dailyScore } from './logic.js';

const TAU = Math.PI * 2;
const dist2 = (ax, az, bx, bz) => { const dx = ax - bx, dz = az - bz; return dx * dx + dz * dz; };
const dist = (ax, az, bx, bz) => Math.sqrt(dist2(ax, az, bx, bz));
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

function rand(s) {
  let a = (s.rngState + 0x6d2b79f5) | 0; s.rngState = a;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const rr = (s, a, b) => a + rand(s) * (b - a);

/* ---------- free-space helpers ---------- */
/** Closest point of an obstacle's collision shape (circle + optional struts to a side wall). */
export function obstaclePoint(ob, x, z) {
  let nx = ob.x, nz = ob.z;
  if (ob.attachX) {
    const ex = ob.attachX * (ARENA.hw + 1.2);
    const t = clamp((x - ob.x) / (ex - ob.x), 0, 1);
    nx = ob.x + (ex - ob.x) * t;
  }
  if (ob.attachZ) {
    const ez = ob.attachZ * (ARENA.hh + 1.2);
    const t = clamp((z - ob.z) / (ez - ob.z), 0, 1);
    nz = ob.z + (ez - ob.z) * t;
  }
  return { x: nx, z: nz };
}
function inObstacle(office, x, z, pad = 0) {
  for (const o of office.obstacles) {
    const pt = obstaclePoint(o, x, z), rr0 = o.r + pad;
    if (dist2(x, z, pt.x, pt.z) < rr0 * rr0) return o;
  }
  return null;
}
function freeSpot(state, x, z, margin = 0.7) {
  const office = state.office, hw = ARENA.hw - 0.55, hh = ARENA.hh - 0.55;
  x = clamp(x, -hw, hw); z = clamp(z, -hh, hh);
  if (!inObstacle(office, x, z, margin)) return { x, z };
  for (let r = 0.3; r <= 4; r += 0.3) {
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * TAU + r;
      const nx = clamp(x + Math.cos(a) * r, -hw, hw), nz = clamp(z + Math.sin(a) * r, -hh, hh);
      if (!inObstacle(office, nx, nz, margin)) return { x: nx, z: nz };
    }
  }
  return { x: 0, z: 0 };
}
function collideStatic(state, ent, r) {
  const o = state.office, hw = ARENA.hw - r, hh = ARENA.hh - r;
  if (ent.x < -hw) { ent.x = -hw; if (ent.vx < 0) ent.vx = 0; }
  if (ent.x > hw) { ent.x = hw; if (ent.vx > 0) ent.vx = 0; }
  if (ent.z < -hh) { ent.z = -hh; if (ent.vz < 0) ent.vz = 0; }
  if (ent.z > hh) { ent.z = hh; if (ent.vz > 0) ent.vz = 0; }
  for (const ob of o.obstacles) {
    const pt = obstaclePoint(ob, ent.x, ent.z);
    const dx = ent.x - pt.x, dz = ent.z - pt.z, min = ob.r + r;
    const d2 = dx * dx + dz * dz;
    if (d2 < min * min) {
      const d = Math.sqrt(d2) || 0.0001;
      const nx = d < 0.02 ? 0 : dx / d, nz = d < 0.02 ? -1 : dz / d, push = min - d;
      ent.x += nx * push; ent.z += nz * push;
    }
  }
  if (ent.x < -hw) ent.x = -hw; if (ent.x > hw) ent.x = hw;
  if (ent.z < -hh) ent.z = -hh; if (ent.z > hh) ent.z = hh;
}

/* ---------- state creation ---------- */
export function createRun(config) {
  const office = OFFICE_BY_ID[config.officeId] || OFFICES[0];
  const state = {
    v: 1, config, office,
    rngState: (Number(config.seed) >>> 0) || 1,
    t: 0, tick: 0, status: 'playing',
    stats: null, cards: {}, level: 1, xp: 0, xpNeed: xpForLevel(1), pendingLevels: 0,
    cardChoices: [], rerolls: 0, rerollCards: 3,
    hp: 3, heartsLost: 0, iframe: 0,
    player: { x: 0, z: 3.6, vx: 0, vz: 0, faceX: 0, faceZ: -1 },
    teamPos: [], teamCd: [],
    momentum: 0, overdriveT: 0, overtimeT: 0, overtimeCd: 0, parachuteLeft: false,
    nextId: 1,
    shots: [], enemies: [], enemyShots: [], pickups: [], strikes: [], rings: [], bossQueue: [],
    boss: null, bossSpawned: false, bossKills: 0, bossIntroT: 0,
    waveIdx: 0, spawnT: 0.6, hazardT: 3, standupT: 7, coffeeCd: 0,
    kills: 0, bugKills: 0, overdrives: 0, cardsPicked: 0, hiresGained: 0, levelUps: 0, teamPeak: 0,
    records: {}, addsKilled: 0, lastWave: 0,
  };
  state.rerolls = 0;
  state.cards = {};
  state.stats = buildStats(config, state.cards, 1);
  state.rerolls = state.stats.rerolls;
  state.rerollCards = state.stats.rerollCount;
  state.hp = state.stats.maxHp;
  state.parachuteLeft = state.stats.parachute;
  state.momentum = state.stats.startMomentum;
  const start = freeSpot(state, 0, 3.6, 0.9);
  state.player.x = start.x; state.player.z = start.z;
  state.teamPos = []; state.teamCd = [];
  syncTeam(state, true);
  state.teamPeak = state.teamPos.length;

  // Open Application: free level-1 standard cards at the start of every shift
  const free = clamp(Math.floor(Number(config.upgrades?.open) || 0), 0, 2);
  for (let i = 0; i < free; i++) {
    const pool = Object.keys(state.cards).filter((id) => CARD_BY_ID[id].rarity === 'std' && state.cards[id] < 1 && !(id === 'job' && state.teamPos.length >= state.stats.maxHires));
    if (!pool.length) break;
    applyCard(state, pool[Math.floor(rand(state) * pool.length)], true);
  }
  state.teamPeak = state.teamPos.length;
  state.hp = state.stats.maxHp;
  return state;
}

/** Resize/hire the team array to match the derived hire count. */
function syncTeam(state, snap = false) {
  const want = hiresFor(state.config, state.cards, state.level).hires;
  const stats = state.stats;
  const hires = Math.max(0, Math.min(stats.maxHires, want));
  const p = state.player;
  while (state.teamPos.length < hires) {
    const idx = state.teamPos.length;
    const slot = slotOffset(idx, hires, p.faceX, p.faceZ);
    const pos = snap ? { x: p.x + slot.x, z: p.z + slot.z } : { x: p.x + slot.x * 0.2, z: p.z + slot.z * 0.2 };
    state.teamPos.push(pos); state.teamCd.push(0.15 + idx * 0.03);
  }
  while (state.teamPos.length > hires) { state.teamPos.pop(); state.teamCd.pop(); }
}
function slotOffset(k, n, fx, fz) {
  const r = TUNING.teamOrbit + (n > 6 ? 0.12 : 0);
  const a = n <= 1 ? 0 : (k - (n - 1) / 2) * 0.5;
  const side = Math.sin(a) * r, back = Math.cos(a) * r;
  // facing (fx,fz); right vector = (-fz, fx)
  return { x: -fx * back + (-fz) * side, z: -fz * back + fx * side };
}

function recompute(state) {
  const oldMax = state.stats ? state.stats.maxHp : state.hp;
  const prevHires = state.teamPos.length;
  const stats = buildStats(state.config, state.cards, state.level);
  state.stats = stats;
  state.rerollCards = stats.rerollCount;
  if (stats.maxHp > oldMax) { /* max heart gains heal 1 only through Nerves/coffee, handled at pick */ }
  if (state.hp > stats.maxHp) state.hp = stats.maxHp;
  syncTeam(state);
  const grew = state.teamPos.length - prevHires;
  if (grew > 0) checkTeamPeak(state);
  return grew;
}
function checkTeamPeak(state) { if (state.teamPos.length > state.teamPeak) state.teamPeak = state.teamPos.length; }

function applyCard(state, id, free = false) {
  const def = CARD_BY_ID[id]; if (!def) return false;
  state.cards[id] = (state.cards[id] || 0) + 1;
  if (id === 'pivot') state.rerolls += 2;
  if (id === 'nerves') state.hp = Math.min(state.stats.maxHp + 1, state.hp + 1); // maxHp rises in recompute; keep +1
  if (id === 'parachute') state.parachuteLeft = true;
  if (id === 'job') state.hiresGained += 1;
  const grew = recompute(state);
  if (id === 'nerves') state.hp = Math.min(state.stats.maxHp, state.hp);
  if (!free) state.cardsPicked += 1;
  return grew;
}

/** Apply a drafted card; advances to the next queued level-up draft or resumes play. */
export function applyCardPick(state, id) {
  if (state.status !== 'card' || !state.cardChoices.includes(id)) return false;
  applyCard(state, id);
  state.pendingLevels = Math.max(0, state.pendingLevels - 1);
  if (state.pendingLevels > 0) makeOffer(state);
  else { state.status = 'playing'; state.cardChoices = []; }
  return true;
}
export function rerollOffer(state) {
  if (state.status !== 'card' || state.rerolls <= 0) return false;
  state.rerolls -= 1; makeOffer(state); return true;
}
function makeOffer(state) {
  const canHire = state.teamPos.length < state.stats.maxHires;
  state.cardChoices = cardOffer(() => rand(state), state.cards, { count: state.rerollCards, canHire });
  if (!state.cardChoices.length) { // every card maxed: hand out a coffee heal instead
    state.pendingLevels = 0; state.status = 'playing'; state.hp = Math.min(state.stats.maxHp, state.hp + 1);
  }
}

/* ---------- events + damage ---------- */
function ev(events, type, data) { const e = data || {}; e.type = type; events.push(e); return e; }

function hurtPlayer(state, dmg, kx, kz, events) {
  if (state.status !== 'playing' || state.iframe > 0) return false;
  const p = state.player;
  if (state.parachuteLeft && state.hp - dmg <= 0) {
    state.parachuteLeft = false;
    state.hp = 1; state.heartsLost += 1; state.iframe = 2.0;
    p.vx += kx * 5; p.vz += kz * 5;
    ev(events, 'parachute', { x: p.x, z: p.z });
    triggerOvertime(state, events);
    return true;
  }
  state.hp -= dmg; state.heartsLost += dmg; state.iframe = TUNING.iframes;
  p.vx += kx * 5; p.vz += kz * 5;
  ev(events, 'hurt', { x: p.x, z: p.z, hp: state.hp });
  triggerOvertime(state, events);
  if (state.hp <= 0) { state.hp = 0; state.status = 'lost'; ev(events, 'lose', { x: p.x, z: p.z }); }
  return true;
}
function triggerOvertime(state, events) {
  if (state.stats.overtimeAtk && state.overtimeCd <= 0) { state.overtimeT = 5; state.overtimeCd = 10; ev(events, 'overtime', {}); }
}

function dropPickup(state, x, z, type, value = 1) {
  if (state.pickups.length >= TUNING.maxPickups) {
    if (type === 'token') addXp(state, value * state.stats.xpMul);
    return;
  }
  const spot = freeSpot(state, x, z, 0.1);
  state.pickups.push({ id: state.nextId++, type, x: spot.x, z: spot.z, value, life: TUNING.pickupLife, spin: rand(state) * TAU });
}
function addXp(state, amount) {
  state.xp += Math.max(0, amount);
  let leveled = false;
  while (state.xp >= state.xpNeed) {
    state.xp -= state.xpNeed; state.level += 1; state.levelUps += 1; state.pendingLevels += 1;
    state.xpNeed = xpForLevel(state.level);
    leveled = true;
  }
  if (leveled) {
    recompute(state);
    if (state.status === 'playing' && state.pendingLevels > 0) { state.status = 'card'; makeOffer(state); }
  }
}
function addMomentum(state, amount) {
  if (state.overdriveT > 0) return;
  state.momentum = clamp(state.momentum + amount * state.stats.momentumMul, 0, 100);
}
export function tryOverdrive(state) {
  if (state.status !== 'playing' || state.overdriveT > 0 || state.momentum < 100) return false;
  state.momentum = 0; state.overdriveT = state.stats.overdriveDur; state.overdrives += 1;
  // pulse knockback at activation
  const p = state.player;
  for (const e of state.enemies) {
    const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz) || 0.001;
    if (d < 3.4 + e.r) { e.kx += (dx / d) * 4; e.kz += (dz / d) * 4; damageEnemy(state, e, 20, 1, 0, 0, 0, []); }
  }
  return true;
}

/** Find the team's target: nearest enemy (or boss) within range of a point. */
function nearestEnemy(state, x, z, range) {
  let best = null, bd = range * range;
  for (const e of state.enemies) {
    if (e.dead) continue;
    const d2 = dist2(x, z, e.x, e.z);
    if (d2 < bd + e.r * e.r) { bd = d2; best = e; }
  }
  if (state.boss && state.boss.state !== 'enter') {
    const b = state.boss, d2 = dist2(x, z, b.x, b.z);
    if (d2 < range * range + b.r * b.r && (!best || d2 < bd)) best = b;
  }
  return best;
}

function damageEnemy(state, e, dmg, crit, critMult, vx, vz, events) {
  if (e.dead) return 0;
  let final = dmg;
  if (e.isBoss) {
    if (e.state === 'dead') return 0;
    e.hp -= final; e.flash = 0.12;
    ev(events, 'bossHit', { x: e.x, z: e.z, dmg: Math.round(final), crit: crit > 1 });
    if (e.hp <= 0) { e.hp = 0; e.state = 'dead'; killBoss(state, e, events); }
    else if (e.phase === 1 && e.hp <= e.maxHp * (state.bossDef.phase2 || 0.5)) {
      e.phase = 2; e.patIdx = 0; e.cycleT = 0.7; e.flash = 0.3;
      ev(events, 'bossPhase', { x: e.x, z: e.z, name: state.bossDef.name });
    }
    return final;
  }
  // Firewall: front 120 degree arc takes x0.25. vx/vz is projectile velocity; incoming from (-vx,-vz).
  if (e.def.shieldArc) {
    const sp = Math.hypot(vx, vz) || 1;
    const inX = -vx / sp, inZ = -vz / sp;
    const dot = inX * Math.cos(e.face) + inZ * Math.sin(e.face);
    if (dot > Math.cos((e.def.shieldArc * Math.PI / 180) / 2)) final *= e.def.shieldFactor;
  }
  e.hp -= final; e.flash = 0.1;
  ev(events, 'hit', { x: e.x, z: e.z, dmg: Math.round(final), crit: crit > 1, shielded: final < dmg * 0.9 });
  if (vx || vz) { e.kx += vx * 0.25; e.kz += vz * 0.25; }
  if (e.hp <= 0) killEnemy(state, e, events);
  return final;
}

function killEnemy(state, e, events) {
  if (e.dead) return;
  e.dead = true; e.hp = 0;
  state.kills += 1;
  state.records[e.type] = (state.records[e.type] || 0) + 1;
  if (e.type === 'bug') state.bugKills += 1; else if (e.add) state.addsKilled += 1;
  addMomentum(state, TUNING.momentumPerKill);
  ev(events, 'kill', { x: e.x, z: e.z, id: e.id, enemy: e.type, big: e.r > 0.5 });
  dropPickup(state, e.x, e.z, 'token', e.xp || 1);
  // Scope Creep splits into 2 Bugs
  if (e.def.split) {
    for (let i = 0; i < e.def.split.length; i++) {
      const a = (i === 0 ? -0.6 : 0.6) + e.face;
      spawnEnemy(state, e.def.split[i], e.x + Math.cos(a) * 0.5, e.z + Math.sin(a) * 0.5, { split: true });
    }
    ev(events, 'split', { x: e.x, z: e.z });
  }
  // Coffee drop: 1.5%, cooldown 15 s, never from boss adds
  if (state.coffeeCd <= 0 && !e.add && rand(state) < TUNING.coffeeChance) {
    dropPickup(state, e.x + 0.3, e.z + 0.2, 'coffee', TUNING.coffeeHeal);
    state.coffeeCd = TUNING.coffeeCooldown;
  }
}

function killBoss(state, boss, events) {
  if (state.bossKills > 0) return;
  state.bossKills = 1; state.status = 'won'; state.bossIntroT = 0;
  state.records['boss_' + state.office.id] = 1;
  ev(events, 'bossDie', { x: boss.x, z: boss.z, name: state.bossDef.name });
  // clear adds and hostile fire; boss grants +10 tokens
  for (const e of state.enemies) { if (!e.dead) { e.dead = true; ev(events, 'shatter', { x: e.x, z: e.z, enemy: e.type }); } }
  state.enemyShots.length = 0; state.strikes.length = 0; state.rings.length = 0; state.bossQueue.length = 0;
  for (let i = 0; i < 6; i++) dropPickup(state, boss.x + rr(state, -1.4, 1.4), boss.z + rr(state, -1.4, 1.4), 'token', 2);
  // extra tokens are added directly so the win score counts them immediately
  state.xp += 10 * state.stats.xpMul;
  ev(events, 'win', { x: boss.x, z: boss.z, name: state.bossDef.name });
}

/* ---------- spawning ---------- */
function weightedTypes(state, waveIdx) {
  const src = waveIdx === 0 ? state.office.spawn : waveIdx === 1 ? state.office.wave2 : state.office.wave3;
  const map = new Map(src.types.map(([k, w]) => [k, w]));
  const s = state.stats;
  if (s.bugRush && map.has('bug')) map.set('bug', map.get('bug') * 1.7);
  if (s.inboxZero) map.set('email', (map.get('email') || 0) + (waveIdx === 0 ? 0.28 : 0.18));
  if (s.overtime >= 2 && waveIdx >= 1) map.set('suit', (map.get('suit') || 0) + (waveIdx === 1 ? 0.05 : 0.08));
  return Array.from(map.entries());
}
function pickType(state, waveIdx) {
  const list = weightedTypes(state, waveIdx);
  let total = 0; for (const [, w] of list) total += w;
  let r = rand(state) * total;
  for (const [k, w] of list) { r -= w; if (r <= 0) return k; }
  return list[list.length - 1][0];
}
function edgeSpot(state, minPlayerDist = 3.2) {
  const hw = ARENA.hw - 0.55, hh = ARENA.hh - 0.55;
  for (let i = 0; i < 14; i++) {
    const side = Math.floor(rand(state) * 4);
    let x, z;
    if (side === 0) { x = rr(state, -hw, hw); z = -hh; }
    else if (side === 1) { x = rr(state, -hw, hw); z = hh; }
    else if (side === 2) { x = -hw; z = rr(state, -hh, hh); }
    else { x = hw; z = rr(state, -hh, hh); }
    if (dist2(x, z, state.player.x, state.player.z) < minPlayerDist * minPlayerDist) continue;
    if (inObstacle(state.office, x, z, 0.35)) continue;
    return { x, z };
  }
  return { x: hw * 0.8, z: -hh * 0.8 };
}
function spawnEnemy(state, type, x, z, opts = {}) {
  const def = ENEMIES[type]; if (!def) return null;
  if (state.enemies.length >= TUNING.maxEnemies) return null;
  const s = state.stats;
  const hpMul = s.enemyHpMul * (state.waveIdx === 2 && state.t < s.bossTime ? 1.12 : 1) * (opts.hpMul || 1);
  const spot = freeSpot(state, x, z, 0.25);
  const e = {
    id: state.nextId++, type, def, x: spot.x, z: spot.z, vx: 0, vz: 0, kx: 0, kz: 0,
    hp: def.hp * hpMul, maxHp: def.hp * hpMul, xp: opts.xp || def.xp, r: opts.r || def.radius,
    speed: def.speed * s.enemySpeedMul * (opts.speedMul || 1), face: Math.atan2(state.player.z - spot.z, state.player.x - spot.x),
    st: 'move', timer: rr(state, 0.4, 1.2), cd: rr(state, 1.0, 2.2), orbitDir: rand(state) < 0.5 ? 1 : -1,
    slowT: 0, flash: 0, dead: false, add: !!opts.add, split: !!opts.split, isBoss: false, aimAngle: 0, dashT: 0,
    spawnT: 0.35, anim: 0,
  };
  if (type === 'suit') { e.timer = rr(state, 1.2, 2.4); e.cd = rr(state, 2.4, 3.6); }
  if (opts.add) { e.xp = Math.max(1, Math.round(def.xp * 0.75)); }
  state.enemies.push(e);
  return e;
}

function spawnBoss(state, events) {
  const key = state.office.boss, def = BOSSES[key];
  const s = state.stats;
  state.bossDef = { ...def, id: key };
  const spot = freeSpot(state, 0, -4.6, 1.1);
  const hp = Math.round(def.hp * s.bossHpMul);
  state.boss = {
    id: state.nextId++, isBoss: true, key, def, x: spot.x, z: spot.z, vx: 0, vz: 0, kx: 0, kz: 0,
    hp, maxHp: hp, r: def.radius, phase: 1, patIdx: 0, cycleT: 1.4, st: 'enter', slowT: 0, flash: 0, dead: false,
    face: Math.PI / 2, anim: 0, spin: 0,
  };
  state.bossSpawned = true; state.bossIntroT = 1.8;
  ev(events, 'bossIntro', { name: def.name, intro: def.intro, hp, x: spot.x, z: spot.z, key });
}

/* ---------- strikes (telegraphs) ---------- */
function addStrike(state, s) {
  if (state.strikes.length >= TUNING.maxStrikes) return;
  s.t = 0; s.wait = Math.max(0, s.wait || 0); s.dead = false;
  s.kind = s.kind || 'circle';
  state.strikes.push(s);
}
function circleStrike(state, x, z, r, delay, opts = {}) {
  const spot = freeSpot(state, x, z, 0.1);
  addStrike(state, { kind: 'circle', x: spot.x, z: spot.z, r, dur: delay, wait: opts.wait || 0, dmg: opts.dmg || 1, source: opts.source || 'enemy' });
}
function laneStrike(state, x, z, angle, width, len, delay, opts = {}) {
  addStrike(state, { kind: 'lane', x, z, angle, width, len, dur: delay, wait: opts.wait || 0, dmg: opts.dmg || 1, source: opts.source || 'boss', knock: opts.knock ?? 1 });
}
function resolveStrike(state, s, events) {
  const p = state.player;
  if (s.kind === 'circle') {
    const d = dist(p.x, p.z, s.x, s.z);
    ev(events, 'slam', { x: s.x, z: s.z, r: s.r, source: s.source });
    if (d < s.r - 0.05) { const inv = 1 / (d || 1); hurtPlayer(state, s.dmg, (p.x - s.x) * inv, (p.z - s.z) * inv, events); }
  } else if (s.kind === 'lane') {
    const dx = p.x - s.x, dz = p.z - s.z;
    const along = dx * Math.cos(s.angle) + dz * Math.sin(s.angle);
    const perp = -dx * Math.sin(s.angle) + dz * Math.cos(s.angle);
    ev(events, 'laneFire', { x: s.x, z: s.z, angle: s.angle, width: s.width, len: s.len });
    if (along > -0.2 && along < s.len && Math.abs(perp) < s.width / 2 + TUNING.playerRadius * 0.6) {
      hurtPlayer(state, s.dmg, Math.cos(s.angle) * (s.knock || 1), Math.sin(s.angle) * (s.knock || 1), events);
    }
  }
}
/** Telegraphs that track the player before locking (used by boss rushes on the target point). */
function updateStrikes(state, dt, events) {
  const p = state.player;
  for (const s of state.strikes) {
    if (s.dead) continue;
    if (s.wait > 0) { s.wait -= dt; continue; }
    s.t += dt;
    if (s.t >= s.dur) { s.dead = true; resolveStrike(state, s, events); }
  }
  if (state.strikes.some((s) => s.dead)) state.strikes = state.strikes.filter((s) => !s.dead);
}
function updateRings(state, dt, events) {
  const p = state.player;
  for (const r of state.rings) {
    r.r += r.speed * dt;
    const d = dist(p.x, p.z, r.x, r.z);
    const ang = Math.atan2(p.z - r.z, p.x - r.x);
    const inGap = Math.abs(angDiff(ang, r.gap)) < r.gapHalf;
    if (!r.hit && !inGap && Math.abs(d - r.r) < 0.36 + TUNING.playerRadius * 0.35) {
      r.hit = true; const inv = 1 / (d || 1);
      hurtPlayer(state, 1, (p.x - r.x) * inv, (p.z - r.z) * inv, events);
    }
    if (r.r >= r.maxR) r.dead = true;
  }
  if (state.rings.some((r) => r.dead)) state.rings = state.rings.filter((r) => !r.dead);
}

/* ---------- enemy AI ---------- */
function fireEnemyShot(state, x, z, angle, speed, opts = {}) {
  if (state.enemyShots.length >= TUNING.maxEnemyShots) return;
  state.enemyShots.push({ x, z, vx: Math.cos(angle) * speed, vz: Math.sin(angle) * speed, r: opts.r || 0.22, life: opts.life || 6, dmg: 1, kind: opts.kind || 'orb' });
}
function updateEnemies(state, dt, events) {
  const p = state.player, s = state.stats, t = state.t;
  // separation (simple O(n^2), n <= 100)
  const es = state.enemies;
  for (let i = 0; i < es.length; i++) {
    const a = es[i]; if (a.dead) continue;
    for (let j = i + 1; j < es.length; j++) {
      const b = es[j]; if (b.dead) continue;
      const dx = b.x - a.x, dz = b.z - a.z, min = a.r + b.r;
      const d2 = dx * dx + dz * dz;
      if (d2 > 0.0001 && d2 < min * min) {
        const d = Math.sqrt(d2), push = (min - d) * 0.5;
        const nx = dx / d, nz = dz / d;
        a.x -= nx * push; a.z -= nz * push; b.x += nx * push; b.z += nz * push;
      }
    }
  }
  for (const e of es) {
    if (e.dead) continue;
    const def = e.def;
    if (e.spawnT > 0) { e.spawnT -= dt; continue; }
    if (e.flash > 0) e.flash -= dt;
    if (e.slowT > 0) e.slowT -= dt;
    const slowMul = e.slowT > 0 ? Math.max(0.3, 1 - s.slowFactor) : 1;
    const spd = e.speed * slowMul;
    const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz) || 0.001;
    const ux = dx / d, uz = dz / d;
    let vx = 0, vz = 0;
    e.timer -= dt;
    const dirToP = Math.atan2(dz, dx);

    if (e.st === 'windup') {
      e.face = e.aimAngle;
      e.timer -= 0; // timer already ticked
      if (e.timer <= 0) {
        if (e.type === 'ping' || e.type === 'suit') { e.st = 'dash'; e.dashT = (def.dashLen || 6) / (def.dashSpeed || 11); e.timer = 0; }
      }
      collideStatic(state, e, e.r);
      continue;
    }
    if (e.st === 'dash') {
      e.dashT -= dt;
      const dashSp = (def.dashSpeed || 11) * (e.type === 'suit' ? s.enemySpeedMul : 1) * slowMul;
      e.x += Math.cos(e.aimAngle) * dashSp * dt; e.z += Math.sin(e.aimAngle) * dashSp * dt;
      e.face = e.aimAngle;
      if (dist2(e.x, e.z, p.x, p.z) < (e.r + TUNING.playerRadius) ** 2) {
        hurtPlayer(state, 1, Math.cos(e.aimAngle) * (def.knock || 1.4), Math.sin(e.aimAngle) * (def.knock || 1.4), events);
      }
      collideStatic(state, e, e.r);
      if (e.dashT <= 0) { e.st = 'move'; e.timer = e.type === 'suit' ? def.every : def.every * 0.6; e.cd = 0.4; }
      continue;
    }

    // ---- move state per behavior ----
    switch (def.behavior) {
      case 'chase': {
        vx = ux * spd; vz = uz * spd;
        // Firewall turns slowly, so flanking it from the side or back beats its shield arc
        if (def.shieldArc) e.face += angDiff(dirToP, e.face) * Math.min(1, dt * (def.turnRate || 1.3));
        else e.face = dirToP;
        break;
      }
      case 'ranged': {
        // hold 5.0-7.5 units, strafe otherwise
        if (d > 7.6) { vx = ux * spd; vz = uz * spd; }
        else if (d < 5.0) { vx = -ux * spd * 0.9; vz = -uz * spd * 0.9; }
        else { vx = -uz * spd * 0.45 * e.orbitDir; vz = ux * spd * 0.45 * e.orbitDir; }
        e.face = dirToP; e.cd -= dt;
        if (e.cd <= 0 && d < 9.5) {
          fireEnemyShot(state, e.x + ux * 0.4, e.z + uz * 0.4, dirToP, def.orbSpeed, { kind: 'email' });
          e.cd = def.fireEvery; ev(events, 'enemyShoot', { x: e.x, z: e.z, angle: dirToP });
        }
        break;
      }
      case 'zoner': {
        vx = ux * spd; vz = uz * spd * 0.7; e.face = dirToP; e.cd -= dt;
        if (e.cd <= 0 && d < 9) {
          circleStrike(state, p.x, p.z, def.circleR, def.telegraph, { source: 'meeting' });
          e.cd = def.every; ev(events, 'telegraph', { x: p.x, z: p.z, source: 'meeting' });
        }
        break;
      }
      case 'zipper': {
        // orbit at ~4.2 then windup a dash
        const want = def.orbit;
        const radial = d > want ? 1 : -0.5;
        vx = (ux * radial * 0.5 - uz * e.orbitDir) * spd;
        vz = (uz * radial * 0.5 + ux * e.orbitDir) * spd;
        e.face = dirToP; e.cd -= dt;
        if (e.cd <= 0) {
          e.aimAngle = dirToP; e.st = 'windup'; e.timer = def.telegraph; e.anim = 1;
          ev(events, 'pingWindup', { x: e.x, z: e.z, angle: e.aimAngle, len: def.dashLen, width: 0.8, dur: def.telegraph, id: e.id });
        }
        break;
      }
      case 'charger': {
        if (d > 3.2) { vx = ux * spd; vz = uz * spd; } else { vx = -uz * spd * 0.5 * e.orbitDir; vz = ux * spd * 0.5 * e.orbitDir; }
        e.face = dirToP; e.cd -= dt;
        if (e.cd <= 0 && d < 10) {
          e.aimAngle = dirToP; e.st = 'windup'; e.timer = def.telegraph; e.anim = 1;
          ev(events, 'suitWindup', { x: e.x, z: e.z, angle: e.aimAngle, len: def.chargeLen, width: 1.1, dur: def.telegraph, id: e.id });
        }
        break;
      }
      case 'blink': {
        vx = ux * spd * 0.8; vz = uz * spd * 0.8; e.face = dirToP; e.cd -= dt;
        if (e.cd <= 0 && d < 11) {
          const a = rand(state) * TAU, r = rr(state, 2.8, 3.8);
          const spot = freeSpot(state, p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, 0.3);
          ev(events, 'blinkOut', { x: e.x, z: e.z }); ev(events, 'blinkIn', { x: spot.x, z: spot.z });
          e.x = spot.x; e.z = spot.z; e.cd = def.every;
          const base = Math.atan2(p.z - e.z, p.x - e.x);
          for (let i = 0; i < def.spread; i++) fireEnemyShot(state, e.x, e.z, base + (i - 2) * 0.26, def.orbSpeed, { kind: 'hallucination' });
          ev(events, 'enemyShoot', { x: e.x, z: e.z, angle: base });
        }
        break;
      }
      default: break;
    }
    // apply knock + velocity
    e.kx *= Math.max(0, 1 - 8 * dt); e.kz *= Math.max(0, 1 - 8 * dt);
    e.x += (vx + e.kx) * dt; e.z += (vz + e.kz) * dt;
    collideStatic(state, e, e.r);

    // contact with the founder
    const pr = TUNING.playerRadius;
    if (dist2(e.x, e.z, p.x, p.z) < (e.r + pr) * (e.r + pr)) {
      const hit = hurtPlayer(state, e.def.dmg || 1, ux, uz, events);
      if (hit) {
        // bounce the attacker off so it cannot camp on top of the iframes
        e.kx -= ux * 6.5; e.kz -= uz * 6.5;
        if (e.st === 'dash') { e.st = 'move'; e.timer = e.def.every || 1; e.cd = 0.5; }
        if (e.st === 'windup') { e.st = 'move'; e.cd = Math.min(e.cd, 0.8); }
      } else if (e.r < 0.8) { e.x -= ux * 0.08; e.z -= uz * 0.08; }
    }
  }
}

/* ---------- boss ---------- */
function scheduleBoss(boss, delay, item) { boss.queue = boss.queue || []; boss.queue.push({ at: delay, ...item }); }
function runBossPattern(state, boss, pat, events) {
  const def = state.bossDef, p = state.player, s = state.stats;
  const angToP = Math.atan2(p.z - boss.z, p.x - boss.x);
  ev(events, 'bossCast', { x: boss.x, z: boss.z, k: pat.k, pattern: pat });
  switch (pat.k) {
    case 'charge': {
      for (let i = 0; i < pat.n; i++) {
        laneStrike(state, boss.x, boss.z, angToP + (i - (pat.n - 1) / 2) * 0.22, pat.width, pat.dist, pat.delay, { wait: i * 0.42, source: 'charge', knock: 1.6 });
      }
      break;
    }
    case 'circles': {
      for (let i = 0; i < pat.n; i++) {
        const a = (i / Math.max(1, pat.n - 1)) * TAU + rand(state) * 0.5;
        const rad = i === 0 ? 0 : pat.spread;
        circleStrike(state, p.x + Math.cos(a) * rad, p.z + Math.sin(a) * rad, pat.r, pat.delay, { source: 'boss' });
      }
      break;
    }
    case 'vent': {
      for (let i = 0; i < pat.n; i++) {
        const a = (i / Math.max(1, pat.n)) * TAU + rand(state);
        circleStrike(state, p.x + Math.cos(a) * 1.7, p.z + Math.sin(a) * 1.7, pat.r, pat.delay, { source: 'vent' });
      }
      break;
    }
    case 'lightning': {
      for (let i = 0; i < pat.n; i++) {
        const x = i === 0 ? p.x : p.x + rr(state, -pat.spread, pat.spread);
        const z = i === 0 ? p.z : p.z + rr(state, -pat.spread, pat.spread);
        circleStrike(state, x, z, pat.r, pat.delay + i * 0.07, { source: 'lightning' });
      }
      break;
    }
    case 'summon': {
      const n = Math.min(pat.n, 6);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + rand(state);
        spawnEnemy(state, pat.enemy, boss.x + Math.cos(a) * 1.9, boss.z + Math.sin(a) * 1.9, { add: true, xp: 1, r: ENEMIES[pat.enemy].radius * 0.9, hpMul: 0.55, speedMul: 0.9 });
      }
      ev(events, 'summon', { x: boss.x, z: boss.z, n, enemy: pat.enemy });
      break;
    }
    case 'fan': {
      scheduleBoss(boss, pat.delay, { kind: 'fan', n: pat.n, speed: pat.speed, spread: pat.spread });
      break;
    }
    case 'spiral': {
      for (let i = 0; i < pat.n; i++) {
        const base = boss.spin + i * (pat.spin || 0.4) + (boss.phase === 2 ? 0.3 : 0);
        scheduleBoss(boss, i * pat.every, { kind: 'aimed', n: pat.arms, speed: pat.speed, angle: base });
      }
      break;
    }
    case 'lanes': {
      for (let i = 0; i < pat.n; i++) {
        const horizontal = pat.cross ? i % 2 === 1 : false;
        const off = (i >> 1) * 2.3 * (i % 2 === 0 ? 1 : -1) * (i === 0 ? 0 : 1);
        if (horizontal) laneStrike(state, -ARENA.hw - 0.5, clamp(p.z + off, -ARENA.hh + 1, ARENA.hh - 1), 0, pat.width, ARENA.hw * 2 + 1, pat.delay, { wait: i * 0.12, source: 'lanes', knock: 1.2 });
        else laneStrike(state, clamp(p.x + off, -ARENA.hw + 1, ARENA.hw - 1), -ARENA.hh - 0.5, Math.PI / 2, pat.width, ARENA.hh * 2 + 1, pat.delay, { wait: i * 0.12, source: 'lanes', knock: 1.2 });
      }
      break;
    }
    case 'ring': {
      scheduleBoss(boss, pat.delay, { kind: 'ring', speed: pat.speed, maxR: pat.maxR, double: !!pat.double });
      break;
    }
    default: break;
  }
}
function updateBoss(state, dt, events) {
  const boss = state.boss; if (!boss) return;
  const s = state.stats, p = state.player, def = state.bossDef;
  if (state.bossIntroT > 0) state.bossIntroT -= dt;
  if (boss.st === 'dead') return;
  if (boss.slowT > 0) boss.slowT -= dt;
  if (boss.flash > 0) boss.flash -= dt;
  const slowMul = boss.slowT > 0 ? 1 - s.slowFactor * 0.5 : 1;
  const dx = p.x - boss.x, dz = p.z - boss.z, d = Math.hypot(dx, dz) || 0.001;
  const ux = dx / d, uz = dz / d;
  boss.face = Math.atan2(dz, dx);
  boss.spin += dt * 0.9;
  if (boss.st === 'enter') {
    boss.cycleT -= dt;
    if (boss.cycleT <= 0) { boss.st = 'move'; boss.cycleT = 0.5; }
    return;
  }
  // drift toward ~4.5 units, strafe otherwise
  const spd = def.speed * s.enemySpeedMul * slowMul;
  if (d > 5.2) { boss.x += ux * spd * dt; boss.z += uz * spd * dt; }
  else if (d < 3.2) { boss.x -= ux * spd * 0.8 * dt; boss.z -= uz * spd * 0.8 * dt; }
  else { boss.x += -uz * spd * 0.5 * dt; boss.z += ux * spd * 0.5 * dt; }
  collideStatic(state, boss, boss.r);

  // queued follow-ups (fan/spiral/ring) fire relative to the boss's current position
  if (boss.queue && boss.queue.length) {
    const due = [];
    for (const q of boss.queue) { q.at -= dt; if (q.at <= 0) due.push(q); }
    if (due.length) boss.queue = boss.queue.filter((q) => q.at > 0);
    for (const q of due) {
      if (q.kind === 'fan') {
        const base = Math.atan2(p.z - boss.z, p.x - boss.x);
        for (let i = 0; i < q.n; i++) fireEnemyShot(state, boss.x, boss.z, base + (i - (q.n - 1) / 2) * (q.spread / Math.max(1, q.n - 1)) * 2, q.speed, { kind: 'boss' });
        ev(events, 'bossShoot', { x: boss.x, z: boss.z, angle: base });
      } else if (q.kind === 'aimed') {
        for (let i = 0; i < q.n; i++) fireEnemyShot(state, boss.x, boss.z, q.angle + (i / q.n) * TAU, q.speed, { kind: 'boss' });
      } else if (q.kind === 'ring') {
        state.rings.push({ x: boss.x, z: boss.z, r: 0.8, speed: q.speed, maxR: q.maxR, dmg: 1, hit: false, gap: rand(state) * TAU, gapHalf: 0.46 });
        if (q.double) scheduleBoss(boss, 0.55, { kind: 'ring', speed: q.speed, maxR: q.maxR, double: false });
        ev(events, 'ringStart', { x: boss.x, z: boss.z });
      }
    }
  }
  // pattern clock
  boss.cycleT -= dt;
  if (boss.cycleT <= 0) {
    const list = boss.phase === 2 ? def.patterns2 : def.patterns1;
    const pat = list[boss.patIdx % list.length];
    boss.patIdx += 1;
    runBossPattern(state, boss, pat, events);
    const base = boss.phase === 2 ? def.cycle2 : def.cycle1;
    boss.cycleT = Math.max(1.0, base / (s.bossFreqMul * (boss.phase === 2 ? 1.08 : 1)));
  }
}

/* ---------- hazards ---------- */
function updateHazards(state, dt, events) {
  const hz = state.office.hazard; if (!hz) return;
  state.hazardT -= dt;
  if (state.hazardT > 0) return;
  state.hazardT = hz.every / state.stats.hazardFreqMul;
  const p = state.player;
  if (hz.type === 'vent' && state.office.vents) {
    for (const v of state.office.vents) circleStrike(state, v.x, v.z, hz.radius, hz.telegraph, { source: 'vent' });
    ev(events, 'hazard', { kind: 'vent' });
  } else if (hz.type === 'outage') {
    for (let i = 0; i < hz.count; i++) { const a = rand(state) * TAU; circleStrike(state, p.x + Math.cos(a) * i * 1.4, p.z + Math.sin(a) * i * 1.4, hz.radius, hz.telegraph, { source: 'outage' }); }
    ev(events, 'hazard', { kind: 'outage' });
  } else if (hz.type === 'drift') {
    const base = rand(state) * TAU;
    for (let i = 0; i < hz.count; i++) { const a = base + i * (TAU / hz.count); circleStrike(state, p.x + Math.cos(a) * hz.gap, p.z + Math.sin(a) * hz.gap, hz.radius, hz.telegraph, { source: 'drift' }); }
    ev(events, 'hazard', { kind: 'drift' });
  } else if (hz.type === 'takeover') {
    const horizontal = rand(state) < 0.5;
    if (horizontal) laneStrike(state, -ARENA.hw - 0.6, clamp(p.z, -ARENA.hh + 2, ARENA.hh - 2), 0, hz.band, ARENA.hw * 2 + 1.2, hz.telegraph + hz.dur, { source: 'takeover', knock: 1.3 });
    else laneStrike(state, clamp(p.x, -ARENA.hw + 2, ARENA.hw - 2), -ARENA.hh - 0.6, Math.PI / 2, hz.band, ARENA.hh * 2 + 1.2, hz.telegraph + hz.dur, { source: 'takeover', knock: 1.3 });
    ev(events, 'hazard', { kind: 'takeover' });
  }
}

/* ---------- pickups ---------- */
function updatePickups(state, dt, events) {
  const p = state.player, s = state.stats;
  const radius = s.pickupRadius + (state.overdriveT > 0 ? Math.max(0, TUNING.overdriveMagnet - s.pickupRadius) : 0);
  for (const k of state.pickups) {
    k.life -= dt;
    const dx = p.x - k.x, dz = p.z - k.z, d = Math.hypot(dx, dz) || 0.001;
    if (d < radius) {
      const pull = (k.type === 'token' ? TUNING.pickupMagnet : TUNING.pickupMagnet * 1.2) * dt * (1 + (radius - Math.min(radius, d)) * 0.25);
      const step = Math.min(d, pull + 2.5 * dt);
      k.x += (dx / d) * step; k.z += (dz / d) * step;
    }
    if (d < 0.55) {
      k.dead = true;
      if (k.type === 'token') {
        addXp(state, k.value * s.xpMul);
        addMomentum(state, TUNING.momentumPerToken * k.value);
        ev(events, 'pickup', { x: k.x, z: k.z, kind: 'token', value: k.value });
      } else {
        const before = state.hp; state.hp = Math.min(s.maxHp, state.hp + k.value);
        ev(events, 'pickup', { x: k.x, z: k.z, kind: 'coffee', healed: state.hp - before });
      }
    } else if (k.life <= 0) { k.dead = true; ev(events, 'pickupFade', { x: k.x, z: k.z }); }
  }
  if (state.pickups.some((k) => k.dead)) state.pickups = state.pickups.filter((k) => !k.dead);
}

/* ---------- team + player ---------- */
function attackSpeedNow(state) {
  const s = state.stats;
  return s.atkSpeed * (state.overdriveT > 0 ? TUNING.overdriveAtk : 1) * (state.overtimeT > 0 ? 1.5 : 1);
}
function updateTeam(state, dt, events) {
  const p = state.player, s = state.stats, n = state.teamPos.length;
  if (!n) return;
  // re-slot smoothly toward the formation target
  const k = 1 - Math.exp(-TUNING.teamFollow * dt);
  const hw = ARENA.hw - 0.4, hh = ARENA.hh - 0.4;
  for (let i = 0; i < n; i++) {
    const off = slotOffset(i, n, p.faceX, p.faceZ);
    const tx = clamp(p.x + off.x, -hw, hw), tz = clamp(p.z + off.z, -hh, hh);
    const pos = state.teamPos[i];
    pos.x += (tx - pos.x) * k; pos.z += (tz - pos.z) * k;
  }
  const spd = attackSpeedNow(state);
  for (let i = 0; i < n; i++) {
    state.teamCd[i] -= dt * spd;
    if (state.teamCd[i] > 0) continue;
    const pos = state.teamPos[i];
    const target = nearestEnemy(state, pos.x, pos.z, s.teamRange + (state.overdriveT > 0 ? 0.6 : 0));
    if (!target) continue;
    // projectiles: primary on the target, extras spread slightly (or to nearby enemies)
    const baseAng = Math.atan2(target.z - pos.z, target.x - pos.x);
    for (let j = 0; j < s.projectiles; j++) {
      if (state.shots.length >= TUNING.maxShots) break;
      const ang = baseAng + (s.projectiles > 1 ? (j - (s.projectiles - 1) / 2) * 0.16 : 0);
      const crit = rand(state) < s.critChance;
      const dmg = s.damage * (crit ? s.critMult : 1);
      state.shots.push({
        x: pos.x + Math.cos(ang) * 0.25, z: pos.z + Math.sin(ang) * 0.25,
        vx: Math.cos(ang) * s.shotSpeed, vz: Math.sin(ang) * s.shotSpeed,
        life: s.shotLife, dmg, crit: crit ? 1 : 0, pierce: s.pierce + (state.overdriveT > 0 ? TUNING.overdrivePierce : 0),
        slow: s.slowFactor, hit: [], hire: i,
      });
    }
    ev(events, 'shot', { x: pos.x, z: pos.z, angle: baseAng, hire: i });
    state.teamCd[i] = 1; // one shot volley per cooldown unit (divided by attack speed above)
  }
}
function updateShots(state, dt, events) {
  const hits = state.enemies, boss = state.boss && state.boss.st !== 'dead' && state.boss.st !== 'enter' ? state.boss : null;
  for (const sh of state.shots) {
    sh.x += sh.vx * dt; sh.z += sh.vz * dt; sh.life -= dt;
    if (sh.life <= 0 || Math.abs(sh.x) > ARENA.hw + 0.8 || Math.abs(sh.z) > ARENA.hh + 0.8) { sh.dead = true; continue; }
    // boss first (bigger target)
    if (boss && !sh.dead && dist2(sh.x, sh.z, boss.x, boss.z) < (boss.r + TUNING.shotRadius) ** 2) {
      damageEnemy(state, boss, sh.dmg, sh.crit, state.stats.critMult, sh.vx, sh.vz, events);
      if (sh.slow > 0) boss.slowT = state.stats.slowDur * 0.6;
      if (sh.pierce > 0) { sh.pierce -= 1; sh.hit.push(999999); } else sh.dead = true;
      continue;
    }
    const nHits = hits.length;
    for (let hi = 0; hi < nHits; hi++) {
      const e = hits[hi];
      if (e.dead || sh.dead) continue;
      if (sh.hit.includes(e.id)) continue;
      if (dist2(sh.x, sh.z, e.x, e.z) < (e.r + TUNING.shotRadius) ** 2) {
        damageEnemy(state, e, sh.dmg, sh.crit, state.stats.critMult, sh.vx, sh.vz, events);
        if (sh.slow > 0 && !e.dead) e.slowT = state.stats.slowDur;
        sh.hit.push(e.id);
        if (sh.pierce > 0) sh.pierce -= 1; else { sh.dead = true; break; }
      }
    }
  }
  if (state.shots.some((s) => s.dead)) state.shots = state.shots.filter((s) => !s.dead);
  if (state.enemies.some((e) => e.dead)) state.enemies = state.enemies.filter((e) => !e.dead);
}
function updateEnemyShots(state, dt, events) {
  const p = state.player;
  for (const o of state.enemyShots) {
    o.x += o.vx * dt; o.z += o.vz * dt; o.life -= dt;
    if (o.life <= 0 || Math.abs(o.x) > ARENA.hw + 1 || Math.abs(o.z) > ARENA.hh + 1) { o.dead = true; continue; }
    if (inObstacle(state.office, o.x, o.z, 0.1)) { o.dead = true; continue; }
    const dx = p.x - o.x, dz = p.z - o.z;
    if (dx * dx + dz * dz < (o.r + TUNING.playerRadius * 0.8) ** 2) {
      const sp = Math.hypot(o.vx, o.vz) || 1;
      hurtPlayer(state, o.dmg, o.vx / sp, o.vz / sp, events);
      o.dead = true;
    }
  }
  if (state.enemyShots.some((o) => o.dead)) state.enemyShots = state.enemyShots.filter((o) => !o.dead);
}

function updatePlayer(state, input, dt) {
  const p = state.player, s = state.stats;
  let ix = clamp(Number(input?.mx) || 0, -1, 1), iz = clamp(Number(input?.mz) || 0, -1, 1);
  const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
  const over = state.overdriveT > 0 ? 1 + TUNING.overdriveSpeed : 1;
  const maxV = s.moveSpeed * over;
  const acc = TUNING.playerAccel;
  if (il > 0.05) {
    p.vx += (ix * maxV - p.vx) * Math.min(1, acc * dt);
    p.vz += (iz * maxV - p.vz) * Math.min(1, acc * dt);
    p.faceX = ix / (il || 1); p.faceZ = iz / (il || 1);
  } else {
    const damp = Math.max(0, 1 - acc * dt);
    p.vx *= damp; p.vz *= damp;
  }
  p.x += p.vx * dt; p.z += p.vz * dt;
  collideStatic(state, p, TUNING.playerRadius);
}

function updateDirector(state, dt, events) {
  const s = state.stats, t = state.t;
  const wi = t >= s.waveTimes[2] ? 2 : t >= s.waveTimes[1] ? 1 : 0;
  if (wi !== state.waveIdx) { state.waveIdx = wi; ev(events, 'wave', { wave: wi + 1 }); state.spawnT = Math.min(state.spawnT, 0.4); }
  if (!state.bossSpawned && t >= s.bossTime) { spawnBoss(state, events); return; }
  if (state.bossSpawned) return;
  const cfg = wi === 0 ? state.office.spawn : wi === 1 ? state.office.wave2 : state.office.wave3;
  state.spawnT -= dt;
  // each wave opens with a short breather and ramps up toward the next one
  const wStart = s.waveTimes[wi], wEnd = wi < 2 ? s.waveTimes[wi + 1] : s.bossTime;
  const prog = clamp((t - wStart) / Math.max(1, wEnd - wStart), 0, 1);
  const ramp = 1.45 - 0.45 * prog;
  const interval = (cfg.interval || 0.8) * ramp * (s.bugRush ? 0.74 : 1) * (s.overtime >= 3 ? 0.88 : 1);
  let guard = 0;
  while (state.spawnT <= 0 && guard++ < 4) {
    if (state.enemies.length < Math.min(TUNING.maxEnemies, cfg.cap || 30)) {
      const type = pickType(state, wi);
      const spot = edgeSpot(state);
      const e = spawnEnemy(state, type, spot.x, spot.z);
      if (e) ev(events, 'spawn', { x: e.x, z: e.z, enemy: type, id: e.id });
    }
    state.spawnT += interval;
  }
}

/* ---------- public step ---------- */
export function step(state, input, dt) {
  const events = [];
  if (state.status !== 'playing') return events;
  dt = Math.min(Number(dt) || 0, 1 / 30);
  if (dt <= 0) return events;
  state.t += dt; state.tick += 1;

  // timers
  if (state.iframe > 0) state.iframe = Math.max(0, state.iframe - dt);
  if (state.overdriveT > 0) state.overdriveT = Math.max(0, state.overdriveT - dt);
  if (state.overtimeT > 0) state.overtimeT = Math.max(0, state.overtimeT - dt);
  if (state.overtimeCd > 0) state.overtimeCd = Math.max(0, state.overtimeCd - dt);
  if (state.coffeeCd > 0) state.coffeeCd = Math.max(0, state.coffeeCd - dt);
  if (input?.overdrive && tryOverdrive(state)) ev(events, 'overdrive', { x: state.player.x, z: state.player.z });

  updatePlayer(state, input, dt);

  // standup ring (card) — periodic knockback pulse
  if (state.stats.standupLevel > 0) {
    state.standupT -= dt;
    if (state.standupT <= 0) {
      state.standupT = state.stats.standupEvery;
      const p = state.player;
      ev(events, 'standup', { x: p.x, z: p.z, r: state.stats.standupRadius });
      for (const e of state.enemies) {
        if (e.dead) continue;
        const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz) || 0.001;
        if (d < state.stats.standupRadius + e.r) {
          e.kx += (dx / d) * 5; e.kz += (dz / d) * 5;
          damageEnemy(state, e, state.stats.standupDmg, 0, 1, 0, 0, events);
        }
      }
    }
  }

  updateDirector(state, dt, events);
  updateHazards(state, dt, events);
  updateTeam(state, dt, events);

  // team projectiles first, then enemies move
  updateShots(state, dt, events);
  updateEnemies(state, dt, events);

  if (state.boss) {
    updateBoss(state, dt, events);
    // clean up enemies killed by overdrive pulse/standup before they acted
    if (state.enemies.some((e) => e.dead)) state.enemies = state.enemies.filter((e) => !e.dead);
  }
  updateStrikes(state, dt, events);
  updateRings(state, dt, events);
  updateEnemyShots(state, dt, events);
  updatePickups(state, dt, events);

  // expire shots after hits
  if (state.shots.some((s) => s.dead)) state.shots = state.shots.filter((s) => !s.dead);
  if (state.status === 'playing' && state.boss && state.boss.st === 'dead') state.status = 'won';
  // pickups collected above may have queued a card; nothing else to do until a pick
  return events;
}

/** Compact result of a finished run (also valid mid-run for HUD previews). */
export function runSummary(state) {
  const cleared = state.status === 'won';
  const flawless = cleared && state.heartsLost === 0;
  const s = state.stats;
  const base = {
    officeId: state.office.id, overtime: state.config.overtime, daily: state.config.daily,
    founder: state.config.founder, mods: state.config.daily ? state.config.daily.mods.slice() : [],
    cleared, flawless, seconds: Math.round(state.t * 10) / 10,
    kills: state.kills, bugKills: state.bugKills, level: state.level, levelUps: state.levelUps,
    overdrives: state.overdrives, cardsPicked: state.cardsPicked, hiresGained: state.hiresGained,
    bossKills: state.bossKills, teamPeak: state.teamPeak, hp: state.hp, maxHp: s.maxHp,
    creditMul: s.creditsMul, records: { ...state.records },
  };
  base.score = cleared ? Math.round(state.kills * 10 + state.level * 50 + state.t + 500 + state.hp * 15) : Math.round(state.kills * 10 + state.level * 50 + state.t);
  if (state.config.daily) base.score = dailyScore({ cleared, flawless, kills: state.kills, level: state.level, seconds: state.t });
  return base;
}

/* =====================================================================
   Test bot and self-checks
   ===================================================================== */
function laneDanger(s, px, pz, pad) {
  const dx = px - s.x, dz = pz - s.z;
  const along = dx * Math.cos(s.angle) + dz * Math.sin(s.angle);
  const perp = -dx * Math.sin(s.angle) + dz * Math.cos(s.angle);
  const half = s.width / 2 + pad;
  if (along < -0.3 || along > s.len + 0.2) return 0;
  return Math.max(0, half - Math.abs(perp));
}
/**
 * Deterministic bot used by simulation tests and the idle attract path.
 * Two levels, no randomness, no wall clock:
 *   1. pick a safe anchor tile (grid of free floor spots) that stays clear of predicted enemies,
 *      telegraphs, rings and projectiles for the next second, preferring spots close to the founder;
 *   2. steer toward it, bending around whatever is dangerous on the next 0.3 s.
 * Returns the same input shape a player produces: {mx, mz, overdrive}.
 */
export function botInput(state, opts = {}) {
  const idle = !!opts.idle;
  const out = { mx: 0, mz: 0, overdrive: false };
  if (state.status !== 'playing') return out;
  const p = state.player, s = state.stats;
  if (state.momentum >= 100 && state.overdriveT <= 0 && !idle) out.overdrive = true;
  if (idle) return out;
  const hw = ARENA.hw, hh = ARENA.hh;
  const vmax = s.moveSpeed * (state.overdriveT > 0 ? 1 + TUNING.overdriveSpeed : 1);
  const wallX = hw - 0.58, wallZ = hh - 0.58;
  const blockedAt = (x, z, pad = 0.5, extra = 0) => {
    if (Math.abs(x) > wallX - extra || Math.abs(z) > wallZ - extra) return true;
    for (const ob of state.office.obstacles) { const pt = obstaclePoint(ob, x, z); if (dist2(x, z, pt.x, pt.z) < (ob.r + pad) ** 2) return true; }
    return false;
  };
  const windups = [];
  for (const e of state.enemies) if (e.st === 'windup' && !e.dead) windups.push({ x: e.x, z: e.z, angle: e.aimAngle, width: e.type === 'suit' ? 1.4 : 1.1, len: e.type === 'suit' ? (e.def.chargeLen || 7.5) : (e.def.dashLen || 6) });

  /** Danger of standing at (x, z), judged T seconds ahead. */
  const dangerAt = (x, z, T, forAnchor) => {
    let sc = 0;
    for (const st of state.strikes) {
      if (st.dead) continue;
      const w = st.wait > 0 ? 0.6 : 1.3;
      if (st.kind === 'circle') {
        const d = dist(x, z, st.x, st.z), lim = st.r + 0.55;
        if (d < lim) sc += (70 + (lim - d) * 90) * w;
      } else if (st.kind === 'lane') {
        const pen = laneDanger(st, x, z, 0.6);
        if (pen > 0) sc += (75 + pen * 80) * w;
      }
    }
    for (const wd of windups) {
      const pen = laneDanger(wd, x, z, 0.6);
      if (pen > 0) sc += 110 + pen * 80;
    }
    for (const r of state.rings) {
      if (r.hit) continue;
      const d = dist(x, z, r.x, r.z), ang = Math.atan2(z - r.z, x - r.x);
      const rel = d - (r.r + r.speed * T);
      if (rel < 0.2 && rel > -1.9 && Math.abs(angDiff(ang, r.gap)) > r.gapHalf - 0.16) sc += 120;
    }
    for (const e of state.enemies) {
      if (e.dead) continue;
      let ex = e.x, ez = e.z;
      if (e.st === 'dash') { ex += Math.cos(e.aimAngle) * 12 * T; ez += Math.sin(e.aimAngle) * 12 * T; }
      else if (e.st === 'windup') { /* stays put, lane handled above */ }
      else {
        // worst case: it walks toward this spot (anchors) or toward the founder (local check)
        const tx = forAnchor ? x : p.x, tz = forAnchor ? z : p.z;
        const dx = tx - ex, dz = tz - ez, dd = Math.hypot(dx, dz) || 0.001;
        ex += (dx / dd) * e.speed * T; ez += (dz / dd) * e.speed * T;
      }
      const dF = dist(x, z, ex, ez);
      const lim = (forAnchor ? 1.9 : 1.5) + e.r;
      if (dF < lim) { const k = lim - dF; sc += 26 * k * k + 14 * k; }
      if (forAnchor) { const d0 = dist(x, z, e.x, e.z); if (d0 < 3.2) sc += (3.2 - d0) * 3.5; }
      if (!forAnchor && e.st === 'windup' && dist(x, z, e.x, e.z) < 1.2 + e.r) sc += 40;
    }
    if (state.boss && state.boss.st !== 'dead' && state.boss.st !== 'enter') {
      const b = state.boss;
      const tx = forAnchor ? x : p.x, tz = forAnchor ? z : p.z;
      const dx = tx - b.x, dz = tz - b.z, dd = Math.hypot(dx, dz) || 0.001;
      const dF = dist(x, z, b.x + (dx / dd) * b.def.speed * T, b.z + (dz / dd) * b.def.speed * T);
      const lim = 1.7 + b.r;
      if (dF < lim) { const k = lim - dF; sc += 22 * k * k + 10 * k; }
    }
    for (const o of state.enemyShots) {
      for (const tt of [0.4, 0.8, 1.2]) {
        const qx = o.x + o.vx * T * tt, qz = o.z + o.vz * T * tt;
        const d = dist(x, z, qx, qz);
        if (d < 1.15) { const k = 1.15 - d; sc += 30 * k * k + 6 * k; }
      }
    }
    return sc;
  };

  // ---- 1) anchor choice ----
  const anchors = [];
  for (const ax of [-2.7, -1.35, 0, 1.35, 2.7]) for (const az of [-4.8, -3.2, -1.6, 0, 1.6, 3.2, 4.8]) {
    if (!blockedAt(ax, az, 1.25)) anchors.push({ x: ax, z: az });
  }
  if (!anchors.length) anchors.push({ x: 0, z: 0 });
  const b = state._bot || (state._bot = { anchor: -1, hold: 0, head: -1 });
  let pk = null, pkd = 1e9;
  for (const k of state.pickups) { const d = dist2(p.x, p.z, k.x, k.z); if (d < pkd) { pkd = d; pk = k; } }
  const anchorDanger = anchors.map((a) => dangerAt(a.x, a.z, 1.25, true));
  let bestA = 0, bestCost = 1e18;
  for (let i = 0; i < anchors.length; i++) {
    const a = anchors[i];
    let cost = anchorDanger[i] + dist(p.x, p.z, a.x, a.z) * 1.1;
    // arriving at an anchor means it is time to drift toward the next one
    const dHere = dist(p.x, p.z, a.x, a.z);
    if (dHere < 0.7) cost += (0.7 - dHere) * 14 + 2;
    // natural ambling around the arena: mild drift toward pickups
    if (pk && pkd < 36) cost += dist(a.x, a.z, pk.x, pk.z) * 0.14;
    if (cost < bestCost) { bestCost = cost; bestA = i; }
  }
  // commit to an anchor for a short while unless it became lethal
  if (b.anchor >= 0 && b.hold > 0 && anchorDanger[b.anchor] < 26) {
    b.hold -= 1; bestA = b.anchor;
  } else { b.anchor = bestA; b.hold = 42; }
  const target = anchors[bestA];
  const tdx = target.x - p.x, tdz = target.z - p.z, td = Math.hypot(tdx, tdz) || 0.001;
  const tx = tdx / td, tz = tdz / td;

  // ---- 2) steering: 24 compass points, bias toward the anchor, avoid local danger ----
  const N = 24, T = 0.4, R = vmax * T * 0.84;
  const scores = new Array(N);
  let best = -1e18, bestI = 0;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU, cx = Math.cos(a), cz = Math.sin(a);
    let reach = 0;
    for (let d = 0.22; d <= R + 1e-6; d += 0.22) { if (blockedAt(p.x + cx * d, p.z + cz * d, 0.45, 0.7)) break; reach = d; }
    reach = Math.min(reach, R);
    const qx = p.x + cx * reach, qz = p.z + cz * reach;
    let sc = -dangerAt(qx, qz, T, false) - (R - reach) * 22;
    sc += (cx * tx + cz * tz) * 5.5;
    // stay off the boards
    const gx = Math.max(0, 1.5 - (hw - Math.abs(qx))), gz = Math.max(0, 1.5 - (hh - Math.abs(qz)));
    sc -= (gx * gx + gz * gz) * 22;
    // nearby bodies: open the gap instead of walking back into them
    for (const e of state.enemies) {
      if (e.dead) continue;
      const dNow = dist(p.x, p.z, e.x, e.z);
      if (dNow > 2.6) continue;
      const dQ = dist(qx, qz, e.x, e.z);
      sc += (dQ - dNow) * (e.st === 'windup' ? 3 : 9);
    }
    if (state.boss && state.boss.st !== 'dead') {
      const bs = state.boss, dNow = dist(p.x, p.z, bs.x, bs.z);
      if (dNow < 3.6) sc += (dist(qx, qz, bs.x, bs.z) - dNow) * 9;
    }
    // keep going the way we were going: turning every other tick just jitters in place
    if (b.head >= 0) sc += Math.cos(a - (b.head / N) * TAU) * 2.0;
    scores[i] = sc;
    if (sc > best) { best = sc; bestI = i; }
  }
  // steer only when the new direction is clearly better than the current one
  if (b.head >= 0 && scores[b.head] >= best - 4.5) bestI = b.head;
  b.head = bestI;
  const ha = (bestI / N) * TAU;
  out.mx = Math.cos(ha); out.mz = Math.sin(ha);
  return out;
}

export const RUN_DT = 1 / 60;
export { TUNING, ARENA };
