// タイトルから出入りする、戦闘外の画面。
// 方針: いちばん押すボタンを大きく、画面の下(親指の届く所)に。1画面1つの用事。
const ShiroMenus = (() => {
  const { UNITS, ENEMIES } = SM;
  function scene(id, lazy = false) {
    const path = id === '1-1' ? 'tutorial/window' : 'pixel/' + id;
    return `<img class="stageScene" src="stage-art/${path}.webp" alt="" ${lazy ? 'loading="lazy"' : ''} draggable="false">`;
  }
  function character(id) {
    if (!UNITS[id] && !ENEMIES[id] && !id.startsWith('ruu-') && id !== 'lookout') return '';
    return `<img class="characterArt" src="stage-art/cast/${id}.webp" alt="" draggable="false">`;
  }
  function characterPair(id) {
    return `<div class="characterPair">
      <figure>${character(id)}<figcaption>立ち絵</figcaption></figure>
      <figure><canvas width="80" height="80" aria-hidden="true"></canvas><figcaption>戦闘中</figcaption></figure>
    </div>`;
  }
  function princeMessage(line, icon, expression = 'listen') {
    return `<div class="royalMessage">${character('ruu-' + expression)}<div><b>ルウ</b><p>${line}</p></div></div>`;
  }
  function stars(count, icon) {
    return `<span class="stageStars" role="img" aria-label="星 ${count}/3">${Array.from({ length: 3 }, (_, i) => `<span class="${i < count ? 'earned' : ''}">${icon.star}</span>`).join('')}</span>`;
  }
  function create(api) {
    const { root, progress, settings, save, icon, stat } = api;
    let chapter = 0, focusUnit = 'archer';
    function on(id, event, handler) { root.querySelector('#' + id)?.addEventListener(event, handler); }
    function crownChip() { return `<span class="crownChip">${stat('crown', progress.crowns, '王冠')}</span>`; }
    function frame(title, inner, back = 'home', footer = '') {
      const backLabel = back === 'story' ? '一覧' : back === 'stage' ? '挑戦' : back === 'settings' ? '設定' : 'タイトル';
      root.innerHTML = `<div class="menuFrame"><header class="metaHead"><button class="action quiet menuBack" id="menuHome" aria-label="${backLabel}に戻る">${icon.back}${backLabel}</button><h1>${title}</h1>${crownChip()}</header>
        <div class="metaBody">${inner}</div>${footer ? `<footer class="metaFoot">${footer}</footer>` : ''}</div>`;
      on('menuHome', 'click', () => api.show(back === 'stage' ? 'stage' : back, back === 'stage' ? frame.stageId : undefined));
    }
    function stageNumber(stage) { return SC.STAGES.indexOf(stage); }

    // ---------- ホーム ----------
    function home() {
      const resume = api.story();
      const next = resume ? SC.STAGES.find(s => s.id === resume.id) : SC.nextStage(progress);
      const allClear = SC.STAGES.every(s => progress.clears[s.id]);
      const chest = SC.chestState(progress), chestReady = chest.free > 0 || chest.ads > 0 && api.adReady();
      const crewReady = SC.crownTodo(progress);
      const endlessOpen = SC.endlessOpen(progress);
      const gift = SC.giftAt(next.id), giftOwned = gift && SC.skillOwned(progress, gift);
      const toNext = SC.STAGES.slice(stageNumber(next)).findIndex(s => SC.giftAt(s.id) && !SC.skillOwned(progress, SC.giftAt(s.id)));
      const upcoming = toNext >= 0 ? SC.STAGES[stageNumber(next) + toNext] : null;
      root.innerHTML = `<div class="menuFrame homeFrame">
        <header class="homeTop">${crownChip()}<button class="action quiet square" id="homeSettings" aria-label="設定">${icon.gear}</button></header>
        <header class="titleCard">
          <img class="titleArt" src="stage-art/title-pixel.webp" alt="窓辺でお茶を飲む王子と、砦へ近づくスライム" draggable="false" fetchpriority="high">
          <div class="titleWords">
            <h1>こもれび砦</h1>
            <p>おうち王子を守る 籠城タワーディフェンス</p>
          </div>
        </header>
        <button class="playMain" id="homePlay">
          ${scene(next.id)}
          <span class="playText"><small>${resume ? 'つづきから' : allClear ? 'もう一度' : '次の面'} · ${next.id}</small><b>${next.title}</b>
          ${upcoming && !giftOwned ? `<span class="nextGift">${icon.shield} ${upcoming.id === next.id ? 'クリアで' : `あと${toNext + 1}面で`} ${UNITS[SC.giftAt(upcoming.id)].name}が仲間に</span>` : ''}</span>
          <span class="playGo">${icon.play}</span>
        </button>
        <div class="homeGrid">
          <button class="homeTile" id="homeStages">${icon.flag}<b>ステージ</b><small>${Object.keys(progress.clears).length}/${SC.STAGES.length}</small></button>
          <button class="homeTile ${crewReady ? 'ping' : ''}" id="homeCrew">${icon.shield}<b>仲間</b><small>${crewReady ? '訓練できる！' : '解放と訓練'}</small></button>
          <button class="homeTile ${chestReady ? 'ping' : ''}" id="homeChest">${icon.chest}<b>宝箱</b><small>${chest.free > 0 ? 'ただで1つ' : chestReady ? `動画で${chest.ads}つ` : 'また明日'}</small></button>
          <button class="homeTile" id="homeEndless" ${endlessOpen ? '' : 'aria-disabled="true"'}>${endlessOpen ? icon.map : icon.lock}<b>エンドレス</b><small>${endlessOpen ? '城をいくつも守る' : SC.ENDLESS_OPEN + 'で開く'}</small></button>
        </div>
        <nav class="homeTools" aria-label="その他">
          <button id="homeHelp">${icon.book}<span>遊び方</span></button>
          <button id="homePrologue">${icon.scroll}<span>序章</span></button>
        </nav>
      </div>`;
      on('homePlay', 'click', () => resume ? api.startStory(next.id) : api.show('stage', next.id));
      on('homeStages', 'click', () => { chapter = Number(next.id.split('-')[0]) - 1; api.show('story'); });
      on('homeCrew', 'click', () => api.show('crew'));
      on('homeChest', 'click', () => api.chest(() => home()));
      on('homeEndless', 'click', event => {
        if (endlessOpen) { api.show('endless'); return; }
        api.sfx.no();
        const tile = event.currentTarget; tile.classList.remove('shake'); void tile.offsetWidth; tile.classList.add('shake');
      });
      on('homeSettings', 'click', () => api.show('settings'));
      on('homeHelp', 'click', api.guide);
      on('homePrologue', 'click', api.prologue);
    }

    // ---------- ステージ一覧 ----------
    function storyPage() {
      const chapters = SC.CHAPTERS.filter(item => SC.stageOpen(progress, item.stages[0][0]));
      chapter = Math.min(chapter, chapters.length - 1);
      const current = chapters[chapter];
      const currentStages = SC.STAGES.filter(stage => stage.id.startsWith((chapter + 1) + '-'));
      const starSum = currentStages.reduce((n, s) => n + (progress.clears[s.id]?.stars || 0), 0);
      frame('ステージ', `
        <div class="chapterTabs">${SC.CHAPTERS.map((_, i) => `<button data-chapter="${i}" aria-pressed="${chapter === i}" ${i < chapters.length ? '' : 'disabled'}>${i < chapters.length ? '' : icon.lock}${i + 1}章</button>`).join('')}</div>
        <header class="chapterTitle"><h2>${current.name}</h2>${stat('star', starSum + '/15', '星')}</header>
        <div class="chapterRoad">${currentStages.map(stage => {
          const open = SC.stageOpen(progress, stage.id), clear = progress.clears[stage.id], resume = api.story()?.id === stage.id;
          const gift = SC.giftAt(stage.id);
          if (!open) return `<div class="stageNode locked">${icon.lock}<span><small>${stage.id}</small><b>？？？</b></span>${gift ? `<span class="giftMark" title="クリアで仲間">${icon.shield}</span>` : ''}</div>`;
          return `<button class="stageNode${clear ? '' : ' fresh'}" data-stage="${stage.id}">
            ${scene(stage.id, true)}<span><small>${stage.id}${resume ? ' ・ 守っている途中' : stage.boss ? ' ・ ボス' : ''}</small><b>${stage.title}</b>
            ${gift && !clear ? `<em class="giftLine">${icon.shield} クリアで${UNITS[gift].name}が仲間に</em>` : ''}</span>
            ${clear ? stars(clear.stars, icon) : `<span class="stageStatus">${icon.play}</span>`}</button>`;
        }).join('')}</div>`);
      root.querySelectorAll('[data-chapter]').forEach(b => b.onclick = () => { chapter = Number(b.dataset.chapter); storyPage(); });
      root.querySelectorAll('[data-stage]').forEach(b => b.onclick = () => api.show('stage', b.dataset.stage));
    }

    // ---------- 挑戦前: 出撃メンバーと差し入れ、出撃ボタン ----------
    let boostTaken = null;
    function stagePage(id) {
      const stage = SC.STAGES.find(s => s.id === id);
      if (!stage || !SC.stageOpen(progress, id)) { api.show('story'); return; }
      frame.stageId = id;
      chapter = Number(id.split('-')[0]) - 1;
      const best = progress.clears[id]?.stars || 0;
      const resume = api.story()?.id === id;
      if (boostTaken && boostTaken !== id) boostTaken = null;
      let draft = SC.normalizeFormation(progress, progress.formation, stage.required);
      const owned = SC.orderUnits(SC.FORMATION_ORDER.filter(t => SC.skillOwned(progress, t)));
      const gift = SC.giftAt(id);
      const enemies = [...new Set(Array.from({ length: stage.goal }, (_, i) => SM.waveInfo(i + 1, stage.map, stage).list).flat())]
        .filter(t => t !== 'thief');
      frame(`${id} ${stage.title}`, `<article class="stagePreview">
        ${scene(id)}
        ${princeMessage(stage.line.replace(/^「|」$/g, ''), icon)}
        <div class="stageFacts">
          ${stat('flag', stage.goal + '波', '守る波の数')}
          <span class="foeRow" aria-label="来る敵">${enemies.map(t => `<img src="stage-art/cast/${t}.webp" alt="${ENEMIES[t].name}" title="${ENEMIES[t].name}">`).join('')}</span>
        </div>
        <div class="starLine">${SC.STAR_RULES.map((rule, i) => `<span class="${best > i ? 'got' : ''}">${icon.star}${rule}</span>`).join('')}</div>
        ${gift && !progress.clears[id] ? `<div class="giftLine big">${icon.shield} クリアすると <b>${UNITS[gift].name}</b> が仲間に</div>` : ''}
        <section class="squad">
          <h3>出撃メンバー <small id="squadCount"></small></h3>
          <div class="squadGrid" id="squad"></div>
          <p class="squadHint" id="squadHint">タップで入れかえ(5種類まで)</p>
        </section>
      </article>`, 'story', `
        ${resume ? '' : api.adReady() ? `<button class="action adBtn" id="boost" ${boostTaken === id ? 'disabled' : ''}>${icon.film} ${boostTaken === id ? '差し入れ済み' : '差し入れ'}<small>${icon.coin}${stage.coins}→${Math.round(stage.coins * (1 + SM.P.boostCoins))}</small></button>` : ''}
        <button class="action callBtn big" id="stageBegin">${icon.play} ${resume ? '続きから' : '出撃'}</button>`);
      const grid = root.querySelector('#squad');
      function paint() {
        grid.innerHTML = owned.map(t => {
          const inSquad = draft.includes(t), must = t === 'archer' || stage.required.includes(t), tr = SC.trainLevel(progress, t);
          return `<button class="squadTile" data-unit="${t}" aria-pressed="${inSquad}" ${must ? 'data-must' : ''}>
            <img src="stage-art/placement/${t}.webp" alt=""><span>${UNITS[t].shortName || UNITS[t].name}</span>
            ${tr ? `<i class="trainPip">+${tr}</i>` : ''}${must ? `<i class="mustPip">必須</i>` : ''}</button>`;
        }).join('');
        root.querySelector('#squadCount').textContent = `${draft.length}/${SC.FORMATION_LIMIT}`;
      }
      grid.onclick = event => {
        const b = event.target.closest('[data-unit]'); if (!b) return;
        const t = b.dataset.unit, hint = root.querySelector('#squadHint');
        if (t === 'archer' || stage.required.includes(t)) { hint.textContent = `${UNITS[t].name}はこの面で必要です`; api.sfx.no(); return; }
        if (draft.includes(t)) draft = draft.filter(x => x !== t);
        else if (draft.length >= SC.FORMATION_LIMIT) { hint.textContent = 'いっぱい。先にだれかを外してね'; api.sfx.no(); return; }
        else draft = SC.orderUnits([...draft, t]);
        hint.textContent = 'タップで入れかえ(5種類まで)';
        api.sfx.sel();
        SC.setFormation(progress, draft); api.persist();
        paint();
      };
      paint();
      on('stageBegin', 'click', () => api.startStory(id, draft, { boost: boostTaken === id }));
      const boost = root.querySelector('#boost');
      if (boost && boostTaken !== id) {
        const status = document.createElement('small');
        api.prepareReward(boost, status, root.querySelector('#menuHome'), {
          placement: 'story_boost', ready: '', success: '差し入れが届いた！',
          grant: () => {
            boostTaken = id;
            setTimeout(() => stagePage(id), 300);
            return 1;
          },
        });
        // 準備中の文字はボタンの中に出さない(押せるようになったら押せる)
      }
    }

    // ---------- 仲間: 解放・訓練・編成 ----------
    function crewPage(selected) {
      if (selected) focusUnit = selected;
      const all = SC.FORMATION_ORDER;
      if (!all.includes(focusUnit)) focusUnit = 'archer';
      const t = focusUnit, u = UNITS[t], owned = SC.skillOwned(progress, t);
      const r = SC.RECRUITS[t], tr = SC.trainLevel(progress, t), cost = SC.trainCost(progress, t);
      const inSquad = progress.formation.includes(t);
      const dmg = l => Math.round(u.dmg * (1 + SC.TRAIN_STEP * l));
      frame('仲間', `
        <section class="crewDetail">
          <div class="crewHero"><img src="stage-art/cast/${t}.webp" alt=""><canvas width="96" height="96" aria-hidden="true"></canvas></div>
          <div class="crewText">
            <h2>${u.name} ${owned ? '' : icon.lock}</h2>
            <p>${api.descriptions[t]}</p>
            <div class="crewStats">${u.dmg ? stat('power', dmg(tr), '攻撃') + stat('range', u.range, '射程') : stat('path', '道を曲げる', '')}${stat('coin', u.cost, '置く値段')}</div>
            ${owned && u.dmg ? `<div class="trainBar" aria-label="訓練 ${tr}/${SC.TRAIN_MAX}">${Array.from({ length: SC.TRAIN_MAX }, (_, i) => `<i class="${i < tr ? 'on' : ''}"></i>`).join('')}<small>訓練 ${tr}/${SC.TRAIN_MAX}</small></div>` : ''}
          </div>
          <div class="crewActions">
            ${!owned ? `<p class="crewLock">${icon.flag} ${r[0]} をクリアで仲間に</p>
              <button class="action callBtn" id="recruit" ${progress.crowns < r[1] ? 'disabled' : ''}>${icon.crown}${r[1]} で今すぐ迎える</button>`
            : `${u.dmg && cost != null ? `<button class="action callBtn" id="train" ${progress.crowns < cost ? 'disabled' : ''}>${icon.train} 訓練 ${icon.crown}${cost}<small>攻撃 ${dmg(tr)}→${dmg(tr + 1)}</small></button>` : u.dmg ? `<span class="maxed">${icon.check} 訓練おわり</span>` : ''}
              ${t !== 'archer' ? `<button class="action quiet" id="squadToggle">${inSquad ? icon.check + ' 出撃メンバー' : '出撃に入れる'}</button>` : `<span class="maxed">${icon.check} いつも出撃</span>`}`}
          </div>
        </section>
        <div class="crewGrid">${all.map(id => {
          const own = SC.skillOwned(progress, id), lv = SC.trainLevel(progress, id), c = SC.trainCost(progress, id);
          const canDo = own && c != null && UNITS[id].dmg && progress.crowns >= c;
          return `<button class="crewTile${own ? '' : ' locked'}${canDo ? ' ping' : ''}" data-unit="${id}" aria-pressed="${id === t}">
            <img src="stage-art/placement/${id}.webp" alt="">${own ? '' : `<i class="lockPip">${icon.lock}</i>`}
            <span>${UNITS[id].shortName || UNITS[id].name}</span>${lv ? `<i class="trainPip">+${lv}</i>` : ''}${progress.formation.includes(id) ? `<i class="squadPip">${icon.check}</i>` : ''}</button>`;
        }).join('')}</div>
        <p class="crewHint">${icon.crown} 王冠は、面のクリア・星・宝箱で増えます</p>`, 'home',
        `<button class="action adBtn" id="crewChest">${icon.chest} 宝箱で王冠をもらう</button>`);
      api.previewUnit(root.querySelector('.crewHero canvas'), t);
      root.querySelectorAll('[data-unit]').forEach(b => b.onclick = () => { api.sfx.sel(); crewPage(b.dataset.unit); });
      on('recruit', 'click', () => { if (SC.recruitEarly(progress, t)) { api.sfx.gold(); api.persist(); crewPage(t); } });
      on('train', 'click', () => {
        if (!SC.trainUnit(progress, t)) return;
        api.sfx.up(); api.persist(); crewPage(t);
        root.querySelector('.trainBar')?.classList.add('flash');
      });
      on('squadToggle', 'click', () => {
        const ids = inSquad ? progress.formation.filter(x => x !== t) : [...progress.formation, t];
        if (!inSquad && progress.formation.length >= SC.FORMATION_LIMIT) { api.sfx.no(); root.querySelector('.crewHint').textContent = '出撃メンバーは5種類まで。先にだれかを外してね'; return; }
        SC.setFormation(progress, ids); api.sfx.sel(); api.persist(); crewPage(t);
      });
      on('crewChest', 'click', () => api.chest(() => crewPage(t)));
    }

    // ---------- エンドレス ----------
    function endless(confirm = false) {
      const record = api.endless();
      const total = record.castles.filter(Boolean).length;
      const best = Math.max(0, ...record.castles.map(st => st?.best || 0));
      frame('エンドレス', `<section class="metaSheet">
        <canvas id="endlessArt" width="144" height="72" aria-hidden="true"></canvas>
        <h2>いくつもの城を同時に守る</h2><p>波を越えるほど城が増え、全部の城が同時に稼ぎます。閉じている間もコインが貯まります。</p>
        ${record.started ? `<div class="metaCurrency">${stat('map', total, '城の数')}${stat('flag', best, '最高の波')}</div>` : ''}
        ${confirm ? '<p>今の遠征の配置とコインはなくなります。仲間と訓練はそのままです。</p>' : ''}
        </section>`, 'home', confirm
        ? `<button class="action quiet" id="cancelNew">やめる</button><button class="action callBtn" id="confirmNew">新しく始める</button>`
        : `${record.started ? `<button class="action quiet" id="endlessNew">新しい地形</button>` : ''}<button class="action callBtn big" id="endlessStart">${icon.play} ${record.started ? '続きから' : '始める'}</button>`);
      const c = root.querySelector('#endlessArt').getContext('2d');
      c.fillStyle = '#c9d9ad'; c.fillRect(0, 0, 144, 72);
      c.fillStyle = '#7ea9ac'; c.fillRect(0, 53, 144, 19);
      const forts = [[26, 56, 41, 0], [73, 47, 48, 1], [118, 60, 39, 3]];
      Promise.all(forts.map(([, , , map]) => ShiroArt.castleReady(map))).then(() => {
        if (!c.canvas.isConnected) return;
        for (const [x, y, size, map] of forts) ShiroArt.castle(c, x, y, size, map);
      });
      on('endlessStart', 'click', () => api.startEndless());
      on('endlessNew', 'click', () => endless(true));
      on('cancelNew', 'click', () => endless());
      on('confirmNew', 'click', () => api.startEndless(true));
    }

    // ---------- 設定 ----------
    function settingsMenu() {
      frame('設定', `<div class="metaSheet settingList">
        <label><span>${icon.sound} 音楽</span><input id="settingMusic" type="checkbox" ${settings.music !== false ? 'checked' : ''}></label>
        <label><span>音量</span><input id="settingVolume" type="range" min="0" max="100" step="5" value="${settings.volume ?? 65}"></label>
        <label><span>${icon.sound} 効果音</span><input id="settingSfx" type="checkbox" ${save.sound ? 'checked' : ''}></label>
        <label><span>振動</span><input id="settingHaptics" type="checkbox" ${settings.haptics !== false ? 'checked' : ''}></label>
        <label><span>${icon.speed} 戦いの速さ</span><select id="settingSpeed"><option value="1">1倍</option><option value="2" ${save.speed === 2 ? 'selected' : ''}>2倍</option></select></label>
      </div><div class="metaActions"><button class="action quiet" id="settingsGuide">${icon.book} 遊び方・図鑑</button><button class="action quiet" id="settingsStory">${icon.scroll} 序章を読む</button></div>
      <section class="metaSheet settingList privacyLinks"><h2>このアプリについて</h2>
        ${window.nativeApp?.consentApplicable ? '<button class="action quiet" id="privacySettings">プライバシーの設定</button>' : ''}
        <button class="action quiet" id="privacyPolicy">プライバシーポリシー</button>
        <button class="action quiet" id="licenses">ライセンス</button>
      </section>
      <section class="metaSheet debugSettings"><h2>データ</h2>
        <button class="action quiet" id="resetGame">はじめからやり直す</button>
      </section>`);
      on('settingMusic', 'change', e => { settings.music = e.target.checked; api.soundChanged(); });
      on('settingVolume', 'input', e => { settings.volume = Number(e.target.value); api.persist(); });
      on('settingSfx', 'change', e => { save.sound = e.target.checked; api.soundChanged(); });
      on('settingHaptics', 'change', e => { settings.haptics = e.target.checked; api.persist(); });
      on('settingSpeed', 'change', e => { save.speed = Number(e.target.value); api.soundChanged(); });
      on('settingsGuide', 'click', api.guide);
      on('settingsStory', 'click', api.prologue);
      on('resetGame', 'click', event => api.requestReset(event.currentTarget));
      on('privacySettings', 'click', () => window.nativeApp?.privacy());
      on('privacyPolicy', 'click', () => {
        const url = 'https://eik-awa.github.io/privacy_policy/';
        if (window.nativeApp) window.nativeApp.openURL(url); else window.open(url, '_blank', 'noopener');
      });
      on('licenses', 'click', licensePage);
    }
    // ---------- ライセンス(同梱のフォント) ----------
    function licensePage() {
      frame('ライセンス', `<div class="metaSheet"><p>DotGothic16(SIL Open Font License 1.1)</p><pre class="licenseText">読み込み中…</pre></div>`, 'settings');
      fetch('fonts/OFL.txt').then(r => r.text()).then(t => { const el = root.querySelector('.licenseText'); if (el) el.textContent = t; })
        .catch(() => { const el = root.querySelector('.licenseText'); if (el) el.textContent = '読み込めませんでした'; });
    }
    return { render(page, selected) {
      if (page === 'story') storyPage();
      else if (page === 'stage') stagePage(selected);
      else if (page === 'endless') endless();
      else if (page === 'crew' || page === 'formation' || page === 'skills') crewPage(typeof selected === 'string' ? selected : undefined);
      else if (page === 'settings') settingsMenu();
      else home();
      root.scrollTop = 0;
    } };
  }
  return { create, scene, stars, character, characterPair, princeMessage };
})();
