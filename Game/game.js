// こもれび砦 — ルール(画面に触らない)。node からも require できる。
// 敵は城までのいちばん短い道を歩く。壁や兵を置くと道が変わる。完全に塞ぐことはできない。
(function (root) {
'use strict';

// 調整したい数値
const LAYOUT = 3;
const P = {
  startCoins: 120,      // 【最初のコイン】
  hearts: 20,           // 【城の守り(ハート)】
  heartRegen: 2,        // 【波を守りきったときに戻るハート】
  restTime: 5,          // 【波と波の間の休み(秒)】
  spawnGap: 0.75,       // 【敵が出てくる間隔(秒)】
  waveCount0: 5,        // 【1波の敵の数(はじめ)】
  waveCountGrow: 0.7,   // 【1波ごとに増える敵の数】
  hpGrow: 1.14,         // 【1波ごとの敵の体力の伸び(倍)】
  coinGrow: 1.10,       // 【1波ごとの敵のコインの伸び(倍)】
  supplyEvery: 5,       // 【他の王国に補給を送る波の間隔】
  supplyStep: 5,        // 【補給1段階あたりの討伐コイン増加％】
  supplyMax: 3,         // 【1王国が送る補給の最大段階】
  rewardSec: 180,       // 【広告補給が続くプレイ秒数】
  rewardBonus: 0.5,    // 【広告補給の討伐コイン増加率】
  callBonus: 1.5,       // 【呼んだ波のコイン倍率】
  retreatLoss: 0.10,    // 【落城で失う共有コインの割合】
  retreatCap: 100,      // 【一度の落城で失うコインの上限】
  retreatReserve: 40,   // 【落城時も弓兵を雇えるよう守るコイン】
  repairAt: 0.35,       // 【応急修理を使える体力の割合】
  repairGain: 0.45,     // 【応急修理が戻す体力の割合】
  repairBase: 12,       // 【応急修理に使う基本コイン】
  repairStep: 4,        // 【王国ごとの修理費の上乗せ】
  retreat: 3,           // 【城が落ちたときにさがる波の数】
  upDmg: 1.6,           // 【強化1回で上がる威力(倍)】
  upCost: 1.75,         // 【強化1回ごとに上がる値段(倍)】
  hillRange: 1,         // 【丘の上で伸びる射程(マス)】
  sellBack: 0.7,        // 【売ったときに戻る割合】
  offlineRate: 0.5,     // 【留守中の稼ぎ(直近の速さの○倍)】
  offlineMax: 8 * 3600, // 【留守中に貯まる最大の時間(秒)】
  castleCost0: 300,     // 【城の格上げ 最初の値段】
  castleCostGrow: 3.2,  // 【城の格上げ 1回ごとに上がる値段(倍)】
  castleCoin: 0.25,     // 【城の格1つで増えるコイン(割合)】
  castleHeart: 5,       // 【城の格1つで増えるハート】
  castleMax: 6,         // 【城の格の上限】
  thiefEvery: 5,        // 【お宝ドロボウが来る間隔(波)】
  questBase: 80,        // 【お題のごほうび(はじめ)】
  trainStep: 0.12,      // 【訓練1段で上がる威力の割合】(campaign.js の TRAIN_STEP と同じ)
  reviveHeart: 1,       // 【援軍で立て直したときの体力(最大の割合)】
  boostCoins: 0.5,      // 【動画の差し入れで増える最初のコインの割合】
  storyHp: 0.035,       // 【物語の面: 難しさ1段で増える敵の体力の割合】
  storyRank: 3,         // 【物語の面: 難しさ何段で敵の数が1波ぶん増えるか】
};

// 置けるもの
const UNITS = {
  wall:   { name: '壁',   cost: 8,   range: 0,   dmg: 0,  cd: 0,   unlock: 0 },
  archer: { name: '弓兵', cost: 40,  range: 2.6, dmg: 6,  cd: 0.7, unlock: 0, air: true },
  sword:  { name: '剣士', cost: 60,  range: 1.3, dmg: 13, cd: 1.0, unlock: 3, cleave: true, pierce: true },
  // 保存データの兵種IDを引き継ぐ。
  cannon: { name: 'どんぐり投げ', shortName: 'どんぐり', cost: 160, range: 3.3, dmg: 26, cd: 2.4, unlock: 8, splash: 1.1 },
  frost:  { name: '氷の塔', cost: 130, range: 1.9, dmg: 3, cd: 0.6, unlock: 15, air: true, slow: 0.5, pulse: true },
  hare:    { name: 'うさぎ槍', cost: 85, range: 2.3, dmg: 14, cd: 0.9, unlock: 5, map: 1, pierce: true },
  cat:     { name: '双弓ねこ', cost: 145, range: 2.9, dmg: 11, cd: 0.82, unlock: 8, map: 2, air: true, targets: 2 },
  fox:     { name: '雷きつね', cost: 205, range: 2.5, dmg: 25, cd: 1.2, unlock: 7, map: 3, air: true, chain: 3, jump: 1.45 },
  spikes:  { name: '針つきの壁', cost: 26, range: 1.05, dmg: 6, cd: 0.7, cleave: true },
  longbow: { name: '長弓ふくろう', cost: 95, range: 4.1, dmg: 14, cd: 1.23, air: true },
  warden:  { name: '樹の番人', cost: 185, range: 2.4, dmg: 9, cd: 1.3, slow: 0.7, pulse: true },
  lantern: { name: '灯火守', cost: 255, range: 3.35, dmg: 34, cd: 1.8, unlock: 10, map: 4, air: true, splash: 1.18 },
};
const UNIT_ORDER = Object.keys(UNITS);
// 氷の塔: 強化するほど強く遅くする(この倍率まで遅くなる)
const frostSlow = (lv) => Math.max(0.28, UNITS.frost.slow - 0.05 * (lv - 1));

// 敵
const ENEMIES = {
  slime:  { name: 'スライム', hp: 20,  speed: 1.0,  armor: 0, coin: 2,  heart: 1 },
  goblin: { name: 'はやがけ', hp: 13,  speed: 1.8,  armor: 0, coin: 2,  heart: 1 },
  knight: { name: '盾の兵',   hp: 42,  speed: 0.7,  armor: 5, coin: 4,  heart: 2 },
  bat:    { name: 'コウモリ', hp: 12,  speed: 1.25, armor: 0, coin: 3,  heart: 1, fly: true },
  ogre:   { name: '大鬼',     hp: 420, speed: 0.5,  armor: 3, coin: 60, heart: 6, boss: true },
  beetle: { name: '苔かぶと', hp: 57, speed: 0.66, armor: 10, coin: 7, heart: 2 },
  wisp:   { name: '火のこ', hp: 18, speed: 1.55, armor: 0, coin: 5, heart: 1, fly: true },
  drake:  { name: '竜の子', hp: 29, speed: 1.6, armor: 2, coin: 6, heart: 2 },
  ember:  { name: '火山竜', hp: 380, speed: 0.57, armor: 6, coin: 84, heart: 7, boss: true },
  thief:  { name: 'お宝ドロボウ', hp: 34, speed: 2.1, armor: 0, coin: 45, heart: 0, gold: true },
};

// 地形: . 草 / ^ 丘(射程+1) / ~ 水 / T 木 / R 岩 / = 道(草と同じ。最初の道の目じるし) / G 敵の洞窟 / C 城
const MAPS = [
  { name: '丘の城', theme: 'spring', note: '北の洞窟から伸びる道を壁で曲げて、砦を守ろう。', rows: [
    'RRRRGRRRR',
    'T.......T',
    '..^...^..',
    'R.RR.RR.R',
    '.........',
    '^.......^',
    '~.~~.~~.~',
    '.........',
    'T..^.^..T',
    'R.RR.RR.R',
    '.........',
    'T.......T',
    '...CCC...',
  ] },
  { name: '湖の城', theme: 'lake', note: '水路をはさんだ二つの入口。橋の近くで迎え撃とう。', need: { map: 0, wave: 12 }, rows: [
    'GRRRRRRRG',
    '.........',
    '.T.~~~.T.',
    '...~~~...',
    'RR.RRR.RR',
    '.........',
    '^..~.~..^',
    '^.~~.~~.^',
    '.........',
    'R.RR.RR.R',
    '.........',
    'T.......T',
    '...CCC...',
  ] },
  { name: '雪の城', theme: 'snow', note: '北の三つの入口から敵が来る。空を飛ぶ敵にも備えよう。', need: { map: 1, wave: 12 }, rows: [
    'GRRRGRRRG',
    '.........',
    '.^.T.T.^.',
    'R.R.R.R.R',
    '.........',
    '..^...^..',
    '~~.~~~.~~',
    '.........',
    'T.^...^.T',
    'R.RR.RR.R',
    '.........',
    'T.......T',
    '...CCC...',
  ] },
  { name: '森の砦', theme: 'grove', note: '木立と岩棚がつくる曲がり道には、鎧の厚い苔かぶとが現れる。', guest: 'beetle', need: { map: 2, wave: 10 }, rows: [
    'RGRRRRRGR',
    '...T.T...',
    '.^.....^.',
    'TT.R.R.TT',
    '...R.R...',
    '.T.^.^.T.',
    '...~~~...',
    'R.......R',
    'RRT...TRR',
    '....^....',
    '.TR...RT.',
    '.........',
    '...CCC...',
  ] },
  { name: '火口の砦', theme: 'ember', note: '溶岩の両岸を火のこが飛び越える。対空部隊で橋と空を守ろう。', guest: 'wisp', leader: 'ember', need: { map: 3, wave: 12 }, rows: [
    'GRRRGRRRG',
    '..^...^..',
    '.~~~.~~~.',
    '.........',
    'RR.^.^.RR',
    'R~.....~R',
    '.~~~.~~~.',
    '...^.^...',
    '..R...R..',
    '^...R...^',
    '.........',
    '.........',
    '...CCC...',
  ] },
  { name: '星見の城', theme: 'dusk', note: '曲がりくねった進路に、足の速い竜の子が駆け込む。', guest: 'drake', leader: 'ember', need: { map: 4, wave: 14 }, rows: [
    'RGRRGRRGR',
    '.........',
    '..R...R..',
    '.^..T..^.',
    '.R.~~~.R.',
    '...^.^...',
    'TR.....RT',
    '.~.R.R.~.',
    '.........',
    'R^RR.RR^R',
    '.........',
    '.........',
    '...CCC...',
  ] },
];

function waveInfo(n, mapIdx = 0, chapter = null) {
  // 最初の面では弓兵1人が一体ずつ狙う時間を取る。
  if (chapter?.id === '1-1' && n <= chapter.goal) {
    return { list: Array(n + 1).fill('slime'), boss: false, leader: null, hpMul: 0.6, bossScale: 1, coinMul: 1, spawnGap: 1.8 };
  }
  if (chapter?.id === '1-3' && n <= chapter.goal) {
    const list = [
      ['slime', 'slime', 'goblin', 'slime'],
      ['knight', 'slime', 'slime', 'goblin', 'knight', 'slime'],
      ['knight', 'slime', 'goblin', 'slime', 'knight', 'goblin', 'thief'],
    ][n - 1];
    return { list, boss: false, leader: null, hpMul: 0.9 + (n - 1) * 0.1, bossScale: 1, coinMul: 1, spawnGap: 1.15 };
  }
  const list = [];
  const map = MAPS[mapIdx], boss = chapter ? chapter.boss && n === chapter.goal : n % 10 === 0;
  const leader = boss ? (map.leader || 'ogre') : null;
  const rank = n + (chapter ? Math.floor(chapter.difficulty / P.storyRank) : 0);
  const count = Math.floor(P.waveCount0 + rank * P.waveCountGrow) - (boss ? 4 : 0);
  for (let i = 0; i < count; i++) {
    let t = 'slime';
    const r = (i * 7 + n * 3) % 10; // 決まった並び(運なし)
    if (rank >= 3 && r < 3) t = 'goblin';
    if (rank >= 5 && r >= 8) t = 'knight';
    if (rank >= 7 && (r === 5 || (mapIdx === 2 && r === 4))) t = 'bat';
    if (map.guest && rank >= 3 && (r === 6 || i === count - 1)) t = map.guest;
    list.push(t);
  }
  if (boss) list.push(leader);
  else if (rank >= 3 && n % P.thiefEvery === 3 % P.thiefEvery) list.push('thief');
  return { list, boss, leader, hpMul: Math.pow(P.hpGrow, n - 1) * (chapter ? 1 + chapter.difficulty * P.storyHp : 1), bossScale: chapter ? 0.24 + chapter.difficulty * 0.015 : 1, coinMul: Math.pow(P.coinGrow, n - 1) };
}

function generatedRows(mapIdx, seed) {
  let state = (seed ^ Math.imul(mapIdx + 1, 0x9e3779b9)) >>> 0 || 1;
  function rng() {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    return (state >>> 0) / 4294967296;
  }
  const width = 9, height = 13, count = Math.min(3, 1 + Math.floor((mapIdx + 1) / 2));
  const ground = Array.from({ length: height }, (_, y) => Array.from({ length: width }, () => {
    const r = rng();
    if (y === 0) return 'R';
    if (r < 0.08) return 'R';
    if (r < 0.15) return '~';
    if (r < 0.23) return 'T';
    if (r < 0.34) return '^';
    return '.';
  }));
  const spawns = Array.from({ length: width - 2 }, (_, i) => i + 1);
  for (let i = spawns.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [spawns[i], spawns[j]] = [spawns[j], spawns[i]];
  }
  for (const spawn of spawns.slice(0, count)) {
    ground[0][spawn] = 'G';
    let x = spawn;
    for (let y = 1; y < height - 1; y++) {
      const dx = y % 2 === 0 ? Math.floor(rng() * 3) - 1 : 0;
      const next = y === height - 2 ? Math.min(5, Math.max(3, x)) : Math.min(7, Math.max(1, x + dx));
      for (let col = Math.min(x, next); col <= Math.max(x, next); col++) ground[y][col] = '.';
      x = next;
    }
  }
  for (const x of [3, 4, 5]) ground[height - 1][x] = 'C';
  return ground.map(row => row.join(''));
}

function newCastle(mapIdx, options = {}) {
  const { seed = null, chapter = null } = options;
  const rows = seed == null ? MAPS[mapIdx].rows : generatedRows(mapIdx, seed);
  const H = rows.length, W = rows[0].length;
  const ground = [], spawns = [], castle = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = rows[y][x];
    ground.push(c);
    if (c === 'G') spawns.push([x, y]);
    if (c === 'C') castle.push([x, y]);
  }
  const st = { mapIdx, seed, chapter, W, H, ground, spawns, castle, units: [], enemies: [], projs: [], uid: 1, eid: 1,
    wave: 1, best: 0, phase: chapter ? 'prep' : 'rest', timer: P.restTime, queue: [], spawnT: 0, waveMul: 1, called: false,
    hearts: P.hearts, open: new Set(), dist: null, earned: 0, time: 0,
    clv: 1, q: 0, kills: 0, thiefs: 0, bossKills: 0, repairWave: 0, recoverable: 0, falls: 0, damageTaken: 0 };
  recompute(st);
  return st;
}
const idx = (st, x, y) => y * st.W + x;
function inB(st, x, y) { return x >= 0 && y >= 0 && x < st.W && y < st.H; }
function unitAt(st, x, y) { return st.units.find((u) => u.x === x && u.y === y) || null; }
function buildable(st, x, y) { const c = st.ground[idx(st, x, y)]; return c === '.' || c === '^' || c === '='; }
function isHill(st, x, y) { return st.ground[idx(st, x, y)] === '^'; }

// 城からの歩く距離(幅優先)
function flow(st, blockExtra) {
  const d = new Array(st.W * st.H).fill(Infinity), q = [];
  for (const [x, y] of st.castle) { d[idx(st, x, y)] = 0; q.push([x, y]); }
  const blocked = new Set(st.units.map((u) => idx(st, u.x, u.y)));
  if (blockExtra) blocked.add(idx(st, blockExtra[0], blockExtra[1]));
  let h = 0;
  while (h < q.length) {
    const [x, y] = q[h++];
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const nx = x + dx, ny = y + dy;
      if (!inB(st, nx, ny)) continue;
      const i = idx(st, nx, ny), c = st.ground[i];
      if (d[i] !== Infinity || 'RT~'.includes(c) || blocked.has(i)) continue;
      d[i] = d[idx(st, x, y)] + 1; q.push([nx, ny]);
    }
  }
  return d;
}
function recompute(st) { st.dist = flow(st); }

// 次の一歩(同じ距離なら今の向きを続ける)
function nextTile(st, d, x, y, pdx, pdy) {
  const cur = d[idx(st, x, y)];
  let best = null;
  const dirs = [[pdx, pdy], [0, 1], [-1, 0], [1, 0], [0, -1]];
  for (const [dx, dy] of dirs) {
    if (!dx && !dy) continue;
    const nx = x + dx, ny = y + dy;
    if (!inB(st, nx, ny)) continue;
    const v = d[idx(st, nx, ny)];
    if (v < cur && (!best || v < best.v)) best = { x: nx, y: ny, v, dx, dy };
  }
  return best;
}
function pathFrom(st, d, sx, sy) {
  const path = [[sx, sy]]; let x = sx, y = sy, pdx = 0, pdy = 1;
  for (let g = 0; g < 200; g++) {
    if (d[idx(st, x, y)] === 0) break;
    const n = nextTile(st, d, x, y, pdx, pdy); if (!n) break;
    x = n.x; y = n.y; pdx = n.dx; pdy = n.dy; path.push([x, y]);
  }
  return path;
}
function paths(st, d = st.dist) { return st.spawns.map(([x, y]) => pathFrom(st, d, x, y)); }

function unlocked(type, best) { return best >= UNITS[type].unlock; }
function costOf(type) { return UNITS[type].cost; }
function upCost(u) { return Math.round(UNITS[u.type].cost * Math.pow(P.upCost, u.lv)); }
function unitDmg(u) { return UNITS[u.type].dmg * Math.pow(P.upDmg, u.lv - 1) * (1 + P.trainStep * (u.tr || 0)); }
function unitRange(st, u) { const r = UNITS[u.type].range; return r && !UNITS[u.type].cleave && isHill(st, u.x, u.y) ? r + P.hillRange : r; }
function rangeAt(st, type, x, y) { const r = UNITS[type].range; return r && !UNITS[type].cleave && isHill(st, x, y) ? r + P.hillRange : r; }

// 城の格: 上げるとコインが増え、ハートが増え、城が大きくなる
function maxHearts(st) { return P.hearts + P.castleHeart * ((st.clv || 1) - 1); }
function supplyFrom(best) { return Math.min(P.supplyMax, Math.floor(Math.max(0, best) / P.supplyEvery)) * P.supplyStep; }
function supplyTo(mapIdx, castles) {
  let percent = 0;
  for (let i = 0; i < mapIdx; i++) percent += supplyFrom(castles[i]?.best || 0);
  return percent;
}
function coinMulOf(st, wallet) {
  const castle = 1 + P.castleCoin * ((st.clv || 1) - 1);
  const supply = 1 + supplyTo(st.mapIdx, wallet?.castles || []) / 100;
  const reward = wallet?.rewardActive ? 1 + P.rewardBonus : 1;
  return castle * supply * reward;
}
function castleUpCost(st) { return (st.clv || 1) >= P.castleMax ? null : Math.round(P.castleCost0 * Math.pow(P.castleCostGrow, (st.clv || 1) - 1) * (1 + st.mapIdx)); }
function upCastle(st, wallet) {
  const c = castleUpCost(st); if (c == null || wallet.coins < c) return false;
  wallet.coins -= c; st.clv = (st.clv || 1) + 1; st.hearts = Math.min(maxHearts(st), st.hearts + P.castleHeart); return true;
}
function repairInfo(st) {
  const max = maxHearts(st);
  const sameWave = st.repairWave === st.wave;
  const cost = P.repairBase + st.mapIdx * P.repairStep;
  return { cost, gain: Math.min(max - st.hearts, Math.ceil(max * P.repairGain)), low: st.hearts <= max * P.repairAt, used: sameWave };
}
function repairCastle(st, wallet) {
  const { cost, gain, low, used } = repairInfo(st);
  if (!low || used || wallet.coins < cost || st.hearts <= 0) return 0;
  wallet.coins -= cost; st.hearts += gain; st.repairWave = st.wave;
  return gain;
}
// 援軍: 城の体力を戻して、その波の続きから(1面に1回)
function revive(st) {
  if (st.phase !== 'fallen' || st.revived) return false;
  st.revived = true; st.hearts = Math.ceil(maxHearts(st) * P.reviveHeart); st.phase = 'wave';
  const [cx, cy] = castleCenter(st);
  st.enemies = st.enemies.filter((e) => Math.hypot(e.x - cx, e.y - cy) > 2.5);
  return true;
}
function recoverLoss(st, wallet) {
  const loss = st.recoverable || 0;
  st.recoverable = 0;
  wallet.coins += loss;
  return loss;
}
function pathLen(st) { return Math.max(...paths(st).map((p) => p.length - 1)); }

// お題(順番に1つずつ。目の前の目標)
const Q_KINDS = ['path', 'kill', 'wave', 'thief', 'units', 'call'];
function questInfo(st) {
  const i = st.q || 0, k = Q_KINDS[i % Q_KINDS.length], r = Math.floor(i / Q_KINDS.length);
  const reward = Math.round(P.questBase * Math.pow(1.45, i) * (1 + st.mapIdx));
  if (k === 'path') { const need = 14 + r * 5 + st.mapIdx * 2; return { k, text: `敵の道を ${need}マスに のばす`, have: pathLen(st), need, reward }; }
  if (k === 'kill') { const need = 40 * (r + 1); return { k, text: `敵を ${need}体 たおす`, have: st.kills - (st.qBase || 0), need, reward }; }
  if (k === 'wave') { const need = 6 + r * 8; return { k, text: `波 ${need} を守りきる`, have: st.best, need, reward }; }
  if (k === 'thief') { const need = r + 1; return { k, text: `お宝ドロボウを ${need}回 つかまえる`, have: st.thiefs - (st.qBase || 0), need, reward }; }
  if (k === 'units') { const need = 4 + r * 3; return { k, text: `壁いがいの兵を ${need}体 ならべる`, have: st.units.filter((u) => u.type !== 'wall').length, need, reward }; }
  const need = 3 * (r + 1); return { k, text: `「呼ぶ」で波を ${need}回 早める`, have: (st.calls || 0) - (st.qBase || 0), need, reward };
}
function questBaseFor(st) { const k = Q_KINDS[(st.q || 0) % Q_KINDS.length]; return k === 'kill' ? st.kills : k === 'thief' ? st.thiefs : k === 'call' ? (st.calls || 0) : 0; }
function checkQuest(st, wallet, ev) {
  const q = questInfo(st); if (q.have < q.need) return;
  wallet.coins += q.reward; st.earned += q.reward;
  ev.push({ k: 'quest', text: q.text, reward: q.reward });
  st.q = (st.q || 0) + 1; st.qBase = questBaseFor(st);
}

// 置けるか。置いたあとの道も返す
function check(st, type, x, y) {
  if (!inB(st, x, y)) return { ok: false, why: 'out' };
  if (!buildable(st, x, y)) return { ok: false, why: 'ground' };
  if (unitAt(st, x, y)) return { ok: false, why: 'used' };
  for (const e of st.enemies) if (!e.fly && ((e.tx === x && e.ty === y) || (Math.floor(e.x) === x && Math.floor(e.y) === y))) return { ok: false, why: 'enemy' };
  const d = flow(st, [x, y]);
  for (const [sx, sy] of st.spawns) if (d[idx(st, sx, sy)] === Infinity) return { ok: false, why: 'block', d };
  for (const e of st.enemies) if (!e.fly && d[idx(st, e.tx, e.ty)] === Infinity) return { ok: false, why: 'block', d };
  const before = paths(st).reduce((a, p) => a + p.length, 0), np = paths(st, d);
  const after = np.reduce((a, p) => a + p.length, 0);
  return { ok: true, d, paths: np, longer: after - before };
}
function place(st, type, x, y, wallet) {
  const c = check(st, type, x, y);
  if (!c.ok || wallet.coins < costOf(type)) return null;
  wallet.coins -= costOf(type);
  const u = { id: st.uid++, type, x, y, lv: 1, cd: 0.3, spent: costOf(type), anim: 0, tr: st.train?.[type] || 0 };
  st.units.push(u); st.dist = c.d;
  return u;
}
function upgrade(st, u, wallet) {
  if (u.type === 'wall') return false;
  const c = upCost(u); if (wallet.coins < c) return false;
  wallet.coins -= c; u.lv++; u.spent += c; u.anim = 0; return true;
}
function sell(st, u, wallet) {
  const back = Math.floor(u.spent * P.sellBack);
  st.units = st.units.filter((v) => v !== u); wallet.coins += back; recompute(st);
  return back;
}

function startWave(st, called) {
  const info = waveInfo(st.wave, st.mapIdx, st.chapter);
  for (let i = 0; i < info.list.length; i++) st.queue.push({ t: info.list[i], hpMul: info.hpMul * (ENEMIES[info.list[i]].boss ? info.bossScale : 1), coin: info.coinMul * (called ? P.callBonus : 1), sp: i % st.spawns.length, wave: st.wave });
  st.phase = 'wave'; st.spawnT = 0; st.spawnGap = info.spawnGap ?? P.spawnGap; st.open.add(st.wave);
  return info;
}
function missingDeployment(st) {
  return st.phase === 'prep' ? (st.chapter?.required || []).filter(type => !st.units.some(u => u.type === type)) : [];
}
function canCall(st) {
  if (st.phase === 'prep') return !missingDeployment(st).length;
  return st.phase === 'rest' || (!st.chapter && st.phase === 'wave' && st.queue.length === 0);
}
function callNext(st, ev) {
  if (!canCall(st)) return false;
  if (st.phase === 'wave') { st.wave++; }
  const prep = st.phase === 'prep';
  if (!prep) st.calls = (st.calls || 0) + 1;
  const info = startWave(st, !prep);
  ev.push({ k: 'wave', wave: st.wave, boss: info.boss, leader: info.leader, called: !prep });
  return true;
}

function spawnEnemy(st, q) {
  const D = ENEMIES[q.t], [sx, sy] = st.spawns[q.sp];
  const hp = Math.round(D.hp * q.hpMul);
  const e = { id: st.eid++, t: q.t, x: sx + 0.5, y: sy + 0.5, tx: sx, ty: sy, pdx: 0, pdy: 1, hp, max: hp,
    gold: !!D.gold, chill: 0, speed: D.speed, armor: Math.round(D.armor * Math.sqrt(q.hpMul)), coin: Math.max(1, Math.round(D.coin * q.coin)), fly: !!D.fly, heart: D.heart, boss: !!D.boss, wave: q.wave, hurt: 0, age: 0 };
  st.enemies.push(e);
  return e;
}
const castleCenter = (st) => { let x = 0, y = 0; for (const c of st.castle) { x += c[0] + 0.5; y += c[1] + 0.5; } return [x / st.castle.length, y / st.castle.length]; };

function hurt(st, e, dmg, ev, wallet, src) {
  if (e.hp <= 0) return;
  e.hp -= dmg; e.hurt = 0.15;
  ev.push({ k: 'hit', x: e.x, y: e.y, dmg: Math.round(dmg), src, eid: e.id, fly: e.fly });
  if (e.hp <= 0) {
    const coin = Math.round(e.coin * coinMulOf(st, wallet));
    wallet.coins += coin; st.earned += coin; st.kills++;
    if (e.gold) st.thiefs++;
    if (e.boss) st.bossKills++;
    ev.push({ k: 'kill', x: e.x, y: e.y, coin, t: e.t, boss: e.boss, gold: e.gold, fly: e.fly });
  }
}

// 1歩すすめる。ev に起きたことを積む
function tick(st, dt, wallet, ev) {
  if (st.phase === 'prep' || st.phase === 'result' || st.phase === 'fallen') return;
  st.time += dt;
  // 波の進行
  if (st.phase === 'rest') {
    st.timer -= dt;
    if (st.timer <= 0) { const info = startWave(st, false); ev.push({ k: 'wave', wave: st.wave, boss: info.boss, leader: info.leader }); }
  } else if (st.phase === 'wave') {
    if (st.queue.length) {
      st.spawnT -= dt;
      if (st.spawnT <= 0) { const e = spawnEnemy(st, st.queue.shift()); st.spawnT = st.spawnGap ?? P.spawnGap; ev.push({ k: 'spawn', type: e.t }); }
    } else if (!st.enemies.length) {
      st.wave++; st.phase = 'rest'; st.timer = P.restTime;
    }
  }
  // 敵が歩く
  const [cx, cy] = castleCenter(st);
  for (const e of st.enemies) {
    e.age += dt; if (e.hurt > 0) e.hurt -= dt;
    if (e.chill > 0) e.chill -= dt;
    const slow = e.chill > 0 ? e.slowBy : 1;
    let mv = e.speed * slow * dt;
    if (e.fly) {
      const dx = cx - e.x, dy = cy - e.y, L = Math.hypot(dx, dy);
      if (L < 0.6) { e.leak = true; continue; }
      e.pdx = Math.sign(dx); e.x += dx / L * mv; e.y += dy / L * mv; continue;
    }
    for (let g = 0; g < 4 && mv > 0; g++) {
      const gx = e.tx + 0.5, gy = e.ty + 0.5, dx = gx - e.x, dy = gy - e.y, L = Math.hypot(dx, dy);
      if (L > mv) { e.x += dx / L * mv; e.y += dy / L * mv; mv = 0; break; }
      e.x = gx; e.y = gy; mv -= L;
      if (st.dist[idx(st, e.tx, e.ty)] === 0) { e.leak = true; break; }
      const n = nextTile(st, st.dist, e.tx, e.ty, e.pdx, e.pdy);
      if (!n) break;
      e.pdx = n.dx; e.pdy = n.dy; e.tx = n.x; e.ty = n.y;
    }
  }
  for (const e of st.enemies) if (e.leak && e.hp > 0) {
    e.hp = 0;
    if (e.gold) { ev.push({ k: 'escape', x: e.x, y: e.y }); continue; }
    st.hearts -= e.heart; st.damageTaken += e.heart; ev.push({ k: 'leak', x: e.x, y: e.y, heart: e.heart, boss: e.boss });
  }
  // 物語の面: 城が落ちたら止まる(援軍で立て直すか、やり直すか)
  if (st.hearts <= 0 && st.chapter) {
    st.hearts = 0; st.phase = 'fallen'; st.falls++;
    ev.push({ k: 'fallen', wave: st.wave, revived: !!st.revived });
    return;
  }
  // 城が落ちた → さがって立て直す
  if (st.hearts <= 0) {
    st.enemies = []; st.queue = []; st.projs = []; st.open.clear();
    const available = Math.max(0, Math.floor(wallet.coins - P.retreatReserve));
    const loss = Math.min(available, P.retreatCap, Math.max(1, Math.floor(wallet.coins * P.retreatLoss)));
    wallet.coins -= loss;
    st.falls++; st.recoverable = loss; st.repairWave = 0;
    st.wave = Math.max(1, st.wave - P.retreat); st.hearts = maxHearts(st); st.phase = 'rest'; st.timer = P.restTime + 2;
    ev.push({ k: 'retreat', wave: st.wave, loss });
    return;
  }
  // 兵が戦う
  const prog = (e) => e.fly ? Math.hypot(cx - e.x, cy - e.y) - 0.5 : st.dist[idx(st, e.tx, e.ty)] + Math.hypot(e.tx + 0.5 - e.x, e.ty + 0.5 - e.y);
  for (const u of st.units) {
    u.anim += dt;
    const D = UNITS[u.type]; if (!D.dmg) continue;
    u.cd -= dt; if (u.cd > 0) continue;
    const ux = u.x + 0.5, uy = u.y + 0.5, R = unitRange(st, u);
    const near = st.enemies.filter((e) => e.hp > 0 && (D.air || !e.fly) && Math.hypot(e.x - ux, e.y - uy) <= R + 0.15);
    if (!near.length) continue;
    u.cd = D.cd; u.anim = 0;
    const dmg = unitDmg(u);
    u.face = Math.sign(near[0].x - ux) || 1;
    if (D.pulse) {
      const sl = u.type === 'frost' ? frostSlow(u.lv) : Math.max(0.34, D.slow - 0.05 * (u.lv - 1));
      ev.push({ k: 'frost', type: u.type, x: ux, y: uy, r: R, uid: u.id });
      for (const e of near) { e.slowBy = e.chill > 0 ? Math.min(e.slowBy || 1, sl) : sl; e.chill = 1.2; hurt(st, e, dmg, ev, wallet, 'frost'); }
    } else if (D.cleave) {
      ev.push({ k: 'slash', x: ux, y: uy, uid: u.id });
      for (const e of near) hurt(st, e, dmg, ev, wallet, 'sword');
    } else {
      near.sort((a, b) => prog(a) - prog(b));
      const t = near[0];
      u.face = Math.sign(t.x - ux) || 1;
      if (D.chain) {
        const chain = [t];
        while (chain.length < D.chain) {
          const prev = chain[chain.length - 1];
          const next = st.enemies.filter((e) => e.hp > 0 && !chain.includes(e))
            .map((e) => ({ e, distance: Math.hypot(prev.x - e.x, prev.y - e.y) }))
            .filter((v) => v.distance <= D.jump).sort((a, b) => a.distance - b.distance)[0];
          if (!next) break;
          chain.push(next.e);
        }
        ev.push({ k: 'bolt', points: [{ x: ux, y: uy }, ...chain.map(({ x, y, fly }) => ({ x, y, fly }))] });
        chain.forEach((e, i) => hurt(st, e, dmg * Math.pow(0.8, i), ev, wallet, 'bolt'));
      } else for (const target of near.slice(0, D.targets || 1)) {
        st.projs.push({
          k: D.splash ? 'ball' : 'arrow', type: u.type, x0: ux, y0: uy, eid: target.id,
          tx: target.x, ty: target.y, t: 0, dur: D.splash ? 0.6 : u.type === 'hare' ? 0.17 : 0.22,
          dmg, fly: target.fly,
        });
      }
      ev.push({ k: 'shoot', type: u.type, uid: u.id });
    }
  }
  // 矢と砲弾
  for (const p of st.projs) {
    const e = st.enemies.find((v) => v.id === p.eid);
    if (e && e.hp > 0 && (p.k === 'arrow' || p.type === 'lantern')) { p.tx = e.x; p.ty = e.y; }
    p.t += dt;
    if (p.t >= p.dur) {
      p.done = true;
      const D = UNITS[p.type || (p.k === 'ball' ? 'cannon' : 'archer')];
      if (p.k === 'arrow') {
        if (e && e.hp > 0) hurt(st, e, Math.max(1, p.dmg - (D.pierce ? 0 : e.armor)), ev, wallet, 'arrow');
      } else {
        ev.push({ k: 'splash', x: p.tx, y: p.ty, r: D.splash, type: p.type });
        for (const v of st.enemies) {
          if (v.hp > 0 && (D.air || !v.fly) && Math.hypot(v.x - p.tx, v.y - p.ty) <= D.splash)
            hurt(st, v, Math.max(1, p.dmg - v.armor * 0.5), ev, wallet, 'ball');
        }
      }
    }
  }
  st.projs = st.projs.filter((p) => !p.done);
  st.enemies = st.enemies.filter((e) => e.hp > 0);
  // 守りきった波(その波の敵がもういない)
  for (const w of [...st.open]) {
    if (st.enemies.some((e) => e.wave === w) || st.queue.some((q) => q.wave === w)) continue;
    st.open.delete(w);
    if (w > st.best) st.best = w;
    st.hearts = Math.min(maxHearts(st), st.hearts + P.heartRegen);
    ev.push({ k: 'clear', wave: w, boss: w % 10 === 0 });
  }
  if (!st.chapter) checkQuest(st, wallet, ev);
}

// 保存用(敵は保存しない。波は頭からやり直す)
function pack(st) { return { layout: LAYOUT, mapIdx: st.mapIdx, seed: st.seed, chapter: st.chapter, train: st.train || {}, revived: !!st.revived, phase: st.phase === 'prep' ? 'prep' : 'rest', wave: st.wave, best: st.best, hearts: st.hearts, clv: st.clv, q: st.q, qBase: st.qBase || 0, kills: st.kills, thiefs: st.thiefs, bossKills: st.bossKills, falls: st.falls, damageTaken: st.damageTaken, repairWave: st.repairWave, recoverable: st.recoverable, calls: st.calls || 0, units: st.units.map((u) => [u.type, u.x, u.y, u.lv, u.spent]) }; }
function setTrain(st, train) { st.train = { ...(train || {}) }; for (const u of st.units) u.tr = st.train[u.type] || 0; }
function unpack(o) {
  const st = newCastle(o.mapIdx, { seed: o.seed, chapter: o.chapter });
  if (o.phase === 'rest') st.phase = 'rest';
  st.revived = !!o.revived;
  st.wave = o.wave || 1; st.best = o.best || 0;
  st.clv = o.clv || 1; st.q = o.q || 0; st.qBase = o.qBase || 0; st.kills = o.kills || 0; st.thiefs = o.thiefs || 0; st.bossKills = o.bossKills || 0; st.calls = o.calls || 0;
  st.hearts = Number.isFinite(o.hearts) ? Math.max(1, Math.min(o.hearts, maxHearts(st))) : maxHearts(st);
  st.falls = Math.max(0, Math.floor(o.falls || 0));
  st.damageTaken = Math.max(0, o.damageTaken ?? (maxHearts(st) - st.hearts));
  st.repairWave = Math.max(0, Math.floor(o.repairWave || 0));
  st.recoverable = Math.min(P.retreatCap, Math.max(0, Math.floor(o.recoverable || 0)));
  const units = (o.units || []).map(([type, x, y, lv, spent]) => ({ id: st.uid++, type, x, y, lv, spent, cd: 0.5, anim: 1 }));
  if (o.layout === LAYOUT) {
    st.units = units;
    recompute(st);
  } else migrateUnits(st, units);
  setTrain(st, o.train);

  return st;
}

// 地形や砦の位置が変わったとき、元の位置で使える部隊は先に確保する。
function migrateUnits(st, units) {
  const displaced = [];
  st.migrated = true;
  st.migrationRefund = 0;
  for (const u of units) {
    const result = check(st, u.type, u.x, u.y);
    if (!result.ok) { displaced.push(u); continue; }
    st.units.push(u); st.dist = result.d;
  }
  const spots = [];
  for (let y = 0; y < st.H; y++) for (let x = 0; x < st.W; x++) {
    if (buildable(st, x, y) && !unitAt(st, x, y)) spots.push({ x, y });
  }
  for (const u of displaced.sort((a, b) => b.spent - a.spent)) {
    const score = (p) => Math.abs(p.x - u.x) + Math.abs(p.y - u.y) + (isHill(st, p.x, p.y) ? 0 : 0.1);
    spots.sort((a, b) => score(a) - score(b));
    const dest = spots.findIndex((p) => check(st, u.type, p.x, p.y).ok);
    if (dest < 0) { st.migrationRefund += u.spent; continue; }
    const cell = spots.splice(dest, 1)[0], result = check(st, u.type, cell.x, cell.y);
    st.units.push({ ...u, ...cell }); st.dist = result.d;
  }
}

const API = { P, UNITS, UNIT_ORDER, ENEMIES, MAPS, waveInfo, newCastle, generatedRows, flow, paths, pathFrom, check, place, upgrade, sell, upCost, unitDmg, unitRange, rangeAt,
  costOf, unlocked, tick, missingDeployment, canCall, callNext, unitAt, buildable, isHill, castleCenter, pack, unpack,
  maxHearts, revive, setTrain, coinMulOf, supplyFrom, supplyTo, castleUpCost, upCastle, repairInfo, repairCastle, recoverLoss, pathLen, questInfo, frostSlow };
if (typeof module !== 'undefined') module.exports = API; else root.SM = API;
})(this);
