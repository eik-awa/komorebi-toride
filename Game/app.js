// こもれび砦 — 画面・絵・音・保存
(function () {
'use strict';
const $ = (id) => document.getElementById(id);
$('app').addEventListener('contextmenu', (ev) => ev.preventDefault());
$('app').addEventListener('dragstart', (ev) => ev.preventDefault());
const { P, UNITS, UNIT_ORDER, MAPS, ENEMIES, missingDeployment } = SM;
const { STAGES, BASIC, ENDLESS_NEEDS } = SC;
let rewardOffer = null, adPlaying = false;

// ドット絵アイコンの元画像は盤面の絵と同じファイルで管理する。
const ICON = Object.fromEntries(Object.entries(ShiroArt.icons()).map(([name, url]) =>
  [name, `<img class="ui-icon" src="${url}" alt="" draggable="false">`]));
for (const el of document.querySelectorAll('[data-icon]')) el.innerHTML = ICON[el.dataset.icon];
function stat(icon, value, label) {
  return `<span class="stat" title="${label}" aria-label="${label}${value === '' ? '' : ' ' + value}">${ICON[icon]}${value}</span>`;
}
const FONT = '"DotGothic16", "Hiragino Sans", sans-serif';

// ---------- 色 ----------
function rgb(h) { if (h[0] === 'r') return h.match(/\d+/g).slice(0, 3).map(Number); const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function shade(h, f) { const [r, g, b] = rgb(h); const m = (v) => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)))); return '#' + [m(r), m(g), m(b)].map((v) => v.toString(16).padStart(2, '0')).join(''); }
const THEME = {
  spring: { g1: '#a5b96d', g2: '#a1b46b', hill: '#cad38c', dirt: '#a97c57', water: '#67a2b4', rock: '#8b8da0', leaf: '#528158', leaf2: '#8fab66', path: '#e9c188', mark: '#754a35' },
  lake: { g1: '#b7ca8c', g2: '#b2c587', hill: '#d1d998', dirt: '#ae805c', water: '#68a6bf', rock: '#9993a0', leaf: '#be7750', leaf2: '#e5ab63', path: '#ead3a4', mark: '#795637' },
  grove: { g1: '#9ec58f', g2: '#94bb85', hill: '#c6d98a', dirt: '#8e7458', water: '#68a89d', rock: '#7d9589', leaf: '#3b8260', leaf2: '#82b86f', path: '#d7c098', mark: '#675840' },
  ember: { g1: '#d6a18c', g2: '#d09a86', hill: '#edc087', dirt: '#885957', water: '#f07859', rock: '#95818b', leaf: '#96535e', leaf2: '#eac18b', path: '#f2c8a2', mark: '#7c4846' },
  dusk: { g1: '#afb0cb', g2: '#a6aac6', hill: '#c8c1df', dirt: '#746d8f', water: '#778dc9', rock: '#8586a5', leaf: '#64648e', leaf2: '#a4a0ce', path: '#d8c9df', mark: '#605580' },
  snow: { g1: '#e7eef5', g2: '#e0e9f2', hill: '#c0d4ec', dirt: '#949db5', water: '#83b9d5', rock: '#8994ad', leaf: '#55917f', leaf2: '#f3f8ff', path: '#bcc9de', mark: '#4e607d' },
};

// ---------- 状態 ----------
const SAVE_KEY = 'shiro_v1';
let mode = 'endless', screen = 'home';
function load() { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (_) { return null; } }
const save = load() || { last: Date.now(), rate: 0, tut: 0, seen: {}, sound: true, speed: 1 };
save.tut ??= 0;
if (save.tut === 6) save.tut = 7;
save.seen ||= {};
save.enemiesSeen ||= {};
save.settings ||= { music: true, volume: 65, haptics: true };
const progress = SC.newProgress(save.progress);
save.progress = progress;
if (save.storyRun?.formation?.includes('sword') || save.storyRun?.castle?.units?.some(([type]) => type === 'sword')) progress.skills.sword = true;
const old = Array.isArray(save.castles) ? save.castles : [];
if (!save.endless) {
  save.endless = { coins: save.coins ?? P.startCoins, castles: old, view: save.view || 0, seed: null, started: old.some(Boolean), last: save.last };
  for (const [type, unit] of Object.entries(UNITS)) {
    if (!unit.unlock) continue;
    const prior = unit.map == null ? Math.max(0, ...old.map(st => st?.best || 0)) : old[unit.map]?.best || 0;
    if (prior >= unit.unlock || old.some(st => st?.units?.some(([id]) => id === type))) progress.skills[type] = true;
  }
  if (old.some(Boolean)) SC.setFormation(progress, [...BASIC, ...UNIT_ORDER.filter(type => progress.skills[type])]);
}
save.rewardSeconds = Math.min(P.rewardSec, Math.max(0, Number(save.rewardSeconds) || 0));
let castles = [];
const W = { coins: P.startCoins, castles, rewardActive: save.rewardSeconds > 0 };
let view = 0;
let activeStage = null, storyFormation = null, storyBoost = false;
// 計測(アプリのときだけ届く)。週報の集計はイベントの名前ごとなので、判断に使う区切りは名前に入れる。
function track(event, params) { try { window.nativeApp?.track(event, params || {}); } catch (_) { /* 計測できなくても遊べる */ } }
function trackOnce(event, params) { save.sent = save.sent || {}; if (save.sent[event]) return; save.sent[event] = 1; track(event, params); }
const STAGE_KEY = (stage) => 's' + String(STAGES.indexOf(stage) + 1).padStart(2, '0');
const WAVE_MARKS = [5, 10, 20, 30, 50, 75, 100];
function trackMilestones() {
  if (save.tut > 0) trackOnce('tut_' + save.tut);
  if (mode !== 'endless') return;
  const best = bestAll();
  for (const w of WAVE_MARKS) if (best >= w) trackOnce('endless_w' + w);
}
function persist(last = Date.now()) {
  trackMilestones();
  try {
    if (mode === 'endless') {
      Object.assign(save.endless, { coins: W.coins, castles: castles.map(st => st ? SM.pack(st) : null), view });
      if (screen === 'battle') save.endless.last = last;
    } else if (activeStage && castles[view]?.phase !== 'result') {
      save.storyRun = { id: activeStage.id, coins: W.coins, castle: SM.pack(castles[view]), boost: storyBoost, formation: storyFormation };
    }
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch (_) { /* 保存できなくても遊べる */ }
}
function switchSession(next, sets, coins, index) {
  mode = next; castles = sets; W.castles = sets; W.coins = coins; view = index;
  W.rewardActive = next === 'endless' && save.rewardSeconds > 0;
  selType = null; clearPlacement(); selUnit = null;
  $('bub').classList.remove('on'); $('bub').replaceChildren();
  tutTile = null; spotsKey = ''; clearEffects();
  for (const st of sets) if (st) SM.setTrain(st, SC.trainMap(progress));
  drawPal(true);
}
function loadEndless() {
  const store = save.endless;
  const sets = MAPS.map((_, i) => store.castles[i] ? SM.unpack(store.castles[i]) : i < (store.started ? 2 : 1) ? spawnEndlessCastle(i) : null);
  const index = sets[store.view] ? store.view : 0;
  W.coins = store.coins + sets.reduce((n, st) => n + (st?.migrationRefund || 0), 0);
  castles = sets; W.castles = sets; view = index;
}
function spawnEndlessCastle(i) {
  const st = SM.newCastle(i, { seed: save.endless.seed });
  st.timer += i ? 4 + i * 2 : 0;
  return st;
}
loadEndless();
const earnLog = [];
function realmGate(i) { return ENDLESS_NEEDS[i] || null; }
function isOpen(i) {
  const gate = realmGate(i);
  return !gate || (castles[gate[0]]?.best || 0) >= gate[1];
}
function unitReady(type) { return SC.skillOwned(progress, type); }
const ENEMY_HINT = {
  slime: 'ぴょんと跳ねながら城へ向かう。', goblin: '足が速い。道を長くすると迎え撃ちやすい。',
  knight: '鎧で矢の威力を抑える。剣士やうさぎ槍が得意な相手。',
  bat: '岩や壁を飛び越える。弓兵などの対空部隊を用意しよう。',
  ogre: '10波ごとに現れる大物。城に着くと体力を大きく削る。',
  thief: '出現時に三音鳴る。素早く逃げるので、捕まえるとコインを多く落とす。',
  beetle: '森の砦に現れる。厚い鎧を貫く部隊が頼りになる。',
  wisp: '火口の砦の溶岩を飛び越える、すばしっこい敵。',
  drake: '星見の城で出会う。見た目は小さいが足が速い。',
  ember: '火口の砦と星見の城に現れる。厚い鎧と大きな体を持つ。',
};

// ---------- 音 ----------
let AC = null, master = null;
let pageParked = false, pageFrozen = false, wasPageActive = !document.hidden;
function pageActive() { return !document.hidden && !pageParked && !pageFrozen; }
function syncMasterGain() {
  if (master) master.gain.value = pageActive() && !adPlaying ? 0.5 : 0;
}
function audio() {
  if (AC) return AC;
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); syncMasterGain(); master.connect(AC.destination); } catch (e) { AC = null; }
  return AC;
}
function tone(f, d, type = 'square', v = 0.15, at = 0, slide = 0) {
  if (!pageActive() || !save.sound || !audio()) return;
  const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.02);
}
function haptic(ms) {
  if (save.settings.haptics !== false && !adPlaying && !reducedMotion.matches && typeof navigator.vibrate === 'function' && limit('haptic', 220))
    navigator.vibrate(ms);
}
function noise(d, v = 0.2, hp = 800, at = 0) {
  if (!pageActive() || !save.sound || !audio()) return;
  const t = AC.currentTime + at, len = Math.floor(AC.sampleRate * d), b = AC.createBuffer(1, len, AC.sampleRate), ch = b.getChannelData(0);
  for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  f.type = 'highpass'; f.frequency.value = hp; s.buffer = b; g.gain.value = v;
  s.connect(f); f.connect(g); g.connect(master); s.start(t);
}
let lastSnd = {};
function limit(k, ms) { const n = performance.now(); if (lastSnd[k] && n - lastSnd[k] < ms) return false; lastSnd[k] = n; return true; }
const SE = {
  arrow() { if (limit('ar', 60)) { tone(1300, 0.05, 'triangle', 0.06, 0, 0.5); noise(0.04, 0.05, 3000); } },
  slash() { if (limit('sl', 80)) { noise(0.09, 0.12, 2500); tone(900, 0.08, 'sawtooth', 0.04, 0, 1.6); } },
  toss() { if (limit('toss', 130)) tone(670, 0.12, 'sine', 0.059, 0, 0.79); },
  acorn() { if (limit('acorn', 110)) { tone(470, 0.10, 'sine', 0.072, 0, 0.83); tone(720, 0.09, 'triangle', 0.024, 0.03); } },
  ember() { if (limit('ember', 130)) tone(810, 0.11, 'sine', 0.052, 0, 0.67); },
  hit() { if (limit('ht', 40)) tone(420, 0.03, 'square', 0.035); },
  kill(n) { if (limit('kl', 45)) { const f = 520 * Math.pow(2, Math.min(n, 14) / 12); tone(f, 0.09, 'square', 0.07); tone(f * 1.5, 0.12, 'triangle', 0.05, 0.04); } },
  coin(n) { if (limit('co', 50)) { const f = 1046 * Math.pow(2, Math.min(n, 12) / 12); tone(f, 0.08, 'triangle', 0.08); tone(f * 1.33, 0.12, 'triangle', 0.06, 0.05); } },
  place() { tone(300, 0.08, 'square', 0.12, 0, 0.6); noise(0.06, 0.12, 600); tone(600, 0.08, 'triangle', 0.08, 0.06); },
  up() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.12, 'square', 0.07, i * 0.06)); },
  no() { tone(200, 0.12, 'square', 0.1); tone(150, 0.16, 'square', 0.1, 0.09); },
  phone() { [0, 0.14, 0.43, 0.57].forEach((at, i) => tone(i % 2 ? 660 : 523, 0.095, 'triangle', 0.09, at)); },
  sel() { tone(700, 0.05, 'triangle', 0.08); },
  wave(boss) { if (boss) { [0, 0.18, 0.36].forEach((a) => { tone(90, 0.22, 'sawtooth', 0.18, a, 0.6); noise(0.15, 0.15, 150, a); }); } else { tone(392, 0.14, 'sawtooth', 0.08); tone(523, 0.22, 'sawtooth', 0.08, 0.12); } },
  leak() { tone(160, 0.2, 'square', 0.14, 0, 0.5); noise(0.12, 0.12, 300); },
  clear() { [784, 988, 1175].forEach((f, i) => tone(f, 0.12, 'triangle', 0.07, i * 0.07)); },
  fanfare() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, i === 5 ? 0.5 : 0.14, 'square', 0.08, i * 0.11)); },
  thump() { tone(140, 0.12, 'sine', 0.25, 0, 0.5); noise(0.08, 0.12, 400); },
  frost() { if (limit('fr', 150)) { tone(1800, 0.12, 'sine', 0.03, 0, 1.3); tone(2400, 0.1, 'triangle', 0.02, 0.03); } },
  thief() { if (limit('thief', 650)) [392, 523, 698].forEach((f, i) => tone(f, 0.08, 'triangle', 0.062, i * 0.075)); },
  gold() { [1046, 1318, 1568, 2093].forEach((f, i) => tone(f, 0.1, 'triangle', 0.08, i * 0.05)); },
  castle() { [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i === 5 ? 0.6 : 0.15, 'square', 0.08, i * 0.09)); noise(0.3, 0.1, 3000, 0.45); },
  retreat() { [392, 330, 262].forEach((f, i) => tone(f, 0.2, 'triangle', 0.1, i * 0.15)); },
};
const BGM = {
  calm: { src: 'audio/forest-meets-wall.mp3' },
  battle: { src: 'audio/polite-invasion.mp3' },
};
let musicKey = '', musicVolume = -1, audioUnlocked = false;
function mediaTrack(track) {
  if (track.element) return track;
  track.element = new Audio(track.src);
  track.element.loop = true;
  track.element.preload = 'auto';
  track.gain = AC.createGain(); track.gain.gain.value = 0;
  AC.createMediaElementSource(track.element).connect(track.gain);
  track.gain.connect(master);
  return track;
}
function stopMusic() {
  musicKey = '';
  for (const track of Object.values(BGM)) {
    if (!track.element) continue;
    track.gain.gain.cancelScheduledValues(AC.currentTime);
    track.gain.gain.value = 0;
    if (!track.element.paused) track.element.pause();
  }
}
function music() {
  if (!audioUnlocked || !AC || !pageActive()) return;
  const readingIntro = $('ov').classList.contains('on') && $('ovc').classList.contains('introCard');
  const onField = screen === 'battle' && castles[view]?.phase !== 'result' && !readingIntro;
  const enabled = !adPlaying && save.settings.music !== false;
  const next = !enabled ? '' : onField ? 'battle' : 'calm';
  const volume = (save.settings.volume ?? 65) / 100 * 0.49;
  if (next === musicKey && volume === musicVolume) return;
  const old = musicKey;
  musicKey = next; musicVolume = volume;
  const now = AC.currentTime;
  if (next) {
    const track = mediaTrack(BGM[next]);
    track.gain.gain.setTargetAtTime(volume, now, 0.12);
    if (track.element.paused) track.element.play().catch(() => { if (musicKey === next) { musicKey = ''; audioUnlocked = false; } });
  }
  if (old && old !== next && BGM[old].element) {
    const faded = BGM[old];
    faded.gain.gain.setTargetAtTime(0, now, 0.11);
    setTimeout(() => { if (musicKey !== old) faded.element.pause(); }, 680);
  }
}
function openAudio() {
  if (!pageActive() || !audio()) return;
  if (AC.state !== 'running') AC.resume().catch(() => {});
  if (audioUnlocked) return;
  audioUnlocked = true;
  music();
}
$('app').addEventListener('pointerdown', openAudio, { passive: true });
$('app').addEventListener('keydown', openAudio);

// ---------- 盤面の大きさ ----------
const cv = $('cv'), ctx = cv.getContext('2d');
const PIXEL_SCALE = 0.85;
const CASTLE_FOOT = 0.43;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let CW = 0, CH = 0, TW = 40, TD = 26, FH = 14, OX = 0, OY = 0;
function resize() {
  CW = cv.clientWidth; CH = cv.clientHeight;
  $('stage').dataset.theme = MAPS[view].theme;
  cv.width = Math.max(1, Math.round(CW * PIXEL_SCALE));
  cv.height = Math.max(1, Math.round(CH * PIXEL_SCALE));
  const st = castles[view];
  const byW = (CW - 4) / st.W, byH = (CH - 10) / (st.H * 0.48 + 0.76);
  TW = Math.max(1, Math.floor(Math.min(byW, byH)));
  FH = Math.max(3, Math.floor(TW * 0.19));
  TD = Math.min(TW * 1.42, (CH - 7 - FH * 1.7 - TW * 0.11) / st.H);
  const boardH = st.H * TD + FH * 1.7 + TW * 0.11;
  OX = Math.round((CW - TW * st.W) / 2);
  OY = Math.round((CH - boardH) / 2 + FH + TW * 0.11 + 3);
}
window.addEventListener('resize', () => { resize(); });
try { new ResizeObserver(() => resize()).observe(document.getElementById('stage')); } catch (e) { /* 古い端末 */ }

let selType = null, ghost = null, selUnit = null, keyboardTile = null;
let wallTiles = [], wallBoard = null;
let observedEnemy = null;
const isBarrier = type => type === 'wall' || type === 'spikes';
const GH = { '~': 0.35, '.': 1, '=': 1, '^': 2.2, 'R': 1, 'T': 1, 'G': 1, 'C': 1 };
const groundHeight = (st, x, y) => (selType ? 1 : GH[st.ground[y * st.W + x]]) * FH;
const tileTop = (st, x, y) => OY + y * TD - groundHeight(st, x, y);
// タイル上の点(タイル座標・中心は+0.5)→画面
function scr(st, ex, ey, lift = 0) {
  const tx = Math.max(0, Math.min(st.W - 1, Math.floor(ex))), ty = Math.max(0, Math.min(st.H - 1, Math.floor(ey)));
  return [OX + ex * TW, OY + ey * TD - groundHeight(st, tx, ty) - lift];
}

// ---------- ブロックを描く道具 ----------
// (cx, by) = 地面の中心。w 幅, d 奥行き(画面), h 高さ
function cube(c, cx, by, w, d, h, col, opt = {}) {
  const x = cx - w / 2, y = by - d / 2 - h;
  c.fillStyle = opt.front || shade(col, -0.22); c.fillRect(x, y + d, w, h);
  c.fillStyle = opt.top || col; c.fillRect(x, y, w, d);
  if (!opt.flat) {
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x, y, w, Math.max(1, d * 0.12));
    c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(x, y + d + h - Math.max(1, h * 0.12), w, Math.max(1, h * 0.12));
  }
}

function shadow(c, cx, by, w, a = 0.18) { c.fillStyle = `rgba(30,40,60,${a})`; c.beginPath(); c.ellipse(cx, by + w * 0.08, w / 2, w * 0.2, 0, 0, Math.PI * 2); c.fill(); }

// ---------- 地形 ----------
function drawTile(c, st, x, y, t, th) {
  const g = st.ground[y * st.W + x], snow = th === THEME.snow;
  const X = OX + x * TW, Y = tileTop(st, x, y), h = groundHeight(st, x, y);
  const p = TW / 21, odd = (x + y) % 2;
  const top = g === '~' ? (odd ? th.water : shade(th.water, -0.07))
    : g === '^' ? (odd ? th.hill : shade(th.hill, -0.055))
    : g === '=' ? (odd ? th.path : shade(th.path, -0.05))
    : odd ? th.g1 : th.g2;
  const side = g === '~' ? shade(th.water, -0.31) : shade(th.dirt, -0.16);
  c.fillStyle = side; c.fillRect(X, Y + TD, TW, h);
  c.fillStyle = shade(side, 0.23); c.fillRect(X, Y + TD, TW, p);
  c.fillStyle = shade(side, -0.12); c.fillRect(X + TW * 0.58, Y + TD + p * 2, p * 4, p);
  c.fillStyle = top; c.fillRect(X, Y, TW, TD);
  if (g === '~') {
    const drift = Math.floor((Math.sin(t * 1.8 + x + y) + 1) * 2);
    c.fillStyle = shade(top, 0.48);
    c.fillRect(X + p * (3 + drift), Y + TD * 0.28, p * 6, p);
    c.fillRect(X + p * (11 - drift), Y + TD * 0.68, p * 5, p);
    c.fillStyle = shade(top, 0.22);
    c.fillRect(X + p * (7 + drift), Y + TD * 0.28 + p, p * 4, p);
    return;
  }
  c.fillStyle = shade(top, g === '^' ? -0.23 : -0.055);
  c.fillRect(X, Y + TD - p, TW, p);
  c.fillRect(X + TW - p, Y, p, TD);
  c.fillStyle = shade(top, 0.35);
  c.fillRect(X, Y, TW - p, p);
  const seed = (x * 17 + y * 7) % 11;
  const dx = X + p * (3 + seed), dy = Y + TD * 0.48;
  if (g === '^') {
    // 高台の目印は配置表示でも同じ位置に残す。
    c.fillStyle = snow ? '#7b96bd' : '#548451';
    c.fillRect(X + 3 * p, Y + 3 * p, 5 * p, p);
    c.fillRect(X + 4 * p, Y + 2 * p, 3 * p, p);
    c.fillRect(X + 5 * p, Y + p, p, p);
  } else if (g === '.' && seed < 4) {
    c.fillStyle = snow ? '#c0cce9' : '#609957';
    c.fillRect(dx, dy + p, p, p * 2);
    c.fillStyle = snow ? '#fff' : seed % 2 ? '#fff3aa' : '#eea6b2';
    c.fillRect(dx - p, dy, p * 3, p); c.fillRect(dx, dy - p, p, p * 3);
    c.fillStyle = '#f0c56a'; c.fillRect(dx, dy, p, p);
  } else {
    c.fillStyle = shade(top, -0.13);
    c.fillRect(dx, dy, p * 2, p);
    c.fillRect(X + p * (15 + seed % 3), Y + TD * 0.72, p, p);
  }
}
function drawProp(c, st, x, y, t, th) {
  const g = st.ground[y * st.W + x];
  if (g !== 'T' && g !== 'R' && g !== 'G') return;
  const [cx, by] = scr(st, x + 0.5, y + 0.5);
  shadow(c, cx, by, TW * 0.78);
  if (g === 'T') {
    const leaf = th === THEME.snow
      ? { L: '#e9f6ff', g: th.leaf, B: '#386d66', b: '#a87462' }
      : { L: th.leaf2, g: th.leaf, B: shade(th.leaf, -0.27), b: '#a87462' };
    ShiroArt.sprite(c, 'tree', cx, by + TD * 0.14, TW / 17, { colors: leaf });
  } else if (g === 'R') {
    const left = x > 0 && st.ground[y * st.W + x - 1] === 'R';
    const back = y > 0 && st.ground[(y - 1) * st.W + x] === 'R';
    ShiroArt.rock(c, cx, by, TW, TD, th.rock, left, back, (x * 5 + y * 3) % 3, th === THEME.snow);
  } else {
    ShiroArt.sprite(c, 'cave', cx, by + TD * 0.28, TW / 13, {
      colors: { r: Math.floor(t * 3) % 2 ? '#bea3eb' : '#947ac9' },
    });
  }
}

// ---------- 城と兵 ----------
const castleUpT = {};
const UCOL = { wall: '#c9c1d8', archer: '#65ba77', sword: '#e65d77', cannon: '#91b96e', frost: '#64c9e9', hare: '#8fc9ab', cat: '#e5a768', fox: '#bcb1ee', lantern: '#e9a65a', spikes: '#d69a93', longbow: '#d7a572', warden: '#9ac884' };
function star(c, x, y, r, col, line) {
  const p = Math.max(1, Math.round(r / 3));
  const left = Math.round(x - p / 2), top = Math.round(y - p / 2);
  if (line) {
    c.fillStyle = line;
    c.fillRect(left - p, top - 3 * p, 3 * p, 7 * p);
    c.fillRect(left - 3 * p, top - p, 7 * p, 3 * p);
  }
  c.fillStyle = col;
  c.fillRect(left, top - 2 * p, p, 5 * p);
  c.fillRect(left - 2 * p, top, 5 * p, p);
  c.fillRect(left - p, top - p, 3 * p, 3 * p);
}
function castleWidth(st) { return TW * (2.18 + ((st.clv || 1) - 1) * 0.045); }
function drawCastle(c, st, t, hitT) {
  const [cx, by] = scr(st, ...SM.castleCenter(st));
  const lv = st.clv || 1, hit = hitT > 0;
  const k = (t - (castleUpT[st.mapIdx] ?? -9)) / 0.6;
  const swell = k < 1 ? Math.sin(k * Math.PI) * (1 - k) * 0.17 : 0;
  const span = castleWidth(st) + TW * 0.25, foot = by + TD * CASTLE_FOOT;
  const left = Math.round(cx - span / 2), sill = Math.round(foot - TD * 0.13);
  c.fillStyle = '#645462'; c.fillRect(left, sill, span, TD * 0.24);
  c.fillStyle = '#b69a86'; c.fillRect(left + 2, sill, span - 4, TD * 0.13);
  c.fillStyle = '#e5c5a3'; c.fillRect(left + 4, sill, span - 8, 2);
  ShiroArt.castle(c, cx + (hit ? Math.sin(t * 80) * TW * 0.04 : 0), foot,
    castleWidth(st) + TW * swell, st.mapIdx, lv, hit, Math.floor(t * 4) % 2);
}
const battleArt = new Map();
function battleSprite(type) {
  if (!battleArt.has(type)) {
    const image = new Image();
    image.onload = () => { if (demo) demo.frame = -1; };
    image.src = `stage-art/${UNITS[type] ? 'placement' : 'battle'}/${type}.webp`;
    battleArt.set(type, { image, tints: new Map() });
  }
  return battleArt.get(type);
}
function readySprite(type) {
  const asset = battleSprite(type);
  return asset.image.naturalWidth ? asset : null;
}
function tintedSprite(asset, status) {
  if (!status) return asset.image;
  if (!asset.tints.has(status)) {
    const canvas = document.createElement('canvas');
    canvas.width = asset.image.naturalWidth;
    canvas.height = asset.image.naturalHeight;
    const c = canvas.getContext('2d');
    c.drawImage(asset.image, 0, 0);
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = status === 'hit' ? '#fff2dcdf' : '#b8edff87';
    c.fillRect(0, 0, canvas.width, canvas.height);
    asset.tints.set(status, canvas);
  }
  return asset.tints.get(status);
}
function cutout(c, image, cx, feet, maxWidth, maxHeight, face = 1, stretch = 1) {
  const w = image.naturalWidth || image.width, h = image.naturalHeight || image.height;
  const scale = Math.min(maxWidth / w, maxHeight / h);
  const width = Math.max(1, Math.round(w * scale)), height = Math.max(1, Math.round(h * scale * stretch));
  c.save();
  c.imageSmoothingEnabled = false;
  c.translate(Math.round(cx), Math.round(feet));
  if (face < 0) c.scale(-1, 1);
  c.drawImage(image, -Math.floor(width / 2), -height, width, height);
  c.restore();
  return height;
}
function wallLink(st, u, dx, dy) {
  const type = st && SM.unitAt(st, u.x + dx, u.y + dy)?.type;
  return isBarrier(type);
}
function drawWall(c, st, u, cx, by, s, d) {
  const linkedLeft = wallLink(st, u, -1, 0), linkedRight = wallLink(st, u, 1, 0);
  const left = Math.floor(cx - s * (linkedLeft ? 0.5 : 0.43));
  const right = Math.ceil(cx + s * (linkedRight ? 0.5 : 0.43));
  const seam = dy => (by + scr(st, u.x + 0.5, u.y + dy + 0.5)[1]) / 2;
  const top = Math.round(wallLink(st, u, 0, -1) ? seam(-1) : by - d * 0.20);
  const foot = Math.round(wallLink(st, u, 0, 1) ? seam(1) : by + d * 0.23);
  const trim = Math.max(1, Math.round(s * 0.055));
  const image = readySprite(u.type)?.image;
  c.fillStyle = '#65513f'; c.fillRect(left, top, right - left, foot - top);
  c.fillStyle = '#af9471'; c.fillRect(left + (linkedLeft ? 0 : trim), top + trim, right - left - (linkedLeft ? 0 : trim) - (linkedRight ? 0 : trim), foot - top - 2 * trim);
  if (!image) return;
  cutout(c, image, (left + right) / 2, foot - trim, right - left, s * 0.75);
}
function drawUnit(c, st, u, t, cx, by, s, d, preview) {
  if (u.type === 'wall' || u.type === 'spikes') {
    drawWall(c, st, u, cx, by, s, d);
    return;
  }
  const asset = readySprite(u.type), lv = Math.min(u.lv, 6), p = Math.max(1, s / 21);
  const moving = !preview && !reducedMotion.matches;
  const beat = Math.floor(t * 8 + u.id);
  const power = moving && u.anim < 0.29 ? Math.round(Math.sin(u.anim / 0.29 * Math.PI) * 4) / 4 : 0;
  const face = u.face || 1, melee = u.type === 'sword' || u.type === 'hare';
  const bow = u.type === 'archer' || u.type === 'longbow' || u.type === 'cat';
  const floating = u.type === 'fox' || u.type === 'warden' || u.type === 'lantern';
  const bob = moving ? (floating ? Math.round((1 + Math.sin(beat * 0.7)) * 1.2) : Number(beat % 8 < 2)) : 0;
  const rush = Math.round(power * (melee ? 3 : bow ? -1 : 1)) * p * face;
  const bottom = Math.round(by + d * 0.25);
  const step = Math.max(2, Math.round(p * (2 + (lv - 1) * 0.5)));
  const w = Math.round(s * 0.73), left = Math.round(cx - w / 2);
  c.fillStyle = '#524458'; c.fillRect(left, bottom - step, w, step);
  c.fillStyle = lv >= 5 ? '#d7a65f' : '#a8876a'; c.fillRect(left + 1, bottom - step + 1, w - 2, Math.max(1, step - 2));
  c.fillStyle = '#edc995'; c.fillRect(left + 2, bottom - step, w - 4, Math.max(1, Math.round(p)));
  const feet = bottom - step - bob * p;
  if (asset) cutout(c, asset.image, cx + rush, feet, s * (0.9 + (lv - 1) * 0.016), s * 0.96, face, 1 + power * (melee ? 0.08 : -0.08));
  else ShiroArt.sprite(c, u.type, cx + rush, feet, s / 18, { flip: face < 0 });
  if (power > 0.5 && floating) star(c, cx + face * s * 0.42, feet - s * 0.52, s * 0.1, '#fff1a9');
  if (lv > 1 && !preview) {
    c.fillStyle = '#ffe08d';
    for (let i = 0; i < lv - 1; i++) c.fillRect(Math.round(cx + (2 * i - lv + 1) * p), bottom - 2, Math.max(1, Math.round(p)), 2);
  }
}

// ---------- 敵 ----------
const ECOL = { slime: '#5ad16a', goblin: '#ff9f43', knight: '#8f9bb8', bat: '#9a6bff', ogre: '#d9466b', thief: '#ffc93a', beetle: '#94b56a', wisp: '#ffc767', drake: '#cf9ed4', ember: '#ec8066' };
const ENEMY_DRAW_SIZE = { slime: 0.61, goblin: 0.76, knight: 0.84, bat: 0.89, ogre: 1.15, thief: 0.76, beetle: 0.79, wisp: 0.62, drake: 0.79, ember: 1.20 };
function mix(a, b, k) { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); }
function drawFoe(c, type, cx, feet, size, phase, face, status) {
  const stretch = reducedMotion.matches ? 1 : type === 'slime' ? 0.86 + 0.23 * Math.abs(Math.sin(phase))
    : type === 'bat' ? 0.80 + 0.22 * Math.abs(Math.sin(phase * 1.8)) : 1;
  const asset = readySprite(type);
  if (asset) return cutout(c, tintedSprite(asset, status), cx, feet, size, size, type === 'beetle' ? -face : face, stretch);
  const p = size / 15;
  const tint = status === 'hit' ? () => '#fff2dc' : status === 'chill' ? col => mix(col, '#b9edff', 0.6) : null;
  ShiroArt.sprite(c, type, cx, feet, p, { flip: face < 0, tint, height: stretch });
  return ShiroArt.spriteHeight(type) * p * stretch;
}
function enemyPosition(st, e) {
  const [sx, sy] = scr(st, e.x, e.y);
  const phase = e.age * e.speed * (e.chill > 0 ? 5 : 9) + e.id;
  const hop = reducedMotion.matches ? 0 : Math.abs(Math.sin(phase));
  const by = sy - (e.fly ? TW * 0.64 : 0) - Math.round(hop * TW * (e.t === 'slime' ? 0.18 : 0.07));
  return { sx, sy, by, phase };
}
function drawEnemy(c, st, e, t) {
  const { sx, sy, by, phase } = enemyPosition(st, e);
  if (e.pdx) e.drawFace = Math.sign(e.pdx);
  const size = ENEMY_DRAW_SIZE[e.t] * TW;
  shadow(c, sx, sy, size * 0.65, 0.14);
  const height = drawFoe(c, e.t, sx, by, size, phase, e.drawFace || 1, e.hurt > 0 ? 'hit' : e.chill > 0 ? 'chill' : '');
  if (e.t === 'thief' && Math.floor(t * 6 + e.id) % 3 === 0) star(c, sx + size * 0.43, by - size * 0.65, size * 0.11, '#fff5ae');
  const barY = by - height - Math.max(5, TW * 0.13);
  hpBar(c, e, sx, barY);
  if (observedEnemy === e) {
    const x = Math.round(sx), y = Math.round(barY - (e.chill > 0 ? 12 : 7));
    c.fillStyle = '#4a3c54'; c.fillRect(x - 4, y - 1, 9, 4);
    c.fillStyle = '#ffe49a'; c.fillRect(x - 3, y, 7, 2); c.fillRect(x - 1, y + 2, 3, 2);
  }
  if (e.chill > 0) {
    const w = Math.max(7, Math.round(TW * 0.22)), h = Math.max(2, Math.round(TW * 0.06));
    const x = Math.round(sx - w / 2), y = Math.round(barY - h - 4);
    c.fillStyle = '#503d6a'; c.fillRect(x - 1, y - 1, w + 2, h + 2);
    c.fillStyle = '#d6b9f2'; c.fillRect(x, y, Math.ceil(w * Math.min(1, e.chill / 1.2)), h);
    c.fillRect(x - 5, y - 1, 1, 4);
    c.fillRect(x - 6, y + 1, 3, 1);
  }
}

function hpBar(c, e, x, y) {
  if (e.hp >= e.max && observedEnemy !== e) return;
  const w = TW * (e.boss ? 1.05 : 0.6), h = Math.max(3, TW * 0.08);
  c.fillStyle = '#2b2a3acc'; c.fillRect(x - w / 2 - 1, y - 1, w + 2, h + 2);
  c.fillStyle = e.boss ? '#ff5a6e' : '#7ee08f'; c.fillRect(x - w / 2, y, w * Math.max(0, e.hp / e.max), h);
}

// ---------- 演出 ----------
let bolts = [], parts = [], pops = [], flyCoins = [], rings = [], slashes = [], sparks = [], scatters = [], frosts = [], amb = [], flashT = 0, castleHit = 0, hitStop = 0, killCombo = 0, comboT = 0;
function burst(x, y, col, n, sp = 1) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = (0.6 + Math.random()) * TW * 2.2 * sp;
    parts.push({ x, y, z: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5, vz: TW * (2 + Math.random() * 2.5) * sp, col, s: TW * (0.08 + Math.random() * 0.08), life: 0.7 + Math.random() * 0.4 });
  }
}
function pop(x, y, txt, col = '#fff', big = 1) { pops.push({ x, y, txt, col, t: 0, big }); }

function coinTarget() { const a = $('coinIc').getBoundingClientRect(), b = cv.getBoundingClientRect(); return [a.left + a.width / 2 - b.left, a.top + a.height / 2 - b.top]; }

function onEvents(st, ev, visible) {
  if (mode === 'story' && activeStage) {
    if (ev.some(e => e.k === 'fallen')) { offerRevive(st); return; }
    if (ev.some(e => e.k === 'clear' && e.wave >= activeStage.goal)) finishStory(true);
  }
  // 体力が減ったら、初めての一度だけ修理を教える
  if (visible && !save.seen.repair && st.phase === 'wave' && SM.repairInfo(st).low && ev.some(e => e.k === 'leak')) {
    save.seen.repair = true;
    coachSay('城があぶない！ 左下の「修理」で門を直そう', 'worried', $('castleUp'), 6);
  }
  for (const e of ev) {
    if (e.k === 'kill' && mode === 'endless') { earnLog.push([performance.now(), e.coin]); }
    if (e.k === 'spawn') {
      if (!save.enemiesSeen[e.type]) {
        save.enemiesSeen[e.type] = true;
        persist();
      }
      if (visible && e.type === 'thief') SE.thief();
    }
    if (e.k === 'retreat') persist();
    if (!visible) continue;
    if (e.k === 'shoot') {
      if (e.type === 'archer' || e.type === 'hare' || e.type === 'cat' || e.type === 'longbow') SE.arrow();
      else if (e.type === 'cannon') SE.toss();
      else if (e.type === 'lantern') SE.ember();
    }
    else if (e.k === 'bolt') {
      SE.frost();
      const points = e.points.map((v, i) => {
        const [x, y] = scr(st, v.x, v.y);
        return [x, y - TW * (i === 0 ? 0.66 : v.fly ? 0.80 : 0.26)];
      });
      bolts.push({ points, age: 0 });
    }
    else if (e.k === 'frost') {
      const root = e.type === 'warden';
      if (root) SE.toss(); else SE.frost();
      const [x, y] = scr(st, e.x, e.y);
      frosts.push({ x, y, r: e.r, t: 0, root });
    }
    else if (e.k === 'escape') { tone(350, 0.12, 'triangle', 0.045, 0, 0.69); }
    else if (e.k === 'slash') { SE.slash(); const [x, y] = scr(st, e.x, e.y); slashes.push({ x, y: y - TW * 0.3, t: 0 }); }
    else if (e.k === 'hit') {
      const [x, y] = scr(st, e.x, e.y), yy = y - TW * (e.fly ? 1.0 : 0.35);
      if (e.src === 'frost') continue;
      if (e.src !== 'ball') SE.hit();
      sparks.push({ x: x + (Math.random() - 0.5) * TW * 0.2, y: yy, t: 0, s: e.src === 'sword' ? 1.2 : e.src === 'ball' ? 1.3 : 0.8, a: Math.random() });
      pop(x + (Math.random() - 0.5) * TW * 0.3, yy - TW * 0.15, e.dmg, '#fff', 0.8);
    }
    else if (e.k === 'splash') {
      const [x, y] = scr(st, e.x, e.y);
      const leaf = e.type !== 'lantern';
      if (leaf) SE.acorn(); else SE.ember();
      scatters.push({ x, y, t: 0, r: e.r, leaf });
    }
    else if (e.k === 'kill') {
      const [x, y] = scr(st, e.x, e.y);
      killCombo = comboT > 0 ? killCombo + 1 : 0; comboT = 0.8;
      SE.kill(killCombo);
      burst(x, y - TW * 0.2, ECOL[e.t], e.boss ? 40 : e.gold ? 24 : 10, e.boss ? 1.6 : 1);
      if (e.gold) { burst(x, y - TW * 0.2, '#fff6c2', 12, 1.2); SE.gold(); }
      const n = e.boss ? 10 : e.gold ? 12 : Math.min(4, 1 + Math.floor(e.coin / 8));
      for (let i = 0; i < n; i++) flyCoins.push({ x0: x, y0: y - TW * 0.4, t: -i * 0.05 - Math.random() * 0.1, dur: 0.6 + Math.random() * 0.2, v: i === 0 ? e.coin : 0, side: (Math.random() - 0.5) * TW * 2 });
      pop(x, y - TW * 0.9, '+' + fmt(e.coin), '#ffd35a', e.boss ? 1.8 : 1.1);
      if (e.boss) { hitStop = 0.25; flashT = 0.3; banner(ENEMIES[e.t].name + ' 撃破', ''); SE.fanfare(); }
    } else if (e.k === 'leak') { SE.leak(); haptic(e.boss ? 22 : 10); castleHit = 0.35; const [x, y] = scr(st, ...SM.castleCenter(st)); pop(x, y - TW * 1.6, '-' + e.heart, '#ff5a6e', 1.4); }
    else if (e.k === 'wave') { SE.wave(e.boss); if (e.boss) { banner(ENEMIES[e.leader || 'ogre'].name, '波 ' + e.wave); flashT = 0.15; } else if (e.called) banner('波 ' + e.wave, 'コイン ×' + P.callBonus); }
    else if (e.k === 'clear') {
      SE.clear();
      if (mode === 'endless') endlessCleared(st);
    }
    else if (e.k === 'retreat') { SE.retreat(); haptic(26); banner('落城', e.loss ? ICON.coin + ' −' + fmt(e.loss) : ICON.flag + ' ' + e.wave); }
  }
  if (!visible && mode === 'endless' && ev.some(e => e.k === 'clear')) endlessCleared(st);
  for (const e of ev) if (e.k === 'quest') questDone(st, e);
}
function questDone(st, e) {
  if (st.mapIdx === view && !e.text.includes('ドロボウ')) {
    SE.fanfare();
    banner('達成', '+' + fmt(e.reward));
  }
  const q = $('quest').getBoundingClientRect(), r = cv.getBoundingClientRect();
  for (let i = 0; i < 10; i++) flyCoins.push({ x0: q.left - r.left + q.width * 0.8, y0: q.top - r.top + q.height / 2, t: -i * 0.05, dur: 0.6, side: (Math.random() - 0.5) * TW * 3 });
  $('quest').classList.add('done'); setTimeout(() => $('quest').classList.remove('done'), 900);
  persist();
}
function banner(a, b) { const el = $('banner'); el.innerHTML = `<b>${a}</b>${b ? `<small>${b}</small>` : ''}`; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); }
function fmt(n) { n = Math.floor(n); if (n < 10000) return '' + n; if (n < 1e6) return (n / 1000).toFixed(n < 1e5 ? 1 : 0) + '千'; if (n < 1e8) return (n / 1e4).toFixed(0) + '万'; return (n / 1e8).toFixed(1) + '億'; }

// ---------- 置く・選ぶ ----------
function pick(px, py) {
  const st = castles[view], x = Math.floor((px - OX) / TW);
  if (x < 0 || x >= st.W) return null;
  if (selType) {
    const y = Math.floor((py - tileTop(st, x, 0)) / TD);
    return y >= 0 && y < st.H ? [x, y] : null;
  }
  for (let y = st.H - 1; y >= 0; y--) {
    const top = tileTop(st, x, y);
    const unitLift = SM.unitAt(st, x, y) ? TW * 0.4 : 0;
    if (py >= top - unitLift && py < top + TD + (y === st.H - 1 ? FH : 0)) return [x, y];
  }
  return null;
}

function inspectEnemy(st, px, py) {
  const foe = st.enemies.map(enemy => {
    const { sx, by } = enemyPosition(st, enemy);
    const size = TW * ENEMY_DRAW_SIZE[enemy.t];
    return { enemy, distance: Math.hypot((px - sx) / Math.max(12, size * 0.6),
      (py - by + size * 0.4) / Math.max(12, size * 0.58)) };
  }).filter(hit => hit.distance <= 1).sort((a, b) => a.distance - b.distance)[0]?.enemy;
  observedEnemy = foe === observedEnemy ? null : foe;
  return !!foe;
}
function drawEnemyIntel(st) {
  const intel = $('enemyIntel');
  if (observedEnemy && !st.enemies.includes(observedEnemy)) observedEnemy = null;
  const foe = observedEnemy;
  intel.hidden = !foe || !!selType || !!selUnit;
  if (intel.hidden) return;
  const details = `<b>${ENEMIES[foe.t].name}</b>${stat('heart', `${Math.ceil(foe.hp)}/${foe.max}`, '体力')}
    ${foe.armor ? stat('shield', foe.armor, '装甲') : ''}
    ${foe.fly ? stat('up', '飛行', '対空部隊のみ攻撃可能') : ''}
    ${foe.chill > 0 ? `<span class="statusSlow" aria-label="鈍足">↓ <meter min="0" max="1.2" value="${Math.round(foe.chill * 10) / 10}" aria-label="鈍足の残り時間"></meter></span>` : ''}`;
  if (intel.dataset.details !== details) { intel.dataset.details = details; intel.innerHTML = details; }
}

let boardPress = null;
cv.addEventListener('pointerdown', (ev) => {
  if (!ev.isPrimary || ev.button !== 0) return;
  boardPress = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, time: performance.now(), type: selType };
  cv.setPointerCapture(ev.pointerId);
});
cv.addEventListener('lostpointercapture', () => {
  if (!boardPress) return;
  boardPress = null;
  drawPlacementHint(castles[view]);
});
function paintWalls(press, x, y) {
  if (!press.last && Math.hypot(x - press.x, y - press.y) <= 10) return;
  const [fromX, fromY] = press.last || [press.x, press.y];
  press.last = [x, y];
  const st = castles[view], r = cv.getBoundingClientRect();
  const draft = wallState(st, wallTiles);
  if (!draft.board) return;
  const steps = Math.max(1, Math.ceil(Math.hypot(x - fromX, y - fromY) / (Math.min(TW, TD) / 2)));
  const count = wallTiles.length;
  const cost = SM.costOf(selType);
  function addWall(tx, ty) {
    const existing = SM.unitAt(draft.board, tx, ty);
    if (existing) return isBarrier(existing.type);
    if (draft.wallet.coins - draft.reserve < cost) return false;
    const wall = SM.place(draft.board, selType, tx, ty, draft.wallet);
    if (!wall) return false;
    wallTiles.push({ x: tx, y: ty });
    return true;
  }
  for (let i = 0; i <= steps; i++) {
    const p = pick(fromX + (x - fromX) * i / steps - r.left, fromY + (y - fromY) * i / steps - r.top);
    const last = press.tile;
    if (!p) { press.tile = null; continue; }
    const [tx, ty] = p;
    if (last?.x === tx && last.y === ty) continue;
    if (last?.joined && Math.abs(last.x - tx) === 1 && Math.abs(last.y - ty) === 1) {
      const target = SM.unitAt(draft.board, tx, ty);
      if (isBarrier(target?.type) || !target && draft.wallet.coins - draft.reserve >= cost * 2 && SM.check(draft.board, selType, tx, ty).ok) {
        if (!addWall(tx, last.y)) addWall(last.x, ty);
      }
    }
    press.tile = { x: tx, y: ty, joined: addWall(tx, ty) };
  }
  if (wallTiles.length !== count) updateWallPreview(st, draft);
  drawPlacementHint(st);
}
cv.addEventListener('pointermove', (ev) => {
  const press = boardPress;
  if (press?.id === ev.pointerId && press.type === selType && isBarrier(selType)) paintWalls(press, ev.clientX, ev.clientY);
});
cv.addEventListener('pointerup', (ev) => {
  const press = boardPress;
  if (!press || press.id !== ev.pointerId) return;
  if (press.type === selType && isBarrier(selType)) paintWalls(press, ev.clientX, ev.clientY);
  boardPress = null;
  if (press.last) {
    const st = castles[view];
    drawPlacementHint(st);
    tutor();
    return;
  }
  if (press.type !== selType) return;
  const dx = ev.clientX - press.x, dy = ev.clientY - press.y, duration = performance.now() - press.time;
  const minSwipe = Math.max(36, Math.min(60, cv.clientWidth * 0.12));
  if (!selType && Math.abs(dx) >= minSwipe && Math.abs(dx) >= Math.abs(dy) * 1.35 && duration < 750) {
    swipeCastle(dx < 0 ? 1 : -1);
    return;
  }
  if (!selType && (Math.hypot(dx, dy) > 10 || duration > 550)) return;
  audio(); if (AC && AC.state === 'suspended') AC.resume();
  keyboardTile = null;
  const r = cv.getBoundingClientRect();
  const st = castles[view], px = ev.clientX - r.left, py = ev.clientY - r.top, p = pick(px, py);
  if (!selType) {
    if (inspectEnemy(st, px, py)) { closeBub(); return; }
    const onCastleTile = p && st.ground[p[1] * st.W + p[0]] === 'C';
    const [cx, by] = scr(st, ...SM.castleCenter(st));
    const bottom = by + TD * CASTLE_FOOT;
    const width = castleWidth(st);
    const onCastleSprite = Math.abs(px - cx) < width / 2 && py >= bottom - ShiroArt.castleHeight(width, st.mapIdx) && py <= bottom;
    if (onCastleTile || (onCastleSprite && (!p || !SM.unitAt(st, ...p)))) { openCastleBub(); return; }
  }
  if (!p) { closeBub(); return; }
  const [x, y] = p;
  if (selType) {
    chooseTile(st, x, y);
    return;
  }
  const u = SM.unitAt(st, x, y);
  if (u) openBub(u);
  else { closeBub(); if (SM.buildable(st, x, y)) { const el = $('pal'); el.classList.remove('nudge'); void el.offsetWidth; el.classList.add('nudge'); SE.sel(); coachSay('下のカードで兵を選んでから、マスをタップ', 'listen', $('pal'), 3); } }
});

function wallState(st, tiles) {
  // 草案の壁と進路は、確定するまで現在の戦場から分ける。
  const board = { ...st, units: [...st.units] }, wallet = { coins: W.coins };
  const reserve = preparationReserve(st, selType);
  for (const { x, y } of tiles) {
    if (wallet.coins - reserve < SM.costOf(selType)) return { c: { ok: false, why: 'coins' } };
    if (!SM.place(board, selType, x, y, wallet)) return { c: SM.check(board, selType, x, y) };
  }
  return { board, wallet, reserve };
}
function testWall(st, tiles, x, y) {
  const draft = wallState(st, tiles);
  if (!draft.board) return draft.c;
  if (draft.wallet.coins - draft.reserve < SM.costOf(selType)) return { ok: false, why: 'coins' };
  return SM.check(draft.board, selType, x, y);
}
function updateWallPreview(st, { board, c } = wallState(st, wallTiles)) {
  wallBoard = board;
  const anchor = wallTiles.at(-1);
  if (board && anchor) {
    const paths = SM.paths(board);
    const length = routes => routes.reduce((sum, path) => sum + path.length, 0);
    c = { ok: true, paths, longer: length(paths) - length(SM.paths(st)) };
  }
  ghost = anchor ? { ...anchor, c, traffic: enemyTiles(st) } : null;
}
function clearPlacement() {
  ghost = null; keyboardTile = null;
  wallTiles = []; wallBoard = null;
  boardPress = null;
  $('cv').classList.toggle('placing', !!selType);
}
function chooseTile(st, x, y, fromKeyboard = false) {
  if (!isBarrier(selType) && ghost?.x === x && ghost?.y === y && ghost.c.ok) {
    placeGhost();
    return;
  }
  if (isBarrier(selType)) {
    const index = wallTiles.findIndex(tile => tile.x === x && tile.y === y);
    const c = index >= 0 ? { ok: true } : testWall(st, wallTiles, x, y);
    if (c.ok) {
      if (index >= 0) wallTiles.splice(index, 1);
      else wallTiles.push({ x, y });
      updateWallPreview(st);
    } else if (!wallTiles.length) ghost = { x, y, c, traffic: enemyTiles(st) };
    if (c.ok) SE.sel(); else SE.no();
  } else {
    const c = SM.check(st, selType, x, y);
    ghost = { x, y, c, traffic: enemyTiles(st) };
    if (c.ok) SE.sel(); else SE.no();
  }
  drawPlacementHint(st);
  tutor();
}
const BOARD_KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
cv.addEventListener('keydown', (ev) => {
  if (!selType || $('ov').classList.contains('on')) return;
  const step = BOARD_KEYS[ev.key], st = castles[view];
  const accept = ev.key === 'Enter' || ev.key === ' ';
  if (!step && !accept) return;
  ev.preventDefault();
  if (!keyboardTile) {
    const start = ghost || tutTile || bestSpot(st, selType);
    keyboardTile = start ? [start.x, start.y] : [Math.floor(st.W / 2), Math.floor(st.H / 2)];
  } else if (step) {
    keyboardTile = keyboardTile.map((v, i) => Math.max(0, Math.min((i === 0 ? st.W : st.H) - 1, v + step[i])));
  }
  if (accept) {
    audio(); if (AC && AC.state === 'suspended') AC.resume();
    chooseTile(st, ...keyboardTile, true);
  }
});

function placeGhost() {
  if (!selType || !ghost) return;
  const st = castles[view], { x, y } = ghost;
  const type = selType;
  if (isBarrier(type)) {
    if (!wallTiles.length) return;
    const plan = wallState(st, wallTiles);
    if (!plan.board) { updateWallPreview(st, plan); drawPlacementHint(st); SE.no(); return; }
    st.units = plan.board.units;
    st.dist = plan.board.dist;
    st.uid = plan.board.uid;
    W.coins = plan.wallet.coins;
  } else {
    const u = canSpend(st, SM.costOf(type), type) && SM.place(st, type, x, y, W);
    if (!u) { ghost.c = SM.check(st, type, x, y); drawPlacementHint(st); SE.no(); return; }
    u.born = T;
  }
  SE.place(); haptic(10); spotsKey = '';
  if (!isBarrier(type)) selType = null;
  clearPlacement();
  if (type === 'archer' && save.tut < 2) save.tut = 2;
  if (mode === 'endless' && save.tut === 3 && type === 'wall') save.tut = 4;
  drawPal(); drawHud(0); drawPlacementHint(st); tutor(); persist();
}
function cancelPlacement() {
  selType = null; clearPlacement();
  drawPal(); drawPlacementHint(castles[view]);
  tutor();
}
$('bPlace').onclick = () => placeGhost();
$('bCancel').onclick = () => { SE.sel(); cancelPlacement(); };
document.addEventListener('keydown', (ev) => {
  if (screen === 'battle' && /^[1-6]$/.test(ev.key) && !ev.altKey && !ev.ctrlKey && !ev.metaKey && !$('ov').classList.contains('on')) {
    $('kingdoms').querySelector(`[data-map="${Number(ev.key) - 1}"]`)?.click();
    return;
  }
  if (ev.key !== 'Escape') return;
  if ($('ov').classList.contains('on')) { $('panelClose')?.click(); return; }
  if (screen !== 'battle') { $('menuHome')?.click(); return; }
  if (selType) cancelPlacement();
  else if (selUnit) closeBub();
  else openPause();
});

function openCastleBub() {
  cancelPlacement();
  closeBub();
  const st = castles[view], level = st.clv || 1, r = SM.repairInfo(st), upgradeCost = SM.castleUpCost(st);
  const body = panelShell(MAPS[view].name, stat('heart', `${st.hearts}/${SM.maxHearts(st)}`, '砦の体力'));
  const repairNote = r.used ? 'この波では修理済み' : r.low ? (W.coins >= r.cost ? 'この波で1回' : 'コイン不足') : `体力${Math.round(P.repairAt * 100)}%以下で使用`;
  const voice = r.low ? 'お城の戸、まだ直せるよね？' : st.recoverable ? '毛布は無事。金庫は……。' : '今日は毛布を干せそう。';
  body.innerHTML = `${ShiroMenus.princeMessage(voice, ICON)}
    <section class="supplyCard ${r.low ? 'repairAlert' : ''}">
    <h3>${ICON.repair} 応急修理</h3><div class="rewardAction">
      <span>${r.low ? stat('heart', '+' + r.gain, '回復する体力') : ''} ${repairNote}</span>
      <button class="action" id="bRepair" aria-label="応急修理 ${r.cost}コイン" ${!r.low || r.used || W.coins < r.cost ? 'disabled' : ''}>修理 ${ICON.coin}${r.cost}</button>
    </div>
    </section><section class="supplyCard"><h3>${ICON.upgrade} 城の強化 <b>Lv.${level}</b></h3><div class="rewardAction">
      ${upgradeCost == null ? stat('check', '', '最大レベル') : `<span>${stat('coin', '+' + Math.round(P.castleCoin * 100) + '%', '獲得コイン')} ${stat('heart', '+' + P.castleHeart, '体力')}</span>
      <button class="action" id="bUp" aria-label="城を強化 ${fmt(upgradeCost)}コイン" ${!canSpend(st, upgradeCost) ? 'disabled' : ''}>強化 ${ICON.coin}${fmt(upgradeCost)}</button>`}
    </div></section>`;
  if (mode === 'endless') body.append(supplySection());
  if (mode === 'endless' && st.recoverable > 0) {
    const loss = document.createElement('section');
    loss.className = 'supplyCard rewardCard';
    loss.innerHTML = `<h3>${ICON.bag} 再建物資 <b>${stat('coin', '−' + fmt(st.recoverable), '直近の落城で失った額')}</b></h3>
      ${rewardProvider() ? `<p>広告視聴で、直近の損失 ${st.recoverable}コインが戻ります</p>
        <div class="rewardAction"><span id="rebuildStatus" role="status"></span><button class="action" id="watchRebuild" disabled>広告を見る</button></div>` : '<p>直近の落城で失ったコイン</p>'}`;
    body.append(loss);
  }
  $('bRepair').onclick = () => {
    const gain = SM.repairCastle(st, W);
    if (!gain) return;
    hidePanel();
    const [x, y] = scr(st, ...SM.castleCenter(st));
    SE.up(); haptic(12); burst(x, y - TW * 0.3, '#80c59c', 10, 0.6);
    pop(x, y - TW, '+' + gain, '#8ee8ac', 1.2);
    drawHud(1); drawKingdoms(); coachSay(''); persist(); presentUnlock();
  };
  if ($('bUp')) $('bUp').onclick = () => {
    if (!canSpend(st, upgradeCost) || !SM.upCastle(st, W)) return;
    hidePanel();
    const [x, y] = scr(st, ...SM.castleCenter(st));
    SE.castle(); haptic(14); castleUpT[st.mapIdx] = T;
    burst(x, y - TW, '#ffd35a', 24, 1.3);
    burst(x, y - TW, '#ff8796', 14, 1.1);
    banner('強化', 'Lv.' + st.clv);
    drawHud(1); drawKingdoms(); persist(); presentUnlock();
  };
  showPanel($('bRepair').disabled ? $('panelClose') : $('bRepair'));
  if ($('watchSupply')) prepareSupply();
  if ($('watchRebuild')) prepareReward($('watchRebuild'), $('rebuildStatus'), $('panelClose'), {
    placement: 'castle_rebuild',
    ready: '視聴後に返還',
    success: '再建物資を受け取りました',
    grant: () => {
      const loss = SM.recoverLoss(st, W);
      body.querySelector('.rewardCard h3 b').innerHTML = stat('coin', '+' + loss, '返還したコイン');
      return loss;
    },
  });
}
$('castleUp').onclick = openCastleBub;
function openBub(u) {
  selUnit = u; SE.sel();
  renderBub(); $('bub').classList.add('on'); drawPlacementHint(castles[view]);
  tutor();
}
function renderBub() {
  const u = selUnit; if (!u) return;
  const b = $('bub');
  const back = Math.floor(u.spent * P.sellBack);
  const isWall = u.type === 'wall', st = castles[view], cost = isWall ? null : SM.upCost(u);
  const detail = isWall ? stat('path', '', '進路を変える') :
    stat('power', `${Math.round(SM.unitDmg(u))}→${Math.round(SM.unitDmg(u) * P.upDmg)}`, '攻撃') + stat('range', SM.unitRange(st, u), '射程');
  const up = isWall ? '' : `<button class="up unitAction callBtn" id="bUp" aria-label="強化 ${fmt(cost)}コイン" ${!canSpend(st, cost) ? 'disabled' : ''}>
    <span class="icon-label">${ICON.upgrade}強化</span><small>${ICON.coin}${fmt(cost)}</small></button>`;
  // 左から: 閉じる / 名前と次の強さ / 売る / 強化(いちばん押す物を親指の近くの右端に)
  b.innerHTML = `<button class="quiet square" id="bClose" aria-label="閉じる" title="閉じる">${ICON.close}</button>
    <div class="bubInfo"><b>${UNITS[u.type].name}${isWall ? '' : ' Lv.' + u.lv}</b><small>${detail}</small></div>
    <div class="actions"><button class="sl unitAction" id="bSell" aria-label="売却 ${fmt(back)}コイン">
      <span>売る</span><small>${ICON.coin}+${fmt(back)}</small></button>${up}</div>`;
  $('bClose').onclick = closeBub;
  const bu = $('bUp');
  if (bu) bu.onclick = (e) => { e.stopPropagation(); const st = castles[view]; if (canSpend(st, SM.upCost(u)) && SM.upgrade(st, u, W)) { SE.up(); haptic(8); u.upT = T; save.seen.upgraded = true; const [sx, sy] = scr(st, u.x + 0.5, u.y + 0.5); burst(sx, sy - TW * 0.4, UCOL[u.type], 14, 0.8); pop(sx, sy - TW * 1.1, '強化！', '#7ee08f', 1.1); renderBub(); tutor(); persist(); } };
  $('bSell').onclick = event => {
    const st = castles[view];
    confirmAction({
      title: `${UNITS[u.type].name}を売却しますか？`,
      message: `この部隊を盤面から外し、${fmt(back)}コインを受け取ります。`,
      label: '売却する', source: event.currentTarget, destructive: true,
      accept: () => {
        if (castles[view] !== st || !st.units.includes(u)) return;
        const amount = SM.sell(st, u, W);
        spotsKey = '';
        const [sx, sy] = scr(st, u.x + 0.5, u.y + 0.5);
        pop(sx, sy - TW * 0.6, '+' + fmt(amount), '#ffd35a');
        burst(sx, sy, '#c9c1d8', 10, 0.7);
        SE.coin(0);
        closeBub();
        drawHud(0); drawPal(); persist(); tutor();
      },
    });
  };
}
function closeBub() {
  const was = selUnit;
  selUnit = null; $('bub').classList.remove('on'); $('bub').replaceChildren(); drawPlacementHint(castles[view]);
  if (was) tutor();
}

// 置くものの札
const UNIT_HINT = {
  spikes: '近くを通る地上の敵に針で反撃', longbow: '長い射程で空の敵にも届く', warden: '根の波で地上の敵を遅くする',
  wall: '敵の進路を変える', archer: '空の敵にも届く', sword: '地上の敵を鎧ごと斬る',
  cannon: '大きなどんぐりを投げ、周りの地上の敵にも当てる', frost: '敵の足を遅くする', hare: '槍で敵の鎧を貫く',
  cat: '地上と空の敵を2体まで射つ', fox: '雷が近くの敵に3体まで伝わる', lantern: '地上と空をまとめて焼く',
};
function drawPal(force = false) {
  const el = $('pal'), roster = storyFormation || progress.formation;
  const key = roster.join(',');
  if (force || el.dataset.roster !== key) {
    el.dataset.roster = key;
    el.replaceChildren();
    for (const t of roster) {
      const b = document.createElement('button'); b.className = 'pb'; b.dataset.t = t;
      b.title = UNITS[t].name + " · " + UNIT_HINT[t];
      const tr = SC.trainLevel(progress, t);
      b.innerHTML = `${trayPortrait(t)}<span class="pn">${UNITS[t].shortName || UNITS[t].name}${tr ? `<i class="trainPip">+${tr}</i>` : ''}</span><small class="pc"></small>`;
      b.onclick = (ev) => {
        audio(); if (AC && AC.state === 'suspended') AC.resume();
        if (selType === t) { cancelPlacement(); SE.sel(); return; }
        closeBub(); selType = t; clearPlacement(); SE.sel(); drawPal();
        if (!ev.detail) cv.focus();
        drawPlacementHint(castles[view]);
        tutor();
      };
      el.appendChild(b);
    }
  }
  el.style.setProperty('--slots', Math.max(2, roster.length));
  for (const b of el.children) {
    const t = b.dataset.t, cost = SM.costOf(t);
    b.classList.toggle('sel', selType === t);
    b.classList.toggle('poor', !canSpend(castles[view], cost, t));
    b.setAttribute('aria-pressed', selType === t);
    const price = `${ICON.coin}${cost}`, pc = b.querySelector('.pc');
    if (pc.dataset.price !== price) { pc.dataset.price = price; pc.innerHTML = price; }
    b.setAttribute('aria-label', `${UNITS[t].name}、コイン${cost}枚`);
    const guided = chapterOnePrep() ? !selType && missingDeployment(castles[view])[0] === t
      : mode === 'endless' && (save.tut === 0 && t === 'archer' || save.tut === 3 && t === 'wall');
    b.classList.toggle('glow', guided && !b.disabled);
  }
}
function trayPortrait(type) {
  return `<span class="trayPortrait"><img src="stage-art/placement/${type}.webp" alt="" draggable="false"></span>`;
}
function bestAll() { return Math.max(...castles.map((c) => c ? c.best : 0)); }

function kingdomState(st) {
  if (SM.repairInfo(st).low) return 'danger';
  if (st.enemies.some((e) => e.boss) || st.queue.some((e) => ENEMIES[e.t].boss)) return 'boss';
  return st.phase === 'wave' ? 'battle' : 'rest';
}
const KINGDOM_LABEL = { danger: '体力わずか', boss: 'ボス進軍', battle: '戦闘中', rest: '次の波を待機中' };
function drawKingdoms() {
  const nav = $('kingdoms'), opened = castles.reduce((n, st) => n + !!st, 0);
  for (const b of Array.from(nav.children)) { if (!castles[Number(b.dataset.map)]) b.remove(); }
  nav.hidden = opened < 2;
  nav.style.setProperty('--kingdom-count', opened);
  let dangerElsewhere = false;
  for (const [i, st] of castles.entries()) {
    if (!st) continue;
    let b = nav.querySelector(`[data-map="${i}"]`);
    if (!b) {
      b = document.createElement('button');
      b.className = 'kingdom'; b.dataset.map = i;
      b.innerHTML = `<canvas width="60" height="60" aria-hidden="true"></canvas><b></b><span class="kingdomMark"></span><span class="kingdomHp" aria-hidden="true"><i></i></span>`;
      miniCastle(b.querySelector('canvas').getContext('2d'), i);
      b.onclick = () => switchCastle(i);
      nav.append(b);
    }
    const state = kingdomState(st), stamp = [state, st.wave, st.hearts, st.clv, i === view].join(':');
    if (i !== view && state === 'danger') dangerElsewhere = true;
    if (b.dataset.stamp === stamp) continue;
    b.dataset.stamp = stamp; b.dataset.state = state;
    b.setAttribute('aria-pressed', i === view);
    b.title = MAPS[i].name + ' · ' + KINGDOM_LABEL[state];
    b.setAttribute('aria-label', b.title + `、波${st.wave}、体力${st.hearts}/${SM.maxHearts(st)}`);
    b.querySelector('b').textContent = st.wave;
    const icon = { danger: 'heart', boss: 'power' }[state];
    b.querySelector('.kingdomMark').innerHTML = icon ? ICON[icon] : '';
    b.querySelector('i').style.width = Math.max(0, st.hearts / SM.maxHearts(st) * 100) + '%';
  }
  $('bPause').classList.toggle('alert', dangerElsewhere);
}
function swipeCastle(step) {
  for (let i = view + step; i >= 0 && i < castles.length; i += step) {
    if (castles[i]) { switchCastle(i); return; }
  }
}
function switchCastle(i) {
  if (view === i || !castles[i]) return;
  view = i; SE.sel(); haptic(7);
  selType = null; clearPlacement();
  clearEffects();
  $('banner').classList.remove('on');
  closeBub(); resize(); drawKingdoms(); drawPal(); drawHud(1); banner(MAPS[i].name, '');
  if (save.tut < 2) tutor();
  persist();
}
function clearEffects() {
  bolts = []; amb = []; rings = []; frosts = []; slashes = []; scatters = []; sparks = [];
  parts = []; pops = []; flyCoins = []; castleHit = 0; flashT = 0; hitStop = 0; comboT = 0;
}
function staticCastle(c, x, y, size, map) {
  ShiroArt.castleReady(map).then(() => {
    if (c.canvas.isConnected) ShiroArt.castle(c, x, y, size, map);
  });
}
function miniCastle(c, i) { staticCastle(c, 30, 52, 49, i); }

// ---------- 解放と案内 ----------
const unlockQueue = [];
const CASTLE_LETTERS = [
  '', '湖の上なら、波の音でよく眠れそう。', '雪の日こそ、あったかい部屋が必要だよね。',
  '森の砦にも、予備の毛布を置いておこう。', '火口の砦、暖炉いらずかも。', '星は窓から見るのが、いちばん好き。',
];
function checkUnlocks() {
  if (mode !== 'endless') return;
  let changed = false;
  for (const i of MAPS.keys()) {
    if (castles[i] || !isOpen(i)) continue;
    castles[i] = spawnEndlessCastle(i);
    changed = true;
    if (i > 1) unlockQueue.push(['map', i]);
  }
  const b = bestAll();
  if (b >= 2 && save.tut === 2) { save.tut = 3; tutor(); }
  if (b >= 4 && save.tut === 5) { save.tut = 7; persist(); }
  if (changed) { drawKingdoms(); persist(); }
  presentUnlock();
}
function endlessCleared(st) {
  const amount = SC.endlessAward(progress, st.mapIdx, st.best);
  if (amount > 0) { if (st.mapIdx === view) banner('王冠', '+' + amount); persist(); }
  checkUnlocks();
}
function presentUnlock() {
  if (screen !== 'battle' || mode !== 'endless' || $('ov').classList.contains('on')) return;
  if (save.endless.offline) {
    const { sec, gain } = save.endless.offline;
    showOfflineReward(sec, gain); return;
  }
  if (!unlockQueue.length) return;
  const [kind, key] = unlockQueue.shift();
  SE.fanfare();
  const card = $('ovc'), isUnit = kind === 'unit';
  const name = isUnit ? UNITS[key].name : MAPS[key].name;
  const line = isUnit ? UNIT_HINT[key] + '。' : MAPS[key].note;
  card.className = 'card';
  card.innerHTML = `<span class="panelTag" aria-label="新しい解放">${isUnit ? ICON.shield : ICON.map}</span><h2 id="panelTitle">${name}</h2><canvas width="300" height="200" aria-hidden="true"></canvas>${isUnit ? '' : `<p class="fieldLetter">${ICON.crown} ${CASTLE_LETTERS[key]}</p>`}<button class="btn square" id="bOk" aria-label="${isUnit ? '部隊に加える' : '見に行く'}" title="${line}">${isUnit ? ICON.check : ICON.next}</button>`;
  const c = card.querySelector('canvas').getContext('2d');
  if (isUnit) setDemo(c, key, 'units');
  else staticCastle(c, 150, 184, 190, key);
  showPanel($('bOk'));
  $('bOk').onclick = () => {
    hidePanel();
    switchCastle(key);
    presentUnlock();
  };
}
// ---------- 遠征地図と図鑑 ----------
let demo = null, panelReturn = null;
function showPanel(focus, source = document.activeElement) {
  const overlay = $('ov');
  if (!overlay.classList.contains('on')) panelReturn = source;
  for (const child of $('app').children) if (child !== overlay) child.inert = true;
  overlay.classList.add('on');
  focus?.focus({ preventScroll: true });
}
function hidePanel() {
  if (rewardOffer) {
    clearTimeout(rewardOffer.timer);
    rewardOffer = null;
  }
  $('ov').classList.remove('on');
  $('ovc').removeAttribute('aria-describedby');
  for (const child of $('app').children) child.inert = false;
  if (panelReturn instanceof HTMLElement) panelReturn.focus({ preventScroll: true });
  panelReturn = null; demo = null;
}
function panelShell(title, subtitle) {
  const card = $('ovc');
  card.className = 'card fieldPanel';
  card.innerHTML = `<div class="panelHead"><div><h2 id="panelTitle">${title}</h2>${subtitle ? `<p>${subtitle}</p>` : ''}</div><button class="panelClose square" id="panelClose" aria-label="閉じる" title="閉じる">${ICON.close}</button></div><div class="panelBody" id="panelBody"></div>`;
  $('panelClose').onclick = () => { hidePanel(); presentUnlock(); };
  return $('panelBody');
}
function confirmAction({ title, message, label, source, destructive = false, accept }) {
  if ($('ov').classList.contains('on')) return;
  const preview = demo, body = panelShell(title);
  body.closest('.fieldPanel').classList.add('confirmPanel');
  if (message) $('ovc').setAttribute('aria-describedby', 'confirmMessage');
  body.innerHTML = `${message ? `<p id="confirmMessage">${message}</p>` : ''}
    <div class="confirmActions">
      <button class="action quiet" id="confirmCancel">キャンセル</button>
      <button class="action ${destructive ? 'dangerAction' : ''}" id="confirmAccept">${label}</button>
    </div>`;
  $('panelClose').onclick = $('confirmCancel').onclick = () => { hidePanel(); demo = preview; };
  $('confirmAccept').onclick = () => { hidePanel(); accept(); };
  showPanel($('confirmCancel'), source);
}
function requestBack(destination, source) {
  const back = () => {
    showMenu(destination);
    const heading = $('pages').querySelector('h1');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  };
  if (screen !== 'battle') { back(); return; }
  const underway = castles.some(st => st?.phase === 'wave');
  confirmAction({
    title: 'タイトルに戻りますか？',
    message: '配置と所持コインを保存します。' + (underway ? '戦闘中のウェーブは、再開時に最初から始まります。' : '続きから再開できます。'),
    label: '保存して戻る', source, accept: back,
  });
}
function requestReset(source) {
  confirmAction({
    title: 'セーブデータを初期化しますか？',
    message: 'このブラウザに保存された進行・編成・設定が初期状態に戻ります。',
    label: '初期化する', source, destructive: true,
    accept: () => {
      try {
        localStorage.removeItem(SAVE_KEY);
      } catch (_) {
        const body = panelShell('初期化できませんでした');
        body.textContent = 'ブラウザの保存領域にアクセスできませんでした。';
        showPanel($('panelClose'), source);
        return;
      }
      stopMusic();
      location.reload();
    },
  });
}
function drawMapThumb(canvas, st) {
  const ctx = canvas.getContext('2d'), th = THEME[MAPS[st.mapIdx].theme];
  const rows = Array.from({ length: st.H }, (_, y) => st.ground.slice(y * st.W, (y + 1) * st.W).join(''));
  const colors = { R: th.rock, T: th.leaf, G: '#5c5064', '~': th.water, '^': th.hill, C: '#fff2c4', '=': th.path, '.': th.g1 };
  ctx.fillStyle = th.dirt; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const w = canvas.width / rows[0].length, h = canvas.height / rows.length;
  for (const [y, row] of rows.entries()) for (const [x, char] of Array.from(row).entries()) {
    ctx.fillStyle = colors[char]; ctx.fillRect(Math.floor(x * w), Math.floor(y * h), Math.ceil(w), Math.ceil(h));
  }
}
function openWorld() {
  const body = panelShell('遠征地図', stat('map', castles.filter(Boolean).length, '遠征先'));
  body.className = 'panelBody worldCards';
  for (const [i, st] of castles.entries()) {
    if (!st) continue;
    const { name } = MAPS[i], current = i === view, outgoing = SM.supplyFrom(st.best);
    const item = document.createElement('button');
    item.className = 'worldCard';
    item.dataset.current = current;
    item.dataset.state = kingdomState(st);
    item.title = name + 'に移動';
    item.innerHTML = `<span class="worldName">${name}</span><canvas width="81" height="91" aria-hidden="true"></canvas><span class="worldStats">
      ${stat('heart', `${st.hearts}/${SM.maxHearts(st)}`, '砦の体力')}${stat('flag', st.wave, '現在の波')}${outgoing && i < MAPS.length - 1 ? stat('bag', '+' + outgoing + '%', '後の王国への補給') : ''}
      ${stat(current ? 'check' : 'next', '', current ? '現在地' : '移動')}</span>`;
    drawMapThumb(item.querySelector('canvas'), st);
    item.setAttribute('aria-label', `${name}、${current ? '現在地' : '移動'}。体力${st.hearts}/${SM.maxHearts(st)}、第${st.wave}波`);
    item.onclick = () => { hidePanel(); switchCastle(i); presentUnlock(); };
    body.append(item);
  }
  showPanel($('panelClose'));
}
const INTRO = [
  {
    art: 'window', alt: '窓の外の坂道を見たルウと、戸口の見張り役',
    narration: 'ルウがお茶をひと口飲むと、坂の下で、ぺた、ぺたと音がした。',
    guard: 'ルウさま、スライムが坂道を上ってきます！',
    prince: '窓の下まで来たら、お茶も落ち着いて飲めないね',
  },
  {
    art: 'map', alt: '同じ部屋で、見張り役が机の地図を指さす',
    narration: '見張り役は机に地図を広げ、坂の曲がり角を指さした。',
    guard: 'この曲がり角なら、敵が門に着く前に矢が届きます',
    prince: 'ぼくは窓から坂を見てるから、見張り台の電話で話そう',
  },
  {
    art: 'call', alt: '見張り役が階段へ向かい、ルウが受話器を取る',
    narration: '見張り役が階段を下りると、ルウは机の受話器を取った。',
    guard: 'はい、見張り台です',
    prince: '坂の様子はぼくが見るから、弓兵の配置をお願い',
  },
];
const INTRO_LINES = INTRO.flatMap(({ narration, guard, prince }, scene) => [
  { scene, line: narration, speaker: '', portrait: '' },
  { scene, line: guard, speaker: '見張り役', portrait: 'lookout' },
  { scene, line: prince, speaker: 'ルウ', portrait: 'ruu-listen' },
]);
$('ov').addEventListener('click', ev => {
  if ($('ov').classList.contains('on') && $('ovc').classList.contains('introCard') && !ev.target.closest('button')) $('introNext')?.click();
});
function introEntry({ line, speaker, portrait }) {
  return `<div class="introLineSlot" data-speaker="${portrait || 'narrator'}">
    ${speaker ? `<div class="introSpeaker"><img src="stage-art/tutorial/${portrait}.webp" alt="" draggable="false"><span>${speaker}</span></div>` : ''}
    <p>${line}</p>
  </div>`;
}
// 序章は3場面。1回押すと1場面すすむ(台詞は場面ごとにまとめて出す)
function openIntro(page = 0, replay = false) {
  for (const portrait of ['lookout', 'ruu-listen']) {
    const image = new Image();
    image.src = `stage-art/tutorial/${portrait}.webp`;
  }
  const card = $('ovc');
  card.className = 'card introCard';
  card.innerHTML = `<div class="introTop">${ICON.book}<small>序章</small>
    <button class="action quiet" id="panelClose">${replay ? '閉じる' : 'とばす'} ${ICON.next}</button></div>
    <figure class="introArtwork">${INTRO.map(({ art, alt }) => `<img src="stage-art/tutorial/${art}.webp" alt="${alt}" draggable="false" hidden>`).join('')}</figure>
    <div class="introStory">
      <h2 id="panelTitle">はじめての籠城</h2>
      <div class="introLog" role="log" aria-label="この場面の会話"></div>
    </div>
    <div class="introActions">
      <span class="introProgress">${INTRO.map(() => '<i aria-hidden="true"></i>').join('')}</span>
      <button class="action callBtn" id="introNext"></button>
    </div>`;
  const artwork = card.querySelectorAll('.introArtwork img'), progressDots = card.querySelector('.introProgress');
  const log = card.querySelector('.introLog'), next = $('introNext');
  let scene = page;
  const render = () => {
    artwork.forEach((img, i) => { img.hidden = i !== scene; });
    log.innerHTML = INTRO_LINES.filter(entry => entry.scene === scene).map(introEntry).join('');
    [...progressDots.children].forEach((dot, i) => dot.classList.toggle('current', i === scene));
    const last = scene === INTRO.length - 1;
    next.innerHTML = last ? ICON.check + (replay ? '読み終える' : '砦を守る') : 'つぎへ ' + ICON.next;
  };
  const close = () => {
    hidePanel();
    if (!replay) {
      save.introSeen = true;
      startCoach();
      persist(save.endless.last);
    }
    presentUnlock();
    music();
  };
  $('panelClose').onclick = close;
  next.onclick = () => {
    SE.sel();
    if (scene === INTRO.length - 1) { close(); return; }
    scene++; render();
  };
  render();
  demo = null;
  showPanel(next);
}

function guideKeys(tab) { return tab === 'units' ? SC.orderUnits(UNIT_ORDER) : Object.keys(ENEMIES); }
function guideReady(tab, type) { return tab === 'units' ? unitReady(type) : !!save.enemiesSeen[type]; }
const PLAY_GUIDE = [
  ['place', 'select', '置く', [
    ['兵を置く', '下のカードで兵を選び、盤面のマスをタップします。輪が攻撃の届く範囲です。右下の「おく」か、同じマスをもう一度タップで置けます。高台(▲)では射程が1マス伸びます。'],
    ['壁で道を曲げる', '壁のカードを選び、マスを指でなぞるとまとめて並びます。マスの「+N」は、その壁で道が何マス伸びるかです。道は完全にはふさげません。'],
    ['強化と売る', '置いた兵をタップすると、下に「強化」と「売る」が出ます。強化は攻撃力が上がり、見た目も育ちます。'],
  ]],
  ['battle', 'flag', '戦い', [
    ['波', '「戦闘開始」で敵が来ます。兵は届く敵を自動で攻撃します。倒すとコインが入り、そのコインでまた兵を置けます。'],
    ['敵を調べる', '敵をタップすると体力・鎧・空を飛ぶかが出ます。飛ぶ敵は壁を越えます。弓兵は空にも届き、剣士は鎧ごと斬れます。'],
    ['城と修理', '左下の「城」で修理できます。体力が少ないときに、コインで1つの波に1回直せます。'],
    ['援軍', '城が落ちても、1つの面で1回だけ援軍を呼べます。体力が満タンに戻り、その波の続きから守れます。'],
  ]],
  ['crew', 'shield', '仲間と王冠', [
    ['仲間が増える', '物語を進めると新しい仲間が加わり、すぐ出撃メンバーに入ります。王冠を使えば先に迎えることもできます。'],
    ['訓練', 'タイトルの「仲間」で、王冠を使って兵を訓練できます。訓練はずっと残り、どの面でも強くなります。'],
    ['出撃メンバー', '一度に連れて行けるのは5種類までです。挑戦前の画面でタップして入れ替えます。'],
  ]],
  ['prize', 'crown', 'ごほうび', [
    ['星', '最後まで守ると★1、体力を半分以上残すと★2、城に一度も触れさせないと★3。星が増えるたびに王冠がもらえます。'],
    ['動画のごほうび', '動画を見ると、クリアの王冠が2倍、出撃前のコインが1.5倍、落城したときの援軍、毎日の宝箱が受け取れます。見なくても先へ進めます。'],
    ['エンドレス', '1-5を守ると開きます。いくつもの城が同時に守られ、閉じていた間もコインが貯まります。'],
  ]],
];
function openGuide(tab = 'units', type) {
  const help = tab === 'play';
  const keys = help ? [] : guideKeys(tab).filter(key => guideReady(tab, key));
  const unit = tab === 'units', data = unit ? UNITS : ENEMIES;
  const selected = keys.includes(type) ? type : keys[0], entry = data[selected];
  const body = panelShell(help ? '遊び方' : '図鑑', help ? '' : stat(unit ? 'shield' : 'track', keys.length, unit ? '部隊' : '遭遇した敵'));
  const panel = document.createElement('div');
  panel.className = 'guide';
  panel.innerHTML = `<div class="guideTabs">
    <button class="action ${help ? '' : 'quiet'}" id="guideHelp" aria-pressed="${help}" aria-label="遊び方" title="遊び方">${ICON.scroll}</button>
    <button class="action ${unit ? '' : 'quiet'}" id="guideUnits" aria-pressed="${unit}" aria-label="部隊" title="部隊">${ICON.shield}</button>
    <button class="action ${tab === 'enemies' ? '' : 'quiet'}" id="guideEnemies" aria-pressed="${tab === 'enemies'}" aria-label="敵" title="敵">${ICON.track}</button>
    <button class="action quiet" id="guideStory" aria-label="王子の物語" title="王子の物語">${ICON.crown}</button>
    </div>`;
  body.append(panel);
  demo = null;
  if (help) {
    const current = PLAY_GUIDE.find(([id]) => id === type) || PLAY_GUIDE[0];
    panel.insertAdjacentHTML('beforeend', `<div class="helpTopics" role="group" aria-label="遊び方の項目">
      ${PLAY_GUIDE.map(([id, glyph, name]) => `<button class="action quiet" data-topic="${id}" aria-pressed="${id === current[0]}">${ICON[glyph]}${name}</button>`).join('')}
      </div><div class="helpEntries">${current[3].map(([title, text]) => `<section><h3>${title}</h3><p>${text}</p></section>`).join('')}</div>`);
    for (const button of panel.querySelectorAll('[data-topic]')) button.onclick = () => {
      const topic = button.dataset.topic;
      openGuide('play', topic);
      $('panelBody').querySelector(`[data-topic="${topic}"]`).focus({ preventScroll: true });
    };
  } else if (entry) {
    const note = unit ? UNIT_HINT[selected] : ENEMY_HINT[selected];
    const details = unit
      ? stat('coin', entry.cost, '配置費用') + (entry.dmg ? stat('power', entry.dmg, '攻撃') + stat('range', entry.range, '射程') : stat('path', '', note))
      : stat('heart', entry.hp, '体力') + stat('shield', entry.armor, '鎧');
    panel.insertAdjacentHTML('beforeend', `<div class="gallery" title="${note}">${ShiroMenus.characterPair(selected)}<div><h3>${entry.name}</h3>
      <div class="guideStats">${details}</div><p class="guideNote">${note}</p>
      ${unit && screen === 'battle' && (storyFormation || progress.formation).includes(selected) ? `<button class="action square" id="deploySelected" aria-label="置く" title="置く">${ICON.next}</button>` : ''}</div></div><div class="guideList"></div>`);
    setDemo(panel.querySelector('.gallery canvas').getContext('2d'), selected, tab);
    const buttons = panel.querySelector('.guideList');
    for (const key of keys) {
      const b = document.createElement('button');
      b.className = 'guideChoice'; b.dataset.unit = key;
      b.setAttribute('aria-pressed', key === selected);
      b.title = data[key].name;
      b.setAttribute('aria-label', b.title);
      b.innerHTML = '<canvas width="26" height="24" aria-hidden="true"></canvas>';
      const c = b.querySelector('canvas').getContext('2d');
      if (unit) drawUnit(c, null, { type: key, lv: 1, anim: 1, id: 1 }, 0, 13, 17, 20, 10, true);
      else drawFoe(c, key, 13, 22, 20, 0, 1);
      b.onclick = () => { openGuide(tab, key); $('panelBody').querySelector(`[data-unit="${key}"]`)?.focus({ preventScroll: true }); };
      buttons.append(b);
    }
  } else panel.insertAdjacentHTML('beforeend', '<p class="metaSheet">戦闘で出会った敵をここに記録します。</p>');
  $('guideHelp').onclick = () => { openGuide('play'); $('guideHelp').focus(); };
  $('guideUnits').onclick = () => { openGuide('units'); $('guideUnits').focus(); };
  $('guideEnemies').onclick = () => { openGuide('enemies'); $('guideEnemies').focus(); };
  $('guideStory').onclick = () => openIntro(0, true);
  if ($('deploySelected')) $('deploySelected').onclick = () => {
    hidePanel();
    if (screen === 'battle') {
      const b = $('pal').querySelector(`[data-t="${selected}"]`);
      if (selType !== selected) b?.click();
    }
  };
  showPanel($('panelClose'));
}
function setDemo(ctx, type, tab) {
  demo = { ctx, type, tab, frame: -1 };
  renderDemo();
}
function renderDemo() {
  if (!demo) return;
  const frame = reducedMotion.matches ? 0 : Math.floor(T * 12);
  if (frame === demo.frame) return;
  demo.frame = frame;
  const { ctx, type, tab } = demo, w = ctx.canvas.width, h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);
  if (tab === 'units') {
    const attack = frame % 28;
    drawUnit(ctx, null, { type, lv: 1, anim: attack < 5 ? attack / 15 : 1, face: 1, id: 1 },
      frame / 12, w / 2, h * 0.82, h * 0.78, h * 0.40, false);
  } else {
    const bounce = Math.abs(Math.sin(frame * 0.6));
    drawFoe(ctx, type, w / 2, h * 0.86 - bounce * h * 0.055, h * 0.75, frame * 0.55, 1);
  }
}
function rewardMetric(placement, event, detail = {}) {
  // 動画を出せた回数と、最後まで見てご褒美を渡した回数(置き場所ごと)
  if (event === 'available') track('rwd_offer_' + placement);
  if (event === 'granted') track('rwd_get_' + placement);
  // 公開先の計測コードはこのイベントを購読できる。
  window.dispatchEvent(new CustomEvent('komorebi:reward-ad', { detail: { event, placement, ...detail } }));
}
function renderRewardStatus(offer, message, enabled = false) {
  offer.message.textContent = message;
  offer.button.disabled = !enabled;
}
const TEST_AD_HOST = /^(localhost|127\.|10\.|192\.168\.|100\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname) || location.protocol === 'file:';
function testAdBreak(o) {
  // 本物の広告と同じ順番で呼ぶ。見た目は「テスト用」と分かるようにする。
  setTimeout(() => o.beforeReward(() => {
    o.beforeAd?.();
    const cover = document.createElement('div');
    cover.className = 'testAd';
    cover.innerHTML = `<div><small>テスト用の広告</small><b>3</b><p>本番ではここに動画が流れます</p></div>`;
    document.body.append(cover);
    let n = 3;
    const it = setInterval(() => {
      n--; cover.querySelector('b').textContent = n;
      if (n > 0) return;
      clearInterval(it); cover.remove();
      o.adViewed?.(); o.afterAd?.(); o.adBreakDone?.({ breakStatus: 'viewed' });
    }, 1000);
  }), 300);
}
function rewardProvider() { return typeof adBreak === 'function' ? adBreak : TEST_AD_HOST ? testAdBreak : null; }
function prepareReward(button, message, close, { placement, ready, success, grant, controls = [] }) {
  const provider = rewardProvider();
  if (!provider) return;
  if (['kingdom_supply', 'castle_rebuild'].includes(placement) && bestAll() < P.supplyEvery) { message.textContent = `第${P.supplyEvery}波で使える`; return; }
  const metric = (event, detail) => rewardMetric(placement, event, detail);
  metric('opened');
  const offer = { button, message, close, watching: false, viewed: false, timer: null, show: null };
  rewardOffer = offer;
  const current = () => rewardOffer === offer;
  const endAd = () => {
    if (!current()) return;
    adPlaying = false;
    syncMasterGain();
    offer.watching = false;
    close.disabled = false;
    for (const control of controls) control.disabled = false;
  };
  const done = (status) => {
    if (!current()) return;
    clearTimeout(offer.timer);
    endAd();
    offer.show = null;
    const text = offer.viewed ? success : status === 'dismissed' ? '途中で閉じました' : '今は動画がありません';
    renderRewardStatus(offer, text);
    rewardOffer = null;
    metric('result', { status });
  };
  renderRewardStatus(offer, '確認中');
  offer.timer = setTimeout(() => done('timeout'), 8000);
  button.onclick = () => {
    if (!current() || !offer.show || offer.watching) return;
    offer.watching = true;
    close.disabled = true;
    for (const control of controls) control.disabled = true;
    const show = offer.show;
    offer.show = null;
    renderRewardStatus(offer, '広告を開始');
    offer.timer = setTimeout(() => done('timeout'), 8000);
    metric('requested');
    try { show(); } catch (_) { done('error'); }
  };
  try {
    provider({
      type: 'reward', name: placement,
      beforeReward(show) {
        if (!current()) return;
        clearTimeout(offer.timer);
        offer.show = show;
        renderRewardStatus(offer, ready, true);
        metric('available');
      },
      beforeAd() {
        if (!current()) return;
        clearTimeout(offer.timer);
        adPlaying = true;
        syncMasterGain();
        metric('started');
      },
      adViewed() {
        if (!current() || !offer.watching || offer.viewed) return;
        offer.viewed = true;
        const amount = grant();
        persist();
        metric('granted', { amount });
      },
      adDismissed() { if (current()) offer.dismissed = true; },
      afterAd: endAd,
      adBreakDone(info) { done(offer.dismissed ? 'dismissed' : info?.breakStatus || 'other'); },
    });
  } catch (_) { done('error'); }
}
function supplySection() {
  const total = SM.supplyTo(view, castles), amount = SM.supplyFrom(castles[view].best);
  const el = document.createElement('section');
  el.className = 'supplyCard';
  el.innerHTML = `<h3>${ICON.bag} 王国の補給 <b>+${total}%</b></h3>
    <p>${stat('coin', '+' + total + '%', 'この王国の討伐コイン')} 先に開いた王国から届く · 後の王国へ +${amount}%</p>`;
  if (rewardProvider() || save.rewardSeconds > 0) {
    const active = save.rewardSeconds > 0, pct = Math.round(P.rewardBonus * 100);
    el.insertAdjacentHTML('beforeend', `<div class="rewardAction adRow"><span id="rewardStatus" role="status">${active ? `${ICON.coin}+${pct}% 残り ${timeLabel(save.rewardSeconds)}` : `全王国のコイン +${pct}%(${P.rewardSec / 60}分)`}</span>
      ${active ? '' : `<button class="action adBtn" id="watchSupply" disabled>${ICON.film} 動画で補給</button>`}</div>`);
  }
  return el;
}
function prepareSupply() {
  prepareReward($('watchSupply'), $('rewardStatus'), $('panelClose'), {
    placement: 'kingdom_supply', ready: '見ると補給', success: '補給を受け取りました',
    grant: () => { save.rewardSeconds = P.rewardSec; W.rewardActive = true; return P.rewardSec; },
  });
}
function timeLabel(seconds) {
  const n = Math.ceil(seconds);
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
}

function openQuest() {
  const q = SM.questInfo(castles[view]), have = Math.max(0, Math.min(q.have, q.need));
  const body = panelShell('お題', stat('scroll', '', MAPS[view].name));
  body.innerHTML = `<section class="questCard"><h3>${q.text}</h3><progress value="${have}" max="${q.need}" aria-label="お題の進み具合"></progress>
    <div class="worldStats">${stat('flag', `${have}/${q.need}`, '達成状況')}${stat('coin', q.reward, '報酬')}</div></section>`;
  showPanel($('panelClose'));
}
$('quest').onclick = openQuest;

// ルウの吹き出し: 盤面の下のはしに1行だけ出し、押すものを指でさす。
// 操作は止めない(やってみれば次の1行に進む)。
let tutTile = null, coachTimer = 0;
const LIVE_CALLS = {
  '1-1': '弓兵は届く敵を自分で撃つよ。見ていてね',
  '1-2': '壁で遠回りした分だけ、矢を多く撃てるんだ',
  '1-3': '盾の兵をタップすると鎧の固さが見えるよ',
  '1-4': '置いた兵をタップすると、戦いの途中でも強化できるよ',
  '1-5': '城が赤くなったら、左下の「修理」だよ',
};
function chapterOneField() {
  return screen === 'battle' && !!LIVE_CALLS[activeStage?.id] && castles[view]?.phase !== 'result';
}
function chapterOnePrep() { return chapterOneField() && castles[view].phase === 'prep'; }
function preparationReserve(st, except) {
  if (mode === 'endless' && save.tut < 2) return except === 'archer' ? 0 : SM.costOf('archer');
  return missingDeployment(st).reduce((coins, type) => coins + (type === except ? 0 : SM.costOf(type)), 0);
}
function canSpend(st, cost, type) { return W.coins - cost >= preparationReserve(st, type); }
function restartPreparation(source) {
  if (mode !== 'story' || !activeStage) return;
  const stage = activeStage;
  confirmAction({
    title: 'はじめからやり直しますか？', message: 'この面の配置とコインを、出撃したときに戻します。',
    label: 'やり直す', source, destructive: true,
    accept: () => startStory(stage.id, storyFormation, { fresh: true, boost: storyBoost }),
  });
}
function coachSay(line, face = 'listen', target = null, seconds = 0) {
  const box = $('coach');
  clearTimeout(coachTimer);
  if (!line) { box.hidden = true; $('hand').classList.remove('on'); return; }
  if ($('coachLine').textContent !== line) {
    $('coachLine').textContent = line;
    box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop');
  }
  const img = $('coachFace');
  if (img.dataset.face !== face) { img.dataset.face = face; img.src = `stage-art/cast/ruu-${face}.webp`; }
  box.hidden = false;
  if (target) pointAt(target); else $('hand').classList.remove('on');
  if (seconds) coachTimer = setTimeout(() => { box.hidden = true; $('hand').classList.remove('on'); }, seconds * 1000);
}
$('coach').onclick = () => coachSay('');
function startCoach() { tutor(); }
function placeLesson(type, options = {}) {
  const st = castles[view], name = UNITS[type].name;
  if (selType !== type) {
    if (!selType) pointAt($('pal').querySelector(`[data-t="${type}"]`));
    return [options.select || `下の「${name}」のカードをタップ`, $('pal').querySelector(`[data-t="${type}"]`)];
  }
  if (!canSpend(st, SM.costOf(type), type)) {
    const next = missingDeployment(st)[0];
    return [next ? `${UNITS[next].name}のコインを残そう。「やめる」で戻ってね` : 'コインが足りないね。「やめる」で戻ろう', $('bCancel')];
  }
  if (ghost && !ghost.c.ok) {
    tutTile = bestSpot(st, type, options.high);
    const hints = {
      ground: '岩や水には置けないよ。光るマスにしよう',
      used: 'そこにはもう兵がいるよ',
      enemy: '敵が通っているところには置けないよ',
      block: '道を全部ふさぐ所には置けないよ(赤い✕)',
    };
    return [hints[ghost.c.why] || '光るマスを選んでね', null];
  }
  if (ghost?.c.ok) {
    if (isBarrier(type)) return [`道が ${Math.max(0, ghost.c.longer)} マス伸びるよ。右下の「おく」で決まり`, $('bPlace')];
    return ['右下の「おく」で置こう。同じマスをもう一度タップでもいいよ', $('bPlace')];
  }
  tutTile = bestSpot(st, type, options.high);
  if (isBarrier(type)) {
    if (activeStage?.id === '1-2' && tutTile && canSpend(st, SM.costOf(type) * 2, type)) {
      const { board } = wallState(st, [tutTile]);
      if (board) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = tutTile.x + dx, y = tutTile.y + dy;
        if (!SM.check(board, type, x, y).ok) continue;
        tutTile.next = { x, y };
        return ['光る2マスを、指を離さずになぞってみよう', null];
      }
    }
    return ['マスの「+数字」は道が伸びる長さ。光るマスからなぞろう', null];
  }
  if (type === 'sword') return [activeStage?.id === '1-3' ? '盾の兵が来る左の道のそば、光るマスに剣士を' : '剣士の輪は小さいよ。道のすぐそばの光るマスに', null];
  if (options.high && tutTile && SM.isHill(st, tutTile.x, tutTile.y)) return ['▲高台は矢が1マス遠くまで届くよ。光るマスへ', null];
  return ['光るマスをタップ。輪が矢の届く範囲だよ', null];
}
function preparationLesson(st) {
  const id = activeStage.id;
  // 壁を置けたら、壁の札を持ったままでも次の兵へ進める
  const nextNeed = missingDeployment(st)[0];
  if (isBarrier(selType) && st.units.some(u => isBarrier(u.type)) && !wallTiles.length && nextNeed && nextNeed !== selType) {
    return [`壁が置けた！ 足あとが伸びたね。次は下の「${UNITS[nextNeed].name}」`, $('pal').querySelector(`[data-t="${nextNeed}"]`)];
  }
  const type = selType || nextNeed;
  if (type === 'wall') return placeLesson('wall', { select: '敵の足あとを見て。下の「壁」で道を曲げよう' });
  if (type === 'sword') return placeLesson('sword', { select: '新しい仲間の剣士！ 下の「剣士」をタップ' });
  if (type === 'archer') {
    const select = {
      '1-1': '坂の下にスライム！ 下の「弓兵」をタップ',
      '1-2': '次は弓兵。壁のそばを通る敵をねらおう',
      '1-3': '入口が2つ。まず高台に弓兵を置こう',
    };
    return placeLesson('archer', { select: select[id], high: id === '1-3' });
  }
  if (type) return placeLesson(type);
  if (selUnit && selUnit.type !== 'wall' && !save.seen.upgraded) {
    const upgrade = $('bUp');
    return upgrade && !upgrade.disabled ? ['右下の「強化」で攻撃が強くなるよ', upgrade] : ['コインがたまったら強化しよう', null];
  }
  if (id === '1-4' && !save.seen.upgraded && !selType) {
    const archer = st.units.find(u => u.type === 'archer');
    if (archer && canSpend(st, SM.upCost(archer))) { tutTile = { x: archer.x, y: archer.y }; return ['置いた弓兵をタップしてみて', null]; }
  }
  if (selType) return placeLesson(selType);
  return [{
    '1-1': '準備できた！ 右下の「戦闘開始」',
    '1-2': '足あとが長くなったね。「戦闘開始」！',
    '1-3': '両方の道に届いているかな？ 「戦闘開始」！',
    '1-4': (storyFormation || []).includes('sword') ? '苔かぶとは鎧が固い。剣士も置いて「戦闘開始」' : '苔かぶとは鎧が固い。道を曲げてから「戦闘開始」',
    '1-5': '大鬼が来る。修理用にコインを少し残して「戦闘開始」',
  }[id], $('bCall')];
}
function tutor() {
  const hand = $('hand');
  hand.classList.remove('on'); tutTile = null;
  if (screen !== 'battle') { coachSay(''); return; }
  if (chapterOneField()) {
    const st = castles[view];
    if (st.phase === 'prep') {
      const [line, target] = preparationLesson(st);
      coachSay(line, id1Face(st), target);
    }
    return;
  }
  if (mode !== 'endless') return;
  if (save.tut < 2 && !selType) coachSay('下の「弓兵」をタップして置こう', 'listen', $('pal').querySelector('[data-t=archer]'));
  else if (save.tut < 2 && selType === 'archer') { tutTile = bestSpot(castles[view], 'archer'); coachSay('光るマスをタップして「おく」', 'listen', ghost?.c.ok ? $('bPlace') : null); }
  else if (save.tut === 3) { coachSay('壁で道を曲げると、稼ぎが増えるよ', 'thought', $('pal').querySelector('[data-t=wall]'), 6); }
  else if (save.tut === 4) { save.tut = 5; coachSay(''); persist(); }
  else if (save.tut === 8) { coachSay('コインがたまったら城を強化。稼ぎが増えるよ', 'happy', $('castleUp'), 5); save.tut = 9; persist(); }
  else if (save.tut === 2) coachSay('');
}
function id1Face(st) { return st.phase === 'prep' && activeStage.id === '1-2' ? 'thought' : 'listen'; }
function pointAt(el) {
  if (!el || !el.getClientRects().length) return;
  const hand = $('hand'), a = $('app').getBoundingClientRect(), r = el.getBoundingClientRect();
  hand.style.left = (r.left - a.left + r.width / 2 - 6) + 'px'; hand.style.top = (r.top - a.top + r.height / 2 - 4) + 'px'; hand.classList.add('on');
}
function bestSpot(st, t, preferHigh = false) {
  const paths = SM.paths(st);
  const leftArmor = t === 'sword' && st.chapter?.id === '1-3';
  let best = null;
  for (let y = 0; y < st.H; y++) for (let x = 0; x < st.W; x++) {
    const check = SM.check(st, t, x, y);
    if (!check.ok) continue;
    const R = SM.rangeAt(st, t, x, y);
    const routes = t === 'sword' ? check.paths : paths;
    let n = t === 'wall' ? check.longer : routes.reduce((hits, path, i) => hits +
      path.filter(([px, py]) => Math.hypot(px - x, py - y) <= R).length * (leftArmor && i === 0 ? 3 : 1), 0);
    if (preferHigh && n > 0 && SM.isHill(st, x, y)) n += st.W * st.H;
    if (!best || n > best.n) best = { x, y, n };
  }
  return best;
}
ShiroArt.sprite($('hand').getContext('2d'), 'pointer', 46, 88, 6);

// ---------- 上の帯 ----------
const OBJECTIVE_LABEL = { path: '進路を伸ばす', kill: '敵を倒す', wave: '波を守る', thief: 'ドロボウを捕まえる', units: '部隊を配置', call: '波を早める' };
let shown = W.coins;
function drawHud(dt) {
  shown += (W.coins - shown) * Math.min(1, dt * 8); if (Math.abs(W.coins - shown) < 1) shown = W.coins;
  $('coins').textContent = fmt(shown);
  const now = performance.now(); while (earnLog.length && now - earnLog[0][0] > 60000) earnLog.shift();
  const per = earnLog.reduce((a, e) => a + e[1], 0);
  const span = Math.min(60, Math.max(10, (now - (earnLog[0] ? earnLog[0][0] : now)) / 1000));
  const rate = per / span * 60; if (mode === 'endless' && earnLog.length > 3) save.rate = rate / 60;
  $('coinIc').parentElement.title = earnLog.length > 3 ? `コイン +${fmt(rate)}/分` : 'コイン';
  const st = castles[view];
  const wv = $('wv');
  const waveKey = [mode, activeStage?.id, view, st.wave].join(':');
  if (wv.dataset.wave !== waveKey) {
    wv.dataset.wave = waveKey;
    const boss = SM.waveInfo(st.wave, view, st.chapter).leader;
    $('waveNum').textContent = activeStage && mode === 'story' ? st.wave + '/' + activeStage.goal : st.wave;
    wv.classList.toggle('boss', !!boss);
    wv.setAttribute('aria-label', `第${st.wave}波${boss ? '・' + ENEMIES[boss].name : ''}`);
  }
  const maxHp = SM.maxHearts(st);
  $('hpFill').style.width = (Math.max(0, st.hearts) / maxHp * 100) + '%'; $('hpTxt').textContent = `${Math.max(0, st.hearts)}/${maxHp}`;
  const upkeep = $('castleUp'), repair = SM.repairInfo(st);
  $('hpTxt').closest('.hearts').dataset.state = repair.low ? 'danger'
    : st.hearts < maxHp ? 'hurt' : st.enemies.length || st.phase === 'wave' ? 'active' : 'quiet';
  // 城のボタン: ふだんは「城」、あぶないときは赤い「修理」に変わる
  const canRepair = repair.low && !repair.used && W.coins >= repair.cost;
  const upkeepMode = canRepair ? 'repair' : mode === 'endless' && st.recoverable ? 'bag' : 'castle';
  if (upkeep.dataset.mode !== upkeepMode) {
    upkeep.dataset.mode = upkeepMode;
    upkeep.innerHTML = ICON[upkeepMode] + `<span>${upkeepMode === 'repair' ? '修理' : upkeepMode === 'bag' ? '再建' : '城'}</span>`;
    upkeep.setAttribute('aria-label', upkeepMode === 'repair' ? '城を修理' : upkeepMode === 'bag' ? '城の再建と強化' : '城の管理');
  }
  upkeep.classList.toggle('danger', canRepair);
  const castleCost = SM.castleUpCost(st);
  upkeep.classList.toggle('ready', !canRepair && mode === 'endless' && castleCost != null && canSpend(st, castleCost));
  if (mode === 'endless' && save.tut === 7 && castleCost != null && W.coins >= castleCost) { save.tut = 8; tutor(); }
  const call = $('bCall'), missing = missingDeployment(st)[0];
  const waiting = missing ? UNITS[missing].name : mode === 'endless' && save.tut < 2 ? UNITS.archer.name : '';
  const can = !waiting && SM.canCall(st);
  call.disabled = !can;
  const seconds = st.phase === 'rest' ? Math.max(0, Math.ceil(st.timer)) : 0;
  const key = [st.phase, can, waiting, seconds].join(':');
  if (call.dataset.k !== key) {
    call.dataset.k = key;
    const label = st.phase === 'prep' ? '戦闘開始' : can ? '次の波へ' : '戦闘中';
    const bonus = can && st.phase !== 'prep' ? `<small>${ICON.coin}×${P.callBonus}</small>` : '';
    call.innerHTML = `${ICON.play}<span>${label}${bonus}</span>`;
    call.classList.toggle('glow', st.phase === 'prep' && can);
    call.title = waiting ? waiting + 'を置くと始められます' : can && st.phase !== 'prep' ? '今すぐ次の波へ · コイン×' + P.callBonus : label;
    call.setAttribute('aria-label', call.title);
  }
  const status = waiting ? waiting + 'を置こう' : st.phase === 'prep' ? '準備中' : st.phase === 'rest' ? `次の波まで ${seconds}秒` : `敵 ${st.enemies.length + st.queue.length}`;
  // お題(エンドレス)は、下の台の文字の段の2行目に。押すと中身が出る
  let quest = '';
  if (mode === 'endless' && save.tut >= 4) {
    const q = SM.questInfo(st), have = Math.min(q.need, Math.max(0, q.have));
    quest = `${ICON.scroll}${OBJECTIVE_LABEL[q.k]} ${have}/${q.need}${W.rewardActive ? ` ${ICON.coin}+${Math.round(P.rewardBonus * 100)}%` : ''}`;
  }
  const html = `<span>${status}</span>${quest ? `<span class="questLine">${quest}</span>` : ''}`;
  const el = $('waveStatus');
  if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; }
  el.classList.toggle('tappable', !!quest);
}
$('waveStatus').onclick = () => { if ($('waveStatus').classList.contains('tappable')) openQuest(); };
$('bCall').onclick = () => {
  if ($('bCall').disabled) return;
  audio();
  const st = castles[view], ev = [], starting = st.phase === 'prep';
  if (!SM.callNext(st, ev)) return;
  if (starting) {
    cancelPlacement(); closeBub();
    if (chapterOneField()) coachSay(LIVE_CALLS[activeStage.id], 'happy', null, 5); else coachSay('');
  }
  onEvents(st, ev, true);
};
function drawButtons() {
  $('bSpeed').innerHTML = `${ICON.speed}<span>${save.speed === 2 ? 2 : 1}×</span>`;
  $('bSpeed').setAttribute('aria-label', `ゲーム速度 ${save.speed === 2 ? 2 : 1}倍。押して切り替え`);
  $('bSpeed').classList.toggle('on', save.speed === 2);
}
$('bSpeed').onclick = () => { save.speed = save.speed === 2 ? 1 : 2; drawButtons(); SE.sel(); persist(); };
$('bPause').onclick = () => openPause();

// 一時停止: 遊び方・音・やり直し・タイトルをここにまとめる(戦闘の上の帯を軽くする)
function openPause() {
  if ($('ov').classList.contains('on')) return;
  cancelPlacement(); closeBub();
  const body = panelShell('一時停止', activeStage && mode === 'story' ? `${activeStage.id} ${activeStage.title}` : MAPS[view].name);
  body.className = 'panelBody pauseMenu';
  body.innerHTML = `
    <button class="action callBtn" id="pResume">${ICON.play} 続ける</button>
    <div class="pauseRow">
      <button class="action quiet" id="pSound">${save.sound ? ICON.sound : ICON.mute} 効果音 ${save.sound ? 'あり' : 'なし'}</button>
      <button class="action quiet" id="pMusic">${ICON.sound} 音楽 ${save.settings.music !== false ? 'あり' : 'なし'}</button>
    </div>
    <div class="pauseRow">
      <button class="action quiet" id="pGuide">${ICON.book} 遊び方</button>
      ${mode === 'endless' ? `<button class="action quiet" id="pWorld">${ICON.map} 遠征地図</button>` : `<button class="action quiet" id="pRetry">${ICON.back} やり直す</button>`}
    </div>
    <button class="action quiet" id="pHome">${ICON.castle} タイトルへ(保存します)</button>`;
  showPanel($('pResume'));
  $('pResume').onclick = () => hidePanel();
  $('pSound').onclick = () => { save.sound = !save.sound; audio(); persist(); hidePanel(); openPause(); };
  $('pMusic').onclick = () => { save.settings.music = save.settings.music === false; openAudio(); music(); persist(); hidePanel(); openPause(); };
  $('pGuide').onclick = () => { hidePanel(); openGuide('play', castles[view].phase === 'prep' ? 'place' : 'battle'); };
  if ($('pWorld')) $('pWorld').onclick = () => { hidePanel(); openWorld(); };
  if ($('pRetry')) $('pRetry').onclick = () => { hidePanel(); restartPreparation($('bPause')); };
  $('pHome').onclick = () => { hidePanel(); showMenu('home'); };
}

// ---------- 置ける場所の地図 ----------
// ok: 置ける / block: 道をふさぐので置けない / no: 置けない地面
let spots = null, spotsKey = '';
function getSpots(st, type) {
  const key = view + type + ':' + st.units.map((u) => u.x + ',' + u.y).join(';') + ':' + enemyTiles(st);
  if (key === spotsKey) return spots;
  spotsKey = key; spots = [];
  const ps = SM.paths(st); let maxV = 1;
  for (let y = 0; y < st.H; y++) for (let x = 0; x < st.W; x++) {
    if (!SM.buildable(st, x, y) || SM.unitAt(st, x, y)) { spots.push({ k: 'no' }); continue; }
    const c = SM.check(st, type, x, y);
    if (!c.ok) { spots.push({ k: 'block' }); continue; }
    let v = 0;
    if (type === 'wall') v = c.longer;
    else { const R = SM.rangeAt(st, type, x, y); for (const p of ps) for (const [px, py] of p) if (Math.hypot(px - x, py - y) <= R + 0.15) v++; maxV = Math.max(maxV, v); }
    spots.push({ k: 'ok', v });
  }
  if (type !== 'wall') for (const p of spots) if (p.k === 'ok') p.lvl = p.v <= 0 ? 0 : p.v >= maxV * 0.75 ? 3 : p.v >= maxV * 0.4 ? 2 : 1;
  return spots;
}
function drawSpotsRow(st, y, sp) {
  for (let x = 0; x < st.W; x++) {
    const p = sp[y * st.W + x], X = OX + x * TW, Y = tileTop(st, x, y);
    if (p.k === 'no') {
      ctx.fillStyle = 'rgba(40,55,60,.15)'; ctx.fillRect(X, Y, TW, TD);
      continue;
    }
    if (p.k === 'block') {
      ctx.fillStyle = 'rgba(152,57,67,.17)'; ctx.fillRect(X, Y, TW, TD);
      ctx.strokeStyle = '#913e50'; ctx.lineWidth = 1.5;
      const m = TW * 0.10, cx = X + TW * 0.81, cy = Y + TD * 0.26;
      ctx.beginPath();
      ctx.moveTo(cx - m, cy - m); ctx.lineTo(cx + m, cy + m);
      ctx.moveTo(cx + m, cy - m); ctx.lineTo(cx - m, cy + m);
      ctx.stroke();
      continue;
    }
    ctx.strokeStyle = '#57705a'; ctx.lineWidth = 2.4;
    ctx.strokeRect(X + 2, Y + 2, TW - 4, TD - 4);
    ctx.strokeStyle = '#ffffed'; ctx.lineWidth = 1.25;
    ctx.strokeRect(X + 2, Y + 2, TW - 4, TD - 4);
    if (selType === 'wall' && p.v > 0) {
      const label = '+' + p.v, fs = Math.max(10, TW * 0.28);
      ctx.font = `800 ${fs}px ${FONT}`; ctx.textAlign = 'center';
      const w = ctx.measureText(label).width + 5, cx = X + TW * 0.57, cy = Y + TD * 0.54;
      ctx.fillStyle = '#255f48'; ctx.fillRect(cx - w / 2, cy - fs / 2, w, fs * 1.1);
      ctx.fillStyle = '#fff9e8'; ctx.fillText(label, cx, cy + fs * 0.34);
    } else if (p.lvl === 3) {
      const r = Math.max(3, TW * 0.085);
      star(ctx, X + TW * 0.8, Y + TD * 0.28, r, '#ffd784', '#89632d');
    }
  }
}

// ---------- 景色の生き物 ----------
function ambient(dt, th, theme) {
  if ((theme === 'spring' || theme === 'grove') && amb.length < 3) amb.push({ k: 'fly', x: Math.random() * CW, y: OY + Math.random() * CH * 0.6, ph: Math.random() * 9, col: ['#ff9fd0', '#fff07a', '#ffffff'][amb.length % 3] });
  if (theme === 'lake' && Math.random() < dt * 1.2) amb.push({ k: 'leaf', x: Math.random() * CW, y: -10, ph: Math.random() * 9, col: Math.random() < 0.5 ? '#f5b04a' : '#e9683a', life: 12 });
  if (theme === 'ember' && Math.random() < dt * 3) amb.push({ k: 'ember', x: OX + Math.random() * TW * castles[view].W, y: OY + TD * (3 + Math.random() * 7), ph: Math.random() * 9, life: 2.5 });
  if (theme === 'dusk' && Math.random() < dt * 1.6) amb.push({ k: 'dusk', x: OX + Math.random() * TW * castles[view].W, y: OY + TD * Math.random() * 9, ph: Math.random() * 9, life: 3 });
  if (theme === 'snow' && Math.random() < dt * 6) amb.push({ k: 'snow', x: Math.random() * CW, y: -6, ph: Math.random() * 9, r: 1 + Math.random() * 2.2, life: 14 });
  for (const a of amb) {
    a.ph += dt;
    if (a.k === 'fly') {
      a.x += Math.cos(a.ph * 0.7) * TW * 0.9 * dt; a.y += Math.sin(a.ph * 1.3) * TW * 0.5 * dt;
      if (a.x < -10) a.x = CW + 5; if (a.x > CW + 10) a.x = -5;
      const f = Math.abs(Math.sin(a.ph * 14)), w = TW * 0.13;
      ctx.fillStyle = a.col; ctx.fillRect(a.x - w * f - 1, a.y - w * 0.5, w * f, w * 0.8); ctx.fillRect(a.x + 1, a.y - w * 0.5, w * f, w * 0.8);
      ctx.fillStyle = '#2b2a3a'; ctx.fillRect(a.x - 1, a.y - w * 0.4, 2, w * 0.7);
    } else if (a.k === 'ember' || a.k === 'dusk') {
      const glow = a.k === 'ember', p = Math.max(1.5, TW * 0.055);
      a.life -= dt; a.y -= TW * (glow ? 0.5 : 0.14) * dt;
      a.x += Math.sin(a.ph * 3) * TW * 0.27 * dt;
      ctx.globalAlpha = Math.max(0, Math.min(0.75, a.life, 0.45 + Math.sin(a.ph * 6) * 0.3));
      ctx.fillStyle = glow ? '#ffe4a0' : '#f5e8ff';
      ctx.fillRect(Math.round(a.x), Math.round(a.y), p, p);
      if (!glow) {
        ctx.fillRect(Math.round(a.x - p), Math.round(a.y + p / 3), p * 3, p / 3);
        ctx.fillRect(Math.round(a.x + p / 3), Math.round(a.y - p), p / 3, p * 3);
      }
      ctx.globalAlpha = 1;
    } else if (a.k === 'leaf') {
      a.y += TW * 0.8 * dt; a.x += Math.sin(a.ph * 2) * TW * 0.6 * dt; a.life -= dt;
      ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(Math.sin(a.ph * 3)); ctx.fillStyle = a.col; ctx.fillRect(-TW * 0.07, -TW * 0.04, TW * 0.14, TW * 0.08); ctx.restore();
    } else {
      a.y += TW * 0.9 * dt; a.x += Math.sin(a.ph) * TW * 0.3 * dt; a.life -= dt;
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(a.x, a.y, a.r * 1.4, a.r * 1.4);
    }
  }
  const want = { spring: 'fly', lake: 'leaf', snow: 'snow', grove: 'fly', ember: 'ember', dusk: 'dusk' }[theme];
  amb = amb.filter((a) => a.k === want && (a.k === 'fly' || (a.life > 0 && a.y < CH + 10)));
}

// ---------- 描く ----------
let T = 0;
function render(dt) {
  const st = castles[view], th = THEME[MAPS[view].theme];
  drawEnemyIntel(st);
  ctx.setTransform(cv.width / (CW || 1), 0, 0, cv.height / (CH || 1), 0, 0);
  ctx.clearRect(0, 0, CW, CH);
  // 空の雲
  for (let i = 0; i < 3; i++) {
    const w = TW * (1.6 + (i % 3) * 0.6), x = (((reducedMotion.matches ? 0 : T) * (4 + i * 2) + i * 173) % (CW + w * 2)) - w, y = (i * 61) % Math.max(40, OY - TW * 0.6) + 10;
    ctx.globalAlpha = 0.53; cube(ctx, x, y + TW * 0.3, w, TW * 0.35, TW * 0.22, '#ffffff', { front: '#e6f0ff' }); cube(ctx, x + w * 0.1, y + TW * 0.1, w * 0.5, TW * 0.25, TW * 0.18, '#ffffff', { front: '#e6f0ff' });
  }
  ctx.globalAlpha = 1;
  ctx.save();
  // 島の下の土
  const bx = OX, bw = TW * st.W, by0 = OY + st.H * TD - FH;
  ctx.fillStyle = shade(th.dirt, -0.35); ctx.fillRect(bx, by0, bw, FH * 1.6);
  ctx.fillStyle = shade(th.dirt, -0.5); ctx.fillRect(bx, by0 + FH * 1.2, bw, FH * 0.4);
  // 敵の道(足あと)
  const paths = SM.paths(st);
  const sortE = {}; for (const e of st.enemies) if (!e.fly) { const r = Math.min(st.H - 1, Math.floor(e.y + 0.1)); (sortE[r] = sortE[r] || []).push(e); }
  const castleRow = Math.max(...st.castle.map((p) => p[1]));
  const reroute = ghost?.c.ok && ghost.c.paths;
  for (let y = 0; y < st.H; y++) for (let x = 0; x < st.W; x++) drawTile(ctx, st, x, y, T, th);
  if (!selType) drawRoute(st, paths, th.path, th.mark);
  for (let y = 0; y < st.H; y++) {
    ctx.save();
    if (selType) ctx.globalAlpha = 0.78;
    for (let x = 0; x < st.W; x++) drawProp(ctx, st, x, y, T, th);
    if (selType) ctx.globalAlpha = 0.44;
    for (const u of st.units) if (u.y === y) {
      const [cx, cb] = scr(st, u.x + 0.5, u.y + 0.5);
      let off = 0, kx = 1, ky = 1;
      const kb = u.born != null ? (T - u.born) / 0.5 : 9;
      if (kb < 0.4) off = -Math.pow(1 - kb / 0.4, 2) * TW * 2.6;
      else if (kb < 1) {
        if (!u.landed) { u.landed = 1; SE.thump(); burst(cx, cb, '#efe3c8', 10, 0.7); rings.push({ x: cx, y: cb, t: 0, r: 0.7 }); }
        const q = (kb - 0.4) / 0.6, b = Math.sin(q * Math.PI) * (1 - q); kx = 1 + 0.3 * b; ky = 1 - 0.3 * b;
      }
      const ku = u.upT != null ? (T - u.upT) / 0.5 : 9;
      if (ku < 1) { const b = Math.sin(ku * Math.PI) * (1 - ku); kx *= 1 - 0.15 * b; ky *= 1 + 0.35 * b; }
      shadow(ctx, cx, cb, TW * 0.9 * (off ? 0.6 + 0.4 * (1 + off / (TW * 2.6)) : 1));
      ctx.save(); ctx.translate(cx, cb); ctx.scale(kx, ky); ctx.translate(-cx, -cb);
      const board = isBarrier(u.type) && wallBoard ? wallBoard : st;
      drawUnit(ctx, board, u, T, cx, cb + off, TW, TD, false);
      ctx.restore();
      if (selUnit === u) selRing(st, u);
    }
    ctx.globalAlpha = 1;
    for (const e of sortE[y] || []) drawEnemy(ctx, st, e, T);
    if (y === castleRow) {
      if (selType) ctx.globalAlpha = 0.58;
      drawCastle(ctx, st, T, castleHit);

    }
    ctx.restore();
  }
  for (const e of st.enemies) if (e.fly) drawEnemy(ctx, st, e, T);
  ctx.globalAlpha = 1;
  // 矢と木の実・灯火
  for (const p of st.projs) {
    const k = Math.min(1, p.t / p.dur);
    const [x0, y0] = scr(st, p.x0 - 0.5 + 0.5, p.y0), [x1, y1] = scr(st, p.tx, p.ty);
    const fromLift = TW * 0.75, toLift = p.fly ? TW * 0.9 : TW * 0.25;
    const arc = p.k === 'ball' ? TW * 1.15 : TW * 0.3;
    const x = x0 + (x1 - x0) * k, y = y0 - fromLift + (y1 - toLift - (y0 - fromLift)) * k - Math.sin(k * Math.PI) * arc;
    if (p.k === 'arrow') {
      const k2 = Math.max(0, k - 0.15), xb = x0 + (x1 - x0) * k2, yb = y0 - fromLift + (y1 - toLift - (y0 - fromLift)) * k2 - Math.sin(k2 * Math.PI) * arc;
      ctx.strokeStyle = p.type === 'hare' ? '#438572' : '#6b3d1a'; ctx.lineWidth = Math.max(1.5, TW * 0.04); ctx.beginPath(); ctx.moveTo(xb, yb); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
    } else {
      const [sx1, sy1] = [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k];
      shadow(ctx, sx1, sy1, TW * 0.3, 0.15);
      if (p.type === 'lantern') {
        star(ctx, x, y, TW * 0.19, '#ffd78b', '#b26d54');
      } else {
        ShiroArt.sprite(ctx, 'acorn', x, y + TW * 0.13, TW / 23);
      }
    }
  }
  for (const bolt of bolts) {
    bolt.age += dt;
    ctx.save(); ctx.globalAlpha = Math.max(0, 1 - bolt.age / 0.28);
    ctx.beginPath();
    for (let i = 0; i < bolt.points.length; i++) {
      const [x, y] = bolt.points[i];
      if (i === 0) ctx.moveTo(x, y);
      else {
        const [px, py] = bolt.points[i - 1];
        ctx.lineTo(px + (x - px) * 0.43, py + (y - py) * 0.33 - TW * 0.17);
        ctx.lineTo(px + (x - px) * 0.61, py + (y - py) * 0.54 + TW * 0.09);
        ctx.lineTo(x, y);
      }
    }
    ctx.strokeStyle = '#7c68d6'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = '#fff6b2'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
  }
  bolts = bolts.filter((bolt) => bolt.age < 0.28);
  // 氷の波は床の上を四角い結晶の輪が広がる。
  for (const f of frosts) {
    f.t += dt;
    const k = Math.min(1, f.t / 0.45), size = 0.28 + k * 0.72;
    pixelArc(f.x, f.y, TW * f.r * size, TD * f.r * size, f.root ? '#79a75c' : '#99d9ed', 1 - k);
    if (k < 0.62) pixelArc(f.x, f.y, TW * f.r * size * 0.86, TD * f.r * size * 0.86, f.root ? '#ddf3a4' : '#eaffff', 0.65 - k);
  }
  frosts = frosts.filter((f) => f.t < 0.45);
  // 着弾した場所だけに葉や火の粉が広がる。
  for (const patch of scatters) {
    patch.t += dt;
    const k = Math.min(1, patch.t / 0.36);
    const spread = reducedMotion.matches ? 0.63 : 0.20 + 0.73 * k;
    const p = Math.max(1.5, TW * 0.05), count = 9;
    ctx.globalAlpha = 1 - k;
    for (let i = 0; i < count; i++) {
      const angle = i * Math.PI * 2 / count;
      const x = Math.round(patch.x + Math.cos(angle) * TW * patch.r * spread);
      const y = Math.round(patch.y + Math.sin(angle) * TD * patch.r * spread);
      ctx.fillStyle = patch.leaf ? (i % 2 ? '#4d7854' : '#9fbd69') : (i % 2 ? '#ce7e62' : '#ffd188');
      ctx.fillRect(x - p, y, p * 3, p);
      ctx.fillRect(x, y - p, p, p * 3);
    }
    ctx.globalAlpha = 1;
  }
  scatters = scatters.filter((patch) => patch.t < 0.36);
  // 当たった光
  for (const p of sparks) {
    p.t += dt; const k = p.t / 0.14, r = TW * 0.2 * p.s * (k < 0.3 ? 0.6 + k * 1.4 : 1.02 - (k - 0.3) * 0.6);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
    star(ctx, 0, 0, r, k < 0.5 ? '#ffffff' : '#ffe9a0', '#2b2a3a'); ctx.restore();
  }
  sparks = sparks.filter((p) => p.t < 0.14);
  // 斬撃と着地も四角いドットで描く。
  for (const slash of slashes) {
    slash.t += dt;
    const k = Math.min(1, slash.t / 0.22), scale = 0.63 + k * 0.64;
    pixelArc(slash.x, slash.y + TW * 0.25, TW * scale, TD * scale, '#fff7d8', 1 - k, Math.PI * 0.90, Math.PI * 2.1);
    pixelArc(slash.x, slash.y + TW * 0.25, TW * scale * 0.84, TD * scale * 0.84, '#efb87d', (1 - k) * 0.66, Math.PI, Math.PI * 1.86);
  }
  slashes = slashes.filter((slash) => slash.t < 0.22);
  for (const ring of rings) {
    ring.t += dt;
    const k = Math.min(1, ring.t / 0.35), size = ring.r * (0.40 + k * 0.70);
    pixelArc(ring.x, ring.y, TW * size, TD * size, '#ffda8b', 1 - k);
  }
  rings = rings.filter((r) => r.t < 0.35);
  if (!selType && !reducedMotion.matches) ambient(dt, th, MAPS[view].theme);
  // ブロックの粒
  for (const p of parts) {
    p.life -= dt; p.vz -= TW * 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z = Math.max(0, p.z + p.vz * dt);
    if (p.z === 0) { p.vx *= 0.8; p.vy *= 0.8; p.vz = Math.abs(p.vz) * 0.3; }
    ctx.globalAlpha = Math.min(1, p.life * 2);
    cube(ctx, p.x, p.y - p.z, p.s, p.s * 0.6, p.s * 0.6, p.col, { flat: true });
  }
  ctx.globalAlpha = 1;
  parts = parts.filter((p) => p.life > 0);
  ctx.restore();
  if (selType) {
    drawRoute(st, reroute || paths, reroute ? '#eac183' : th.path, reroute ? '#79441c' : th.mark);
    if (!tutTile || isBarrier(selType)) {
      const spots = getSpots(wallBoard || st, selType);
      for (let y = 0; y < st.H; y++) drawSpotsRow(st, y, spots);
    }
    if (wallTiles.length && ghost.c.ok) {
      for (const tile of wallTiles) drawGhost(st, { ...tile, c: ghost.c }, wallBoard);
    } else if (ghost) drawGhost(st, ghost);
    if (keyboardTile && document.activeElement === cv) {
      const [x, y] = keyboardTile, left = OX + x * TW, top = tileTop(st, x, y);
      ctx.strokeStyle = '#6b3c78'; ctx.lineWidth = 2.6;
      ctx.strokeRect(left + 1, top + 1, TW - 2, TD - 2);
    }
  }
  if (tutTile) {
      for (const step of tutTile.next ? [tutTile, tutTile.next] : [tutTile]) {
        const X = OX + step.x * TW, Y = tileTop(st, step.x, step.y);
        ctx.fillStyle = Math.sin(T * 6) > 0 ? '#fff0a672' : '#fff0a63d';
        ctx.fillRect(X + 2, Y + 2, TW - 4, TD - 4);
        ctx.strokeStyle = '#92542f';
        ctx.lineWidth = 3;
        ctx.strokeRect(X + 2, Y + 2, TW - 4, TD - 4);
      }
      const X = OX + tutTile.x * TW, Y = tileTop(st, tutTile.x, tutTile.y);
      ctx.save();
      ctx.translate(Math.round(X + TW / 2), Math.round(Y + 1));
      ctx.rotate(Math.PI);
      ShiroArt.drawIcon(ctx, 'up', -7, 0, 2);
      ctx.restore();
    }
  drawPlacementHint(st);
  // 数字
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  for (const p of pops) {
    p.t += dt; const k = p.t / 0.8, s = p.big * Math.max(11, TW * 0.32) * (p.t < 0.1 ? 0.6 + p.t * 5 : 1);
    ctx.globalAlpha = Math.min(1, (1 - k) * 2.5);
    ctx.font = `900 ${s}px ${FONT}`;
    ctx.strokeStyle = '#2b2a3a'; ctx.lineWidth = Math.max(3, s * 0.22); ctx.strokeText(p.txt, p.x, p.y - k * TW * 0.7);
    ctx.fillStyle = p.col; ctx.fillText(p.txt, p.x, p.y - k * TW * 0.7);
  }
  ctx.globalAlpha = 1; pops = pops.filter((p) => p.t < 0.8);
  // コインが上の数字へ飛ぶ
  const [tx, ty] = coinTarget();
  for (const f of flyCoins) {
    f.t += dt; if (f.t < 0) continue;
    const k = Math.min(1, f.t / f.dur), e = k * k;
    const x = f.x0 + f.side * Math.sin(k * Math.PI) * 0.5 + (tx - f.x0) * e, y = f.y0 - Math.sin(k * Math.PI) * TW * 1.2 + (ty - f.y0) * e;
    const r = Math.max(5, TW * 0.16) * (1 - k * 0.3);
    ShiroArt.drawIcon(ctx, 'coin', Math.round(x - r), Math.round(y - r), r * 2 / 7);
    if (k >= 1 && !f.done) { f.done = true; SE.coin(killCombo); const el = $('coins'); el.classList.add('pop'); setTimeout(() => el.classList.remove('pop'), 90); }
  }
  flyCoins = flyCoins.filter((f) => !f.done);
  if (flashT > 0) {
    flashT -= dt;
    if (!selType && !reducedMotion.matches) { ctx.fillStyle = `rgba(255,255,255,${Math.max(0, flashT * 1.2)})`; ctx.fillRect(0, 0, CW, CH); }
  }
  if (castleHit > 0) castleHit -= dt;
  if (comboT > 0) comboT -= dt;
}
function drawRoute(st, paths, fill, mark) {
  // 同じ道に合流したあとの区間は一度だけ描く。
  const pieces = new Map();
  for (const path of paths) for (let i = 0; i < path.length - 1; i++) {
    const [x, y] = path[i], [nx, ny] = path[i + 1];
    const key = `${x},${y}:${nx},${ny}`;
    if (pieces.has(key)) continue;
    const [ax, ay] = scr(st, x + 0.5, y + 0.5);
    const [bx, by] = scr(st, nx + 0.5, ny + 0.5);
    pieces.set(key, [ax, ay, bx, by]);
  }
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.min(TW, TD) * (selType ? 0.26 : 0.47);
  ctx.strokeStyle = fill;
  ctx.beginPath();
  for (const [ax, ay, bx, by] of pieces.values()) { ctx.moveTo(ax, ay); ctx.lineTo(bx, by); }
  ctx.stroke();
  ctx.fillStyle = mark;
  for (const [ax, ay, bx, by] of pieces.values()) {
    const x = ax + (bx - ax) * 0.68, y = ay + (by - ay) * 0.68;
    const angle = Math.atan2(by - ay, bx - ax), p = Math.max(1, TW * 0.035);
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.fillRect(-2 * p, -2 * p, p, p); ctx.fillRect(-p, -p, p, 3 * p);
    ctx.fillRect(0, 0, p, p); ctx.fillRect(-2 * p, 2 * p, p, p);
    ctx.restore();
  }
  ctx.restore();
}
function pixelArc(cx, cy, rx, ry, col, alpha, from = 0, to = Math.PI * 2, dashed = false) {
  if (alpha <= 0) return;
  const p = Math.max(2, Math.round(TW * 0.061));
  const samples = Math.max(8, Math.ceil((to - from) * Math.max(rx, ry) / p * 1.5));
  const cells = new Set();
  ctx.save(); ctx.fillStyle = col; ctx.globalAlpha *= alpha; ctx.beginPath();
  for (let i = 0; i <= samples; i++) {
    if (dashed && Math.floor(i / 5) % 2) continue;
    const a = from + (to - from) * i / samples;
    const x = Math.round((cx + Math.cos(a) * rx) / p);
    const y = Math.round((cy + Math.sin(a) * ry) / p);
    const key = x + ',' + y;
    if (cells.has(key)) continue;
    cells.add(key);
    ctx.rect(x * p, y * p, p, p);
  }
  ctx.fill(); ctx.restore();
}
function rangeEllipse(st, x, y, R, col, fill) {
  const [cx, cy] = scr(st, x + 0.5, y + 0.5), rx = TW * R, ry = TD * R;
  const p = Math.max(2, Math.round(TW * 0.061));
  ctx.fillStyle = fill;
  for (let sy = Math.ceil((cy - ry) / p) * p; sy <= cy + ry; sy += p) {
    const dx = rx * Math.sqrt(Math.max(0, 1 - ((sy - cy) / ry) ** 2));
    const left = Math.round((cx - dx) / p) * p, right = Math.round((cx + dx) / p) * p;
    ctx.fillRect(left, sy, right - left, p);
  }
  pixelArc(cx, cy, rx, ry, col, 1, 0, Math.PI * 2, true);
}
function selRing(st, u) {
  const R = SM.unitRange(st, u);
  if (R) rangeEllipse(st, u.x, u.y, R, '#3d7bff', 'rgba(61,123,255,.12)');
  const [cx, cy] = scr(st, u.x + 0.5, u.y + 0.5);
  ctx.strokeStyle = '#ffb81f'; ctx.lineWidth = 3; ctx.strokeRect(cx - TW / 2 + 1, cy - TD / 2 + 1, TW - 2, TD - 2);
}
function drawGhost(st, g, board = st) {
  const [cx, cy] = scr(st, g.x + 0.5, g.y + 0.5);
  if (g.c.ok) {
    const R = SM.rangeAt(st, selType, g.x, g.y);
    if (R) rangeEllipse(st, g.x, g.y, R, '#356864', 'rgba(74,142,135,.12)');
    ctx.globalAlpha = 0.86;
    drawUnit(ctx, board, { type: selType, x: g.x, y: g.y, lv: 1, anim: 1, face: 1, id: 0 }, T, cx, cy, TW, TD, true);
    ctx.globalAlpha = 1;
    const X = OX + g.x * TW, Y = tileTop(st, g.x, g.y);
    ctx.strokeStyle = '#694528'; ctx.lineWidth = 3;
    ctx.strokeRect(X + 2, Y + 2, TW - 4, TD - 4);
    ctx.strokeStyle = '#fff4bf'; ctx.lineWidth = 1.5;
    ctx.strokeRect(X + 4, Y + 4, TW - 8, TD - 8);
  } else {
    ctx.strokeStyle = '#df5576'; ctx.lineWidth = Math.max(3, TW * 0.1);
    const s = TW * 0.25;
    ctx.beginPath();
    ctx.moveTo(cx - s, cy - s * 0.7); ctx.lineTo(cx + s, cy + s * 0.7);
    ctx.moveTo(cx + s, cy - s * 0.7); ctx.lineTo(cx - s, cy + s * 0.7);
    ctx.stroke();
  }
}
function drawPlacementHint(st) {
  const el = $('placement'), confirm = $('bPlace'), choice = ghost;
  el.hidden = !selType; $('waveCommand').hidden = !!selType || !!selUnit;
  if (!selType) return;
  const n = Math.max(1, wallTiles.length);
  const cost = SM.costOf(selType) * n, enough = canSpend(st, cost, selType);
  const title = UNITS[selType].name + (wallTiles.length > 1 ? ' ×' + wallTiles.length : '');
  if ($('placementTitle').textContent !== title) $('placementTitle').textContent = title;
  let hint = stat('coin', cost, '配置費用');
  if (!enough) hint += `<span class="warn">${W.coins < cost ? 'コイン不足' : '必要な兵の分を残そう'}</span>`;
  else if (choice?.c.ok) {
    const extra = SM.rangeAt(st, selType, choice.x, choice.y) > UNITS[selType].range;
    if (extra) hint += stat('hill', '+' + P.hillRange, '高台で射程+' + P.hillRange);
    if (choice.c.longer) hint += `<span class="good">${stat('path', '道' + (choice.c.longer > 0 ? '+' : '') + choice.c.longer, '敵の道の伸び')}</span>`;
    if (!choice.c.longer && !extra) hint += stat('check', '', '置ける');
  } else if (choice) {
    const reasons = { block: ['path', '道をふさぐ'], enemy: ['track', '敵が通過中'], ground: ['hill', '置けない地面'], used: ['shield', 'もう兵がいる'], coins: ['coin', 'コイン不足'] };
    const [icon, label] = reasons[choice.c.why] || ['close', '置けない'];
    hint += `<span class="warn">${ICON[icon]}${label}</span>`;
  } else hint += isBarrier(selType) ? '<span>マスをなぞる</span>' : '<span>マスをタップ</span>';
  const row = $('placementHint');
  if (row.dataset.hint !== hint) { row.dataset.hint = hint; row.innerHTML = hint; }
  confirm.disabled = !choice?.c.ok || !enough;
  const label = `${ICON.check}<span>${wallTiles.length > 1 ? wallTiles.length + 'つ' : ''}おく</span>`;
  if (confirm.dataset.label !== label) { confirm.dataset.label = label; confirm.innerHTML = label; }
}
function enemyTiles(st) {
  return st.enemies.filter((e) => !e.fly)
    .map((e) => `${Math.floor(e.x)},${Math.floor(e.y)}>${e.tx},${e.ty}`).join(';');
}
// ---------- 回す ----------
let last = performance.now(), saveT = 0, hudT = 0;
function frame(now) {
  let dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
  if (hitStop > 0) { hitStop -= dt; dt = 0; }
  const active = pageActive();
  const paused = screen !== 'battle' || adPlaying || !active || $('ov').classList.contains('on') || mode === 'endless' && save.tut < 2;
  if (!paused && dt > 0) {
    if (W.rewardActive) {
      save.rewardSeconds = Math.max(0, save.rewardSeconds - dt);
      W.rewardActive = save.rewardSeconds > 0;
      if (!W.rewardActive) persist();
    }
    const n = save.speed === 2 ? 2 : 1;
    for (let k = 0; k < n; k++) castles.forEach((st, i) => {
      if (!st || screen !== 'battle' || $('ov').classList.contains('on')) return;
      const ev = []; SM.tick(st, dt, W, ev); onEvents(st, ev, i === view);
    });
  }
  if (ghost && selType) {
    const st = castles[view], traffic = enemyTiles(st);
    if (ghost.traffic !== traffic) {
      if (wallTiles.length) updateWallPreview(st);
      else {
        ghost.traffic = traffic;
        ghost.c = isBarrier(selType) ? testWall(st, [], ghost.x, ghost.y) : SM.check(st, selType, ghost.x, ghost.y);
      }
    }
  }
  if (screen === 'battle') render(dt || 0.016);
  renderDemo();
  hudT += dt; if (screen === 'battle' && (hudT > 0.1 || dt === 0)) { hudT = 0; drawHud(0.1); drawKingdoms(); drawPal(); if (selUnit) { const b = $('bub').querySelector('#bUp'); if (b) b.disabled = !canSpend(castles[view], SM.upCost(selUnit)); } }
  saveT += screen === 'battle' && active ? dt : 0; if (saveT > 5) { saveT = 0; persist(); }
  music();
  requestAnimationFrame(frame);
}
function syncPageActivity() {
  const active = pageActive();
  if (active === wasPageActive) return;
  wasPageActive = active;
  syncMasterGain();
  if (!active) {
    stopMusic();
    if (screen === 'battle') persist();
    return;
  }
  if (audioUnlocked && AC && AC.state !== 'running') AC.resume().catch(() => {});
  if (screen === 'battle' && mode === 'endless') offline();
  music();
}
document.addEventListener('visibilitychange', syncPageActivity);
window.addEventListener('pagehide', () => { pageParked = true; syncPageActivity(); });
window.addEventListener('pageshow', () => { pageParked = false; pageFrozen = false; syncPageActivity(); });
document.addEventListener('freeze', () => { pageFrozen = true; syncPageActivity(); });
document.addEventListener('resume', () => { pageFrozen = false; syncPageActivity(); });

// 留守中の稼ぎ
function offline() {
  const now = Date.now(), store = save.endless;
  if (!store.offline) {
    const sec = (now - (store.last || now)) / 1000;
    if (sec >= 60 && save.rate > 0) {
      const gain = Math.floor(save.rate * Math.min(sec, P.offlineMax) * P.offlineRate);
      if (gain > 0) store.offline = { sec, gain };
    }
    store.last = now;
  }
  if (store.offline && !$('ov').classList.contains('on')) showOfflineReward(store.offline.sec, store.offline.gain);
}
function showOfflineReward(sec, gain) {
  const card = $('ovc'), h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60);
  card.className = 'card offlineCard';
  card.innerHTML = `<h2 id="panelTitle">留守の収入</h2><p>${h ? h + '時間' : ''}${m}分のあいだ、兵が守ってくれた</p>
    <div class="big">${ICON.coin}<span id="gainN">0</span></div>
    ${rewardProvider() ? `<button class="action adBtn big" id="bDouble" disabled>${ICON.film} 動画で2倍 <small>${ICON.coin}${fmt(gain * 2)}</small></button><small id="offlineStatus" role="status"></small>` : ''}
    <button class="action callBtn big" id="bOk">${ICON.bag} 受け取る</button>`;
  showPanel($('bOk'));
  let k = 0; const it = setInterval(() => { k = Math.min(1, k + 0.05); $('gainN') && ($('gainN').textContent = fmt(gain * k)); if (k >= 1) clearInterval(it); }, 30);
  const take = (amount) => {
    audio(); W.coins += amount; delete save.endless.offline; SE.fanfare(); hidePanel(); presentUnlock();
    for (let i = 0; i < 14; i++) flyCoins.push({ x0: CW / 2, y0: CH / 2, t: -i * 0.04, dur: 0.7, side: (Math.random() - 0.5) * TW * 4 });
    persist();
  };
  $('bOk').onclick = () => take(gain);
  if ($('bDouble')) prepareReward($('bDouble'), $('offlineStatus'), $('bOk'), {
    placement: 'offline_double', ready: '', success: '2倍になった！',
    grant: () => { setTimeout(() => take(gain * 2), 300); return gain; },
  });
}
function newSeed() {
  return crypto.getRandomValues(new Uint32Array(1))[0] || 1;
}
function showMenu(page, selected) {
  if (screen === 'battle') persist();
  screen = page;
  $('app').dataset.screen = page;
  $('pages').hidden = false;
  $('hand').classList.remove('on');
  coachSay('');
  demo = null;
  menus.render(page, selected);
  music();
}
function enterField() {
  screen = 'battle';
  $('app').dataset.screen = screen;
  $('pages').hidden = true;
  $('app').dataset.mode = mode;
  for (const type of [...(storyFormation || progress.formation), ...Object.keys(ENEMIES)]) battleSprite(type);
  resize(); drawKingdoms(); drawPal(true); drawHud(1); drawButtons(); drawPlacementHint(castles[view]);
  coachSay('');
  if (!save.introSeen && mode === 'story' && activeStage?.id === '1-1') openIntro();
  else startCoach();
  music();
}
// 出撃。boost = 動画の差し入れ(最初のコイン×1.5)
function startStory(id, formation, options = {}) {
  const stage = STAGES.find(s => s.id === id);
  if (!stage || !SC.stageOpen(progress, id)) return;
  if (screen === 'battle') persist();
  activeStage = stage;
  const run = !options.fresh && save.storyRun?.id === id ? save.storyRun : null;
  storyFormation = SC.normalizeFormation(progress, formation || run?.formation || progress.formation, stage.required);
  storyBoost = run ? !!run.boost : !!options.boost;
  const sets = MAPS.map(() => null);
  sets[stage.map] = run ? SM.unpack({ ...run.castle, chapter: stage }) : SM.newCastle(stage.map, { seed: stage.variant, chapter: stage });
  const coins = run ? run.coins : Math.round(stage.coins * (storyBoost ? 1 + P.boostCoins : 1));
  switchSession('story', sets, coins, stage.map);
  enterField();
  persist();
  track('stage_start', { stage: stage.id, resumed: run ? 1 : 0 });
}
function startEndless(fresh = false) {
  if (screen === 'battle') persist();
  activeStage = null;
  storyFormation = null;
  SC.setFormation(progress, progress.formation);
  if (fresh || !save.endless.started) {
    save.endless = { started: true, coins: P.startCoins + 55, castles: [], view: 0, seed: newSeed(), last: Date.now() };
    save.rate = 0; earnLog.length = 0;
  }
  const store = save.endless;
  store.seed ??= newSeed();
  const sets = MAPS.map((_, i) => store.castles[i] ? SM.unpack(store.castles[i]) : i < 2 ? spawnEndlessCastle(i) : null);
  const index = sets[store.view] ? store.view : 0;
  const refund = sets.reduce((n, st) => n + (st?.migrationRefund || 0), 0);
  if (sets.some(st => st?.units.some(u => u.type === 'archer'))) save.tut = Math.max(save.tut || 0, 2);
  const coins = Math.max(store.coins + refund, save.tut < 2 ? SM.costOf('archer') : 0);
  switchSession('endless', sets, coins, index);
  enterField();
  if (save.tut >= 2) offline();
  checkUnlocks();
  persist();
}
// 物語で城が落ちた: 動画の援軍(1面に1回)か、やり直し
function offerRevive(st) {
  if (st.revived || !rewardProvider()) { finishStory(false); return; }
  cancelPlacement(); closeBub(); coachSay('');
  SE.retreat(); haptic(26);
  const body = panelShell('城が落ちそう！', `${activeStage.id} · 第${st.wave}波`);
  body.innerHTML = `<div class="reviveCard">
      ${ShiroMenus.princeMessage('まだ間に合うよ！ 援軍を呼べば、門を直して続きから守れる', ICON, 'worried')}
      <div class="reviveDeal">${stat('heart', SM.maxHearts(st), '体力')}<span>満タンで</span>${stat('flag', st.wave, '波')}<span>の続きから</span></div>
      <button class="action adBtn big" id="watchRevive" disabled>${ICON.film} 動画を見て援軍を呼ぶ</button>
      <small id="reviveStatus" role="status"></small>
    </div>`;
  body.closest('.fieldPanel').insertAdjacentHTML('beforeend', `<div class="resultActions"><button class="action quiet" id="giveUp">あきらめる</button></div>`);
  $('panelClose').onclick = $('giveUp').onclick = () => { hidePanel(); finishStory(false); };
  showPanel($('watchRevive'));
  prepareReward($('watchRevive'), $('reviveStatus'), $('panelClose'), {
    placement: 'story_revive', ready: '1面に1回だけ', success: '援軍が来た！',
    controls: [$('giveUp')],
    grant: () => {
      if (!SM.revive(st)) return 0;
      setTimeout(() => {
        hidePanel();
        const [x, y] = scr(st, ...SM.castleCenter(st));
        SE.castle(); burst(x, y - TW, '#80c59c', 26, 1.2); flashT = 0.2;
        banner('援軍が到着', ICON.heart + ' 満タン');
        drawHud(1); persist();
      }, 400);
      return 1;
    },
  });
}
function finishStory(won) {
  const stage = activeStage, st = castles[view];
  if (!stage || !st || st.phase === 'result') return;
  st.phase = 'result';
  coachSay('');
  save.storyRun = null;
  const score = won ? SC.storyStars(st, SM.maxHearts(st)) : 0;
  const result = won ? SC.clearStage(progress, stage.id, score) : null;
  persist();
  track(won ? 'stage_clear' : 'stage_fail', { stage: stage.id, stars: score || 0, wave: st.wave, revived: st.revived ? 1 : 0 });
  // 面ごとの関門: はじめて勝った人数と、はじめて負けた人数
  if (result?.first) track('first_clear_' + STAGE_KEY(stage), { stars: score || 0 });
  if (!won) trackOnce('first_fail_' + STAGE_KEY(stage));
  storyResult(stage, won, result, score, { wave: st.wave, revived: !!st.revived });
}
function storyResult(stage, won, result, score, outcome) {
  const body = panelShell(won ? '守りきった！' : '城が落ちた…', `${stage.id} ${stage.title}`);
  const next = STAGES[STAGES.indexOf(stage) + 1], best = progress.clears[stage.id]?.stars || 0;
  const chapterNumber = Number(stage.id.split('-')[0]);
  const art = won && stage.ending && chapterNumber >= 3 ? 'ending-' + chapterNumber : stage.id;
  const message = SC.resultComment(stage, won ? score : 0);
  const closing = won && stage.ending && stage.ending !== message ? stage.ending : '';
  const gift = result?.gift;
  const crowns = result?.crowns || 0;
  // 惜しい負け: あと何波だったか / 次の星の条件
  const nearMiss = !won ? `<div class="nearMiss">${ICON.flag}<b>あと ${Math.max(1, stage.goal - outcome.wave + 1)} 波</b>で守りきれた</div>`
    : score < 3 ? `<div class="nearMiss soft">${ICON.star}次の★: ${SC.STAR_RULES[score]}</div>` : '';
  body.innerHTML = `<div class="storyResult">${ShiroMenus.scene(art)}
    ${won ? `<div class="resultStars">${ShiroMenus.stars(score, ICON)}${best > score ? `<small>最高 ★${best}</small>` : ''}</div>` : ''}
    ${nearMiss}
    ${gift ? `<section class="giftCard"><img src="stage-art/cast/${gift}.webp" alt=""><div><small>新しい仲間</small><b>${UNITS[gift].name}</b><p>${SC.RECRUITS[gift][2]}。${result.joined ? '出撃メンバーに入れたよ' : '出撃メンバーがいっぱい。挑戦前の画面で入れかえてね'}</p></div></section>` : ''}
    ${won && result.first && stage.id === SC.ENDLESS_OPEN ? `<section class="giftCard">${ICON.map}<div><small>新しい遊び方</small><b>エンドレスが開いた</b><p>いくつもの城を同時に守る。閉じている間もコインが貯まるよ</p></div></section>` : ''}
    ${won ? `<div class="crownGain"><span class="crownBig">${ICON.crown}<b id="crownGot">+${crowns}</b></span><small>${result.first ? '初クリア' : 'もう一度クリア'}${result.newStars && !result.first ? ` · 新しい★${result.newStars}` : ''}</small>
      ${rewardProvider() && crowns ? `<button class="action adBtn" id="watchClear" disabled>${ICON.film} 動画で王冠 2倍</button><small id="clearRewardStatus" role="status"></small>` : ''}</div>` : ''}
    ${ShiroMenus.princeMessage(message, ICON, !won ? 'worried' : score === 3 ? 'happy' : 'listen')}
    ${closing ? `<p class="chapterClosing">${closing}</p>` : ''}
    ${!won && rewardProvider() ? `<p class="adHint">${ICON.film} 出撃前の「差し入れ」で、最初のコインを1.5倍にできるよ</p>` : ''}
    </div>`;
  body.closest('.fieldPanel').insertAdjacentHTML('beforeend', `<div class="resultActions">
    <button class="action quiet" id="resultList">${ICON.book} 一覧</button>
    ${won ? `<button class="action quiet" id="resultRetry">${ICON.back} もう一度</button>` : `<button class="action quiet" id="resultRetry">${ICON.shield} 作戦</button>`}
    <button class="action callBtn" id="resultNext">${won ? (next ? `次へ ${next.id} ${ICON.next}` : `タイトルへ ${ICON.next}`) : `${ICON.play} もう一度`}</button>
  </div>`);
  $('resultList').onclick = () => { hidePanel(); showMenu('story'); };
  $('panelClose').onclick = $('resultList').onclick;
  $('resultRetry').onclick = () => { hidePanel(); showMenu('stage', stage.id); };
  $('resultNext').onclick = () => {
    hidePanel();
    if (!won) startStory(stage.id, storyFormation, { fresh: true });
    else if (next) showMenu('stage', next.id);
    else showMenu('home');
  };
  if (won) { SE.fanfare(); if (score === 3) setTimeout(() => SE.gold(), 500); }
  showPanel($('resultNext'));
  if ($('watchClear')) prepareReward($('watchClear'), $('clearRewardStatus'), $('panelClose'), {
    placement: 'story_clear_double', ready: '', success: '王冠が2倍になった！',
    grant: () => {
      const amount = SC.doubleStage(progress);
      if (amount) { $('crownGot').textContent = '+' + crowns * 2; SE.gold(); }
      return amount;
    },
    controls: [$('resultList'), $('resultNext'), $('resultRetry')].filter(Boolean),
  });
}
// 毎日の宝箱(1回はただ、2回は動画)
function openChest(onDone) {
  const s = SC.chestState(progress);
  const body = panelShell('きょうの宝箱', stat('crown', progress.crowns, '王冠'));
  body.innerHTML = `<section class="chestCard">
    <canvas id="chestArt" width="96" height="96" aria-hidden="true"></canvas>
    <p>${ICON.crown} 王冠 +${SC.CHEST_CROWNS} が入っている</p>
    ${s.free > 0 ? `<button class="action callBtn big" id="chestFree">${ICON.chest} あける</button>` : ''}
    ${s.ads > 0 && rewardProvider() ? `<button class="action adBtn big" id="chestAd" ${s.free > 0 ? 'hidden' : 'disabled'}>${ICON.film} 動画でもう1つ(のこり ${s.ads})</button><small id="chestStatus" role="status"></small>` : ''}
    ${s.free <= 0 && (s.ads <= 0 || !rewardProvider()) ? '<p>また明日！</p>' : ''}
  </section>`;
  ShiroArt.drawIcon($('chestArt').getContext('2d'), 'chest', 6, 6, 12);
  const after = () => { persist(); onDone?.(); };
  $('panelClose').onclick = () => { hidePanel(); after(); };
  showPanel($('chestFree') || $('chestAd') || $('panelClose'));
  const pop = n => {
    SE.gold(); haptic(12);
    const head = $('ovc').querySelector('.panelHead p'); if (head) head.innerHTML = stat('crown', progress.crowns, '王冠');
    const art = $('chestArt'); art.classList.remove('open'); void art.offsetWidth; art.classList.add('open');
  };
  function prepareChestAd() {
    prepareReward($('chestAd'), $('chestStatus'), $('panelClose'), {
      placement: 'daily_chest', ready: '', success: '王冠を受け取った！',
      grant: () => { const n = SC.openChest(progress, true); if (n) { pop(n); persist(); } return n; },
    });
  }
  if ($('chestFree')) $('chestFree').onclick = () => {
    const n = SC.openChest(progress, false); if (!n) return;
    pop(n); persist();
    $('chestFree').remove();
    if ($('chestAd')) { $('chestAd').hidden = false; prepareChestAd(); }
    else $('chestArt').insertAdjacentHTML('afterend', '<p>また明日！</p>');
  };
  if ($('chestAd') && !$('chestAd').hidden) prepareChestAd();
}
const menus = ShiroMenus.create({
  root: $('pages'), story: () => save.storyRun, endless: () => save.endless,
  progress, settings: save.settings, save, icon: ICON, stat, descriptions: UNIT_HINT, show: showMenu, back: requestBack, persist,
  startStory, startEndless, guide: () => openGuide('play'), prologue: () => openIntro(0, true),
  chest: onDone => openChest(onDone), adReady: () => !!rewardProvider(), prepareReward, sfx: SE,
  requestReset,
  previewUnit: (canvas, type) => setDemo(canvas.getContext('2d'), type, 'units'),
  soundChanged: () => { openAudio(); music(); drawButtons(); persist(); },
});

// はじめ
if (rewardProvider() && typeof adConfig === 'function') {
  try { adConfig({ preloadAdBreaks: 'on', sound: save.sound ? 'on' : 'off' }); } catch (_) { /* 配信がなくても遊べる */ }
}
resize(); drawKingdoms(); drawPal(); drawButtons(); drawHud(1);
showMenu('home');
requestAnimationFrame(frame);
window.__sm = { get castles() { return castles; }, W, save, checkUnlocks, get view() { return view; }, setView(i) { view = i; resize(); }, persist, get tutTile() { return tutTile; },
  get mode() { return mode; }, get screen() { return screen; }, progress, startEndless, startStory,
  tileXY(x, y) { const r = cv.getBoundingClientRect(), st = castles[view], [sx, sy] = scr(st, x + 0.5, y + 0.5); return [r.left + sx, r.top + sy]; } };
})();
