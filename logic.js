// Vibe Startup: Survive Prod — pure game rules (no DOM), also used by self-tests.
export const START_ARMY = 10;
export const MAX_ARMY = 999;
export const GATE_COUNT = 8;
export const INCIDENT_RATIO = 0.52;
export const SPEED = 110;
export const TRIGGER_Y = 462;
export const ROW_GAP = 150;
export const START_Y = 200;
export const RUNNER_Y = 505;

// Each row: [left, right]. First op is always the growth option, second the trap.
export const GATE_ROWS = [
  ['+8', '−4'],
  ['×2', '÷2'],
  ['+12', '−10'],
  ['×2', '+5'],
  ['+25', '÷2'],
  ['×2', '−30'],
  ['+40', '÷3'],
  ['×2', '+15'],
];

export const T = (tr, en) => (/^tr/i.test(typeof navigator !== 'undefined' ? navigator.language || '' : '') ? tr : en);

export function normalizeOp(op) {
  return String(op).replace(/-/g, '−').replace(/\//g, '÷').replace(/[xX*]/g, '×').trim();
}

export function isTrap(op) {
  const s = normalizeOp(op);
  return s[0] === '−' || s[0] === '÷';
}

export function applyOp(op, n) {
  const s = normalizeOp(op);
  const v = Number(s.slice(1));
  if (!Number.isFinite(v)) return Math.max(0, Math.min(MAX_ARMY, n));
  let out = n;
  if (s[0] === '+') out = n + v;
  else if (s[0] === '−') out = n - v;
  else if (s[0] === '×') out = n * v;
  else if (s[0] === '÷') out = v === 0 ? n : Math.floor(n / v);
  return Math.max(0, Math.min(MAX_ARMY, out));
}

export function makeGates(rows = GATE_ROWS) {
  return rows.map((ops, i) => ({ ops, y: START_Y - i * ROW_GAP, done: false }));
}

// Best reachable army after all rows (every op is monotonic in n, so greedy is optimal).
export function maxArmyPath(rows = GATE_ROWS, start = START_ARMY) {
  let best = start;
  for (const row of rows) best = Math.max(...row.map((op) => applyOp(op, best)));
  return best;
}

export function bestChoices(rows = GATE_ROWS, start = START_ARMY) {
  let n = start;
  return rows.map((row) => {
    let pick = 0;
    for (let i = 1; i < row.length; i++) if (applyOp(row[i], n) > applyOp(row[pick], n)) pick = i;
    n = applyOp(row[pick], n);
    return pick;
  });
}

export function incidentTarget(rows = GATE_ROWS) {
  return Math.floor(maxArmyPath(rows) * INCIDENT_RATIO);
}

// Clash resolves as a 1:1 cancellation: every incident takes one vibe coder with it.
export function battleOutcome(army, incidents) {
  const win = incidents <= 0 ? army > 0 : army > incidents;
  return {
    win,
    survivors: win ? army - Math.max(0, incidents) : 0,
    incidentsLeft: win ? 0 : Math.max(0, incidents - army),
  };
}

export function simulate(choices, rows = GATE_ROWS) {
  let army = START_ARMY;
  for (let i = 0; i < rows.length; i++) {
    if (army <= 0) break;
    army = applyOp(rows[i][choices[i]], army);
  }
  const target = incidentTarget(rows);
  const outcome = battleOutcome(army, target);
  return { army, incidents: target, ...outcome };
}

// Pure rules checks. index.html's window.__omGame.runSelfTests() wraps these with live-state checks.
export function logicSelfTests() {
  const checks = {};
  const ok = (name, pass, detail) => { checks[name] = { pass: Boolean(pass), detail: detail ?? (pass ? 'ok' : 'failed') }; };

  ok('applyAdd', applyOp('+8', 10) === 18, `+8 on 10 = ${applyOp('+8', 10)}`);
  ok('applySubClamp', applyOp('−30', 10) === 0, `−30 on 10 = ${applyOp('−30', 10)}`);
  ok('applyMul', applyOp('×2', 18) === 36, `×2 on 18 = ${applyOp('×2', 18)}`);
  ok('applyDivFloor', applyOp('÷2', 15) === 7, `÷2 on 15 = ${applyOp('÷2', 15)}`);
  ok('applyCap', applyOp('×2', 900) === MAX_ARMY, `cap enforced = ${applyOp('×2', 900)}`);
  ok('applyAsciiOps', applyOp('-4', 10) === 6 && applyOp('/2', 9) === 4 && applyOp('x2', 7) === 14, 'ascii - / x normalized');
  ok('opKinds', isTrap('−4') && isTrap('÷2') && !isTrap('+8') && !isTrap('×2'), 'trap detection');

  ok('gateRows', GATE_ROWS.length === GATE_COUNT && GATE_ROWS.every((r) => r.length === 2), `${GATE_ROWS.length} rows`);
  ok('makeGates', makeGates().every((g, i) => g.y === START_Y - i * ROW_GAP && !g.done), 'gate layout');

  const best = maxArmyPath();
  ok('maxPath', best === 564, `max reachable = ${best}`);
  ok('incidents', incidentTarget() === 293, `incident target = ${incidentTarget()}`);

  const perfect = simulate(bestChoices());
  ok('perfectRunWins', perfect.win && perfect.army === 564 && perfect.survivors === 271, `survivors ${perfect.survivors}`);

  const lateSlip = simulate([0, 0, 0, 0, 0, 0, 0, 1]);
  ok('lateSlipStillWins', lateSlip.win && lateSlip.survivors === 4, `survivors ${lateSlip.survivors}`);

  const midSlip = simulate([1, 0, 0, 0, 0, 0, 0, 0]);
  ok('earlySlipStillWins', midSlip.win, `army ${midSlip.army} vs ${midSlip.incidents}`);

  const bad = simulate([1, 1, 1, 1, 1, 1, 1, 1]);
  ok('allTrapsLose', !bad.win && bad.survivors === 0, `army ${bad.army} vs ${bad.incidents}`);

  const tie = battleOutcome(50, 50);
  ok('tieLoses', tie.win === false && tie.survivors === 0 && tie.incidentsLeft === 0, 'equal counts: incidents win');
  const clear = battleOutcome(100, 50);
  ok('clearWin', clear.win && clear.survivors === 50 && clear.incidentsLeft === 0, 'survivors = margin');
  const crushed = battleOutcome(20, 50);
  ok('crushed', !crushed.win && crushed.survivors === 0 && crushed.incidentsLeft === 30, 'incidents left = margin');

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

  return checks;
}

/* ---------- multiplayer rule-module contract (single-player game, observations only) ---------- */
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
