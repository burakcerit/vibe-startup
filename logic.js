/**
 * Headcount v7 "Office Siege" — content and tuning (data only).
 * Everything balance-related lives here so logic, sim, renderer and tests read the same numbers.
 */

export const VERSION = '7.0.0';
export const SAVE_KEY = 'vibe-startup:save';
export const SAVE_VERSION = 7;

export const ARENA = { hw: 4.6, hh: 7.0 };

export const TUNING = {
  dt: 1 / 60,
  // founder
  playerSpeed: 5.2, playerRadius: 0.42, playerAccel: 16,
  iframes: 1.0, startHearts: 4, knockDecay: 9,
  // team
  teamRadius: 0.34, teamOrbit: 1.05, teamFollow: 10, teamRange: 7,
  baseHires: 2, hireCap: 8,
  shotSpeed: 14, shotLife: 0.75, shotRadius: 0.25,
  baseDamage: 12, baseAtkSpeed: 1.0, critMult: 2, slowDur: 1.0, levelDamage: 0.05,
  // pickups
  pickupRadius: 2.4, pickupMagnet: 9, pickupLife: 12,
  // momentum / overdrive
  momentumPerKill: 1.2, momentumPerToken: 0.5, overdriveDur: 5,
  overdriveAtk: 2, overdrivePierce: 2, overdriveMagnet: 7, overdriveSpeed: 0.15,
  // drops
  coffeeChance: 0.015, coffeeCooldown: 15, coffeeHeal: 1,
  // caps
  maxEnemies: 100, maxShots: 120, maxEnemyShots: 90, maxPickups: 50, maxStrikes: 30, maxRings: 6,
  // timeline (seconds)
  waveTimes: [0, 35, 75], bossTime: 105,
  // meta
  starReward: 25, firstClearBonus: 20, killCredit: 0.5,
  overtimeCreditMul: [1, 1.25, 1.5, 1.75],
  overtimeHpMul: [1, 1.25, 1.25, 1.3],
  overtimeSpeedMul: [1, 1, 1.25, 1.25],
  overtimeFreqMul: [1, 1, 1, 1.5],
  rerollsBase: 1, cardStdWeight: 0.7,
};

/* ---------- enemies ---------- */
export const ENEMIES = {
  bug: { name: 'Bug', hp: 12, speed: 3.2, xp: 1, radius: 0.32, dmg: 1, behavior: 'chase', color: 0x14161c, glow: 0xff5533 },
  scope: { name: 'Scope Creep', hp: 30, speed: 2.2, xp: 2, radius: 0.52, dmg: 1, behavior: 'chase', split: ['bug', 'bug'], color: 0x121820, glow: 0xff7a3d },
  email: { name: 'Email', hp: 20, speed: 2.0, xp: 2, radius: 0.4, dmg: 1, behavior: 'ranged', range: 6.2, fireEvery: 2.2, orbSpeed: 4.4, color: 0x1a1622, glow: 0xff9a5a },
  meeting: { name: 'Meeting', hp: 26, speed: 1.8, xp: 2, radius: 0.46, dmg: 1, behavior: 'zoner', every: 4.4, circleR: 2.0, telegraph: 1.2, color: 0x161420, glow: 0xff4d3d },
  firewall: { name: 'Firewall', hp: 80, speed: 1.4, xp: 4, radius: 0.6, dmg: 1, behavior: 'chase', shieldArc: 120, shieldFactor: 0.25, color: 0x20242c, glow: 0xffb04a },
  ping: { name: 'Ping', hp: 16, speed: 4.4, xp: 2, radius: 0.34, dmg: 1, behavior: 'zipper', orbit: 4.2, every: 3.2, telegraph: 0.7, dashSpeed: 12, dashLen: 5.5, color: 0x141a24, glow: 0x66d9ff },
  suit: { name: 'Suit', hp: 140, speed: 2.6, xp: 6, radius: 0.52, dmg: 1, behavior: 'charger', every: 4.2, telegraph: 0.95, chargeSpeed: 11, chargeLen: 7.5, knock: 2.2, color: 0x0e0f14, glow: 0xff4b3a },
  hallucination: { name: 'Hallucination', hp: 34, speed: 3.0, xp: 3, radius: 0.42, dmg: 1, behavior: 'blink', every: 3.4, spread: 5, orbSpeed: 4.2, color: 0x1d1426, glow: 0xff3d8a },
};

/* ---------- cards (in-run draft) ---------- */
export const CARDS = [
  { id: 'job', name: 'Job Posting', rarity: 'std', max: 4, icon: 'hire', desc: '+1 hire on the team.' },
  { id: 'frontend', name: 'Frontend', rarity: 'std', max: 3, icon: 'proj', desc: '+1 projectile per team attack.' },
  { id: 'backend', name: 'Backend', rarity: 'std', max: 5, icon: 'dmg', desc: '+15% team damage.' },
  { id: 'devops', name: 'DevOps', rarity: 'std', max: 5, icon: 'speed', desc: '+12% attack speed.' },
  { id: 'qa', name: 'QA', rarity: 'std', max: 5, icon: 'crit', desc: '+8% crit chance. Crits deal ×2.' },
  { id: 'design', name: 'Design', rarity: 'std', max: 3, icon: 'slow', desc: 'Team hits slow enemies 15% for 1s.' },
  { id: 'docs', name: 'Docs', rarity: 'std', max: 3, icon: 'xp', desc: '+12% XP from tokens.' },
  { id: 'pitch', name: 'Pitch Deck', rarity: 'std', max: 4, icon: 'bolt', desc: '+20% Momentum charge.' },
  { id: 'espresso', name: 'Espresso', rarity: 'std', max: 4, icon: 'move', desc: '+7% move speed.' },
  { id: 'equity', name: 'Equity', rarity: 'std', max: 3, icon: 'magnet', desc: '+20% pickup radius.' },
  { id: 'nerves', name: 'Nerves of Steel', rarity: 'std', max: 2, icon: 'heart', desc: '+1 max heart and heal 1.' },
  { id: 'lead', name: 'Shift Lead', rarity: 'std', max: 3, icon: 'clock', desc: 'Overdrive lasts +1s.' },
  { id: 'friday', name: 'Ship it Friday', rarity: 'rare', max: 1, icon: 'speed', desc: '+35% attack speed, −1 max heart.' },
  { id: 'standup', name: 'Standup', rarity: 'rare', max: 2, icon: 'ring', desc: 'Team emits a knockback ring every 7s (5s at Lv2).' },
  { id: 'referral', name: 'Referral Bonus', rarity: 'rare', max: 1, icon: 'hire', desc: '+1 hire now and +1 hire cap; another every 2 level-ups.' },
  { id: 'overtime', name: 'Overtime', rarity: 'rare', max: 1, icon: 'bolt', desc: 'After a hit: +50% attack speed for 5s (10s cooldown).' },
  { id: 'parachute', name: 'Golden Parachute', rarity: 'rare', max: 1, icon: 'heart', desc: 'Once per shift, survive a lethal hit at 1 heart.' },
  { id: 'fullstack', name: 'Full Stack', rarity: 'rare', max: 2, icon: 'proj', desc: 'Team projectiles pierce +1 enemy.' },
  { id: 'pivot', name: 'Pivot', rarity: 'rare', max: 1, icon: 'dice', desc: '+2 rerolls now. Rerolls offer 4 cards.' },
];
export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

/* ---------- company upgrades (meta) ---------- */
export const UPGRADES = [
  { id: 'recruiting', name: 'Recruiting', max: 3, costs: [80, 180, 360], desc: '+1 starting hire per level.' },
  { id: 'standing', name: 'Standing Desks', max: 2, costs: [120, 300], desc: '+1 max heart per level.' },
  { id: 'bigger', name: 'Bigger Desk', max: 2, costs: [150, 350], desc: '+1 max hires per level (8 to 10).' },
  { id: 'espresso', name: 'Espresso Machine', max: 3, costs: [90, 200, 420], desc: 'Overdrive lasts +0.4s per level.' },
  { id: 'learner', name: 'Fast Learner', max: 3, costs: [70, 160, 320], desc: '+10% XP per level.' },
  { id: 'negotiation', name: 'Negotiation', max: 3, costs: [100, 220, 460], desc: '+15% credits per level.' },
  { id: 'seed', name: 'Seed Round', max: 3, costs: [60, 140, 300], desc: 'Momentum starts +20% charged per level.' },
  { id: 'second', name: 'Second Chance', max: 3, costs: [80, 200, 420], desc: '+1 card reroll per level.' },
  { id: 'open', name: 'Open Application', max: 2, costs: [200, 450], desc: 'Start each shift with a free level-1 card per level.' },
];
export const UPGRADE_BY_ID = Object.fromEntries(UPGRADES.map((u) => [u.id, u]));

/* ---------- founders ---------- */
export const FOUNDERS = [
  { id: 'founder', name: 'The Founder', title: 'Pitch ready', model: 'founder-arjun', unlockStars: 0, desc: 'Momentum starts 25% charged.', traits: { startMomentum: 25 } },
  { id: 'cto', name: 'The CTO', title: 'Ships fast', model: 'founder-cto', unlockStars: 4, desc: '+20% attack speed, −1 max heart.', traits: { atkSpeed: 0.2, maxHp: -1 } },
  { id: 'intern', name: 'The Intern', title: 'Cheap labor', model: 'founder-intern', unlockStars: 8, desc: 'Start with 4 hires, team damage −15%.', traits: { startHires: 4, dmg: -0.15 } },
  { id: 'closer', name: 'The Closer', title: 'Raises money', model: 'founder-closer', unlockStars: 12, desc: '+25% credits, +25% pickup radius.', traits: { credits: 0.25, pickup: 0.25 } },
];
export const FOUNDER_BY_ID = Object.fromEntries(FOUNDERS.map((f) => [f.id, f]));

/* ---------- daily crisis ---------- */
export const DAILY_MODIFIERS = [
  { id: 'bugRush', name: 'Bug rush', desc: 'More Bugs, spawning faster.' },
  { id: 'inboxZero', name: 'Inbox zero', desc: 'Emails join every wave.' },
  { id: 'shortLegs', name: 'Short legs', desc: '−10% move speed.' },
  { id: 'caffeinated', name: 'Caffeinated', desc: '+40% Momentum charge.' },
  { id: 'glassCannon', name: 'Glass cannon', desc: '+25% team damage, −1 max heart.' },
];
export const DAILY_MOD_BY_ID = Object.fromEntries(DAILY_MODIFIERS.map((m) => [m.id, m]));

/* ---------- contracts ---------- */
export const CONTRACTS = [
  { id: 'clear', kind: 'clear', counter: 'clears', target: 1, reward: 40, text: 'Clear a shift' },
  { id: 'bugs', kind: 'bugs', counter: 'bugKills', target: 40, reward: 45, text: 'Defeat {n} Bugs' },
  { id: 'overdrives', kind: 'overdrives', counter: 'overdrives', target: 4, reward: 50, text: 'Trigger {n} Overdrives' },
  { id: 'cards', kind: 'cards', counter: 'cardsPicked', target: 8, reward: 45, text: 'Pick {n} cards' },
  { id: 'hires', kind: 'hires', counter: 'hires', target: 4, reward: 50, text: 'Hire {n} employees' },
  { id: 'bosses', kind: 'bosses', counter: 'bosses', target: 1, reward: 55, text: 'Defeat {n} bosses' },
  { id: 'credits', kind: 'credits', counter: 'creditsEarned', target: 150, reward: 60, text: 'Earn {n} credits' },
  { id: 'flawless', kind: 'flawless', counter: 'flawless', target: 1, reward: 65, text: 'Clear a shift without losing a heart' },
  { id: 'level', kind: 'level', counter: 'levelUps', target: 8, reward: 50, text: 'Level up {n} times' },
];
export const CONTRACT_BY_ID = Object.fromEntries(CONTRACTS.map((c) => [c.id, c]));

/* ---------- achievements ---------- */
export const ACHIEVEMENTS = [
  { id: 'first_clear', name: 'First Ship', desc: 'Clear any office.' },
  { id: 'all_standard', name: 'Full Portfolio', desc: 'Clear all six offices.' },
  { id: 'all_overtime', name: 'Always On', desc: 'Clear Overtime III in every office.' },
  { id: 'founders', name: 'Founding Team', desc: 'Unlock all four founders.' },
  { id: 'stars18', name: 'Eighteen Stars', desc: 'Earn 18 stars across the roadmap.' },
  { id: 'kills1000', name: 'Bug Squasher', desc: 'Defeat 1000 enemies.' },
  { id: 'overdrive10', name: 'Overdrive', desc: 'Trigger 10 Overdrives in one shift.' },
  { id: 'team8', name: 'Full Desk', desc: 'Grow the team to 8 hires.' },
  { id: 'flawless_board', name: 'Clean Board', desc: 'Clear the Boardroom without losing a heart.' },
  { id: 'streak3', name: 'Crisis Regular', desc: 'Play the Daily Crisis on 3 days in a row.' },
];

/* ---------- offices (6 stages) ---------- */
export const OFFICES = [
  {
    id: 'garage', name: 'Garage', tagline: 'Ship it from the living room', par: 140, baseCredits: 60,
    floor: 'concrete_floor', wall: 'concrete_block_wall', hdri: 'office_night', theme: 'garage',
    obstacles: [{ x: -3.2, z: -4.4, r: 1.1 }, { x: 3.3, z: 4.5, r: 1.1 }, { x: 3.3, z: -4.8, r: 1.1 }],
    props: [
      { id: 'cardboard_box_01', x: -3.2, z: -4.4, s: 1.1, yaw: 0.4 }, { id: 'cardboard_box_01', x: -3.9, z: -5.2, s: 0.8, yaw: 1.1 },
      { id: 'steel_frame_shelves_01', x: 3.5, z: -5.0, s: 1.0, yaw: 3.14 }, { id: 'cardboard_box_01', x: 3.2, z: 4.6, s: 1.0, yaw: 2.2 },
      { id: 'Television_01', x: 0, z: -6.6, s: 1.4, yaw: 0 }, { id: 'metal_office_desk', x: -3.4, z: 5.4, s: 1.0, yaw: 0.2 },
      { id: 'classic_laptop', x: -3.4, z: 5.4, s: 1.0, y: 0.74, yaw: 0.2 }, { id: 'modern_arm_chair_01', x: -2.6, z: 5.0, s: 1.0, yaw: 0.5 },
      { id: 'desk_lamp_arm_01', x: -3.9, z: 5.5, s: 1.0, y: 0.74, yaw: 0.8 }, { id: 'potted_plant_04', x: 4.1, z: -1.6, s: 1.0, yaw: 1.7 },
    ],
    lights: [{ x: -3.4, y: 1.55, z: 5.4, c: 0xffb069, i: 5 }, { x: 3.2, y: 2.2, z: 4.4, c: 0xff9a55, i: 3 }],
    spawn: { types: [['bug', 1]], interval: 0.9, cap: 24 }, wave2: { types: [['bug', 0.7], ['scope', 0.3]], interval: 0.88, cap: 28 }, wave3: { types: [['bug', 0.62], ['scope', 0.38]], interval: 0.8, cap: 32 },
    hazard: null, boss: 'manager',
  },
  {
    id: 'openoffice', name: 'Open Office', tagline: 'No walls, no quiet', par: 150, baseCredits: 70,
    floor: 'dirty_carpet', wall: 'plastered_wall', hdri: 'office_night', theme: 'openoffice',
    obstacles: [{ x: -3.0, z: -3.0, r: 1.05 }, { x: 3.0, z: -3.0, r: 1.05 }, { x: -3.0, z: 3.4, r: 1.05 }, { x: 3.0, z: 3.4, r: 1.05 }],
    props: [
      { id: 'metal_office_desk', x: -3.0, z: -3.0, s: 0.95, yaw: 0 }, { id: 'classic_laptop', x: -3.0, z: -3.0, s: 1.0, y: 0.74, yaw: 0 },
      { id: 'modern_arm_chair_01', x: -2.2, z: -2.7, s: 1.0, yaw: 2.4 }, { id: 'desk_lamp_arm_01', x: -3.5, z: -2.8, s: 1.0, y: 0.74, yaw: 1.2 },
      { id: 'metal_office_desk', x: 3.0, z: -3.0, s: 0.95, yaw: 3.14 }, { id: 'classic_laptop', x: 3.0, z: -3.0, s: 1.0, y: 0.74, yaw: 3.14 },
      { id: 'modern_arm_chair_01', x: 2.2, z: -2.7, s: 1.0, yaw: -0.8 }, { id: 'desk_lamp_arm_01', x: 3.5, z: -2.8, s: 1.0, y: 0.74, yaw: 2.0 },
      { id: 'metal_office_desk', x: -3.0, z: 3.4, s: 0.95, yaw: 0.1 }, { id: 'classic_laptop', x: -3.0, z: 3.4, s: 1.0, y: 0.74, yaw: 0.1 },
      { id: 'modern_arm_chair_01', x: -2.2, z: 3.1, s: 1.0, yaw: 2.6 }, { id: 'desk_lamp_arm_01', x: -3.5, z: 3.6, s: 1.0, y: 0.74, yaw: 1.0 },
      { id: 'metal_office_desk', x: 3.0, z: 3.4, s: 0.95, yaw: 3.0 }, { id: 'classic_laptop', x: 3.0, z: 3.4, s: 1.0, y: 0.74, yaw: 3.0 },
      { id: 'modern_arm_chair_01', x: 2.2, z: 3.1, s: 1.0, yaw: -2.2 }, { id: 'potted_plant_01', x: -4.1, z: 0.2, s: 0.9, yaw: 0.6 },
      { id: 'potted_plant_04', x: 4.1, z: 0.2, s: 1.0, yaw: 2.4 }, { id: 'potted_plant_04', x: 0.2, z: -6.3, s: 1.1, yaw: 0.2 },
      { id: 'CoffeeCart_01', x: -0.6, z: 6.2, s: 1.0, yaw: 0.1 }, { id: 'wall_clock', x: 0, z: -6.9, s: 1.4, y: 2.6, yaw: 0 },
    ],
    lights: [{ x: -3.0, y: 1.55, z: -2.8, c: 0xffb069, i: 5 }, { x: 3.5, y: 1.55, z: -2.8, c: 0xffb069, i: 5 }, { x: -3.5, y: 1.55, z: 3.6, c: 0xffb069, i: 5 }, { x: 3.5, y: 1.55, z: 3.6, c: 0xffb069, i: 5 }, { x: -0.6, y: 1.6, z: 6.2, c: 0xffa055, i: 4 }],
    spawn: { types: [['bug', 1]], interval: 0.85, cap: 24 }, wave2: { types: [['bug', 0.6], ['email', 0.25], ['meeting', 0.15]], interval: 0.8, cap: 38 }, wave3: { types: [['bug', 0.45], ['email', 0.22], ['meeting', 0.15], ['ping', 0.18]], interval: 0.68, cap: 54 },
    hazard: null, boss: 'auditor',
  },
  {
    id: 'server', name: 'Server Room', tagline: 'It is always warm in here', par: 155, baseCredits: 80,
    floor: 'rubber_tiles', wall: 'painted_concrete', hdri: 'office_night', theme: 'server',
    obstacles: [{ x: -3.3, z: -4.4, r: 1.0 }, { x: -3.3, z: -0.6, r: 1.0 }, { x: 3.3, z: 1.4, r: 1.0 }, { x: 3.3, z: 5.0, r: 1.0 }],
    props: [
      { id: 'worn_metal_rack', x: -3.3, z: -4.4, s: 1.1, yaw: 0 }, { id: 'worn_metal_rack', x: -3.3, z: -0.6, s: 1.1, yaw: 0 },
      { id: 'worn_metal_rack', x: 3.3, z: 1.4, s: 1.1, yaw: 3.14 }, { id: 'worn_metal_rack', x: 3.3, z: 5.0, s: 1.1, yaw: 3.14 },
      { id: 'worn_metal_rack', x: -3.3, z: -2.5, s: 1.0, yaw: 0 }, { id: 'worn_metal_rack', x: 3.3, z: 3.2, s: 1.0, yaw: 3.14 },
      { id: 'steel_frame_shelves_01', x: 0.3, z: -6.4, s: 1.0, yaw: 0 }, { id: 'WetFloorSign_01', x: -0.6, z: 1.4, s: 1.1, yaw: 0.5 },
      { id: 'security_camera_01', x: 4.0, z: -6.5, s: 1.2, y: 2.7, yaw: 2.4 },
    ],
    lights: [{ x: -2.2, y: 2.4, z: 0.4, c: 0x5f8cff, i: 5 }, { x: 2.2, y: 2.4, z: 3.4, c: 0x5f8cff, i: 5 }, { x: 0, y: 2.2, z: -4.5, c: 0xff9a3d, i: 3.5 }],
    vents: [{ x: 0, z: -4.6 }, { x: 0, z: 0 }, { x: 0, z: 4.6 }],
    hazard: { type: 'vent', every: 7.0, telegraph: 0.95, dur: 0.7, radius: 1.55 },
    spawn: { types: [['bug', 1]], interval: 0.9, cap: 22 }, wave2: { types: [['bug', 0.6], ['firewall', 0.15], ['meeting', 0.1], ['email', 0.15]], interval: 0.95, cap: 26 }, wave3: { types: [['bug', 0.5], ['firewall', 0.14], ['meeting', 0.16], ['email', 0.2]], interval: 0.9, cap: 34 },
    boss: 'monolith',
  },
  {
    id: 'cloud', name: 'Cloud Floor', tagline: 'Everything is someone else\'s server', par: 160, baseCredits: 90,
    floor: 'metal_plate', wall: 'white_plaster_02', hdri: 'evening_street', theme: 'cloud',
    obstacles: [{ x: -3.1, z: -2.8, r: 1.0 }, { x: 3.1, z: -2.8, r: 1.0 }, { x: -3.1, z: 3.0, r: 1.0 }, { x: 3.1, z: 3.0, r: 1.0 }],
    props: [
      { id: 'worn_metal_rack', x: -3.1, z: -2.8, s: 1.0, yaw: 0.5 }, { id: 'worn_metal_rack', x: 3.1, z: -2.8, s: 1.0, yaw: -0.5 },
      { id: 'worn_metal_rack', x: -3.1, z: 3.0, s: 1.0, yaw: 0.2 }, { id: 'worn_metal_rack', x: 3.1, z: 3.0, s: 1.0, yaw: -0.2 },
      { id: 'potted_plant_04', x: 4.0, z: 0.0, s: 1.0, yaw: 1.0 }, { id: 'security_camera_01', x: -4.0, z: -6.4, s: 1.2, y: 2.7, yaw: -2.4 },
    ],
    lights: [{ x: 0, y: 2.4, z: -5.5, c: 0x7fb6ff, i: 6 }, { x: 0, y: 2.4, z: 5.5, c: 0x7fb6ff, i: 6 }, { x: 0, y: 2.0, z: 0, c: 0xffa25a, i: 2.5 }],
    hazard: { type: 'outage', every: 4.4, telegraph: 0.95, radius: 1.9, count: 2 },
    spawn: { types: [['bug', 0.65], ['ping', 0.35]], interval: 0.9, cap: 24 }, wave2: { types: [['bug', 0.45], ['ping', 0.2], ['email', 0.2], ['scope', 0.15]], interval: 0.8, cap: 38 }, wave3: { types: [['bug', 0.4], ['ping', 0.22], ['email', 0.2], ['scope', 0.18]], interval: 0.68, cap: 54 },
    boss: 'outage',
  },
  {
    id: 'ailab', name: 'AI Lab', tagline: 'It is learning all the time', par: 165, baseCredits: 100,
    floor: 'terrazzo_tiles', wall: 'white_plaster_02', hdri: 'office_night', theme: 'ailab',
    obstacles: [{ x: -2.9, z: -2.2, r: 0.95 }, { x: 2.9, z: -2.2, r: 0.95 }, { x: 0, z: 4.7, r: 1.1 }],
    props: [
      { id: 'metal_office_desk', x: -2.9, z: -2.2, s: 0.95, yaw: 0.4 }, { id: 'classic_laptop', x: -2.9, z: -2.2, s: 1.0, y: 0.74, yaw: 0.4 },
      { id: 'metal_office_desk', x: 2.9, z: -2.2, s: 0.95, yaw: -0.4 }, { id: 'classic_laptop', x: 2.9, z: -2.2, s: 1.0, y: 0.74, yaw: -0.4 },
      { id: 'modern_wooden_cabinet', x: 0, z: 4.8, s: 1.1, yaw: 0 }, { id: 'potted_plant_04', x: -4.0, z: 2.4, s: 1.0, yaw: 0.4 },
      { id: 'potted_plant_04', x: 4.0, z: 2.4, s: 1.0, yaw: 2.0 },
      { id: 'Television_01', x: 0, z: -6.6, s: 1.5, yaw: 0 },
    ],
    lights: [{ x: 0, y: 2.6, z: 0, c: 0xdfe8ff, i: 8 }, { x: -3.4, y: 1.8, z: -2.2, c: 0xff8a5a, i: 3 }, { x: 3.4, y: 1.8, z: -2.2, c: 0x66c2ff, i: 3 }],
    hazard: { type: 'drift', every: 5.6, telegraph: 0.9, radius: 1.45, count: 3, gap: 1.9 },
    spawn: { types: [['hallucination', 0.2], ['bug', 0.8]], interval: 0.9, cap: 22 }, wave2: { types: [['hallucination', 0.22], ['firewall', 0.16], ['meeting', 0.16], ['ping', 0.14], ['bug', 0.32]], interval: 0.9, cap: 30 }, wave3: { types: [['hallucination', 0.24], ['firewall', 0.16], ['meeting', 0.18], ['ping', 0.16], ['bug', 0.26]], interval: 0.85, cap: 40 },
    boss: 'model',
  },
  {
    id: 'boardroom', name: 'Boardroom', tagline: 'The final vote', par: 170, baseCredits: 110,
    floor: 'herringbone_parquet', wall: 'painted_concrete', hdri: 'evening_street', theme: 'boardroom',
    obstacles: [{ x: 0, z: -1.5, r: 1.0 }, { x: 0, z: 0, r: 1.1 }, { x: 0, z: 1.5, r: 1.0 }],
    props: [
      { id: 'modern_wooden_cabinet', x: 0, z: -1.5, s: 1.25, yaw: 1.5708 }, { id: 'modern_wooden_cabinet', x: 0, z: 0, s: 1.25, yaw: 1.5708 }, { id: 'modern_wooden_cabinet', x: 0, z: 1.5, s: 1.25, yaw: 1.5708 },
      { id: 'modern_arm_chair_01', x: -1.5, z: -1.4, s: 1.0, yaw: 1.5708 }, { id: 'modern_arm_chair_01', x: -1.5, z: 0.1, s: 1.0, yaw: 1.5708 }, { id: 'modern_arm_chair_01', x: 1.5, z: -1.4, s: 1.0, yaw: -1.5708 }, { id: 'modern_arm_chair_01', x: 1.5, z: 0.1, s: 1.0, yaw: -1.5708 },
      { id: 'potted_plant_01', x: -4.0, z: -5.4, s: 1.0, yaw: 0 }, { id: 'potted_plant_01', x: 4.0, z: -5.4, s: 1.0, yaw: 1.2 },
      { id: 'modern_wooden_cabinet', x: 0, z: 6.5, s: 1.2, yaw: 0 }, { id: 'Television_01', x: 0, z: -6.8, s: 1.6, yaw: 0 }, { id: 'wall_clock', x: 0, z: -6.9, s: 1.5, y: 2.8, yaw: 0 },
    ],
    lights: [{ x: 0, y: 2.6, z: -1.2, c: 0xffc27a, i: 3.6 }, { x: -3.6, y: 2.0, z: 4.6, c: 0xff9a55, i: 3.2 }, { x: 3.6, y: 2.0, z: 4.6, c: 0xff9a55, i: 3.2 }],
    hazard: { type: 'takeover', every: 6.4, telegraph: 1.15, dur: 0.5, band: 4.2 },
    spawn: { types: [['bug', 0.5], ['email', 0.3], ['ping', 0.2]], interval: 0.85, cap: 26 }, wave2: { types: [['suit', 0.14], ['email', 0.25], ['meeting', 0.2], ['hallucination', 0.2], ['ping', 0.21]], interval: 0.78, cap: 40 }, wave3: { types: [['suit', 0.15], ['email', 0.22], ['meeting', 0.22], ['hallucination', 0.21], ['ping', 0.2]], interval: 0.68, cap: 56 },
    boss: 'board',
  },
];
// Obstacles that sit closer to a side wall than a founder can walk through are solid all
// the way to that wall (no wedge-shaped pockets a player can get stuck in).
for (const o of OFFICES) for (const ob of o.obstacles) {
  const gap = ARENA.hw - (Math.abs(ob.x) + ob.r);
  if (gap < 1.15) ob.attachX = ob.x < 0 ? -1 : 1;
  const gapZ = ARENA.hh - (Math.abs(ob.z) + ob.r);
  if (gapZ < 1.15) ob.attachZ = ob.z < 0 ? -1 : 1;
}
export const OFFICE_BY_ID = Object.fromEntries(OFFICES.map((o) => [o.id, o]));
export const OFFICE_IDS = OFFICES.map((o) => o.id);

/* ---------- bosses ----------
 * Patterns are data: each pattern kind is executed by arena.js.
 * kinds: charge | circles | summon | fan | spiral | lightning | lanes | ring | vent
 */
export const BOSSES = {
  manager: {
    name: 'The Middle Manager', model: 'boss-manager', scale: 1.5, hp: 1500, speed: 1.5, radius: 0.9, intro: 'Let us take this offline.',
    cycle1: 2.7, cycle2: 2.1, phase2: 0.5,
    patterns1: [
      { k: 'charge', n: 2, delay: 0.85, width: 1.9, dist: 9, speed: 12 },
      { k: 'circles', n: 3, r: 1.7, delay: 1.0, spread: 1.7 },
      { k: 'summon', enemy: 'bug', n: 4 },
    ],
    patterns2: [
      { k: 'charge', n: 3, delay: 0.75, width: 2.0, dist: 10, speed: 13 },
      { k: 'circles', n: 4, r: 1.8, delay: 0.95, spread: 1.9 },
      { k: 'summon', enemy: 'email', n: 2 },
      { k: 'fan', n: 5, speed: 4.6, spread: 0.9, delay: 0.6 },
    ],
  },
  auditor: {
    name: 'The Auditor', model: 'boss-auditor', scale: 1.45, hp: 1900, speed: 1.4, radius: 0.85, intro: 'Show me the receipts.',
    cycle1: 2.7, cycle2: 2.1, phase2: 0.5,
    patterns1: [
      { k: 'fan', n: 5, speed: 4.8, spread: 0.85, delay: 0.55 },
      { k: 'circles', n: 3, r: 1.7, delay: 1.0, spread: 1.8 },
      { k: 'summon', enemy: 'email', n: 2 },
      { k: 'lanes', n: 1, width: 2.2, delay: 1.05, dur: 0.45 },
    ],
    patterns2: [
      { k: 'fan', n: 7, speed: 5.2, spread: 1.0, delay: 0.5 },
      { k: 'circles', n: 4, r: 1.8, delay: 0.95, spread: 2.0 },
      { k: 'summon', enemy: 'email', n: 3 },
      { k: 'spiral', n: 18, every: 0.1, speed: 4.6, arms: 2, spin: 0.42 },
    ],
  },
  monolith: {
    name: 'The Monolith', model: 'boss-monolith', scale: 1.35, hp: 2400, speed: 1.2, radius: 1.0, intro: 'All services are down.',
    cycle1: 2.9, cycle2: 2.2, phase2: 0.5,
    patterns1: [
      { k: 'lanes', n: 2, width: 2.0, delay: 1.1, dur: 0.5, cross: true },
      { k: 'vent', n: 2, r: 1.6, delay: 0.95, dur: 0.7 },
      { k: 'summon', enemy: 'firewall', n: 2 },
      { k: 'circles', n: 3, r: 1.7, delay: 1.0, spread: 1.9 },
    ],
    patterns2: [
      { k: 'lanes', n: 3, width: 2.1, delay: 1.0, dur: 0.5, cross: true },
      { k: 'vent', n: 3, r: 1.7, delay: 0.9, dur: 0.7 },
      { k: 'summon', enemy: 'firewall', n: 2 },
      { k: 'fan', n: 5, speed: 4.8, spread: 1.1, delay: 0.5 },
    ],
  },
  outage: {
    name: 'The Outage', model: 'boss-outage', scale: 1.5, hp: 2700, speed: 1.5, radius: 1.0, intro: 'Status: degraded. For everyone.',
    cycle1: 2.8, cycle2: 2.1, phase2: 0.5,
    patterns1: [
      { k: 'lightning', n: 5, r: 1.75, delay: 0.95, spread: 2.6 },
      { k: 'ring', speed: 5.2, delay: 0.8, maxR: 15 },
      { k: 'summon', enemy: 'ping', n: 4 },
      { k: 'charge', n: 1, delay: 0.8, width: 2.0, dist: 9, speed: 12 },
    ],
    patterns2: [
      { k: 'lightning', n: 7, r: 1.85, delay: 0.85, spread: 2.8 },
      { k: 'ring', speed: 5.8, delay: 0.75, maxR: 16, double: true },
      { k: 'summon', enemy: 'ping', n: 5 },
      { k: 'fan', n: 7, speed: 5.0, spread: 1.0, delay: 0.5 },
    ],
  },
  model: {
    name: 'The Model', model: 'boss-model', scale: 1.45, hp: 3000, speed: 1.6, radius: 0.9, intro: 'I have seen your roadmap.',
    cycle1: 2.8, cycle2: 2.1, phase2: 0.5,
    patterns1: [
      { k: 'spiral', n: 20, every: 0.1, speed: 4.6, arms: 2, spin: 0.36 },
      { k: 'summon', enemy: 'hallucination', n: 3 },
      { k: 'circles', n: 4, r: 1.75, delay: 0.95, spread: 2.0 },
      { k: 'fan', n: 5, speed: 5.0, spread: 0.9, delay: 0.5 },
    ],
    patterns2: [
      { k: 'spiral', n: 28, every: 0.08, speed: 5.0, arms: 3, spin: 0.5 },
      { k: 'summon', enemy: 'hallucination', n: 3 },
      { k: 'lightning', n: 5, r: 1.7, delay: 0.9, spread: 2.4 },
      { k: 'fan', n: 7, speed: 5.2, spread: 1.0, delay: 0.45 },
    ],
  },
  board: {
    name: 'The Board', model: 'boss-board', scale: 1.55, hp: 3600, speed: 1.6, radius: 1.0, intro: 'The vote is unanimous.',
    cycle1: 2.8, cycle2: 2.0, phase2: 0.5,
    patterns1: [
      { k: 'lanes', n: 2, width: 2.1, delay: 1.05, dur: 0.5, cross: false },
      { k: 'lightning', n: 5, r: 1.8, delay: 0.9, spread: 2.6 },
      { k: 'summon', enemy: 'suit', n: 1 },
      { k: 'circles', n: 4, r: 1.8, delay: 0.95, spread: 2.0 },
    ],
    patterns2: [
      { k: 'lanes', n: 3, width: 2.1, delay: 1.0, dur: 0.5, cross: true },
      { k: 'lightning', n: 7, r: 1.85, delay: 0.85, spread: 2.8 },
      { k: 'charge', n: 2, delay: 0.8, width: 2.1, dist: 10, speed: 13 },
      { k: 'summon', enemy: 'suit', n: 2 },
      { k: 'ring', speed: 5.4, delay: 0.75, maxR: 15 },
    ],
  },
};
export const BOSS_BY_ID = Object.fromEntries(Object.entries(BOSSES).map(([k, b]) => [k, { id: k, ...b }]));

/* =====================================================================
   Rules (same module as the content above so the OpenGame validator sees one
   dependency-free logic module; content.js re-exports this file).
   ===================================================================== */

/**
 * Headcount v7 "Office Siege" — pure rules.
 * No DOM, no Three.js, no wall-clock reads inside the functions below (dates are arguments).
 * Everything the sim, UI and tests agree on lives here.
 */


export const DAILY_CREDIT_FACTOR = 80;
export const FOUNDER_UNLOCK_STARS = { founder: 0, cto: 4, intern: 8, closer: 12 };

/* ---------- small helpers ---------- */
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
export function hashStr(s) {
  let h = 2166136261 >>> 0;
  const str = String(s);
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function mulberry32(seed) {
  let a = (Number(seed) >>> 0) || 1;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
  }
  return a;
}
const pickWeighted = (list, rng) => {
  let total = 0; for (const it of list) total += it.w;
  let r = rng() * total;
  for (const it of list) { r -= it.w; if (r <= 0) return it.v; }
  return list[list.length - 1].v;
};

/* =====================================================================
   Dates and the Daily Crisis
   ===================================================================== */
export function dateKey(d = new Date()) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
export function parseDateKey(key) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ''));
  if (!m) return null;
  const y = +m[1], mo = +m[2], d = +m[3];
  const t = Date.UTC(y, mo - 1, d);
  const chk = new Date(t);
  if (chk.getUTCFullYear() !== y || chk.getUTCMonth() !== mo - 1 || chk.getUTCDate() !== d) return null;
  return { y, m: mo, d, days: Math.floor(t / 86400000) };
}
export function prevDateKey(key) {
  const p = parseDateKey(key); if (!p) return '';
  const dt = new Date((p.days - 1) * 86400000);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}
export function dailySeed(key) { return hashStr('crisis-' + key); }
export function dailyFor(key, _saveIgnored) {
  const p = parseDateKey(key) || parseDateKey(dateKey(new Date()));
  const k = `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
  const seed = dailySeed(k);
  const rng = mulberry32(seed);
  const officeIdx = ((p.days % OFFICE_IDS.length) + OFFICE_IDS.length) % OFFICE_IDS.length;
  const mods = shuffle(DAILY_MODIFIERS.map((m) => m.id), rng).slice(0, 2);
  return { date: k, seed, officeId: OFFICE_IDS[officeIdx], officeIndex: officeIdx, mods, par: OFFICE_BY_ID[OFFICE_IDS[officeIdx]].par };
}
export function dailyCredits(score) {
  return Math.round(DAILY_CREDIT_FACTOR * clamp(0.5 + num(score) / 3000, 0.5, 1.6));
}
export function dailyScore({ cleared, flawless, kills, level, seconds }) {
  return Math.round(num(kills) * 2 + Math.max(1, num(level, 1)) * 25 + num(seconds) + (flawless ? 100 : 0) + (cleared ? 250 : 0));
}

/* =====================================================================
   Save v7
   ===================================================================== */
export function defaultSettings() {
  return { sound: true, music: true, fx: true, haptics: true, reduceMotion: false };
}
export function defaultOffices() {
  const o = {};
  for (const id of OFFICE_IDS) o[id] = { stars: 0, bestTime: 0, cleared: false, flawless: false, overtime: 0, crown: false, clears: 0, bestScore: 0 };
  return o;
}
export function defaultUpgrades() {
  const u = {};
  for (const up of UPGRADES) u[up.id] = 0;
  return u;
}
export function defaultTotals() {
  return { kills: 0, shifts: 0, creditsEarned: 0, overdrives: 0, cardsPicked: 0, hires: 0, bossKills: 0, bugKills: 0, flawless: 0, levelUps: 0, playSeconds: 0, dailyDays: 0, maxOverdrives: 0, maxTeam: 0 };
}
export function defaultSave() {
  return {
    v: SAVE_VERSION, credits: 0, best: 0, settings: defaultSettings(), founder: 'founder',
    offices: defaultOffices(), founders: ['founder'], upgrades: defaultUpgrades(),
    daily: { date: '', best: 0, lastDate: '', streak: 0, paidDate: '', plays: 0 },
    achievements: [], contracts: { active: [], cycle: 0 },
    totals: defaultTotals(), records: { enemies: {} },
  };
}
const bool = (v, d) => (typeof v === 'boolean' ? v : d);
const nonnegInt = (v) => Math.max(0, Math.floor(num(v, 0)));

/** Normalize any stored payload (object, JSON string, v5 save, garbage) into a v7 save. */
export function normalizeSave(raw) {
  let src = raw;
  if (typeof src === 'string') { try { src = JSON.parse(src); } catch { src = null; } }
  const base = defaultSave();
  if (!src || typeof src !== 'object' || Array.isArray(src)) return base;

  // credits/settings/best survive every version, including the v5 corridor game.
  base.credits = nonnegInt(src.credits);
  base.best = nonnegInt(src.best);
  const st = src.settings && typeof src.settings === 'object' ? src.settings : {};
  for (const k of Object.keys(base.settings)) base.settings[k] = bool(st[k], base.settings[k]);

  if (src.v !== SAVE_VERSION) return base; // v5 (corridor) keeps only credits, settings, best — no hidden conversion

  // v7: deep, defensive merge.
  base.founder = FOUNDER_BY_ID[src.founder] ? src.founder : 'founder';
  base.founders = Array.from(new Set(['founder', ...(Array.isArray(src.founders) ? src.founders : [])])).filter((id) => FOUNDER_BY_ID[id]);
  for (const id of OFFICE_IDS) {
    const o = src.offices && typeof src.offices === 'object' ? src.offices[id] : null;
    if (!o || typeof o !== 'object') continue;
    const t = base.offices[id];
    t.stars = clamp(nonnegInt(o.stars), 0, 3);
    t.bestTime = Math.max(0, num(o.bestTime));
    t.cleared = bool(o.cleared, false) || t.stars > 0;
    t.flawless = bool(o.flawless, false);
    t.overtime = clamp(nonnegInt(o.overtime), 0, 3);
    t.crown = bool(o.crown, false) || t.overtime >= 3;
    t.clears = nonnegInt(o.clears);
    t.bestScore = nonnegInt(o.bestScore);
  }
  for (const up of UPGRADES) base.upgrades[up.id] = clamp(nonnegInt(src.upgrades && src.upgrades[up.id]), 0, up.max);
  const d = src.daily && typeof src.daily === 'object' ? src.daily : {};
  base.daily = { date: typeof d.date === 'string' ? d.date : '', best: nonnegInt(d.best), lastDate: typeof d.lastDate === 'string' ? d.lastDate : '', streak: nonnegInt(d.streak), paidDate: typeof d.paidDate === 'string' ? d.paidDate : '', plays: nonnegInt(d.plays) };
  base.achievements = Array.from(new Set((Array.isArray(src.achievements) ? src.achievements : []).filter((id) => ACHIEVEMENTS.some((a) => a.id === id))));
  const tot = src.totals && typeof src.totals === 'object' ? src.totals : {};
  for (const k of Object.keys(base.totals)) base.totals[k] = nonnegInt(tot[k]);
  const c = src.contracts && typeof src.contracts === 'object' ? src.contracts : {};
  base.contracts.cycle = nonnegInt(c.cycle);
  const seenIds = new Set();
  base.contracts.active = (Array.isArray(c.active) ? c.active : []).filter((a) => a && CONTRACT_BY_ID[a.id] && !seenIds.has(a.id) && seenIds.add(a.id)).map((a) => {
    const def = CONTRACT_BY_ID[a.id];
    const target = Math.max(1, nonnegInt(a.target) || def.target);
    return { id: a.id, counter: def.counter, target, reward: Math.max(1, nonnegInt(a.reward) || def.reward), progress: clamp(nonnegInt(a.progress), 0, target), claimed: bool(a.claimed, false) };
  });
  const rec = src.records && typeof src.records === 'object' ? src.records : {};
  base.records = { enemies: {} };
  if (rec.enemies && typeof rec.enemies === 'object') for (const [k, v] of Object.entries(rec.enemies)) if (ENEMIES[k] || BOSSES[k]) base.records.enemies[k] = nonnegInt(v);
  // A v7 save that already holds more stars than a founder needs always owns that founder.
  for (const f of FOUNDERS) if (totalStars(base) >= f.unlockStars && !base.founders.includes(f.id)) base.founders.push(f.id);
  if (!base.founders.includes(base.founder)) base.founder = 'founder';
  return base;
}

export function totalStars(save) {
  return OFFICE_IDS.reduce((n, id) => n + clamp(nonnegInt(save?.offices?.[id]?.stars), 0, 3), 0);
}
export function foundersUnlockedByStars(stars) {
  return FOUNDERS.filter((f) => stars >= f.unlockStars).map((f) => f.id);
}
export function selectFounder(save, id) {
  if (!FOUNDER_BY_ID[id]) return false;
  if (!save.founders.includes(id)) return false;
  save.founder = id; return true;
}
export function officeUnlocked(save, officeId) {
  const idx = OFFICE_IDS.indexOf(officeId);
  if (idx <= 0) return idx === 0;
  return !!save.offices[OFFICE_IDS[idx - 1]].cleared;
}
export function nextOfficeId(save) {
  for (const id of OFFICE_IDS) if (!save.offices[id].cleared) return id;
  return OFFICE_IDS[OFFICE_IDS.length - 1];
}
export function upgradeCost(id, owned) {
  const def = UPGRADE_BY_ID[id];
  if (!def) return Infinity;
  if (owned >= def.max) return Infinity;
  return def.costs[owned];
}
export function buyUpgrade(save, id) {
  const def = UPGRADE_BY_ID[id]; if (!def) return { ok: false, reason: 'unknown' };
  const owned = nonnegInt(save.upgrades[id]);
  if (owned >= def.max) return { ok: false, reason: 'max' };
  const cost = def.costs[owned];
  if (save.credits < cost) return { ok: false, reason: 'credits', cost };
  save.credits -= cost; save.upgrades[id] = owned + 1;
  return { ok: true, cost, level: owned + 1 };
}

/* =====================================================================
   Run config, XP, cards, loadout stats
   ===================================================================== */
export function xpForLevel(level) { return 6 + 4 * (Math.max(1, Math.floor(level)) - 1); }

export function runConfig(save, officeId, overtime = 0, daily = null, seed = 1) {
  const office = OFFICE_BY_ID[officeId] ? officeId : OFFICE_IDS[0];
  const tier = daily ? 0 : clamp(Math.floor(num(overtime)), 0, 3);
  return {
    officeId: office, overtime: tier,
    founder: daily ? 'founder' : (save?.founder && FOUNDER_BY_ID[save.founder] ? save.founder : 'founder'),
    upgrades: daily ? {} : { ...(save?.upgrades || {}) },
    daily: daily ? { date: daily.date, mods: daily.mods.slice(), seed: daily.seed } : null,
    seed: (Number(seed) >>> 0) || 1,
  };
}

/** Can this card still be offered / picked? */
export function cardAvailable(cardId, cards, stats, opts = {}) {
  const def = CARD_BY_ID[cardId]; if (!def) return false;
  const lv = nonnegInt(cards?.[cardId]);
  if (lv >= def.max) return false;
  if (cardId === 'overtime' && opts.overtime) return false; // already owned
  if (cardId === 'referral' && opts.referral) return false;
  return true;
}

/** Weighted draft: 70% standard / 30% rare, never duplicates, only non-maxed cards. */
export function cardOffer(rng, cards, opts = {}) {
  const count = Math.max(1, Math.floor(num(opts.count, 3)));
  const pool = CARDS.filter((c) => {
    const lv = nonnegInt(cards?.[c.id]);
    if (lv >= c.max) return false;
    if (c.id === 'job' && opts.canHire === false) return false;
    return true;
  });
  const std = pool.filter((c) => c.rarity === 'std');
  const rare = pool.filter((c) => c.rarity === 'rare');
  const out = [];
  const remove = (id) => {
    let i = std.findIndex((c) => c.id === id); if (i >= 0) std.splice(i, 1);
    i = rare.findIndex((c) => c.id === id); if (i >= 0) rare.splice(i, 1);
  };
  const wantRare = () => rng() < (1 - TUNING.cardStdWeight) && rare.length > 0;
  while (out.length < count && (std.length || rare.length)) {
    const useRare = wantRare();
    const bucket = useRare ? rare : (std.length ? std : rare);
    const id = pickWeighted(bucket.map((c) => ({ v: c.id, w: c.rarity === 'rare' ? 1 : 1 })), rng);
    out.push(id); remove(id);
  }
  return out;
}

/**
 * Hires on the team right now and the hire cap. Depends on level because of Referral Bonus.
 * `cards` levels: job, referral.
 */
export function hiresFor(config, cards, level = 1) {
  const up = config?.upgrades || {};
  const founder = FOUNDER_BY_ID[config?.founder] || FOUNDER_BY_ID.founder;
  const cardsLv = cards || {};
  const referral = nonnegInt(cardsLv.referral);
  const base = TUNING.baseHires + nonnegInt(up.recruiting) + (founder.id === 'intern' ? 2 : 0);
  const referralNow = referral ? 1 + Math.floor((Math.max(1, level) - 1) / 2) : 0;
  const cap = Math.min(10, TUNING.hireCap + nonnegInt(up.bigger) + (referral ? 1 : 0));
  const hires = clamp(base + nonnegInt(cardsLv.job) + referralNow, 0, cap);
  return { hires, cap, base, referralNow };
}

/**
 * Build every derived number for a run from (config, card levels, level).
 * Both the sim and the HUD read this object so numbers can never disagree.
 */
export function buildStats(config, cards = {}, level = 1) {
  const up = config?.upgrades || {};
  const founder = FOUNDER_BY_ID[config?.founder] || FOUNDER_BY_ID.founder;
  const ft = founder.traits || {};
  const lv = (id) => Math.max(0, Math.floor(num(cards?.[id])));
  const mods = new Set((config?.daily?.mods || []).filter((m) => DAILY_MOD_BY_ID[m]));
  const office = OFFICE_BY_ID[config?.officeId] || OFFICES[0];
  const tier = clamp(Math.floor(num(config?.overtime)), 0, 3);

  const heartsRaw = TUNING.startHearts + nonnegInt(up.standing) + lv('nerves') + num(ft.maxHp)
    - (lv('friday') ? 1 : 0) - (mods.has('glassCannon') ? 1 : 0);
  const maxHp = Math.max(1, heartsRaw);
  const team = hiresFor(config, cards, level);
  const moveMul = (1 + 0.07 * lv('espresso')) * (mods.has('shortLegs') ? 0.9 : 1);
  const atkSpeed = TUNING.baseAtkSpeed * (1 + 0.12 * lv('devops') + 0.35 * lv('friday') + num(ft.atkSpeed));
  const dmgMul = 1 + 0.15 * lv('backend') + num(ft.dmg) + (mods.has('glassCannon') ? 0.25 : 0);
  const damage = TUNING.baseDamage * dmgMul * (1 + TUNING.levelDamage * (Math.max(1, Math.floor(num(level, 1))) - 1));
  const momentumMul = (1 + 0.2 * lv('pitch')) * (mods.has('caffeinated') ? 1.4 : 1);
  const startMomentum = clamp(20 * nonnegInt(up.seed) + num(ft.startMomentum), 0, 100);
  const rerolls = TUNING.rerollsBase + nonnegInt(up.second) + (lv('pivot') ? 2 : 0);
  const creditsMul = (1 + 0.15 * nonnegInt(up.negotiation) + num(ft.credits)) * TUNING.overtimeCreditMul[tier];
  const standupEvery = lv('standup') >= 2 ? 5 : 7;

  return {
    maxHp, hearts: maxHp,
    maxHires: team.cap, startHires: team.hires, referral: lv('referral'),
    moveSpeed: TUNING.playerSpeed * moveMul,
    playerRadius: TUNING.playerRadius,
    pickupRadius: TUNING.pickupRadius * (1 + 0.2 * lv('equity')) * (1 + num(ft.pickup)),
    teamRange: TUNING.teamRange, teamOrbit: TUNING.teamOrbit,
    damage, atkSpeed, critChance: 0.08 * lv('qa'), critMult: TUNING.critMult,
    projectiles: 1 + lv('frontend'), pierce: lv('fullstack'),
    shotSpeed: TUNING.shotSpeed, shotLife: TUNING.shotLife,
    slowFactor: 0.15 * lv('design'), slowDur: TUNING.slowDur,
    xpMul: (1 + 0.12 * lv('docs') + 0.1 * nonnegInt(up.learner)),
    momentumMul, startMomentum,
    overdriveDur: TUNING.overdriveDur + 0.4 * nonnegInt(up.espresso) + lv('lead'),
    standupLevel: lv('standup'), standupEvery, standupDmg: 28, standupRadius: 3.1,
    overtimeAtk: lv('overtime') > 0,
    parachute: lv('parachute') > 0,
    rerolls, rerollCount: lv('pivot') ? 4 : 3,
    creditsMul, mods: Array.from(mods),
    overtime: tier,
    enemyHpMul: TUNING.overtimeHpMul[tier] * (tier >= 2 ? 1.15 : 1),
    enemySpeedMul: TUNING.overtimeSpeedMul[tier],
    hazardFreqMul: TUNING.overtimeFreqMul[tier],
    bossHpMul: TUNING.overtimeHpMul[tier] * (tier >= 3 ? 1.3 : 1),
    bossFreqMul: tier >= 3 ? 1.25 : (tier >= 2 ? 1.1 : 1),
    bugRush: mods.has('bugRush'), inboxZero: mods.has('inboxZero'),
    waveTimes: TUNING.waveTimes.slice(), bossTime: TUNING.bossTime, par: office.par,
  };
}

/* =====================================================================
   Rewards, stars, shift recording
   ===================================================================== */
export function starsFor(cleared, flawless, seconds, par) {
  if (!cleared) return 0;
  return 1 + (flawless ? 1 : 0) + (seconds <= par ? 1 : 0);
}

/** Credit payout before it is written to the save (newStars/firstClear/dailyFirst are passed in). */
export function shiftPayout(r) {
  const office = OFFICE_BY_ID[r.officeId] || OFFICES[0];
  const tier = clamp(Math.floor(num(r.overtime)), 0, 3);
  const mul = Math.max(0, num(r.creditMul, 1)) * TUNING.overtimeCreditMul[tier];
  if (r.daily) {
    if (r.dailyPay === 0) return 0;
    return dailyCredits(r.score);
  }
  if (!r.cleared) return Math.round(num(r.kills) * TUNING.killCredit * mul);
  return Math.round((office.baseCredits + num(r.kills) * TUNING.killCredit + 25 * nonnegInt(r.newStars) + (r.firstClear ? TUNING.firstClearBonus : 0)) * mul);
}

export function starsForResult(save, r) {
  const o = save.offices[r.officeId];
  if (!o || r.daily) return { newStars: 0, firstClear: false };
  if (!r.cleared) return { newStars: 0, firstClear: false };
  const ot = clamp(Math.floor(num(r.overtime)), 0, 3);
  if (ot > 0) return { newStars: 0, firstClear: false };
  const flawless = !!r.flawless;
  const st = starsFor(true, flawless, num(r.seconds), OFFICE_BY_ID[r.officeId]?.par || 170);
  return { newStars: Math.max(0, st - o.stars), firstClear: !o.cleared, stars: st };
}

export function unlockFounders(save) {
  const total = totalStars(save);
  const added = [];
  for (const f of FOUNDERS) {
    if (total >= f.unlockStars && !save.founders.includes(f.id)) { save.founders.push(f.id); added.push(f.id); }
  }
  return added;
}

export const blankCounters = () => ({ clears: 0, bugKills: 0, overdrives: 0, cardsPicked: 0, hires: 0, bosses: 0, creditsEarned: 0, flawless: 0, levelUps: 0 });
export function resultCounters(r) {
  return {
    clears: r.cleared ? 1 : 0,
    bugKills: nonnegInt(r.bugKills),
    overdrives: nonnegInt(r.overdrives),
    cardsPicked: nonnegInt(r.cardsPicked),
    hires: nonnegInt(r.hiresGained),
    bosses: nonnegInt(r.bossKills),
    creditsEarned: nonnegInt(r.creditsEarned),
    flawless: r.cleared && r.flawless ? 1 : 0,
    levelUps: nonnegInt(r.levelUps),
  };
}

/**
 * Record a finished shift into the save (mutates `save`, pure w.r.t. inputs).
 * Result fields: officeId, overtime, daily, cleared, flawless, seconds, kills, level, levelUps,
 * overdrives, cardsPicked, hiresGained, bossKills, bugKills, score, creditMul, founder, mods, teamPeak.
 * Returns { credits, newStars, firstClear, unlockedFounders, achievements, contractsDone }.
 */
export function recordShift(save, r, dateStr) {
  const today = dateStr || dateKey(new Date());
  save.totals.shifts += 1;
  if (r.founder && FOUNDER_BY_ID[r.founder]) save.totals[`founder_${r.founder}`] = nonnegInt(save.totals[`founder_${r.founder}`]) + 0; // no-op keeps shape stable
  save.totals.kills += nonnegInt(r.kills);
  save.totals.bugKills += nonnegInt(r.bugKills);
  save.totals.overdrives += nonnegInt(r.overdrives);
  save.totals.cardsPicked += nonnegInt(r.cardsPicked);
  save.totals.hires += nonnegInt(r.hiresGained);
  save.totals.bossKills += nonnegInt(r.bossKills);
  save.totals.levelUps += nonnegInt(r.levelUps);
  save.totals.playSeconds += Math.max(0, Math.round(num(r.seconds)));
  save.totals.flawless += r.cleared && r.flawless ? 1 : 0;
  save.totals.maxOverdrives = Math.max(nonnegInt(save.totals.maxOverdrives), nonnegInt(r.overdrives));
  save.totals.maxTeam = Math.max(nonnegInt(save.totals.maxTeam), nonnegInt(r.teamPeak));
  if (r.cleared) save.best = Math.max(nonnegInt(save.best), Math.round(num(r.score)));

  let newStars = 0, firstClear = false, dailyFirstPay = false;
  if (r.daily) {
    // Daily: one seeded attempt set per day; best score kept, first finished attempt pays credits.
    const d = save.daily;
    if (d.date !== r.daily.date) { d.date = r.daily.date; d.best = 0; }
    d.best = Math.max(d.best, Math.round(num(r.score)));
    dailyFirstPay = d.paidDate !== r.daily.date;
    if (dailyFirstPay) { d.paidDate = r.daily.date; d.plays += 1; }
    if (d.lastDate !== r.daily.date) {
      d.streak = d.lastDate && prevDateKey(r.daily.date) === d.lastDate ? d.streak + 1 : 1;
      d.lastDate = r.daily.date;
      save.totals.dailyDays += 1;
    }
  } else {
    const id = r.officeId, o = save.offices[id];
    const ot = clamp(Math.floor(num(r.overtime)), 0, 3);
    if (o && r.cleared) {
      const sr = starsForResult(save, r);
      newStars = sr.newStars || 0; firstClear = !!sr.firstClear;
      if (ot === 0) {
        o.stars = Math.max(o.stars, starsFor(true, !!r.flawless, num(r.seconds), OFFICE_BY_ID[id].par));
        if (r.flawless) o.flawless = true;
        if (!o.bestTime || r.seconds < o.bestTime) o.bestTime = Math.round(num(r.seconds) * 10) / 10;
      } else {
        o.overtime = Math.max(o.overtime, ot);
        if (ot >= 3) o.crown = true;
      }
      o.cleared = true;
      o.clears += 1;
      o.bestScore = Math.max(o.bestScore, Math.round(num(r.score)));
    }
  }

  // counters for contracts and per-enemy records
  if (r.records && typeof r.records === 'object') {
    for (const [k, v] of Object.entries(r.records)) if (ENEMIES[k] || BOSSES[k]) save.records.enemies[k] = nonnegInt(save.records.enemies[k]) + nonnegInt(v);
  }
  if (save.offices[r.officeId] && r.cleared && !r.daily) save.offices[r.officeId].bestScore = Math.max(save.offices[r.officeId].bestScore, Math.round(num(r.score)));

  const unlockedFounders = unlockFounders(save);

  // payout uses the freshly computed newStars/firstClear
  const payoutResult = { ...r, newStars, firstClear, dailyPay: r.daily ? (dailyFirstPay ? 1 : 0) : undefined };
  const credits = Math.max(0, shiftPayout(payoutResult));
  save.credits += credits;
  save.totals.creditsEarned += credits;

  // contracts: one "clear a shift" is always active, two drawn from the pool
  ensureContracts(save);
  const counters = resultCounters({ ...r, creditsEarned: credits });
  progressContracts(save, counters);

  const achievements = evaluateAchievements(save);
  return { credits, newStars, firstClear, unlockedFounders, achievements, contractsDone: save.contracts.active.filter((c) => c.claimed).length };
}

/** Non-mutating preview of a shift result (used by the results sheet before/after recording). */
export function evaluateShift(save, r) {
  const copy = JSON.parse(JSON.stringify(save));
  const res = recordShift(copy, r, r.date || dateKey(new Date()));
  return { credits: res.credits, newStars: res.newStars, firstClear: res.firstClear, save: copy, unlockedFounders: res.unlockedFounders, achievements: res.achievements };
}

/* =====================================================================
   Contracts
   ===================================================================== */
export function makeContract(id, progress = 0, claimed = false) {
  const def = CONTRACT_BY_ID[id];
  return { id, counter: def.counter, target: def.target, reward: def.reward, progress: clamp(progress, 0, def.target), claimed: !!claimed && progress >= def.target };
}
export function drawContracts(save, rng) {
  const seed = (nonnegInt(save.contracts?.cycle) * 101 + nonnegInt(save.totals?.shifts) * 7 + 13) >>> 0;
  const r = rng || mulberry32(seed || 1);
  const others = shuffle(CONTRACTS.filter((c) => c.id !== 'clear').map((c) => c.id), r).slice(0, 2);
  save.contracts = save.contracts || { active: [], cycle: 0 };
  save.contracts.active = ['clear', ...others].map((id) => makeContract(id));
  save.contracts.cycle = nonnegInt(save.contracts.cycle) + 1;
  return save.contracts.active;
}
export function ensureContracts(save) {
  if (!save.contracts) save.contracts = { active: [], cycle: 0 };
  if (!Array.isArray(save.contracts.active) || save.contracts.active.length !== 3) drawContracts(save);
  return save.contracts.active;
}
export function progressContracts(save, counters) {
  ensureContracts(save);
  for (const c of save.contracts.active) {
    const add = nonnegInt(counters?.[c.counter]);
    if (add > 0 && c.progress < c.target) c.progress = Math.min(c.target, c.progress + add);
  }
  return save.contracts.active;
}
export function claimContract(save, index) {
  ensureContracts(save);
  const c = save.contracts.active[index];
  if (!c) return { ok: false, reason: 'missing' };
  if (c.claimed) return { ok: false, reason: 'claimed' };
  if (c.progress < c.target) return { ok: false, reason: 'progress' };
  c.claimed = true;
  save.credits += c.reward;
  save.totals.creditsEarned += c.reward;
  const refreshed = save.contracts.active.every((x) => x.claimed);
  if (refreshed) drawContracts(save);
  return { ok: true, reward: c.reward, refreshed };
}
export function contractText(c) {
  const def = CONTRACT_BY_ID[c?.id]; if (!def) return '';
  return def.text.replace('{n}', String(c.target ?? def.target));
}

/* =====================================================================
   Achievements
   ===================================================================== */
export function evaluateAchievements(save) {
  const has = new Set(save.achievements);
  const gained = [];
  const off = save.offices;
  const t = save.totals;
  const cond = {
    first_clear: OFFICE_IDS.some((id) => off[id].cleared),
    all_standard: OFFICE_IDS.every((id) => off[id].cleared),
    all_overtime: OFFICE_IDS.every((id) => off[id].crown),
    founders: save.founders.length >= FOUNDERS.length,
    stars18: totalStars(save) >= 18,
    kills1000: t.kills >= 1000,
    overdrive10: t.maxOverdrives >= 10,
    team8: t.maxTeam >= 8 || FOUNDERS.every((f) => save.founders.includes(f.id)),
    flawless_board: !!off.boardroom.flawless,
    streak3: save.daily.streak >= 3,
  };
  for (const a of ACHIEVEMENTS) if (cond[a.id] && !has.has(a.id)) { save.achievements.push(a.id); gained.push(a.id); }
  return gained;
}

/* =====================================================================
   OpenGame rule-observation adapter (single-player)
   ===================================================================== */
export const meta = { minPlayers: 1, maxPlayers: 1, simulationScope: 'rule-observations' };

/** facts = [cleared, level, kills, seconds, finished] (observations the browser supplies). */
export function ruleResolve(cleared, level, kills, seconds, finished) {
  const c = Boolean(cleared), fin = Boolean(finished);
  const lv = clamp(Math.floor(num(level, 1)), 1, 99);
  const k = Math.max(0, num(kills));
  const sec = Math.max(0, num(seconds));
  const score = Math.round(k * 2 + lv * 25 + sec + (c ? 250 : 0));
  return {
    score, phase: fin ? 'result' : 'arena', cleared: c,
    result: fin ? (c ? 'win' : 'loss') : null,
    level: lv, kills: Math.round(k), seconds: Math.round(sec),
  };
}
export function setup(_ctx, players) {
  const player = Array.isArray(players) ? players[0] : 'player-1';
  return { player, score: 0, phase: 'arena', cleared: false, result: null, level: 1, kills: 0, seconds: 0 };
}
export function validateAction(state, player, action) {
  return player === state.player && state.result === null && action?.type === 'observe'
    && Array.isArray(action.facts) && action.facts.length === 5
    && typeof action.facts[0] === 'boolean'
    && action.facts.slice(1, 4).every((v) => Number.isFinite(v))
    && typeof action.facts[4] === 'boolean';
}
export function applyAction(state, _player, action) {
  if (action?.type !== 'observe') return state;
  return { ...state, ...ruleResolve(...action.facts) };
}
export function viewFor({ score, phase, cleared, result, level, kills, seconds }) {
  return { score, phase, cleared, result, level, kills, seconds };
}
export function isGameOver({ result, player }) {
  return { over: result !== null, winners: result === 'win' ? [player] : [] };
}
export function referenceRoute() {
  return [
    [false, 2, 10, 20, false],
    [false, 4, 35, 60, false],
    [false, 6, 70, 105, false],
    [true, 9, 120, 148, true],
  ].map((facts, i) => ({ fromTick: i + 1, toTick: i + 1, action: { type: 'observe', facts } }));
}

/* =====================================================================
   Self tests (pure; also served by runSelfTests in the browser)
   ===================================================================== */
export function logicSelfTests() {
  const t = {};
  const ok = (name, pass, detail = '') => { t[name] = { pass: !!pass, detail }; };
  const rngOf = (seed) => mulberry32(seed);

  ok('hashStable', hashStr('crisis-2026-12-28') === hashStr('crisis-2026-12-28') && hashStr('a') !== hashStr('b'));
  ok('mulberryRange', (() => { const r = rngOf(42); for (let i = 0; i < 50; i++) { const v = r(); if (!(v >= 0 && v < 1)) return false; } return true; })());
  ok('mulberryDeterministic', [1, 2, 3, 4, 5].every((s) => rngOf(s)() === rngOf(s)()));

  // save shape
  const s0 = defaultSave();
  ok('defaultVersion', s0.v === 7 && s0.credits === 0 && s0.founder === 'founder');
  ok('defaultOffices', OFFICE_IDS.every((id) => s0.offices[id] && s0.offices[id].stars === 0 && s0.offices[id].cleared === false));
  ok('defaultUpgrades', UPGRADES.every((u) => s0.upgrades[u.id] === 0));
  ok('defaultFounders', s0.founders.length === 1 && s0.founders[0] === 'founder');

  // migration v5 -> v7
  const v5 = JSON.stringify({ v: 5, credits: 1234, best: 88, settings: { sound: false, music: true, reduceMotion: true }, upgrades: { seed: 3, coffee: 2 }, highestCleared: 18, totalCoins: 4000, achievements: { ipo: true } });
  const m = normalizeSave(v5);
  ok('migrateCredits', m.credits === 1234, 'credits=' + m.credits);
  ok('migrateSettings', m.settings.sound === false && m.settings.reduceMotion === true && m.settings.music === true && m.settings.fx === true && m.settings.haptics === true);
  ok('migrateBest', m.best === 88);
  ok('migrateDropsV5Upgrades', Object.values(m.upgrades).every((v) => v === 0));
  ok('migrateDropsV5Progress', totalStars(m) === 0 && m.achievements.length === 0 && m.founders.length === 1);
  ok('migrateGarbage', (() => { const b = normalizeSave('not json'); return b.v === 7 && b.credits === 0; })());
  ok('migrateNull', normalizeSave(null).v === 7 && normalizeSave(undefined).credits === 0);
  ok('migrateArray', normalizeSave([1, 2]).v === 7);
  ok('migrateKeepsV7', (() => {
    const a = defaultSave(); a.credits = 77; a.offices.garage.stars = 2; a.offices.garage.cleared = true; a.founders.push('cto'); a.upgrades.seed = 2; a.achievements = ['first_clear']; a.founder = 'cto';
    const b = normalizeSave(JSON.stringify(a)); return b.credits === 77 && b.offices.garage.stars === 2 && b.founders.includes('cto') && b.founder === 'cto' && b.upgrades.seed === 2 && b.achievements.includes('first_clear');
  })());
  ok('migrateClamps', (() => { const x = defaultSave(); x.upgrades.seed = 99; x.offices.garage.stars = 9; return normalizeSave(x).upgrades.seed === 3 && normalizeSave(x).offices.garage.stars === 3; })());

  // dates + daily
  ok('dateKeyFormat', dateKey(new Date(2026, 11, 28)) === '2026-12-28');
  ok('parseDateValid', parseDateKey('2026-12-28').days === Math.floor(Date.UTC(2026, 11, 28) / 86400000));
  ok('parseDateInvalid', parseDateKey('2026-02-31') === null && parseDateKey('x') === null);
  ok('prevDateSameMonth', prevDateKey('2026-12-28') === '2026-12-27');
  ok('prevDateMonthEdge', prevDateKey('2027-01-01') === '2026-12-31');
  ok('prevDateLeap', prevDateKey('2028-03-01') === '2028-02-29');
  const d1 = dailyFor('2026-12-28'), d2 = dailyFor('2026-12-28'), d3 = dailyFor('2026-12-29');
  ok('dailyDeterministic', d1.seed === d2.seed && d1.officeId === d2.officeId && d1.mods.join() === d2.mods.join());
  ok('dailyVaries', d1.officeId !== d3.officeId || d1.mods.join() !== d3.mods.join());
  ok('dailyTwoMods', d1.mods.length === 2 && d1.mods[0] !== d1.mods[1] && d1.mods.every((x) => DAILY_MOD_BY_ID[x]));
  ok('dailyOfficeKnown', OFFICE_IDS.includes(d1.officeId));
  ok('dailySeedPrefix', d1.seed === hashStr('crisis-2026-12-28'));
  ok('dailyCreditsRange', dailyCredits(0) >= 40 && dailyCredits(5000) <= 128 && dailyCredits(0) === 40);
  ok('dailyScoreFormula', dailyScore({ cleared: true, flawless: true, kills: 100, level: 5, seconds: 150 }) === 200 + 125 + 150 + 100 + 250);
  ok('dailyCreditsMonotonic', dailyCredits(400) < dailyCredits(1200) && dailyCredits(1200) <= dailyCredits(4000));

  // xp + cards
  ok('xpCurve', xpForLevel(1) === 6 && xpForLevel(2) === 10 && xpForLevel(3) === 14 && xpForLevel(5) === 22);
  ok('cardCount19', CARDS.length === 19);
  ok('cardIdsUnique', new Set(CARDS.map((c) => c.id)).size === CARDS.length);
  ok('offerThree', cardOffer(rngOf(5), {}).length === 3);
  ok('offerNoDupes', (() => { for (let s = 1; s < 30; s++) { const o = cardOffer(rngOf(s), {}); if (new Set(o).size !== o.length) return false; } return true; })());
  ok('offerRespectsMax', (() => { const cards = {}; for (const c of CARDS) if (c.rarity === 'std' && c.id !== 'job') cards[c.id] = c.max; for (let s = 1; s < 20; s++) { const o = cardOffer(rngOf(s), cards); if (o.some((id) => CARD_BY_ID[id].rarity === 'std' && id !== 'job')) return false; } return true; })());
  ok('offerJobBlockedAtCap', (() => { const cards = {}; for (const c of CARDS) if (c.rarity === 'std' && c.id !== 'job') cards[c.id] = c.max; for (const c of CARDS) if (c.rarity === 'rare') cards[c.id] = c.max; cards.job = 0; const o = cardOffer(rngOf(3), cards, { canHire: false }); return !o.includes('job'); })());
  ok('offerCount4Pivot', cardOffer(rngOf(9), { pivot: 1 }, { count: 4 }).length === 4);
  ok('offerEmptyWhenMaxed', (() => { const cards = {}; for (const c of CARDS) cards[c.id] = c.max; return cardOffer(rngOf(1), cards).length === 0; })());
  ok('offerRareFrequency', (() => { let rare = 0, total = 0; for (let s = 1; s <= 400; s++) { for (const id of cardOffer(rngOf(s), {}, { count: 1 })) { total++; if (CARD_BY_ID[id].rarity === 'rare') rare++; } } const p = rare / total; return p > 0.15 && p < 0.45; })());
  ok('cardAvailableBasics', cardAvailable('job', {}, null, { canHire: true }) === true && cardAvailable('job', { job: 4 }) === false && cardAvailable('nope', {}) === false);

  // stats: defaults
  const baseCfg = { officeId: 'garage', overtime: 0, founder: 'founder', upgrades: defaultUpgrades(), daily: null };
  const st0 = buildStats(baseCfg, {});
  ok('statsBaseHires', st0.startHires === 2 && st0.maxHires === 8);
  ok('statsBaseHp', st0.maxHp === 4);
  ok('statsBaseSpeed', Math.abs(st0.moveSpeed - 5.2) < 1e-9);
  ok('statsBaseDamage', st0.damage === 12 && st0.atkSpeed === 1 && st0.projectiles === 1 && st0.pierce === 0);
  ok('statsBaseCrit', st0.critChance === 0 && st0.critMult === 2);
  ok('statsBaseMomentum', st0.startMomentum === 25 && st0.momentumMul === 1); // The Founder "Pitch ready" = +25%
  ok('statsBaseOverdrive', st0.overdriveDur === 5);
  ok('statsLevelScaling', Math.abs(buildStats(baseCfg, {}, 6).damage - 15) < 1e-9 && buildStats(baseCfg, {}, 1).damage === 12);
  ok('statsBaseRerolls', st0.rerolls === 1 && st0.rerollCount === 3);
  ok('statsNoMods', st0.mods.length === 0 && st0.bugRush === false && st0.inboxZero === false);
  ok('statsOvertimeNeutral', st0.enemyHpMul === 1 && st0.enemySpeedMul === 1 && st0.hazardFreqMul === 1 && st0.bossHpMul === 1);

  // cards
  ok('cardBackend', Math.abs(buildStats(baseCfg, { backend: 2 }).damage - 15.6) < 1e-9);
  ok('cardDevops', Math.abs(buildStats(baseCfg, { devops: 2 }).atkSpeed - 1.24) < 1e-9);
  ok('cardFrontend', buildStats(baseCfg, { frontend: 3 }).projectiles === 4);
  ok('cardQa', Math.abs(buildStats(baseCfg, { qa: 2 }).critChance - 0.16) < 1e-9);
  ok('cardDocs', Math.abs(buildStats(baseCfg, { docs: 2 }).xpMul - 1.24) < 1e-9);
  ok('cardPitch', Math.abs(buildStats(baseCfg, { pitch: 2 }).momentumMul - 1.4) < 1e-9);
  ok('cardEspresso', Math.abs(buildStats(baseCfg, { espresso: 2 }).moveSpeed - 5.2 * 1.14) < 1e-9);
  ok('cardEquity', Math.abs(buildStats(baseCfg, { equity: 2 }).pickupRadius - 2.4 * 1.4) < 1e-9);
  ok('cardNerves', buildStats(baseCfg, { nerves: 1 }).maxHp === 5);
  ok('cardLead', buildStats(baseCfg, { lead: 2 }).overdriveDur === 7);
  ok('cardFriday', Math.abs(buildStats(baseCfg, { friday: 1 }).atkSpeed - 1.35) < 1e-9 && buildStats(baseCfg, { friday: 1 }).maxHp === 3);
  ok('cardFridayStacked', buildStats({ ...baseCfg, upgrades: { ...defaultUpgrades(), standing: 0 }, daily: { mods: ['glassCannon'] } }, { friday: 1 }).maxHp === 2);
  ok('cardStandup', buildStats(baseCfg, { standup: 1 }).standupEvery === 7 && buildStats(baseCfg, { standup: 2 }).standupEvery === 5);
  ok('cardOvertime', buildStats(baseCfg, { overtime: 1 }).overtimeAtk === true);
  ok('cardParachute', buildStats(baseCfg, { parachute: 1 }).parachute === true);
  ok('cardFullstack', buildStats(baseCfg, { fullstack: 2 }).pierce === 2);
  ok('cardPivot', (() => { const s = buildStats(baseCfg, { pivot: 1 }); return s.rerolls === 3 && s.rerollCount === 4; })());
  ok('cardReferralNow', (() => { const s = buildStats(baseCfg, { referral: 1 }, 1); return s.startHires === 3 && s.maxHires === 9; })());
  ok('cardReferralLevels', hiresFor(baseCfg, { referral: 1 }, 3).hires === 4 && hiresFor(baseCfg, { referral: 1 }, 5).hires === 5 && hiresFor(baseCfg, { referral: 1 }, 2).hires === 3);
  ok('cardDesignSlow', Math.abs(buildStats(baseCfg, { design: 2 }).slowFactor - 0.3) < 1e-9);
  ok('cardJobHire', buildStats(baseCfg, { job: 3 }).startHires === 5);
  ok('hiresCapClamped', hiresFor({ ...baseCfg, upgrades: { ...defaultUpgrades(), bigger: 2, recruiting: 3 } }, { job: 4, referral: 1 }, 9).hires === 10);

  // meta upgrades
  const up = (o) => ({ ...defaultUpgrades(), ...o });
  ok('upRecruiting', buildStats({ ...baseCfg, upgrades: up({ recruiting: 2 }) }, {}).startHires === 4);
  ok('upStanding', buildStats({ ...baseCfg, upgrades: up({ standing: 2 }) }, {}).maxHp === 6);
  ok('upBigger', buildStats({ ...baseCfg, upgrades: up({ bigger: 2 }) }, {}).maxHires === 10);
  ok('upEspresso', Math.abs(buildStats({ ...baseCfg, upgrades: up({ espresso: 3 }) }, {}).overdriveDur - 6.2) < 1e-9);
  ok('upLearner', Math.abs(buildStats({ ...baseCfg, upgrades: up({ learner: 3 }) }, {}).xpMul - 1.3) < 1e-9);
  ok('upNegotiation', Math.abs(buildStats({ ...baseCfg, upgrades: up({ negotiation: 2 }) }, {}).creditsMul - 1.3) < 1e-9);
  ok('upSeed', buildStats({ ...baseCfg, upgrades: up({ seed: 2 }) }, {}).startMomentum === 65);
  ok('upSecond', buildStats({ ...baseCfg, upgrades: up({ second: 2 }) }, {}).rerolls === 3);
  ok('upgradeCosts', upgradeCost('recruiting', 0) === 80 && upgradeCost('recruiting', 2) === 360 && upgradeCost('recruiting', 3) === Infinity);

  // founders
  ok('founderCto', (() => { const s = buildStats({ ...baseCfg, founder: 'cto' }, {}); return Math.abs(s.atkSpeed - 1.2) < 1e-9 && s.maxHp === 3; })());
  ok('founderIntern', (() => { const s = buildStats({ ...baseCfg, founder: 'intern' }, {}); return s.startHires === 4 && Math.abs(s.damage - 10.2) < 1e-9; })());
  ok('founderCloser', (() => { const s = buildStats({ ...baseCfg, founder: 'closer' }, {}); return Math.abs(s.creditsMul - 1.25) < 1e-9 && Math.abs(s.pickupRadius - 3.0) < 1e-9; })());
  ok('founderUnlockTable', FOUNDERS.every((f) => FOUNDER_UNLOCK_STARS[f.id] === f.unlockStars));

  // overtime
  ok('overtimeI', (() => { const s = buildStats({ ...baseCfg, overtime: 1 }, {}); return s.enemyHpMul === 1.25 && s.enemySpeedMul === 1 && Math.abs(s.creditsMul - 1.25) < 1e-9 && s.bossHpMul === 1.25; })());
  ok('overtimeII', (() => { const s = buildStats({ ...baseCfg, overtime: 2 }, {}); return s.enemySpeedMul === 1.25 && Math.abs(s.creditsMul - 1.5) < 1e-9 && s.hazardFreqMul === 1; })());
  ok('overtimeIII', (() => { const s = buildStats({ ...baseCfg, overtime: 3 }, {}); return Math.abs(s.creditsMul - 1.75) < 1e-9 && s.hazardFreqMul === 1.5 && Math.abs(s.bossFreqMul - 1.25) < 1e-9 && s.enemyHpMul > 1.3; })());

  // daily mods
  const dm = (mods) => buildStats({ ...baseCfg, daily: { mods } }, {});
  ok('modBugRush', dm(['bugRush']).bugRush === true);
  ok('modInboxZero', dm(['inboxZero']).inboxZero === true);
  ok('modShortLegs', Math.abs(dm(['shortLegs']).moveSpeed - 5.2 * 0.9) < 1e-9);
  ok('modCaffeinated', Math.abs(dm(['caffeinated']).momentumMul - 1.4) < 1e-9);
  ok('modGlassCannon', dm(['glassCannon']).maxHp === 3 && Math.abs(dm(['glassCannon']).damage - 15) < 1e-9);

  // stars and payouts
  ok('starsNoneOnLoss', starsFor(false, true, 10, 140) === 0);
  ok('starsOneClear', starsFor(true, false, 200, 140) === 1);
  ok('starsTwoFlawless', starsFor(true, true, 200, 140) === 2);
  ok('starsTwoPar', starsFor(true, false, 139, 140) === 2);
  ok('starsThreeAll', starsFor(true, true, 140, 140) === 3);
  ok('payoutLossKills', shiftPayout({ officeId: 'garage', overtime: 0, cleared: false, kills: 100, creditMul: 1 }) === 50);
  ok('payoutClearBase', shiftPayout({ officeId: 'garage', overtime: 0, cleared: true, kills: 100, newStars: 0, firstClear: false, creditMul: 1 }) === 110);
  ok('payoutFirstStars', shiftPayout({ officeId: 'garage', overtime: 0, cleared: true, kills: 100, newStars: 3, firstClear: true, creditMul: 1 }) === 110 + 75 + 20);
  ok('payoutCreditMul', shiftPayout({ officeId: 'garage', overtime: 1, cleared: true, kills: 100, newStars: 0, firstClear: false, creditMul: 1.15 }) === Math.round(110 * 1.15 * 1.25));
  ok('payoutDaily', shiftPayout({ officeId: 'garage', overtime: 0, cleared: false, daily: true, kills: 50, score: 500, seconds: 90, creditMul: 1 }) === dailyCredits(500));

  // buying upgrades
  ok('buyUpgradeOk', (() => { const s = defaultSave(); s.credits = 500; const r = buyUpgrade(s, 'recruiting'); return r.ok && r.cost === 80 && s.credits === 420 && s.upgrades.recruiting === 1; })());
  ok('buyUpgradePoor', (() => { const s = defaultSave(); s.credits = 10; const r = buyUpgrade(s, 'recruiting'); return !r.ok && r.reason === 'credits' && s.upgrades.recruiting === 0; })());
  ok('buyUpgradeMax', (() => { const s = defaultSave(); s.credits = 99999; s.upgrades.standing = 2; const r = buyUpgrade(s, 'standing'); return !r.ok && r.reason === 'max' && s.upgrades.standing === 2; })());
  ok('buyUpgradeUnknown', !buyUpgrade(defaultSave(), 'nope').ok);

  // contracts
  const cs = defaultSave(); ensureContracts(cs);
  ok('contractsThree', cs.contracts.active.length === 3 && cs.contracts.active[0].id === 'clear');
  ok('contractsClearAlways', (() => { for (let i = 0; i < 12; i++) { drawContracts(cs); if (cs.contracts.active[0].id !== 'clear') return false; } return true; })());
  ok('contractsUnique', (() => { for (let i = 0; i < 12; i++) { drawContracts(cs); if (new Set(cs.contracts.active.map((c) => c.id)).size !== 3) return false; } return true; })());
  ok('contractsProgress', (() => { const c = makeContract('bugs'); cs.contracts.active = [makeContract('clear'), c, makeContract('bosses')]; progressContracts(cs, { clears: 1, bugKills: 100, bosses: 2 }); return cs.contracts.active[0].progress === 1 && c.progress === c.target && cs.contracts.active[2].progress === 1; })());
  ok('contractsClaim', (() => { const c = makeContract('clear'); cs.contracts.active = [c, makeContract('bugs'), makeContract('bosses')]; c.progress = 1; const before = cs.credits; const r = claimContract(cs, 0); return r.ok && r.reward === 40 && cs.credits === before + 40 && !r.refreshed && cs.contracts.active[0].claimed; })());
  ok('contractsClaimBlocked', (() => { const r = claimContract(cs, 0); return !r.ok && r.reason === 'claimed'; })());
  ok('contractsClaimNeedsProgress', (() => { const c = makeContract('clear'); cs.contracts.active = [c, makeContract('bugs'), makeContract('bosses')]; const r = claimContract(cs, 1); return !r.ok && r.reason === 'progress'; })());
  ok('contractsRefreshOnAllClaimed', (() => { const a = makeContract('clear', 1); const b = makeContract('bugs', 40); const c = makeContract('bosses', 1); cs.contracts.active = [a, b, c]; claimContract(cs, 0); claimContract(cs, 1); const r = claimContract(cs, 2); return r.ok && r.refreshed && cs.contracts.active.every((x) => !x.claimed && x.progress === 0); })());
  ok('contractText', contractText(makeContract('bugs')) === 'Defeat 40 Bugs' && contractText(makeContract('level')) === 'Level up 8 times');

  // achievements + shift recording
  ok('recordLossNoStars', (() => { const s = defaultSave(); const r = recordShift(s, { officeId: 'garage', overtime: 0, cleared: false, kills: 40, teamPeak: 3, levelUps: 2, level: 3 }, '2026-12-28'); return r.newStars === 0 && r.credits === 20 && s.offices.garage.cleared === false && s.totals.shifts === 1 && s.totals.kills === 40 && s.totals.maxTeam === 3; })());
  ok('recordClearStars', (() => { const s = defaultSave(); const r = recordShift(s, { officeId: 'garage', overtime: 0, cleared: true, flawless: true, seconds: 120, kills: 100, teamPeak: 6, overdrives: 1, cardsPicked: 5, hiresGained: 3, bossKills: 1, bugKills: 50, level: 6, levelUps: 5, score: 900 }, '2026-12-28'); return r.newStars === 3 && r.firstClear && r.credits === 60 + 50 + 75 + 20 && s.offices.garage.stars === 3 && s.offices.garage.cleared && s.offices.garage.flawless && s.offices.garage.bestTime === 120; })());
  ok('recordFirstClearFlagOnlyOnce', (() => { const s = defaultSave(); recordShift(s, { officeId: 'garage', overtime: 0, cleared: true, flawless: false, seconds: 200, kills: 50 }, '2026-12-28'); const r2 = recordShift(s, { officeId: 'garage', overtime: 0, cleared: true, flawless: false, seconds: 190, kills: 50 }, '2026-12-28'); return r2.newStars === 0 && !r2.firstClear && r2.credits === 60 + 25 && s.offices.garage.stars === 1 && s.offices.garage.bestTime === 190; })());
  ok('recordStarsOnlyImprove', (() => { const s = defaultSave(); recordShift(s, { officeId: 'garage', overtime: 0, cleared: true, flawless: true, seconds: 100, kills: 0 }, '2026-12-28'); const r = recordShift(s, { officeId: 'garage', overtime: 0, cleared: true, flawless: false, seconds: 220, kills: 0 }, '2026-12-28'); return s.offices.garage.stars === 3 && r.newStars === 0; })());
  ok('recordOvertime', (() => { const s = defaultSave(); s.offices.garage.cleared = true; s.offices.garage.stars = 1; const r1 = recordShift(s, { officeId: 'garage', overtime: 1, cleared: true, flawless: false, seconds: 200, kills: 0 }, '2026-12-28'); const r3 = recordShift(s, { officeId: 'garage', overtime: 3, cleared: true, flawless: false, seconds: 200, kills: 0 }, '2026-12-28'); const r2 = recordShift(s, { officeId: 'garage', overtime: 2, cleared: true, flawless: false, seconds: 200, kills: 0 }, '2026-12-28'); return s.offices.garage.overtime === 3 && s.offices.garage.crown === true && s.offices.garage.stars === 1 && r1.newStars === 0 && !r3.firstClear; })());
  ok('recordUnlocksFounders', (() => { const s = defaultSave(); s.offices.garage.stars = 3; s.offices.garage.cleared = true; s.offices.openoffice.stars = 2; s.offices.openoffice.cleared = true; s.offices.server.stars = 3; s.offices.cloud.stars = 3; const r = recordShift(s, { officeId: 'openoffice', overtime: 0, cleared: true, flawless: true, seconds: 100, kills: 10 }, '2026-12-28'); return s.offices.openoffice.stars === 3 && totalStars(s) === 12 && s.founders.includes('cto') && s.founders.includes('intern') && r.unlockedFounders.includes('closer'); })());
  ok('recordFounderUnlockAt4', (() => { const s = defaultSave(); s.offices.garage.stars = 3; s.offices.garage.cleared = true; const r = recordShift(s, { officeId: 'garage', overtime: 1, cleared: true, kills: 0 }, '2026-12-28'); return r.credits === 75 && !s.founders.includes('cto') && totalStars(s) === 3; })());
  ok('recordAchievementFirstClear', (() => { const s = defaultSave(); const r = recordShift(s, { officeId: 'garage', overtime: 0, cleared: true, seconds: 200, kills: 0 }, '2026-12-28'); return s.achievements.includes('first_clear') && r.achievements.includes('first_clear'); })());
  ok('recordAchievementBugSquasher', (() => { const s = defaultSave(); s.totals.kills = 990; const r = recordShift(s, { officeId: 'garage', overtime: 0, cleared: false, kills: 20 }, '2026-12-28'); return r.achievements.includes('kills1000'); })());
  ok('recordAchievementOverdrive', (() => { const s = defaultSave(); recordShift(s, { officeId: 'garage', overtime: 0, cleared: false, kills: 0, overdrives: 10 }, '2026-12-28'); return s.achievements.includes('overdrive10'); })());
  ok('recordAchievementTeam8', (() => { const s = defaultSave(); recordShift(s, { officeId: 'garage', overtime: 0, cleared: false, kills: 0, teamPeak: 8 }, '2026-12-28'); return s.achievements.includes('team8'); })());
  ok('recordAchievementBoard', (() => { const s = defaultSave(); s.offices.boardroom.cleared = false; recordShift(s, { officeId: 'boardroom', overtime: 0, cleared: true, flawless: true, seconds: 150, kills: 0 }, '2026-12-28'); return s.achievements.includes('flawless_board'); })());
  ok('recordAllStandard', (() => { const s = defaultSave(); for (const id of OFFICE_IDS) recordShift(s, { officeId: id, overtime: 0, cleared: true, flawless: true, seconds: 100, kills: 0 }, '2026-12-28'); return s.achievements.includes('all_standard') && s.achievements.includes('stars18'); })());
  ok('recordAllOvertime', (() => { const s = defaultSave(); for (const id of OFFICE_IDS) recordShift(s, { officeId: id, overtime: 3, cleared: true, seconds: 200, kills: 0 }, '2026-12-28'); return s.achievements.includes('all_overtime') && OFFICE_IDS.every((id) => s.offices[id].crown); })());
  ok('recordDailyFirstPaysOnce', (() => { const s = defaultSave(); const day = { date: '2026-12-28', mods: ['bugRush', 'inboxZero'] }; const r1 = recordShift(s, { officeId: 'garage', overtime: 0, daily: day, cleared: false, kills: 60, seconds: 80, level: 4, score: 500, creditMul: 1 }, '2026-12-28'); const r2 = recordShift(s, { officeId: 'garage', overtime: 0, daily: day, cleared: true, kills: 120, seconds: 150, level: 8, flawless: true, score: 1200, creditMul: 1 }, '2026-12-28'); return r1.credits === dailyCredits(500) && r2.credits === 0 && s.daily.best === 1200 && s.daily.paidDate === '2026-12-28' && s.daily.streak === 1; })());
  ok('recordDailyStreak', (() => { const s = defaultSave(); const run = (date) => recordShift(s, { officeId: 'garage', overtime: 0, daily: { date, mods: [] }, cleared: false, kills: 0, score: 100, creditMul: 1 }, date); run('2026-12-26'); run('2026-12-27'); run('2026-12-28'); const streak3 = s.daily.streak === 3; run('2026-12-30'); return streak3 && s.daily.streak === 1 && s.daily.paidDate === '2026-12-30' && s.totals.dailyDays === 4; })());
  ok('recordDailyAchievement', (() => { const s = defaultSave(); for (const dt of ['2026-12-26', '2026-12-27', '2026-12-28']) recordShift(s, { officeId: 'garage', overtime: 0, daily: { date: dt, mods: [] }, cleared: false, kills: 0, score: 100, creditMul: 1 }, dt); return s.achievements.includes('streak3'); })());
  ok('recordContractsProgress', (() => { const s = defaultSave(); s.contracts.active = [makeContract('clear'), makeContract('bugs'), makeContract('overdrives')]; recordShift(s, { officeId: 'garage', overtime: 0, cleared: true, seconds: 200, kills: 20, bugKills: 30, overdrives: 3 }, '2026-12-28'); return s.contracts.active[0].progress === 1 && s.contracts.active[1].progress === 30 && s.contracts.active[2].progress === 3; })());
  ok('recordCreditsEarnedContract', (() => { const s = defaultSave(); s.contracts.active = [makeContract('clear'), makeContract('credits'), makeContract('level')]; recordShift(s, { officeId: 'garage', overtime: 0, cleared: true, flawless: false, seconds: 200, kills: 100 }, '2026-12-28'); return s.contracts.active[1].progress === 150 && s.totals.creditsEarned === 155; })());
  ok('recordHiresAndLevelCounters', (() => { const s = defaultSave(); s.contracts.active = [makeContract('clear'), makeContract('hires'), makeContract('level')]; recordShift(s, { officeId: 'garage', overtime: 0, cleared: false, kills: 0, hiresGained: 4, levelUps: 5 }, '2026-12-28'); return s.contracts.active[1].progress === 4 && s.contracts.active[2].progress === 5; })());
  ok('recordTracksEnemies', (() => { const s = defaultSave(); recordShift(s, { officeId: 'garage', overtime: 0, cleared: true, kills: 10, records: { bug: 8, scope: 2, boss_garage: 1 } }, '2026-12-28'); return s.records.enemies.bug === 8 && s.records.enemies.scope === 2; })());
  ok('recordBestTimeOnlyFaster', (() => { const s = defaultSave(); recordShift(s, { officeId: 'garage', overtime: 0, cleared: true, flawless: false, seconds: 150, kills: 0 }, '2026-12-28'); recordShift(s, { officeId: 'garage', overtime: 0, cleared: true, flawless: false, seconds: 180, kills: 0 }, '2026-12-28'); return s.offices.garage.bestTime === 150; })());
  ok('evaluateShiftNoMutation', (() => { const s = defaultSave(); const before = JSON.stringify(s); const e = evaluateShift(s, { officeId: 'garage', overtime: 0, cleared: true, flawless: true, seconds: 100, kills: 50 }, '2026-12-28'); return JSON.stringify(s) === before && e.credits === 60 + 25 + 75 + 20 && e.save.offices.garage.stars === 3; })());
  ok('evaluateShiftMatchesRecord', (() => { const s = defaultSave(); const r = { officeId: 'openoffice', overtime: 1, cleared: true, flawless: false, seconds: 140, kills: 80, creditMul: 1.15 }; const e = evaluateShift(s, r, '2026-12-28'); const real = recordShift(s, r, '2026-12-28'); return e.credits === real.credits; })());

  // progression helpers
  ok('totalStarsCap18', (() => { const s = defaultSave(); for (const id of OFFICE_IDS) s.offices[id].stars = 3; return totalStars(s) === 18; })());
  ok('unlockByStars', foundersUnlockedByStars(4).includes('cto') && !foundersUnlockedByStars(4).includes('intern') && foundersUnlockedByStars(12).length === 4);
  ok('officeUnlockOrder', (() => { const s = defaultSave(); return officeUnlocked(s, 'garage') && !officeUnlocked(s, 'openoffice') && (s.offices.garage.cleared = true, officeUnlocked(s, 'openoffice')) && !officeUnlocked(s, 'server'); })());
  ok('nextOffice', (() => { const s = defaultSave(); s.offices.garage.cleared = true; return nextOfficeId(s) === 'openoffice'; })());
  ok('nextOfficeAllCleared', (() => { const s = defaultSave(); for (const id of OFFICE_IDS) s.offices[id].cleared = true; return nextOfficeId(s) === 'boardroom'; })());
  ok('selectFounderLocked', (() => { const s = defaultSave(); return !selectFounder(s, 'cto') && s.founder === 'founder'; })());
  ok('selectFounderUnlocked', (() => { const s = defaultSave(); s.founders.push('cto'); return selectFounder(s, 'cto') && s.founder === 'cto'; })());
  ok('runConfigDailyFixed', (() => { const s = defaultSave(); s.founder = 'cto'; s.upgrades.recruiting = 3; const c = runConfig(s, 'garage', 2, { date: '2026-12-28', mods: ['bugRush', 'inboxZero'], seed: 5 }, 99); return c.founder === 'founder' && c.overtime === 0 && !('recruiting' in c.upgrades) && c.daily.date === '2026-12-28' && c.seed === 99; })());
  ok('runConfigNormal', (() => { const s = defaultSave(); s.founder = 'cto'; s.upgrades.recruiting = 2; const c = runConfig(s, 'server', 1, null, 7); return c.founder === 'cto' && c.overtime === 1 && c.upgrades.recruiting === 2 && c.daily === null; })());
  ok('runConfigBadOffice', runConfig(defaultSave(), 'nope', 0, null, 1).officeId === 'garage');
  ok('runSelfTestsHasMany', Object.keys(t).length >= 100);
  ok('runSelfTestsAllPass', Object.values(t).every((x) => x.pass));

  // rule adapter
  ok('ruleWin', (() => { const r = ruleResolve(true, 9, 120, 148, true); return r.result === 'win' && r.cleared && r.score === 240 + 225 + 148 + 250; })());
  ok('ruleLoss', (() => { const r = ruleResolve(false, 3, 10, 30, true); return r.result === 'loss' && r.score === 20 + 75 + 30; })());
  ok('ruleRunning', ruleResolve(false, 2, 5, 10, false).result === null && ruleResolve(false, 2, 5, 10, false).phase === 'arena');
  ok('ruleAdapterFlow', (() => {
    let state = setup({}, ['player-1']);
    const route = referenceRoute();
    if (!validateAction(state, 'player-1', route[0].action)) return false;
    if (validateAction(state, 'player-2', route[0].action)) return false;
    for (const step of route) { state = applyAction(state, 'player-1', step.action); }
    const v = viewFor(state); const over = isGameOver(state);
    return v.result === 'win' && over.over && over.winners[0] === 'player-1' && validateAction(state, 'player-1', route[0].action) === false;
  })());
  ok('ruleValidateRejects', !validateAction(setup({}, ['p']), 'p', { type: 'observe', facts: [true, 1, 2] }));
  ok('ruleMetaSolo', meta.minPlayers === 1 && meta.maxPlayers === 1);
  ok('dataIntegrity', OFFICES.length === 6 && OFFICES.every((o) => BOSSES[o.boss] && o.props.every((p) => p.id)) && Object.keys(ENEMIES).length === 8 && Object.keys(BOSSES).length === 6 && UPGRADES.length === 9 && FOUNDERS.length === 4 && ACHIEVEMENTS.length === 10 && CONTRACTS.length === 9);
  ok('officeBossModelsExist', OFFICES.every((o) => BOSSES[o.boss].model && FOUNDERS.some((f) => f.model)));

  return t;
}

export const runSelfTests = logicSelfTests;
