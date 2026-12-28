/* Headcount: Office Siege (v7) — UI, input, scene flow and glue.
   Rules live in logic.js, the arena sim in arena.js, content in content.js and the 3D layer in render/arena-render.js. */
import * as C from './content.js';
import * as L from './logic.js';
import * as A from './arena.js';
import { createArenaRenderer } from './render/arena-render.js';

const RUN_DT = A.RUN_DT;
const ROMAN = ['', 'I', 'II', 'III'];
const TODAY = () => L.dateKey(new Date());

/* =====================================================================
   DOM helpers
   ===================================================================== */
const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const canvas = $('stage');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const round1 = (v) => Math.round(v * 10) / 10;

const E = {
  load: $('scr-load'), loadFill: $('load-fill'), loadStatus: $('load-status'), loadPct: $('load-pct'), loadError: $('load-error'), loadRetry: $('load-retry'),
  home: $('scr-home'), hud: $('hud'), cards: $('scr-cards'), pause: $('scr-pause'), win: $('scr-win'), loss: $('scr-loss'),
  pops: $('pops'), toasts: $('toasts'), flash: $('flash'),
  office: $('hud-office'), mode: $('hud-mode'), wave: $('hud-wave'), hearts: $('hud-hearts'), team: $('hud-team'), teamChip: $('hud-team-chip'),
  bossBar: $('boss-bar'), bossName: $('boss-name'), bossPct: $('boss-pct'), bossFill: $('boss-fill'), bossCry: $('boss-cry'), cryName: $('boss-cry-name'), cryLine: $('boss-cry-line'),
  xpFill: $('xp-fill'), xpLabel: $('xp-label'), odBtn: $('btn-overdrive'), odFill: $('od-fill'), odLabel: $('od-label'),
  waveBanner: $('wave-banner'), waveText: $('wave-text'),
  cardList: $('card-list'), cardTitle: $('card-title'), cardKicker: $('card-kicker'), rerollBtn: $('btn-reroll'),
};
const PAGES = {
  roadmap: $('scr-roadmap'), company: $('scr-company'), founders: $('scr-founders'), contracts: $('scr-contracts'),
  daily: $('scr-daily'), records: $('scr-records'), book: $('scr-book'), settings: $('scr-settings'),
};

const ICONS = {
  coin: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.6 10.1c.4-.7 1.3-1.1 2.4-1.1 1.4 0 2.4.7 2.4 1.7 0 2.3-4.8 1.3-4.8 3.6 0 1.1 1.1 1.7 2.4 1.7 1.1 0 2-.4 2.4-1.1"/>',
  play: '<path d="M8 5.2v13.6L19 12z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M8.5 5.5v13M15.5 5.5v13"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.6v3M12 18.4v3M2.6 12h3M18.4 12h3M5.4 5.4l2.1 2.1M16.5 16.5l2.1 2.1M18.6 5.4l-2.1 2.1M7.5 16.5l-2.1 2.1"/>',
  sound: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
  mute: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  back: '<path d="M14.5 5l-7 7 7 7"/>',
  map: '<path d="M3.5 6.5l5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2z"/><path d="M9 4.5v13M15 6.5v13"/>',
  wrench: '<path d="M14.5 4.5a4.5 4.5 0 0 0-4.3 5.8L4 16.5V20h3.5l6.2-6.2a4.5 4.5 0 0 0 5.8-4.3l-2.6 2.6-2.8-.7-.7-2.8z"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M2.8 19.5c.4-3.4 3-5.3 6.2-5.3s5.8 1.9 6.2 5.3"/><circle cx="17" cy="9" r="2.4"/><path d="M16.6 14.4c2.6.2 4.4 1.9 4.7 4.6"/>',
  file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 5.5H5v1.5a3 3 0 0 0 3 3M16 5.5h3v1.5a3 3 0 0 1-3 3M12 13v4M8.5 20h7M10 17h4"/>',
  book: '<path d="M4 5.5c2.8-.8 5.5-.6 8 1 2.5-1.6 5.2-1.8 8-1V19c-2.8-.8-5.5-.6-8 1-2.5-1.6-5.2-1.8-8-1z"/><path d="M12 6.5V20"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" fill="currentColor" stroke="none"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  star: '<path d="M12 3.6l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.8l5.9-.8z" fill="currentColor" stroke="none"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3.2 2"/>',
};
function icon(name) { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`; }
function paintIcons() {
  document.querySelectorAll('[data-ic]').forEach((el) => {
    const n = el.dataset.ic; if (!ICONS[n] && n !== 'sound') return;
    if (el.classList.contains('nav-btn')) el.insertAdjacentHTML('afterbegin', icon(n === 'sound' ? 'sound' : n));
    else if (el.id === 'btn-sound') return; // updated by updateSoundBtn
    else el.innerHTML = icon(n);
  });
}

/* =====================================================================
   Storage (OpenGame host storage via sdk.js, else localStorage)
   ===================================================================== */
const getSdk = () => globalThis.OpenDesignGameSDK;
function storeGet(k) {
  try {
    const host = globalThis.__ogSdkStorage;
    if (host && typeof host.getItem === 'function') return host.getItem(k);
    if (getSdk()?.storage) return null;
    const ls = globalThis.localStorage;
    return ls && typeof ls.getItem === 'function' ? ls.getItem(k) : null;
  } catch { return null; }
}
function storeSet(k, v) {
  try {
    const host = globalThis.__ogSdkStorage;
    if (host && typeof host.setItem === 'function') { host.setItem(k, v); return; }
    if (getSdk()?.storage) return;
    const ls = globalThis.localStorage;
    if (ls && typeof ls.setItem === 'function') ls.setItem(k, v);
  } catch { /* storage unavailable: the session still plays */ }
}

/* =====================================================================
   Session state
   ===================================================================== */
let save = L.defaultSave();
let screen = 'loading';        // loading | home | page | playing | results
let page = null;
let run = null;                // { state, cfg, opts, summary, result, recorded, musicMode }
let paused = false;
let finishing = false;
let renderer = null;
let rendererReady = false;
let preparedKey = '';
let attractOn = false;
let attractSeq = 0, playSeq = 0;
let botMode = false, botNoAutoOverdrive = false;
let testing = false;
let last = performance.now();
let acc = 0;
let overdriveQueued = false;
let drag = null;
const keys = Object.create(null);
const sfxAt = Object.create(null);
const hudCache = Object.create(null);
let cryTimer = 0, waveTimer = 0, flashTimer = 0;
let loadTarget = 0, loadShown = 0;

const VA = () => (typeof window !== 'undefined' ? window.VibeAudio : null);

function persist() {
  if (testing) return;
  try { storeSet(C.SAVE_KEY, JSON.stringify(save)); } catch { /* ignore quota errors */ }
}
function loadSave() {
  let raw = null;
  try { raw = storeGet(C.SAVE_KEY); } catch { raw = null; }
  save = L.normalizeSave(raw);
  L.ensureContracts(save);
}
function refreshAudio() {
  const va = VA(); if (!va) return;
  try {
    va.setMuted(!save.settings.sound);
    va.setMusicOn(!!save.settings.music);
    va.setFxOn(!!save.settings.fx);
  } catch { /* audio is optional */ }
  root.classList.toggle('rm', !!save.settings.reduceMotion);
}
function unlockAudio() { try { VA()?.unlock(); } catch { /* ignore */ } }
function setMusic(mode) { try { VA()?.playMusic(mode); } catch { /* ignore */ } }
function sfx(name, arg, gapMs = 0) {
  const va = VA(); if (!va) return;
  if (gapMs) { const now = performance.now(); if (now - (sfxAt[name] || 0) < gapMs) return; sfxAt[name] = now; }
  try { va.sfx(name, arg); } catch { /* ignore */ }
}
function haptic(pattern) {
  if (!save.settings.haptics) return;
  try { navigator.vibrate?.(pattern); } catch { /* not supported */ }
}

/* =====================================================================
   Small UI helpers
   ===================================================================== */
function pop(text, cls = '', topPct = 46) {
  const el = document.createElement('div');
  el.className = 'pop ' + cls; el.style.top = topPct + '%'; el.textContent = text;
  E.pops.appendChild(el);
  while (E.pops.children.length > 8) E.pops.firstChild.remove();
  setTimeout(() => el.remove(), 1100);
}
function toast(html, ms = 2400) {
  const el = document.createElement('div'); el.className = 'toast'; el.innerHTML = html;
  E.toasts.appendChild(el);
  while (E.toasts.children.length > 3) E.toasts.firstChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 280); }, ms);
}
function flash(color, amt = 0.5) {
  if (save.settings.reduceMotion) return;
  E.flash.style.transition = 'none'; E.flash.style.background = color; E.flash.style.opacity = String(amt);
  requestAnimationFrame(() => { E.flash.style.transition = 'opacity .38s ease-out'; E.flash.style.opacity = '0'; });
  clearTimeout(flashTimer); flashTimer = 0;
}
function fmtTime(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
function setLoad(p, label) {
  loadTarget = clamp(Number(p) || 0, 0, 1);
  if (label) E.loadStatus.textContent = label;
  const pct = Math.round(loadTarget * 100);
  E.loadFill.style.width = pct + '%'; E.loadPct.textContent = pct + '%';
}
function showLoad(show, label) {
  E.load.classList.toggle('hidden', !show);
  if (show) { E.loadError.classList.add('hidden'); E.loadRetry.classList.add('hidden'); if (label) E.loadStatus.textContent = label; }
}
function setLoadError(err) {
  console.warn('[headcount] load error', err);
  E.loadError.classList.remove('hidden'); E.loadRetry.classList.remove('hidden');
  E.loadStatus.textContent = 'Could not load';
  E.loadFill.style.width = '0%'; E.loadPct.textContent = '0%';
}
function starsHtml(n, max = 3) {
  let h = '';
  for (let i = 0; i < max; i++) h += `<svg class="${i < n ? 'on' : ''}" viewBox="0 0 24 24" fill="none" stroke="none" aria-hidden="true">${ICONS.star}</svg>`;
  return h;
}
function walletHtml() { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.6 10.1c.4-.7 1.3-1.1 2.4-1.1 1.4 0 2.4.7 2.4 1.7 0 2.3-4.8 1.3-4.8 3.6 0 1.1 1.1 1.7 2.4 1.7 1.1 0 2-.4 2.4-1.1"/></svg><b>${save.credits}</b>`; }

function modeLabelOf(cfg) {
  if (cfg.daily) return 'Daily Crisis';
  const t = clamp(Math.floor(Number(cfg.overtime) || 0), 0, 3);
  return t > 0 ? 'Overtime ' + ROMAN[t] : 'Standard shift';
}

/* =====================================================================
   Home target (what the Play button starts)
   ===================================================================== */
function homeTarget() {
  const allCleared = C.OFFICE_IDS.every((id) => save.offices[id].cleared);
  if (!allCleared) return { officeId: L.nextOfficeId(save), overtime: 0, allCleared: false };
  for (const id of C.OFFICE_IDS) {
    const o = save.offices[id];
    if ((o.overtime || 0) < 3) return { officeId: id, overtime: (o.overtime || 0) + 1, allCleared: true };
  }
  return { officeId: C.OFFICE_IDS[C.OFFICE_IDS.length - 1], overtime: 3, allCleared: true };
}

/* =====================================================================
   Screens
   ===================================================================== */
function hideSheets() {
  E.pause.classList.add('hidden'); E.win.classList.add('hidden'); E.loss.classList.add('hidden'); E.cards.classList.add('hidden');
}
function showHome() {
  E.home.classList.remove('hidden'); E.hud.classList.add('hidden'); E.cards.classList.add('hidden');
  E.pause.classList.add('hidden'); E.win.classList.add('hidden'); E.loss.classList.add('hidden');
  Object.values(PAGES).forEach((p) => p.classList.add('hidden'));
}
function renderHome() {
  const t = homeTarget();
  const office = C.OFFICE_BY_ID[t.officeId];
  const cleared = C.OFFICE_IDS.filter((id) => save.offices[id].cleared).length;
  const stars = L.totalStars(save);
  $('home-wallet').innerHTML = walletHtml();
  $('home-rank').textContent = office.name;
  $('home-rank-next').textContent = t.overtime > 0 ? `Overtime ${ROMAN[t.overtime]} · +${Math.round((C.TUNING.overtimeCreditMul[t.overtime] - 1) * 100)}% credits` : '3 waves and a boss';
  $('home-rank-fill').style.width = Math.round((stars / 18) * 100) + '%';
  $('home-cleared').textContent = cleared + ' / 6';
  $('home-stars').textContent = stars + ' / 18';
  $('home-best').textContent = String(save.best || 0);
  $('home-next-label').textContent = t.overtime > 0 ? 'Next overtime' : (cleared > 0 ? 'Next shift' : 'First shift');
  $('home-sub').textContent = t.overtime > 0 ? 'Every standard office is clear. Overtime is harder and pays more.' : office.tagline + '.';
  $('btn-play').innerHTML = icon('play') + '<span>Play ' + esc(office.name) + '</span>';
  $('home-log').textContent = `${office.name} · ${save.totals.shifts} shift${save.totals.shifts === 1 ? '' : 's'} · ${stars} star${stars === 1 ? '' : 's'}`;
  updateSoundBtn();
}
function updateSoundBtn() {
  const b = $('btn-sound'); if (!b) return;
  b.innerHTML = icon(save.settings.sound ? 'sound' : 'mute');
  b.classList.toggle('off', !save.settings.sound);
  b.setAttribute('aria-label', save.settings.sound ? 'Mute sound' : 'Unmute sound');
}

async function goHome() {
  playSeq++;
  run = null; paused = false; finishing = false; botMode = false; drag = null; overdriveQueued = false;
  for (const k of Object.keys(keys)) keys[k] = false;
  screen = 'home'; page = null;
  showHome(); showLoad(false);
  renderHome(); refreshAudio();
  setMusic('menu');
  prepareAttract(false);
}

function openPage(name) {
  if (!PAGES[name]) return false;
  if (screen === 'playing' || screen === 'results') { if (screen === 'playing') setPaused(true); }
  page = name; screen = 'page';
  E.home.classList.add('hidden'); E.hud.classList.add('hidden');
  hideSheets(); showLoad(false);
  Object.entries(PAGES).forEach(([k, el]) => el.classList.toggle('hidden', k !== name));
  const fn = { roadmap: renderRoadmap, company: renderCompany, founders: renderFounders, contracts: renderContracts, daily: renderDaily, records: renderRecords, book: () => {}, settings: renderSettings }[name];
  fn(); setMusic('menu');
  PAGES[name].querySelector('.page-body')?.scrollTo?.(0, 0);
  return true;
}
function closePage() {
  if (screen !== 'page') return false;
  page = null; screen = 'home';
  Object.values(PAGES).forEach((p) => p.classList.add('hidden'));
  E.home.classList.remove('hidden'); renderHome(); setMusic('menu');
  return true;
}

/* ---------- roadmap ---------- */
function renderRoadmap() {
  $('roadmap-wallet').innerHTML = walletHtml();
  const list = $('roadmap-list'); list.replaceChildren();
  C.OFFICES.forEach((office, i) => {
    const o = save.offices[office.id];
    const unlocked = L.officeUnlocked(save, office.id);
    const row = document.createElement('div');
    row.className = 'off-row' + (unlocked ? '' : ' locked');
    const boss = C.BOSS_BY_ID[office.boss];
    let btns = '';
    if (!unlocked) {
      const prev = C.OFFICES[i - 1];
      btns = `<button class="off-btn locked" disabled>Clear ${esc(prev.name)} to unlock</button>`;
    } else {
      const isNext = L.nextOfficeId(save) === office.id && !o.cleared;
      btns = `<button class="off-btn${isNext ? ' main' : ''}" data-office="${office.id}" data-ot="0" type="button">${o.cleared ? 'Replay' : 'Play'}${o.bestTime ? `<small>best ${fmtTime(o.bestTime)}</small>` : '<small>3 waves + boss</small>'}</button>`;
      for (let t = 1; t <= 3; t++) {
        const can = !!o.cleared; const done = (o.overtime || 0) >= t;
        btns += `<button class="off-btn${done ? '' : ''}${can ? '' : ' locked'}" data-office="${office.id}" data-ot="${t}" type="button" ${can ? '' : 'disabled'}>${done ? '✓ ' : ''}Overtime ${ROMAN[t]}<small>${can ? (t === 3 && o.crown ? 'crown earned' : '×' + C.TUNING.overtimeCreditMul[t] + ' credits') : 'clear first'}</small></button>`;
      }
    }
    row.innerHTML = `
      <div class="off-top">
        <div><div class="off-name">${i + 1}/6 · ${esc(office.name)}</div><div class="off-tag">${esc(office.tagline)} · Boss: ${esc(boss ? boss.name : '')}</div></div>
        <span class="chip ${o.cleared ? 'good' : unlocked ? '' : 'lock'}">${o.crown ? 'Crowned' : o.cleared ? 'Cleared' : unlocked ? 'Open' : 'Locked'}</span>
      </div>
      <div class="off-meta"><span class="stars" aria-label="${o.stars} of 3 stars">${starsHtml(o.stars)}</span><span class="chip">Best ${o.bestScore || 0}</span><span class="chip">Par ${fmtTime(office.par)}</span>${o.flawless ? '<span class="chip good">Flawless</span>' : ''}</div>
      <div class="off-btns">${btns}</div>`;
    list.appendChild(row);
  });
}

/* ---------- company ---------- */
function renderCompany() {
  $('company-wallet').innerHTML = walletHtml();
  const grid = $('up-list'); grid.replaceChildren();
  for (const u of C.UPGRADES) {
    const owned = save.upgrades[u.id] || 0;
    const maxed = owned >= u.max;
    const cost = L.upgradeCost(u.id, owned);
    const can = !maxed && save.credits >= cost;
    const el = document.createElement('div');
    el.className = 'up' + (maxed ? ' maxed' : '');
    let pips = '';
    for (let i = 0; i < u.max; i++) pips += `<i class="${i < owned ? 'on' : ''}"></i>`;
    el.innerHTML = `
      <div class="up-top"><span class="up-lv">Lv ${owned} / ${u.max}</span><span class="pips">${pips}</span></div>
      <div class="up-name">${esc(u.name)}</div>
      <div class="up-eff">${esc(u.desc)}</div>
      <button class="up-buy${can ? ' can' : ''}" data-buy="${u.id}" type="button" ${can ? '' : 'disabled'}>
        ${maxed ? '<span>Maxed</span>' : `<span class="cost">${icon('coin')}${cost}</span><span>${can ? 'Buy' : 'Need more'}</span>`}
      </button>`;
    grid.appendChild(el);
  }
}
function buyUpgrade(id) {
  const res = L.buyUpgrade(save, id);
  if (!res.ok) { sfx('deny'); return false; }
  persist(); sfx('coin'); renderCompany();
  if (screen === 'page') PAGES.company && ($('company-wallet').innerHTML = walletHtml());
  return true;
}

/* ---------- founders ---------- */
function renderFounders() {
  const stars = L.totalStars(save);
  $('founders-stars').textContent = stars + ' / 12 stars';
  const list = $('founder-list'); list.replaceChildren();
  for (const f of C.FOUNDERS) {
    const unlocked = save.founders.includes(f.id);
    const sel = save.founder === f.id;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'founder-row' + (sel ? ' sel' : '') + (unlocked ? '' : ' locked');
    b.dataset.founder = f.id; b.disabled = !unlocked;
    const tag = sel ? 'Selected' : unlocked ? 'Choose' : `${f.unlockStars} stars to unlock`;
    b.innerHTML = `<span class="f-av">${esc(f.name.replace('The ', '').slice(0, 1))}</span><span class="f-txt"><b>${esc(f.name)}</b><em>${esc(f.title)} · ${esc(tag)}</em><span>${esc(f.desc)}</span></span><span class="chip ${sel ? 'good' : unlocked ? '' : 'lock'}">${unlocked ? (sel ? 'Active' : 'Open') : 'Locked'}</span>`;
    list.appendChild(b);
  }
}
function pickFounder(id) {
  if (!L.selectFounder(save, id)) { sfx('deny'); return false; }
  persist(); sfx('click'); renderFounders(); renderHome();
  attractOn = false; prepareAttract(false);
  return true;
}

/* ---------- contracts ---------- */
function renderContracts() {
  $('contracts-wallet').innerHTML = walletHtml();
  L.ensureContracts(save);
  const list = $('contract-list'); list.replaceChildren();
  save.contracts.active.forEach((c, i) => {
    const ready = c.progress >= c.target && !c.claimed;
    const row = document.createElement('div');
    row.className = 'con-row' + (c.progress >= c.target ? ' done' : '');
    row.innerHTML = `
      <div class="con-top"><b>${esc(L.contractText(c))}</b><span>${c.progress} / ${c.target}</span></div>
      <div class="bar"><span style="width:${Math.round((c.progress / c.target) * 100)}%"></span></div>
      <div class="con-foot"><span class="con-reward">${icon('coin')} ${c.reward} credits</span>
        <button class="con-claim" data-claim="${i}" type="button" ${ready ? '' : 'disabled'}>${c.claimed ? 'Claimed' : ready ? 'Claim' : 'In progress'}</button></div>`;
    list.appendChild(row);
  });
}
function claimContract(i) {
  const res = L.claimContract(save, i);
  if (!res.ok) { sfx('deny'); return false; }
  persist(); sfx('coin'); renderContracts();
  if (res.refreshed) toast('All three contracts claimed. A fresh set is in.');
  return true;
}

/* ---------- daily ---------- */
function renderDaily() {
  const d = L.dailyFor(TODAY());
  const office = C.OFFICE_BY_ID[d.officeId];
  $('daily-date').textContent = d.date;
  $('daily-office').textContent = office.name;
  $('daily-best').textContent = String(save.daily.date === d.date ? save.daily.best : 0);
  $('daily-streak').textContent = save.daily.streak + (save.daily.streak === 1 ? ' day' : ' days');
  const ul = $('daily-mods'); ul.replaceChildren();
  for (const m of d.mods) {
    const def = C.DAILY_MOD_BY_ID[m]; if (!def) continue;
    const li = document.createElement('li'); li.innerHTML = `<b>${esc(def.name)}.</b> ${esc(def.desc)}`; ul.appendChild(li);
  }
  const paid = save.daily.paidDate === d.date;
  $('daily-pay').innerHTML = `Same office, same modifiers and same seed for everyone today. It runs on the standard loadout without company upgrades and with any founder. ${paid ? 'Today&rsquo;s credits are already paid; a better score updates your best.' : 'The first finished attempt pays credits from your score.'}`;
}

/* ---------- records ---------- */
function renderRecords() {
  const t = save.totals;
  const cells = [
    ['Shifts', t.shifts], ['Enemies defeated', t.kills], ['Bosses defeated', t.bossKills],
    ['Overdrives', t.overdrives], ['Cards picked', t.cardsPicked], ['Hires gained', t.hires],
    ['Flawless clears', t.flawless], ['Daily best streak', save.daily.streak], ['Credits earned', t.creditsEarned],
  ];
  $('rec-grid').innerHTML = cells.map(([k, v]) => `<div class="rec-cell"><span>${esc(k)}</span><b>${Number(v) || 0}</b></div>`).join('');
  const enemies = [...Object.keys(C.ENEMIES).map((k) => [C.ENEMIES[k].name, save.records.enemies[k] || 0]), ...Object.keys(C.BOSSES).map((k) => [C.BOSSES[k].name, save.records.enemies[k] || 0])];
  $('rec-enemies').innerHTML = enemies.map(([k, v]) => `<div class="rec-cell"><span>${esc(k)}</span><b>${v}</b></div>`).join('');
  $('rec-ach-count').textContent = save.achievements.length + ' / ' + C.ACHIEVEMENTS.length;
  $('rec-ach').innerHTML = C.ACHIEVEMENTS.map((a) => {
    const on = save.achievements.includes(a.id);
    return `<div class="ach ${on ? 'on' : 'off'}"><span class="ach-ic">${icon(on ? 'check' : 'lock')}</span><span class="ach-txt"><b>${esc(a.name)}</b><span>${esc(a.desc)}</span></span></div>`;
  }).join('');
}

/* ---------- settings ---------- */
function renderSettings() {
  document.querySelectorAll('.toggle[data-set]').forEach((el) => {
    const k = el.dataset.set; el.setAttribute('aria-pressed', String(!!save.settings[k]));
  });
  const box = $('reset-actions'), conf = $('reset-confirm');
  if (box) box.classList.remove('hidden'); if (conf) conf.classList.add('hidden');
}
function setSetting(key, val) {
  if (!(key in save.settings)) return false;
  save.settings[key] = !!val; persist(); refreshAudio(); updateSoundBtn();
  if (screen === 'page' && page === 'settings') renderSettings();
  return save.settings[key];
}
function resetProgress() {
  const keep = { ...save.settings };
  save = L.defaultSave(); save.settings = keep; L.ensureContracts(save);
  persist(); refreshAudio(); attractOn = false;
  if (screen === 'page') openPage('settings'); else if (screen === 'home') { renderHome(); prepareAttract(false); }
  return true;
}

/* =====================================================================
   Loading the 3D scene
   ===================================================================== */
async function prepareAttract(withLoad) {
  if (!rendererReady || !renderer) return false;
  const t = homeTarget();
  const officeId = t.officeId, founderId = save.founder;
  const bossKey = C.OFFICE_BY_ID[officeId].boss;
  const key = [officeId, founderId, bossKey].join('|');
  const seq = ++attractSeq;
  attractOn = false;
  try {
    if (preparedKey !== key) {
      if (withLoad) setLoad(0.08, 'Building ' + C.OFFICE_BY_ID[officeId].name);
      await renderer.prepare(officeId, founderId, bossKey, withLoad ? (p, l) => setLoad(p, l) : null);
      if (seq !== attractSeq) return false;
      preparedKey = key;
    }
    if (seq !== attractSeq || (screen !== 'home' && screen !== 'loading')) return false;
    renderer.startAttract(founderId, officeId);
    renderer.resize();
    attractOn = true;
  } catch (e) { setLoadError(e); return false; }
  return true;
}

/* =====================================================================
   Shift flow
   ===================================================================== */
async function beginShift(opts = {}) {
  if (!rendererReady || !renderer) return false;
  unlockAudio();
  const seq = ++playSeq;
  let cfg;
  if (opts.daily) {
    const d = L.dailyFor(opts.dailyDate || TODAY());
    cfg = L.runConfig(save, d.officeId, 0, d, d.seed);
  } else {
    const officeId = C.OFFICE_BY_ID[opts.officeId] ? opts.officeId : L.nextOfficeId(save);
    if (!opts.force && !L.officeUnlocked(save, officeId)) return false;
    const ot = clamp(Math.floor(Number(opts.overtime) || 0), 0, 3);
    const seed = ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0) || 1;
    cfg = L.runConfig(save, officeId, ot, null, seed);
  }
  const office = C.OFFICE_BY_ID[cfg.officeId];
  const playOpts = opts.daily ? { daily: true } : { officeId: cfg.officeId, overtime: cfg.overtime };
  // pause the lobby while the office loads
  const prevScreen = screen;
  if (prevScreen === 'playing' || prevScreen === 'results') { /* restart from pause/sheet */ }
  attractOn = false;
  showLoad(true, 'Opening ' + office.name);
  E.loadFill.style.width = '0%'; E.loadPct.textContent = '0%';
  setLoad(0.06, 'Opening ' + office.name);
  setMusic('');
  try {
    await renderer.prepare(cfg.officeId, cfg.founder, office.boss, (p, l) => setLoad(p, l));
  } catch (e) { setLoadError(e); return false; }
  if (seq !== playSeq) return false;
  preparedKey = [cfg.officeId, cfg.founder, office.boss].join('|');
  const state = A.createRun(cfg);
  run = { state, cfg, opts: playOpts, summary: null, result: null, recorded: false, musicMode: 'run' };
  paused = false; finishing = false; botMode = false; overdriveQueued = false; drag = null; acc = 0; hiddenCards = false;
  for (const k of Object.keys(keys)) keys[k] = false;
  for (const k of Object.keys(hudCache)) delete hudCache[k];
  renderer.beginRun(state); renderer.resize(); renderer.clearFx();
  hideSheets(); showLoad(false);
  E.home.classList.add('hidden');
  Object.values(PAGES).forEach((p) => p.classList.add('hidden'));
  E.hud.classList.remove('hidden');
  E.bossBar.classList.add('hidden'); E.bossCry.classList.add('hidden');
  screen = 'playing';
  refreshHud(true);
  setMusic('run');
  toast(`${esc(office.name)} · ${esc(modeLabelOf(cfg))}`, 2000);
  try { canvas.focus({ preventScroll: true }); } catch { /* ignore */ }
  return true;
}
let hiddenCards = false;
// True only while runSelfTests() is executing: simulation, input and DOM keep running, WebGL draws pause.
let renderSuspended = false;

function setPaused(p) {
  if (screen !== 'playing' || !run) return false;
  if (run.state.status !== 'playing') return false;
  const next = !!p; if (next === paused) return paused;
  paused = next;
  if (paused) {
    $('pause-office').textContent = run.state.office.name + ' · ' + modeLabelOf(run.cfg);
    E.pause.classList.remove('hidden'); drag = null; setMusic('');
  } else {
    E.pause.classList.add('hidden'); last = performance.now(); acc = 0;
    setMusic(run.state.bossSpawned ? 'battle' : 'run');
  }
  return paused;
}

/* ---------- cards ---------- */
function cardsOpen() { return !E.cards.classList.contains('hidden'); }
function showCards() {
  const st = run?.state; if (!st || st.status !== 'card') return;
  E.cards.classList.remove('hidden'); renderCards(); sfx('card'); haptic(10);
}
function renderCards() {
  const st = run.state;
  $('card-kicker').textContent = 'Level ' + st.level + (st.pendingLevels > 1 ? ' · ' + st.pendingLevels + ' picks queued' : '');
  E.cardTitle.textContent = 'Pick a card';
  E.cardList.replaceChildren();
  st.cardChoices.forEach((id, i) => {
    const c = C.CARD_BY_ID[id]; if (!c) return;
    const lv = st.cards[id] || 0;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'draft-card' + (c.rarity === 'rare' ? ' rare' : ''); b.dataset.card = id;
    b.innerHTML = `<span class="dc-top"><span class="dc-name">${esc(c.name)}</span><span class="chip ${c.rarity === 'rare' ? 'rare' : ''}">${c.rarity === 'rare' ? 'Rare' : 'Standard'}${lv ? ' · Lv ' + (lv + 1) : ''}</span></span><span class="dc-desc">${esc(c.desc)}</span>`;
    b.addEventListener('click', () => pickCard(i));
    E.cardList.appendChild(b);
  });
  E.rerollBtn.disabled = st.rerolls <= 0;
  E.rerollBtn.textContent = st.rerolls > 0 ? `Reroll (${st.rerolls}) · ${st.rerollCards} new cards` : 'No rerolls left';
}
function pickCard(i) {
  const st = run?.state; if (!st || st.status !== 'card') return false;
  const id = st.cardChoices[i]; if (!id) return false;
  if (!A.applyCardPick(st, id)) return false;
  if (st.status === 'card') { renderCards(); sfx('card'); }
  else { E.cards.classList.add('hidden'); pop('+' + C.CARD_BY_ID[id].name, 'small gold', 40); sfx('levelUp'); acc = 0; }
  refreshHud(true);
  return true;
}
function rerollCards() {
  const st = run?.state; if (!st || st.status !== 'card') return false;
  if (!A.rerollOffer(st)) { sfx('deny'); return false; }
  renderCards(); sfx('reroll'); return true;
}

/* ---------- results ---------- */
function finishShift() {
  const st = run.state; const won = st.status === 'won';
  finishing = true; hiddenCards = true;
  E.cards.classList.add('hidden');
  const summary = A.runSummary(st);
  let res;
  try { res = L.recordShift(save, summary, TODAY()); } catch (e) { console.error('[headcount] recordShift failed', e); res = { credits: 0, newStars: 0, firstClear: false, unlockedFounders: [], achievements: [], contractsDone: 0 }; }
  run.summary = summary; run.result = res; run.recorded = true;
  persist(); refreshAudio();
  screen = 'results';
  sfx(won ? 'win' : 'lose'); haptic(won ? [30, 50, 50] : 90);
  setMusic(won ? 'win' : 'lose');
  const office = C.OFFICE_BY_ID[summary.officeId];
  if (won) fillWinSheet(office, summary, res); else fillLossSheet(office, summary, res);
  E.hud.classList.add('hidden');
}

function fillWinSheet(office, sum, res) {
  const daily = !!sum.daily; const tier = clamp(Number(sum.overtime) || 0, 0, 3);
  const stars = daily || tier > 0 ? 0 : L.starsFor(true, sum.flawless, sum.seconds, office.par);
  $('win-office').textContent = office.name + ' · ' + (daily ? 'Daily Crisis' : tier > 0 ? 'Overtime ' + ROMAN[tier] : 'Standard shift');
  const badge = $('win-badge'); badge.classList.toggle('hidden', !daily); badge.textContent = daily ? 'Daily' : '';
  $('win-badge').className = 'badge' + (tier > 0 && !daily ? ' dark' : '') + (daily ? '' : ' hidden');
  if (!daily && tier > 0) { badge.classList.remove('hidden'); badge.textContent = 'Overtime ' + ROMAN[tier]; }
  $('win-title').textContent = daily ? 'Crisis cleared' : tier > 0 ? 'Overtime cleared' : 'Shift cleared';
  const g = $('win-grade');
  g.textContent = daily ? 'DC' : tier > 0 ? 'OT' : ['', 'C', 'B', 'A'][stars] || 'A';
  g.style.setProperty('--gc', (!daily && tier === 0 && stars >= 3) || tier === 3 ? '#8f5a12' : '#1e6b56');
  $('win-credits').textContent = '+' + (res.credits || 0);
  $('win-kills').textContent = String(sum.kills || 0);
  $('win-team').textContent = String(sum.teamPeak || 0);
  $('win-time').textContent = fmtTime(sum.seconds);
  const sb = $('win-stars');
  if (daily) sb.innerHTML = `<span style="margin-left:0">Daily score ${sum.score}${save.daily.best > sum.score ? ' · best today ' + save.daily.best : ''}</span>`;
  else if (tier > 0) sb.innerHTML = `<span style="margin-left:0">Overtime ${ROMAN[tier]} pays ×${C.TUNING.overtimeCreditMul[tier]} credits${tier === 3 ? ' and keeps the crown.' : '.'}</span>`;
  else sb.innerHTML = starsHtml(stars) + `<span>${stars} of 3 stars this attempt · ${save.offices[office.id].stars} banked</span>`;
  const boss = C.BOSS_BY_ID[office.boss];
  $('win-note').innerHTML = `<b>${esc(boss ? boss.name : 'The boss')}</b> is out. ${sum.flawless ? 'Flawless: no hearts lost. ' : ''}${sum.seconds <= office.par ? 'Under par time. ' : 'Par is ' + fmtTime(office.par) + '. '}Level ${sum.level}, ${sum.cardsPicked} card${sum.cardsPicked === 1 ? '' : 's'} picked.`;
  const ul = $('win-unlocks'); const items = [];
  if (res.newStars > 0) items.push(`<li>${icon('star')}<span><b>+${res.newStars} roadmap star${res.newStars === 1 ? '' : 's'}</b> banked. Stars unlock founders.</span></li>`);
  if (res.firstClear) {
    const idx = C.OFFICE_IDS.indexOf(office.id); const next = C.OFFICE_BY_ID[C.OFFICE_IDS[idx + 1]];
    if (next) items.push(`<li>${icon('check')}<span>New office unlocked: <b>${esc(next.name)}</b></span></li>`);
    if (!daily) items.push(`<li>${icon('check')}<span>Overtime I for ${esc(office.name)} is open.</span></li>`);
  }
  for (const f of res.unlockedFounders || []) { const fd = C.FOUNDER_BY_ID[f]; if (fd) items.push(`<li>${icon('users')}<span>New founder: <b>${esc(fd.name)}</b> · ${esc(fd.title)}</span></li>`); }
  for (const a of res.achievements || []) { const ad = C.ACHIEVEMENTS.find((x) => x.id === a); if (ad) items.push(`<li>${icon('trophy')}<span>Achievement unlocked: <b>${esc(ad.name)}</b></span></li>`); }
  L.ensureContracts(save);
  for (const c of save.contracts.active) if (!c.claimed && c.progress >= c.target) items.push(`<li>${icon('file')}<span>Contract ready to claim: <b>${esc(L.contractText(c))}</b></span></li>`);
  ul.innerHTML = items.join(''); ul.classList.toggle('hidden', items.length === 0);
  // next button
  const nb = $('btn-win-next'); let next = null;
  if (!daily) {
    if (tier === 0) {
      const t = homeTarget(); next = t.officeId !== office.id || t.overtime > 0 ? t : null;
      if (!next) next = { officeId: office.id, overtime: 0 };
    } else if (tier < 3) next = { officeId: office.id, overtime: tier + 1 };
    else {
      const other = C.OFFICE_IDS.find((id) => !save.offices[id].crown);
      next = other ? { officeId: other, overtime: 3 } : null;
    }
  }
  if (next) {
    nb.classList.remove('hidden');
    nb.dataset.office = next.officeId; nb.dataset.ot = String(next.overtime);
    nb.innerHTML = 'Play ' + esc(C.OFFICE_BY_ID[next.officeId].name) + (next.overtime > 0 ? ' · Overtime ' + ROMAN[next.overtime] : '');
  } else { nb.classList.add('hidden'); nb.dataset.office = ''; }
  E.win.classList.remove('hidden');
}

function fillLossSheet(office, sum, res) {
  const daily = !!sum.daily; const tier = clamp(Number(sum.overtime) || 0, 0, 3);
  $('loss-office').textContent = office.name + ' · ' + (daily ? 'Daily Crisis' : tier > 0 ? 'Overtime ' + ROMAN[tier] : 'Standard shift');
  const badge = $('loss-badge'); badge.className = 'badge' + (tier > 0 && !daily ? ' dark' : '') + (daily || tier > 0 ? '' : ' hidden');
  badge.textContent = daily ? 'Daily' : tier > 0 ? 'Overtime ' + ROMAN[tier] : '';
  $('loss-title').textContent = daily ? 'Crisis over' : 'Shift over';
  const boss = C.BOSS_BY_ID[office.boss];
  const st = run.state;
  const who = st.bossSpawned && boss ? `The ${boss.name} is still standing.` : `The horde overran the desk before ${boss ? boss.name : 'the boss'} arrived.`;
  $('loss-line').innerHTML = `${esc(who)} You reached level <b>${sum.level}</b> with <b>${sum.kills}</b> kills. Draft hire and damage cards early, and spend credits in Company.`;
  $('loss-credits').textContent = '+' + (res.credits || 0);
  $('loss-kills').textContent = String(sum.kills || 0);
  $('loss-level').textContent = String(sum.level || 1);
  $('loss-time').textContent = fmtTime(sum.seconds);
  E.loss.classList.remove('hidden');
}

/* =====================================================================
   HUD + events
   ===================================================================== */
function setHud(key, el, prop, val) {
  if (hudCache[key] === val) return;
  hudCache[key] = val;
  if (prop === 'text') el.textContent = val; else if (prop === 'html') el.innerHTML = val; else if (prop === 'width') el.style.width = val;
  else if (prop === 'class') el.className = val;
}
function refreshHud(force) {
  const st = run?.state; if (!st) return;
  const s = st.stats, cfg = run.cfg;
  setHud('office', E.office, 'text', st.office.name);
  setHud('mode', E.mode, 'text', modeLabelOf(cfg));
  const waveTxt = st.bossSpawned ? 'Boss fight' : `Wave ${Math.min(3, st.waveIdx + 1)} of 3`;
  setHud('wave', E.wave, 'text', waveTxt);
  // hearts
  const hpKey = st.hp + '/' + s.maxHp;
  if (hudCache.hp !== hpKey) {
    hudCache.hp = hpKey;
    let h = '';
    for (let i = 0; i < s.maxHp; i++) h += `<svg class="${i < st.hp ? 'h-on' : 'h-off'}" viewBox="0 0 24 24" aria-hidden="true">${ICONS.heart}</svg>`;
    E.hearts.innerHTML = h;
  }
  // team
  const teamN = st.teamPos.length;
  if (hudCache.team !== teamN) { hudCache.team = teamN; E.team.textContent = String(teamN); E.teamChip.classList.remove('bump'); void E.teamChip.offsetWidth; if (teamN > 0) E.teamChip.classList.add('bump'); }
  // xp
  setHud('xpW', E.xpFill, 'width', Math.round(clamp(st.xp / st.xpNeed, 0, 1) * 100) + '%');
  setHud('xpL', E.xpLabel, 'text', 'Lv ' + st.level + (st.pendingLevels > 1 ? ' · ' + st.pendingLevels : ''));
  // momentum
  const od = E.odBtn;
  if (st.overdriveT > 0) {
    const dur = Math.max(0.5, s.overdriveDur);
    const pct = Math.round(clamp(st.overdriveT / dur, 0, 1) * 100);
    setHud('odF', E.odFill, 'width', pct + '%');
    setHud('odC', od, 'class', 'active'); if (od.disabled) od.disabled = true;
    setHud('odL', E.odLabel, 'text', 'Overdrive ' + st.overdriveT.toFixed(1) + 's');
  } else {
    const ready = st.momentum >= 100;
    setHud('odF', E.odFill, 'width', Math.round(clamp(st.momentum, 0, 100)) + '%');
    setHud('odC', od, 'class', ready ? 'ready' : ''); if (od.disabled === ready) od.disabled = !ready;
    setHud('odL', E.odLabel, 'text', ready ? 'Momentum ready' : 'Momentum ' + Math.floor(st.momentum) + '%');
  }
  // boss bar
  const b = st.boss;
  if (b && b.st !== 'dead' && !st.bossIntroT) {
    if (E.bossBar.classList.contains('hidden')) E.bossBar.classList.remove('hidden');
    setHud('bossName', E.bossName, 'text', st.bossDef ? st.bossDef.name + (b.phase === 2 ? ' · phase 2' : '') : 'Boss');
    setHud('bossPct', E.bossPct, 'text', Math.max(0, Math.ceil((b.hp / b.maxHp) * 100)) + '%');
    setHud('bossW', E.bossFill, 'width', clamp((b.hp / b.maxHp) * 100, 0, 100).toFixed(1) + '%');
    const cls = 'boss-bar' + (b.phase === 2 ? ' p2' : '');
    if (E.bossBar.className !== cls) E.bossBar.className = cls;
  } else if (!E.bossBar.classList.contains('hidden') && (!b || b.st === 'dead')) {
    E.bossBar.classList.add('hidden');
  }
  // music follows the boss
  if (!paused) {
    const want = st.bossSpawned ? 'battle' : 'run';
    if (run.musicMode !== want) { run.musicMode = want; setMusic(want); }
  }
}

function showWave(text) {
  E.waveText.textContent = text;
  E.waveBanner.classList.remove('hidden');
  E.waveBanner.style.animation = 'none'; void E.waveBanner.offsetWidth; E.waveBanner.style.animation = '';
  clearTimeout(waveTimer); waveTimer = setTimeout(() => E.waveBanner.classList.add('hidden'), 1650);
}
function showBossCry(name, intro) {
  E.cryName.textContent = name; E.cryLine.textContent = intro || '';
  E.bossCry.classList.remove('hidden');
  clearTimeout(cryTimer); cryTimer = setTimeout(() => E.bossCry.classList.add('hidden'), 2800);
}

function onEvents(evs) {
  for (const e of evs) {
    switch (e.type) {
      case 'hurt':
        sfx('heart'); haptic(45); flash('radial-gradient(circle at 50% 55%, rgba(255,80,50,0) 30%, rgba(255,60,40,.55) 100%)', 0.75);
        pop('−1 heart', 'small red', 52); break;
      case 'parachute': sfx('ready'); pop('Golden Parachute', 'small gold', 50); break;
      case 'kill': sfx('kill', e.big, 55); break;
      case 'hit': if (e.crit) sfx('crit', null, 80); break;
      case 'bossHit': if (e.crit) sfx('crit', null, 90); break;
      case 'shot': sfx('shot', null, 70); break;
      case 'pickup':
        if (e.kind === 'coffee') { sfx('coffee'); pop('+1 heart', 'small gold', 46); haptic(15); } else sfx('pickup', null, 70);
        break;
      case 'overdrive': sfx('overdrive'); haptic([25, 25, 45]); pop('Overdrive', 'gold', 42); flash('radial-gradient(circle at 50% 55%, rgba(255,150,80,.42) 0%, rgba(255,110,60,0) 65%)', 0.8); break;
      case 'overtime': sfx('ready'); pop('Overtime', 'small orange', 44); break;
      case 'wave': if (e.wave > 1) { showWave('Wave ' + e.wave + ' of 3'); sfx('wave'); } break;
      case 'bossIntro': showBossCry(e.name, e.intro); sfx('bossIntro'); haptic([30, 40, 60]); break;
      case 'bossPhase': pop('Phase 2', 'red', 40); sfx('bossIntro'); haptic(60); break;
      case 'bossDie': sfx('bossDie'); haptic([40, 40, 90]); flash('radial-gradient(circle at 50% 50%, rgba(255,220,180,.5) 0%, rgba(255,150,80,0) 70%)', 0.9); break;
      case 'enemyShoot': sfx('shot', null, 110); break;
      case 'pingWindup': case 'suitWindup': sfx('dash', null, 120); break;
      case 'hazard': sfx('hazard', null, 200); break;
      case 'slam': sfx('hit', null, 80); haptic(20); break;
      case 'laneFire': sfx('shatter', null, 120); haptic(20); break;
      case 'ringStart': sfx('hazard', null, 120); break;
      case 'standup': sfx('shatter', null, 150); break;
      case 'summon': sfx('tap', null, 80); break;
      case 'telegraph': break;
      default: break;
    }
  }
  if (evs.length && evs.some((e) => e.type === 'wave' && e.wave > 1)) refreshHud(false);
}

/* =====================================================================
   Input
   ===================================================================== */
function readInput() {
  let mx = 0, mz = 0;
  if (keys.KeyA || keys.ArrowLeft) mx -= 1;
  if (keys.KeyD || keys.ArrowRight) mx += 1;
  if (keys.KeyW || keys.ArrowUp) mz -= 1;
  if (keys.KeyS || keys.ArrowDown) mz += 1;
  if (drag) {
    const dx = drag.x - drag.sx, dy = drag.y - drag.sy; const len = Math.hypot(dx, dy);
    if (len > 9) { const mag = Math.min(1, (len - 9) / 58); mx += (dx / len) * mag; mz += (dy / len) * mag; }
  }
  const m = Math.hypot(mx, mz);
  if (m > 1) { mx /= m; mz /= m; }
  // ignore the browser's sub-pixel noise so the founder stands still on a resting thumb
  if (m < 0.08) { mx = 0; mz = 0; }
  return { mx, mz, overdrive: overdriveQueued };
}

function wireInput() {
  canvas.addEventListener('pointerdown', (e) => {
    if (screen !== 'playing' || paused || !run || run.state.status !== 'playing') return;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic or already captured */ }
    drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY };
    try { canvas.focus({ preventScroll: true }); } catch { /* ignore */ }
  });
  canvas.addEventListener('pointermove', (e) => { if (drag && e.pointerId === drag.id) { drag.x = e.clientX; drag.y = e.clientY; } });
  const end = (e) => { if (drag && e.pointerId === drag.id) drag = null; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('lostpointercapture', end);

  window.addEventListener('keydown', (e) => {
    const code = e.code || e.key;
    const tag = (e.target && e.target.tagName) || '';
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'm' || e.key === 'M') { if (tag !== 'INPUT') { toggleSound(); } return; }
    if (screen === 'page' && (e.key === 'Escape' || e.key === 'Backspace')) { if (tag !== 'INPUT') { e.preventDefault(); closePage(); } return; }
    if (screen !== 'playing' || !run) return;
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') { e.preventDefault(); if (!cardsOpen()) setPaused(!paused); return; }
    if (paused) return;
    if (cardsOpen()) {
      if (e.key === '1' || e.key === '2' || e.key === '3') { e.preventDefault(); pickCard(Number(e.key) - 1); }
      else if (e.key === 'r' || e.key === 'R') { e.preventDefault(); rerollCards(); }
      return;
    }
    if (code === 'Space' || e.key === ' ' || e.key === 'q' || e.key === 'Q') { e.preventDefault(); overdriveQueued = true; return; }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(code)) { keys[code] = true; e.preventDefault(); }
  });
  window.addEventListener('keyup', (e) => { const code = e.code || e.key; keys[code] = false; });
  window.addEventListener('blur', () => { for (const k of Object.keys(keys)) keys[k] = false; drag = null; });
  document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'playing' && !paused && run && run.state.status === 'playing') setPaused(true); });
  window.addEventListener('resize', () => { if (renderer) renderer.resize(); });
  window.addEventListener('orientationchange', () => setTimeout(() => { if (renderer) renderer.resize(); }, 120));
}

function toggleSound() {
  const next = !save.settings.sound;
  save.settings.sound = next; persist(); refreshAudio(); updateSoundBtn();
  if (screen === 'page' && page === 'settings') renderSettings();
  if (next) { unlockAudio(); sfx('click'); }
  return next;
}

/* =====================================================================
   Button wiring
   ===================================================================== */
function wireUI() {
  paintIcons();
  E.loadRetry.addEventListener('click', () => { try { location.reload(); } catch { /* ignore */ } });
  const click = (id, fn) => {
    const el = $(id); if (!el) return;
    el.addEventListener('click', (ev) => { ev.currentTarget.blur?.(); unlockAudio(); sfx('click'); fn(ev); });
  };
  const once = () => { unlockAudio(); };
  window.addEventListener('pointerdown', once, { capture: true, passive: true });
  window.addEventListener('keydown', once, { capture: true });

  click('btn-play', () => { const t = homeTarget(); beginShift({ officeId: t.officeId, overtime: t.overtime }); });
  click('btn-roadmap', () => openPage('roadmap'));
  click('btn-company', () => openPage('company'));
  click('btn-founders', () => openPage('founders'));
  click('btn-contracts', () => openPage('contracts'));
  click('btn-daily', () => openPage('daily'));
  click('btn-records', () => openPage('records'));
  click('btn-book', () => openPage('book'));
  click('btn-settings', () => openPage('settings'));
  click('btn-settings2', () => openPage('settings'));
  $('btn-sound').addEventListener('click', (ev) => { ev.currentTarget.blur(); unlockAudio(); toggleSound(); });
  document.querySelectorAll('.back-btn').forEach((b) => b.addEventListener('click', () => { unlockAudio(); sfx('click'); closePage(); }));

  // HUD
  click('btn-pause', () => setPaused(true));
  click('btn-resume', () => setPaused(false));
  click('btn-pause-restart', () => { if (!run) return; const o = run.opts; setPaused(false); E.pause.classList.add('hidden'); beginShift(o); });
  click('btn-pause-book', () => openPage('book'));
  click('btn-pause-settings', () => openPage('settings'));
  click('btn-pause-quit', () => goHome());
  E.odBtn.addEventListener('click', (ev) => {
    ev.currentTarget.blur(); unlockAudio();
    if (screen !== 'playing' || paused || !run || run.state.status !== 'playing') return;
    if (run.state.overdriveT > 0) return;
    if (run.state.momentum >= 100) { overdriveQueued = true; } else sfx('deny');
  });
  E.rerollBtn.addEventListener('click', () => { E.rerollBtn.blur(); rerollCards(); });

  // results
  click('btn-win-home', () => goHome());
  click('btn-loss-home', () => goHome());
  click('btn-win-company', () => { goHome().then(() => openPage('company')); });
  click('btn-win-next', (ev) => { const o = ev.currentTarget.dataset.office; if (o) { beginShift({ officeId: o, overtime: Number(ev.currentTarget.dataset.ot) || 0 }); } });
  click('btn-retry', () => { if (run) { const o = run.opts; beginShift(o); } });

  // page delegation
  $('roadmap-list').addEventListener('click', (e) => {
    const b = e.target.closest('[data-office]'); if (!b || b.disabled) return;
    unlockAudio(); sfx('click');
    beginShift({ officeId: b.dataset.office, overtime: Number(b.dataset.ot) || 0 });
  });
  $('up-list').addEventListener('click', (e) => { const b = e.target.closest('[data-buy]'); if (!b || b.disabled) return; unlockAudio(); buyUpgrade(b.dataset.buy); });
  $('founder-list').addEventListener('click', (e) => { const b = e.target.closest('[data-founder]'); if (!b || b.disabled) return; unlockAudio(); pickFounder(b.dataset.founder); });
  $('contract-list').addEventListener('click', (e) => { const b = e.target.closest('[data-claim]'); if (!b || b.disabled) return; unlockAudio(); claimContract(Number(b.dataset.claim)); });
  $('btn-daily-play').addEventListener('click', () => { unlockAudio(); sfx('click'); beginShift({ daily: true }); });

  // settings
  document.querySelectorAll('.toggle[data-set]').forEach((el) => el.addEventListener('click', () => {
    unlockAudio(); sfx('click'); setSetting(el.dataset.set, !save.settings[el.dataset.set]);
  }));
  $('btn-reset').addEventListener('click', () => { $('reset-actions').classList.add('hidden'); $('reset-confirm').classList.remove('hidden'); });
  $('btn-reset-no').addEventListener('click', () => { sfx('click'); renderSettings(); });
  $('btn-reset-yes').addEventListener('click', () => { sfx('badum'); sfx('deny'); resetProgress(); toast('Progress reset'); });
}

/* =====================================================================
   Main loop
   ===================================================================== */
function frame(ms) {
  // Catch up to real time on slow frames (software GL, busy phones): up to 0.25 s of simulation per frame.
  const dt = Math.min(0.25, Math.max(0, (ms - last) / 1000)) || 0;
  last = ms;
  const hidden = document.hidden;
  if (screen === 'playing' && run && !paused && !hidden) {
    const st = run.state;
    if (st.status === 'playing') {
      acc += dt;
      const evs = [];
      let steps = 0;
      while (acc >= RUN_DT && steps < 16 && st.status === 'playing') {
        const inp = botMode ? A.botInput(st) : readInput();
        if (botMode && botNoAutoOverdrive) inp.overdrive = overdriveQueued;
        overdriveQueued = false;
        const out = A.step(st, inp, RUN_DT);
        if (out && out.length) for (const e of out) evs.push(e);
        acc -= RUN_DT; steps++;
      }
      if (acc > RUN_DT * 16) acc = 0;
      if (evs.length) onEvents(evs);
      if (st.status === 'card') {
        acc = 0;
        if (!cardsOpen() && !hiddenCards) showCards();
      } else if ((st.status === 'won' || st.status === 'lost') && !finishing) {
        if (renderer && !renderSuspended) { renderer.frame(dt, st, evs); renderer.render(); }
        finishShift();
        requestAnimationFrame(frame);
        return;
      }
      if (renderer && !renderSuspended) { renderer.frame(dt, st, evs); renderer.render(); }
    } else if (st.status === 'card') {
      if (!cardsOpen() && !hiddenCards) showCards();
      if (renderer && !renderSuspended) { renderer.frame(dt, st, []); renderer.render(); }
    }
    refreshHud(false);
  } else if (screen === 'results' && run && renderer && !renderSuspended) {
    renderer.frame(dt, run.state, []); renderer.render();
  } else if (screen === 'home' && attractOn && renderer && !renderSuspended) {
    renderer.frame(dt, null, []); renderer.render();
  }
  requestAnimationFrame(frame);
}

/* =====================================================================
   OpenGame hook + self-tests
   ===================================================================== */
function omState() {
  const st = run?.state || null;
  const inPlay = screen === 'playing' && st;
  let phase = 'ready';
  if (screen === 'loading') phase = 'loading';
  else if (screen === 'playing') phase = paused ? 'paused' : (st.status === 'card' ? 'card' : 'playing');
  else if (screen === 'results' && st) phase = st.status === 'won' ? 'win' : 'loss';
  const p = st ? st.player : null;
  const boss = st && st.boss && st.boss.st !== 'dead' ? { hp: Math.round(st.boss.hp), maxHp: Math.round(st.boss.maxHp), phase: st.boss.phase } : null;
  return {
    phase,
    running: !!(inPlay && !paused && st.status === 'playing'),
    tick: st ? st.tick : 0,
    score: st ? (window.__omGame && run.recorded ? run.summary.score : Math.round((A.runSummary(st) || {}).score || 0)) : save.best,
    elapsed: st ? round1(st.t) : 0,
    muted: !save.settings.sound,
    selfId: 'player-1',
    players: { 'player-1': { connected: true, x: p ? round1(p.x * 10) / 10 : 0, z: p ? round1(p.z * 10) / 10 : 0 } },
    office: st ? st.office.id : null, officeName: st ? st.office.name : null,
    mode: st ? modeLabelOf(run.cfg) : null, overtime: st ? run.cfg.overtime : 0,
    daily: st && run.cfg.daily ? run.cfg.daily.date : null,
    seed: st ? run.cfg.seed : 0,
    wave: st ? Math.min(3, st.waveIdx + 1) : 0, bossSpawned: !!(st && st.bossSpawned),
    hearts: st ? st.hp : 0, maxHearts: st ? st.stats.maxHp : 0, team: st ? st.teamPos.length : 0,
    kills: st ? st.kills : 0, level: st ? st.level : 1,
    status: st ? st.status : 'idle',
    cardChoices: inPlay && st.status === 'card' ? st.cardChoices.slice() : [],
    rerolls: inPlay ? st.rerolls : 0,
    momentum: st ? Math.round(st.momentum) : 0, overdrive: st ? round1(st.overdriveT) : 0,
    boss,
    credits: save.credits, best: save.best, totalStars: L.totalStars(save),
    paused: !!paused && screen === 'playing',
    resultsVisible: !E.win.classList.contains('hidden') || !E.loss.classList.contains('hidden'),
  };
}

function getStats() {
  const st = run?.state;
  return {
    tick: st ? st.tick : 0,
    score: st ? (run.recorded ? run.summary.score : (A.runSummary(st) || {}).score || 0) : save.best,
    level: st ? st.level : 0,
    phase: omState().phase,
    office: st ? st.office.id : null,
  };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(fn, ms = 4000, step = 40) {
  const t0 = performance.now();
  while (performance.now() - t0 < ms) { try { if (fn()) return true; } catch { /* keep polling */ } await sleep(step); }
  return false;
}

/** Browser self-tests: real DOM clicks, real key and pointer events. No state is poked to force a pass. */
async function runSelfTests() {
  // The checks drive the real loop, DOM and inputs; WebGL draw calls are paused so software renderers
  // (SwiftShader in CI / gate browsers) do not throttle the 60 Hz loop the timing checks rely on.
  renderSuspended = true;
  const checks = {};
  const ok = (name, pass, detail) => { checks[name] = { pass: !!pass, detail: String(detail == null ? (pass ? 'ok' : 'failed') : detail) }; };
  const logic = L.logicSelfTests();
  const lk = Object.keys(logic); const lbad = lk.filter((k) => !logic[k].pass);
  ok('logicSuite', lbad.length === 0, (lk.length - lbad.length) + '/' + lk.length + ' logic checks pass' + (lbad.length ? ' — failed: ' + lbad.slice(0, 6).join(', ') : ''));

  const errors = [];
  const onErr = (e) => errors.push(String((e && e.message) || e));
  const onRej = (e) => errors.push('rejection: ' + String((e && e.message) || e));
  window.addEventListener('error', onErr); window.addEventListener('unhandledrejection', onRej);
  const snap = { save: JSON.parse(JSON.stringify(save)) };
  const savedTesting = testing, savedBot = botMode, savedScreen = screen, savedPage = page;
  testing = true;
  const press = (key, code, ms = 320) => new Promise((resolve) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key, code: code || key, bubbles: true }));
    setTimeout(() => { window.dispatchEvent(new KeyboardEvent('keyup', { key, code: code || key, bubbles: true })); resolve(); }, ms);
  });
  const tapKey = (key, code) => { window.dispatchEvent(new KeyboardEvent('keydown', { key, code: code || key, bubbles: true })); window.dispatchEvent(new KeyboardEvent('keyup', { key, code: code || key, bubbles: true })); };
  const clickEl = (el) => { if (!el) return false; el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); return true; };
  const pointer = (type, x, y, id = 7) => { canvas.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: x, clientY: y, bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: true })); };
  const st = () => (run ? run.state : null);

  try {
    await goHome(); await waitFor(() => screen === 'home' && rendererReady, 6000);
    ok('hookShape', typeof window.__omGame.start === 'function' && typeof window.__omGame.getState === 'function' && typeof window.__omGame.restart === 'function'
      && typeof window.__omGame.runSelfTests === 'function' && omState().selfId === 'player-1' && omState().players['player-1'].connected === true, 'hook ok');
    ok('homeVisible', screen === 'home' && !E.home.classList.contains('hidden') && E.hud.classList.contains('hidden'), 'screen=' + screen);
    const pb = $('btn-play');
    ok('playButton', !!pb && pb.dataset.action === 'start' && pb.textContent.trim().indexOf('Play ') === 0, 'label=' + (pb ? pb.textContent.trim() : 'missing'));

    // every page opens through its real button and closes through its Back button
    const pageBtns = { roadmap: 'btn-roadmap', company: 'btn-company', founders: 'btn-founders', contracts: 'btn-contracts', daily: 'btn-daily', records: 'btn-records', book: 'btn-book', settings: 'btn-settings' };
    for (const [name, id] of Object.entries(pageBtns)) {
      clickEl($(id));
      const opened = screen === 'page' && page === name && !PAGES[name].classList.contains('hidden') && E.home.classList.contains('hidden');
      const back = PAGES[name].querySelector('.back-btn');
      clickEl(back);
      ok('page_' + name, opened && screen === 'home' && PAGES[name].classList.contains('hidden') && !E.home.classList.contains('hidden'), 'open=' + opened + ' screen=' + screen);
    }
    ok('roadmapRows', (clickEl($('btn-roadmap')), $('roadmap-list').children.length), 'rows=' + $('roadmap-list').children.length);
    ok('roadmapSix', $('roadmap-list').children.length === C.OFFICES.length, 'rows=' + $('roadmap-list').children.length);
    clickEl(PAGES.roadmap.querySelector('.back-btn'));
    clickEl($('btn-company'));
    ok('companyCards', $('up-list').children.length === C.UPGRADES.length, 'cards=' + $('up-list').children.length);
    const poor = $('up-list').querySelector('[data-buy]');
    ok('companyNeedsCredits', !!poor && (save.credits >= C.UPGRADE_BY_ID[poor.dataset.buy].costs[0] ? true : poor.disabled === true), 'credits=' + save.credits);
    clickEl(PAGES.company.querySelector('.back-btn'));
    clickEl($('btn-founders'));
    ok('founderCards', $('founder-list').children.length === C.FOUNDERS.length, 'cards=' + $('founder-list').children.length);
    clickEl(PAGES.founders.querySelector('.back-btn'));
    clickEl($('btn-contracts'));
    ok('contractRows', $('contract-list').children.length === 3, 'rows=' + $('contract-list').children.length);
    clickEl(PAGES.contracts.querySelector('.back-btn'));
    clickEl($('btn-records'));
    ok('recordsAch', $('rec-ach').children.length === C.ACHIEVEMENTS.length && $('rec-grid').children.length > 0, 'ach=' + $('rec-ach').children.length);
    clickEl(PAGES.records.querySelector('.back-btn'));
    clickEl($('btn-daily'));
    ok('dailyInfo', $('daily-date').textContent === TODAY() && $('daily-office').textContent.length > 0 && $('daily-mods').children.length > 0, 'date=' + $('daily-date').textContent + ' mods=' + $('daily-mods').children.length);
    clickEl(PAGES.daily.querySelector('.back-btn'));

    // settings via real toggle clicks (restored afterwards)
    clickEl($('btn-settings'));
    const m0 = save.settings.music; const mt = PAGES.settings.querySelector('.toggle[data-set="music"]');
    clickEl(mt); const m1 = save.settings.music; clickEl(mt); const m2 = save.settings.music;
    ok('settingsToggle', m1 === !m0 && m2 === m0 && mt.getAttribute('aria-pressed') === String(m0), 'music ' + m0 + '→' + m1 + '→' + m2);
    const rmT = PAGES.settings.querySelector('.toggle[data-set="reduceMotion"]');
    clickEl(rmT); const rmOn = root.classList.contains('rm'); clickEl(rmT); const rmOff = root.classList.contains('rm');
    ok('reduceMotion', rmOn === true && rmOff === false, 'rm on=' + rmOn + ' off=' + rmOff);
    clickEl(PAGES.settings.querySelector('.back-btn'));

    // start a shift through the real Play button
    clickEl($('btn-play'));
    const started = await waitFor(() => omState().phase === 'playing' && st() && st().status === 'playing', 5000);
    ok('playStarts', started && screen === 'playing' && !E.hud.classList.contains('hidden') && E.home.classList.contains('hidden'), 'phase=' + omState().phase);
    ok('hudHearts', E.hearts.querySelectorAll('svg').length === st().stats.maxHp && E.hearts.querySelectorAll('.h-on').length === st().hp, 'hearts=' + st().hp + '/' + st().stats.maxHp);
    ok('hudTeam', E.team.textContent === String(st().teamPos.length) && st().teamPos.length > 0, 'team=' + st().teamPos.length);
    ok('momentumIdle', E.odBtn.disabled === (st().momentum < 100 && st().overdriveT <= 0), 'momentum=' + Math.round(st().momentum) + ' disabled=' + E.odBtn.disabled);

    const t0 = st().t; await sleep(260);
    ok('clockAdvances', st().t > t0 + 0.1, 't ' + t0.toFixed(2) + '→' + st().t.toFixed(2));

    const x0 = st().player.x;
    await press('ArrowRight', 'ArrowRight', 360);
    const x1 = st().player.x;
    ok('keyRightMoves', x1 > x0 + 0.25, 'x ' + x0.toFixed(2) + '→' + x1.toFixed(2));
    await press('ArrowUp', 'ArrowUp', 360);
    const z1 = st().player.z;
    ok('keyUpMoves', z1 < 3.6 - 0.0 && st().player.vz <= 0.01, 'z=' + z1.toFixed(2));

    const bx = st().player.x, bz = st().player.z;
    pointer('pointerdown', 200, 520); pointer('pointermove', 130, 430); await sleep(360); pointer('pointerup', 130, 430);
    const ax = st().player.x, az = st().player.z;
    ok('dragMoves', ax < bx - 0.15 && az < bz - 0.15, 'Δx=' + (ax - bx).toFixed(2) + ' Δz=' + (az - bz).toFixed(2));

    // pause with the keyboard, resume with the sheet button
    tapKey('p', 'KeyP'); await sleep(120);
    ok('keyPause', paused === true && !E.pause.classList.contains('hidden') && omState().running === false && omState().phase === 'paused', 'paused=' + paused);
    clickEl($('btn-resume')); await sleep(120);
    ok('buttonResume', paused === false && E.pause.classList.contains('hidden') && omState().running === true, 'paused=' + paused);
    clickEl($('btn-pause')); await sleep(100);
    const pausedByBtn = paused === true && !E.pause.classList.contains('hidden');
    tapKey('p', 'KeyP'); await sleep(120);
    ok('pauseButton', pausedByBtn && paused === false, 'pausedByBtn=' + pausedByBtn + ' afterP=' + paused);

    // mute key toggles the persisted setting and back
    const s0 = save.settings.sound; tapKey('m', 'KeyM'); const s1 = save.settings.sound; tapKey('m', 'KeyM'); const s2 = save.settings.sound;
    ok('muteKey', s1 === !s0 && s2 === s0 && omState().muted === !s0, 'sound ' + s0 + '→' + s1 + '→' + s2);

    // restart through the hook
    const prevState = run.state;
    window.__omGame.restart();
    const restarted = await waitFor(() => run && run.state !== prevState && omState().phase === 'playing', 4000);
    ok('restart', restarted && st().t < 1.5 && st().status === 'playing', 't=' + (st() ? st().t.toFixed(2) : 'none'));

    // daily crisis starts from its own page button
    await goHome();
    clickEl($('btn-daily')); clickEl($('btn-daily-play'));
    const dailyOn = await waitFor(() => omState().phase === 'playing' && omState().daily === TODAY(), 20000);
    const seedA = omState().seed, officeA = omState().office;
    ok('dailyStarts', dailyOn && omState().mode === 'Daily Crisis' && omState().seed === L.dailyFor(TODAY()).seed, 'office=' + officeA + ' seed=' + seedA);
    // Re-open the daily page after going home: it must advertise the same office that the seeded run used.
    await goHome(); clickEl($('btn-daily'));
    const pageOffice = $('daily-office').textContent, pageDate = $('daily-date').textContent;
    clickEl(PAGES.daily.querySelector('.back-btn'));
    ok('dailyDeterministic', pageOffice === C.OFFICE_BY_ID[officeA].name && pageDate === TODAY() && seedA === L.dailyFor(TODAY()).seed, 'page office ' + pageOffice + ' = run office ' + officeA + ', date ' + pageDate + ', seed ' + seedA);

    await goHome();
    await waitFor(() => screen === 'home', 1000);
    ok('backHome', screen === 'home' && omState().phase === 'ready' && omState().running === false && !E.home.classList.contains('hidden') && E.hud.classList.contains('hidden'), 'screen=' + screen + ' phase=' + omState().phase);
    ok('debugShape', typeof window.__omGame.debug.bot === 'function' && typeof window.__omGame.debug.playOffice === 'function' && typeof window.__omGame.debug.openPage === 'function' && typeof window.__omGame.debug.info === 'function', 'debug ok');
    const rinfo = renderer ? renderer.getInfo() : null;
    ok('sceneReady', !!(renderer && rendererReady && rinfo && rinfo.prepared && rinfo.boss), 'office ' + (rinfo ? rinfo.office : 'none') + ', boss ' + (rinfo ? rinfo.boss : 'none'));
    ok('noErrors', errors.length === 0, errors.length ? errors.slice(0, 3).join(' | ') : 'zero runtime errors');
  } catch (err) {
    ok('selfTestException', false, String((err && err.stack) || err));
  } finally {
    window.removeEventListener('error', onErr); window.removeEventListener('unhandledrejection', onRej);
    renderSuspended = false; last = performance.now(); acc = 0;
    save = L.normalizeSave(JSON.stringify(snap.save)); testing = savedTesting; botMode = false;
    E.pops.replaceChildren(); E.toasts.replaceChildren();
    await goHome(); await waitFor(() => screen === 'home', 800);
    void savedBot; void savedScreen; void savedPage;
    for (const k of Object.keys(checks)) if (!checks[k].pass) console.warn('[selftest fail]', k, checks[k].detail);
  }
  return checks;
}

/* =====================================================================
   Public hook + boot
   ===================================================================== */
const debug = {
  home: () => goHome(),
  play: () => beginShift({}),
  playOffice: (id, ot = 0) => beginShift({ officeId: id, overtime: Number(ot) || 0, force: true }),
  playDaily: () => beginShift({ daily: true }),
  pause: () => setPaused(true),
  resume: () => setPaused(false),
  openPage: (n) => openPage(n),
  closePage: () => closePage(),
  bot: (on = true, opts) => { botMode = !!on; if (opts && typeof opts === 'object') botNoAutoOverdrive = opts.overdrive === false; return botMode; },
  pickCard: (i = 0) => pickCard(Number(i) || 0),
  reroll: () => rerollCards(),
  win: () => debugFinish(true),
  lose: () => debugFinish(false),
  save: () => JSON.parse(JSON.stringify(save)),
  info: () => (renderer ? renderer.getInfo() : null),
  snapshot: () => (run ? {
    status: run.state.status, t: round1(run.state.t), level: run.state.level, kills: run.state.kills, hp: run.state.hp,
    team: run.state.teamPos.length, momentum: round1(run.state.momentum), bossSpawned: run.state.bossSpawned,
    boss: run.state.boss ? { hp: Math.round(run.state.boss.hp), max: Math.round(run.state.boss.maxHp) } : null,
    enemies: run.state.enemies.filter((e) => !e.dead).length, shots: run.state.shots.length, cards: { ...run.state.cards },
  } : null),
  get pausedOn() { return paused; },
  get botOn() { return botMode; },
  get screenName() { return screen; },
};
function debugFinish(win) {
  if (screen !== 'playing' || !run || run.state.status !== 'playing') return false;
  // QA-only shortcut: ends the current shift without a boss fight. Real wins go through the bot or real play.
  run.state.status = win ? 'won' : 'lost';
  finishShift();
  return true;
}
function restart() {
  if (screen === 'playing' && run) { const o = run.opts; return beginShift(o); }
  return start();
}
function start() {
  if (screen === 'playing' && run && run.state.status === 'playing' && !paused) return true;
  const t = homeTarget();
  return beginShift({ officeId: t.officeId, overtime: t.overtime });
}
function sendAction(action) {
  const a = typeof action === 'string' ? action : action && (action.type || action.name);
  if (a === 'pause') return setPaused(true);
  if (a === 'resume') return setPaused(false);
  if (a === 'start') return start();
  if (a === 'restart') return restart();
  if (a === 'home') return goHome();
  return false;
}
window.__omGame = {
  start, restart, pause: () => setPaused(true), resume: () => setPaused(false), sendAction,
  getState: omState, state: omState, getStats, runSelfTests, debug,
};

async function boot() {
  try {
    const ready = globalThis.__ogSdkStorage && globalThis.__ogSdkStorage.ready;
    if (ready && typeof ready.then === 'function') await Promise.race([ready.catch(() => {}), sleep(2500)]);
  } catch { /* host storage is optional */ }
  loadSave();
  refreshAudio();
  wireInput();
  wireUI();
  updateSoundBtn();
  requestAnimationFrame(frame);
  if (!canvas) { setLoadError(new Error('no canvas')); return; }
  try {
    setLoad(0.04, 'Opening the office');
    renderer = await createArenaRenderer(canvas, { onProgress: (p, label) => setLoad(0.05 + (Number(p) || 0) * 0.6, label || 'Loading') });
    rendererReady = true;
    setLoad(0.7, 'Building ' + C.OFFICE_BY_ID[homeTarget().officeId].name);
    const okAttract = await prepareAttract(true);
    if (!okAttract) return;
    // Paint one attract frame before announcing ready, so the first visible home screen is never empty
    // (software renderers compile their shaders on this frame).
    renderer.frame(0, null, []); renderer.render();
    setLoad(1, 'Ready');
    await sleep(120);
    // first screen
    if (screen === 'loading') { screen = 'home'; showHome(); renderHome(); setMusic('menu'); }
    showLoad(false);
    // Warm the rest of the cast, props and textures in the background while the player sits on the home screen.
    setTimeout(() => { try { renderer.warm?.().catch(() => {}); } catch { /* warm-up is best effort */ } }, 80);
  } catch (e) {
    setLoadError(e);
  }
}
boot();
