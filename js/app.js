/* 灯り横丁 — arayüz (render + etkileşim). */
(function (global) {
  'use strict';

  var S = global.YokochoState;
  var TG = global.YokochoTg;
  var E = global.YokochoEngine;

  var ITEM_ICONS = ['🍃', '🫙', '🫖', '🍵', '🍡', '🎎'];
  var TIER_NAMES = {
    ja: ['茶葉', '茶筒', '急須', '抹茶椀', '和菓子', '茶会セット'],
    en: ['tea leaves', 'tea caddy', 'teapot', 'matcha bowl', 'wagashi', 'tea set']
  };
  var STORY = {
    ja: [
      'ミカと一緒に、祖母の茶屋をもう一度灯そう。',
      'ご近所さんが、古い提灯を持ってきた。',
      '旅人が、この町の昔話を教えてくれた。',
      '小道に明かりが戻り、昔の友人たちが集まってきた。',
      '茶屋の再開を祝う、最初のお茶会を開こう。'
    ],
    en: [
      'Help Mika bring her grandmother\u2019s tea house back to life.',
      'A neighbor brings over an old lantern.',
      'A traveler shares a story from the town\u2019s past.',
      'Lights return to the lane, and old friends gather.',
      'Prepare a tea gathering to celebrate the reopening.'
    ]
  };
  var STREET_STAGES = {
    ja: ['提灯', '茶屋の看板', '縁台', '暖簾', '開店'],
    en: ['lanterns', 'tea-house sign', 'bench', 'noren curtain', 'grand reopening']
  };
  var MESSAGES = {
    cannot_merge: ['同じアイテムを2つ選んで合成しよう。', 'Choose two matching items to merge.'],
    merged: ['合成できた！もう一段上のアイテムになった。', 'Nice merge! Your item is one tier higher.'],
    harvested: ['茶葉を収穫したよ。', 'Fresh tea leaves added to the board.'],
    board_full: ['空きマスがないよ。合成して場所を作ろう。', 'Board is full. Merge items to make room.'],
    no_energy: ['元気が足りないよ。注文を届けるか、少し待って回復しよう。', 'Out of energy. Deliver an order or wait for it to come back.'],
    order_missing: ['注文のアイテムがまだできていないよ。', 'That order item is not ready yet.'],
    order_complete: ['お届けありがとう！横丁が少し明るくなった。', 'Order delivered! The street shines a little brighter.'],
    street_restored: ['横丁がひとつ修復された！', 'Another piece of the street is restored.'],
    street_locked: ['小判が足りないよ。注文を届けて貯めよう。', 'Not enough coins for this repair yet.'],
    shuffled: ['アイテムを並べ替えたよ。', 'Items shuffled.'],
    energy_refilled: ['元気が少し回復したよ。', 'A little energy came back.'],
    selected: ['同じアイテムをもうひとつ選んでね。', 'Now choose another matching item.'],
    welcome: ['同じアイテムを2つ合成して、注文を届けよう。', 'Merge matching items and deliver neighborhood orders.']
  };
  var BLOCKED = ['手詰まりだよ。🎲「並べ替え」で続けよう。', 'No moves left. Tap Shuffle to keep going.'];

  var UI = {
    subtitle: ['小さな茶屋の物語', 'A little tea-house story'],
    coins: ['小判', 'COINS'],
    energy: ['元気', 'ENERGY'],
    orders: ['注文', 'ORDERS'],
    orderLabel: ['町のお客さま', 'NEIGHBORHOOD ORDER'],
    orderRequest: ['%sをひとつお願いします', 'One %s, please!'],
    orderHint: ['%sができたら「お届け」を押そう。', 'Make the requested item, then tap Deliver.'],
    harvest: ['🍃 茶葉を摘む', '🍃 Harvest'],
    deliver: ['お届け', 'DELIVER'],
    streetLabel: ['横丁の修復', 'STREET RESTORATION'],
    streetDone: ['提灯がともり、茶屋が再び開いた。', 'Lanterns glow and the tea house is open again.'],
    streetNext: ['次は「%s」 · あと %d 小判', 'Next: %s · %d coins to go'],
    restore: ['🏮 修復する · %d 小判', '🏮 Restore · %d coins'],
    restoreDone: ['横丁はすっかり直ったよ', 'The street is fully restored'],
    musicOn: ['音楽 ON', 'MUSIC ON'],
    musicOff: ['音楽 OFF', 'MUSIC OFF'],
    shuffle: ['並べ替え', 'SHUFFLE'],
    restart: ['最初から', 'RESTART'],
    confirmRestart: ['Sıfırlansın mı?', 'Reset progress?'],
    langButton: ['EN', '日本語'],
    welcome: ['ようこそ', 'Welcome'],
    share: ['友だちに送る', 'Share'],
    shareText: ['灯り横丁でひと休み。小さな茶屋を灯そう。', 'Take a break in Akari Yokocho — light up a little tea house.']
  };

  var el = {};
  var tiles = [];
  var audio = { music: null, merge: null, score: null, started: false };
  var lastBoardKey = '';

  function lang() { return S.get().language === 'ja' ? 0 : 1; }

  /* Şablon doldurma: %s / %d yer tutucuları sırayla argümanlarla değişir. */
  function t(pair, ...args) {
    var text = pair[lang()];
    var i = 0;
    return String(text).replace(/%[sd]/g, function () {
      var value = args[i];
      i += 1;
      return value === undefined || value === null ? '' : String(value);
    });
  }

  function tierName(tier) { return TIER_NAMES[lang() === 0 ? 'ja' : 'en'][Math.max(0, Math.min(5, tier))]; }

  function setText(node, value) {
    if (node && node.textContent !== value) node.textContent = value;
  }

  /* ---------- ses ---------- */

  function setupAudio() {
    audio.music = new Audio('audio/yokocho_theme.wav');
    audio.music.loop = true;
    audio.music.volume = 0.35;
    audio.merge = new Audio('audio/merge_chime.wav');
    audio.merge.volume = 0.6;
    audio.score = new Audio('audio/score_chime.wav');
    audio.score.volume = 0.6;
  }

  function playMusic() {
    if (!audio.music || !S.get().musicEnabled) return;
    audio.started = true;
    var p = audio.music.play();
    if (p && p.catch) p.catch(function () { /* otomatik oynatma engeli */ });
  }

  function stopMusic() {
    if (audio.music) { audio.music.pause(); audio.music.currentTime = 0; }
  }

  function chime(kind) {
    var node = kind === 'merge' ? audio.merge : audio.score;
    if (!node) return;
    try { node.currentTime = 0; var p = node.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
  }

  /* ---------- render ---------- */

  function buildBoard() {
    el.board.innerHTML = '';
    tiles = [];
    for (var i = 0; i < 25; i++) {
      var tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'tile';
      tile.dataset.index = String(i);
      tile.setAttribute('aria-label', 'cell');
      tile.innerHTML = '<span class="tile-icon"></span><span class="tile-tier"></span>';
      tile.addEventListener('click', onTileClick);
      el.board.appendChild(tile);
      tiles.push(tile);
    }
  }

  function renderBoard(state) {
    for (var i = 0; i < tiles.length; i++) {
      var tier = state.board[i];
      var tile = tiles[i];
      var selected = state.selectedIndex === i;
      tile.className = 'tile' + (tier === null ? ' is-empty' : ' is-filled') + (selected ? ' is-selected' : '');
      var icon = tile.firstChild;
      var label = tile.lastChild;
      if (tier === null) {
        icon.textContent = '＋';
        label.textContent = '';
        tile.classList.add('is-empty');
      } else {
        icon.textContent = ITEM_ICONS[Math.max(0, Math.min(ITEM_ICONS.length - 1, tier))];
        label.textContent = String(tier + 1);
      }
      tile.setAttribute('aria-label', tier === null ? 'empty' : tierName(tier) + ' ' + (tier + 1));
      tile.setAttribute('aria-pressed', selected ? 'true' : 'false');
    }
    lastBoardKey = state.board.join(',');
  }

  function render(state) {
    var now = Date.now();
    var ja = state.language === 'ja';

    setText(el.title, ja ? '灯り横丁' : 'AKARI YOKOCHO');
    setText(el.subtitle, t(UI.subtitle));
    setText(el.langButton, t(UI.langButton));
    document.documentElement.lang = ja ? 'ja' : 'en';

    setText(el.coinsLabel, '🪙  ' + t(UI.coins));
    setText(el.coinsValue, String(state.coins));
    setText(el.energyLabel, '⚡  ' + t(UI.energy));
    setText(el.energyValue, state.energy + ' / ' + S.MAX_ENERGY);
    setText(el.energyHint, S.regenHint(now));
    setText(el.ordersLabel, '📜  ' + t(UI.orders));
    setText(el.ordersValue, String(state.ordersCompleted));

    setText(el.orderLabel, t(UI.orderLabel));
    setText(el.orderRequest, t(UI.orderRequest, tierName(state.requestedTier)));
    setText(el.orderReward, '+' + (25 + state.requestedTier * 10) + ' 🪙');
    setText(el.orderHint, t(UI.orderHint, tierName(state.requestedTier)));

    setText(el.story, STORY[ja ? 'ja' : 'en'][Math.max(0, Math.min(4, state.ordersCompleted))]);

    var message = S.hasMove() ? t(MESSAGES[state.lastAction] || MESSAGES.welcome) : t(BLOCKED);
    setText(el.message, message);

    renderBoard(state);

    setText(el.harvestButton, t(UI.harvest));
    setText(el.deliverButton, t(UI.deliver));

    setText(el.streetLabel, t(UI.streetLabel));
    setText(el.streetValue, state.streetLevel + ' / ' + E.STREET_MAX_LEVEL);
    for (var s = 0; s < el.streetLanterns.length; s++) {
      el.streetLanterns[s].classList.toggle('is-on', s < state.streetLevel);
    }
    el.streetBar.style.width = Math.round((state.streetLevel / E.STREET_MAX_LEVEL) * 100) + '%';

    if (state.streetLevel >= E.STREET_MAX_LEVEL) {
      setText(el.streetHint, t(UI.streetDone));
      setText(el.restoreButton, t(UI.restoreDone));
      el.restoreButton.disabled = true;
    } else {
      var cost = S.streetCost();
      var stage = STREET_STAGES[ja ? 'ja' : 'en'][state.streetLevel];
      var missing = Math.max(0, cost - state.coins);
      setText(el.streetHint, t(UI.streetNext, stage, missing));
      setText(el.restoreButton, t(UI.restore, cost));
      el.restoreButton.disabled = !S.canRestoreStreet();
    }

    setText(el.musicButton, '♫ ' + t(state.musicEnabled ? UI.musicOn : UI.musicOff));
    setText(el.shuffleButton, '🎲 ' + t(UI.shuffle));
    setText(el.restartButton, t(UI.restart));

    if (!state.musicEnabled) stopMusic();
  }

  /* ---------- etkileşim ---------- */

  function onTileClick(event) {
    var index = Number(event.currentTarget.dataset.index);
    var points = S.tapCell(index);
    if (points > 0) {
      TG.haptic('light');
      chime('merge');
      lastBoardKey = '';
    } else {
      TG.haptic('soft');
    }
  }

  function onHarvest() {
    if (S.harvestLeaf()) { TG.haptic('soft'); chime('score'); }
    else TG.haptic('warning');
    playMusic();
  }

  function onDeliver() {
    var points = S.deliverOrder();
    if (points > 0) { TG.haptic('success'); chime('score'); }
    else TG.haptic('error');
    playMusic();
  }

  function onRestore() {
    if (S.restoreStreet()) { TG.haptic('success'); chime('score'); }
    else TG.haptic('warning');
  }

  function onShuffle() {
    if (S.shuffleBoard()) { TG.haptic('soft'); chime('score'); }
    else TG.haptic('warning');
  }

  function onRestart() {
    if (global.confirm(t(UI.confirmRestart))) {
      S.reset();
      lastBoardKey = '';
      TG.haptic('warning');
    }
  }

  function onLang() {
    S.toggleLanguage();
  }

  function onMusic() {
    S.toggleMusic();
    if (S.get().musicEnabled) playMusic(); else stopMusic();
  }

  function onShare() {
    /* Bot hazır olduğunda buraya bot linkini yaz: 'https://t.me/AkariYokochoBot'
       Boşsa oyunun kendi adresi paylaşılır. */
    var shareUrl = '';
    if (!shareUrl) shareUrl = location.origin + location.pathname;
    TG.share(shareUrl, t(UI.shareText));
  }

  /* ---------- başlat ---------- */

  function cacheNodes() {
    el.title = document.getElementById('title');
    el.subtitle = document.getElementById('subtitle');
    el.langButton = document.getElementById('lang-button');
    el.shareButton = document.getElementById('share-button');
    el.welcome = document.getElementById('welcome');
    el.coinsLabel = document.getElementById('coins-label');
    el.coinsValue = document.getElementById('coins-value');
    el.energyLabel = document.getElementById('energy-label');
    el.energyValue = document.getElementById('energy-value');
    el.energyHint = document.getElementById('energy-hint');
    el.ordersLabel = document.getElementById('orders-label');
    el.ordersValue = document.getElementById('orders-value');
    el.orderLabel = document.getElementById('order-label');
    el.orderRequest = document.getElementById('order-request');
    el.orderReward = document.getElementById('order-reward');
    el.orderHint = document.getElementById('order-hint');
    el.story = document.getElementById('story');
    el.message = document.getElementById('message');
    el.board = document.getElementById('board');
    el.harvestButton = document.getElementById('harvest-button');
    el.deliverButton = document.getElementById('deliver-button');
    el.streetLabel = document.getElementById('street-label');
    el.streetValue = document.getElementById('street-value');
    el.streetBar = document.getElementById('street-bar');
    el.streetHint = document.getElementById('street-hint');
    el.restoreButton = document.getElementById('restore-button');
    el.musicButton = document.getElementById('music-button');
    el.shuffleButton = document.getElementById('shuffle-button');
    el.restartButton = document.getElementById('restart-button');
    el.streetLanterns = Array.prototype.slice.call(document.querySelectorAll('.street-lantern'));
  }

  function bind() {
    el.langButton.addEventListener('click', onLang);
    el.shareButton.addEventListener('click', onShare);
    el.harvestButton.addEventListener('click', onHarvest);
    el.deliverButton.addEventListener('click', onDeliver);
    el.restoreButton.addEventListener('click', onRestore);
    el.shuffleButton.addEventListener('click', onShuffle);
    el.restartButton.addEventListener('click', onRestart);
    el.musicButton.addEventListener('click', onMusic);
  }

  function start() {
    TG.init();
    cacheNodes();
    buildBoard();
    bind();
    setupAudio();

    var name = TG.firstName();
    if (name) {
      el.welcome.textContent = (TG.languageCode() === 'tr' ? 'Merhaba, ' : t(UI.welcome) + ', ') + name;
    } else {
      el.welcome.textContent = '';
    }

    S.subscribe(render);
    S.load(function () {
      render(S.get());
      // Telegram dili Japonca değilse İngilizceye bir kez geç (kayıt yoksa)
      if (!global.localStorage || !global.localStorage.getItem('akari_yokocho_save_v1')) {
        var code = TG.languageCode();
        if (code && code !== 'ja' && S.get().language === 'ja') S.toggleLanguage();
      }
    });

    // enerji sayacı
    setInterval(function () { S.tickEnergy(); render(S.get()); }, 1000);

    // ilk dokunuşta müzik (tarayıcı politikası)
    var firstTouch = function () {
      document.removeEventListener('pointerdown', firstTouch);
      playMusic();
    };
    document.addEventListener('pointerdown', firstTouch);

    document.body.classList.add('is-ready');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})(window);
