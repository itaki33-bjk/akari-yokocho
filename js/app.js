/* 灯り横丁 — arayüz: JA / EN / TR, günlük seri & görevler, koleksiyon, davet. */
(function (global) {
  'use strict';

  var S = global.YokochoState;
  var TG = global.YokochoTg;
  var E = global.YokochoEngine;
  var A = global.YokoAnalytics || {
    init: function () {}, session: function () {}, event: function () {},
    merge: function () {}, setLang: function () {}
  };

  var ITEM_ICONS = ['🍃', '🫙', '🫖', '🍵', '🍡', '🎎'];

  /* ---------------- metinler (3 dil) ---------------- */

  var TIER_NAMES = {
    ja: ['茶葉', '茶筒', '急須', '抹茶椀', '和菓子', '茶会セット'],
    en: ['tea leaves', 'tea caddy', 'teapot', 'matcha bowl', 'wagashi', 'tea set'],
    tr: ['çay yaprağı', 'çay kutusu', 'çaydanlık', 'matcha kâsesi', 'wagashi', 'çay takımı']
  };

  var T = {
    subtitle: { ja: '小さな茶屋の物語', en: 'A little tea-house story', tr: 'Küçük bir çayevi hikâyesi' },
    coins: { ja: '小判', en: 'COINS', tr: 'PARA' },
    energy: { ja: '元気', en: 'ENERGY', tr: 'ENERJİ' },
    orders: { ja: '注文', en: 'ORDERS', tr: 'SİPARİŞ' },
    orderLabel: { ja: '町のお客さま', en: 'NEIGHBORHOOD ORDER', tr: 'MAHALLE SİPARİŞİ' },
    orderRequest: { ja: '%sをひとつお願いします', en: 'One %s, please!', tr: 'Bir %s, lütfen!' },
    orderHint: {
      ja: '%sができたら「お届け」を押そう。',
      en: 'Make the requested item, then tap Deliver.',
      tr: 'İstenen ürünü hazırla, sonra Teslim Et’e dokun.'
    },
    harvest: { ja: '🍃 茶葉を摘む', en: '🍃 Harvest', tr: '🍃 Yaprak topla' },
    deliver: { ja: 'お届け', en: 'DELIVER', tr: 'TESLİM ET' },
    streetLabel: { ja: '横丁の修復', en: 'STREET RESTORATION', tr: 'SOKAK ONARIMI' },
    streetNext: { ja: '次は「%s」 · あと %d 小判', en: 'Next: %s · %d coins to go', tr: 'Sırada: %s · %d para kaldı' },
    streetReady: { ja: '次は「%s」 · %d 小判', en: 'Next: %s · %d coins', tr: 'Sırada: %s · %d para' },
    streetDone: {
      ja: '提灯がともり、茶屋が再び開いた。',
      en: 'Lanterns glow and the tea house is open again.',
      tr: 'Fenerler yandı, çayevi yeniden açıldı.'
    },
    restore: { ja: '🏮 修復する · %d 小判', en: '🏮 Restore · %d coins', tr: '🏮 Onar · %d para' },
    restoreDone: { ja: '横丁はすっかり直ったよ', en: 'The street is fully restored', tr: 'Sokak tamamen onarıldı' },
    musicOn: { ja: '音楽 ON', en: 'MUSIC ON', tr: 'MÜZİK AÇIK' },
    musicOff: { ja: '音楽 OFF', en: 'MUSIC OFF', tr: 'MÜZİK KAPALI' },
    shuffle: { ja: '並べ替え', en: 'SHUFFLE', tr: 'KARIŞTIR' },
    restart: { ja: '最初から', en: 'RESTART', tr: 'BAŞTAN' },
    confirmRestart: { ja: '最初からやり直す？', en: 'Reset progress?', tr: 'Baştan başlansın mı?' },
    langButton: { ja: 'EN', en: 'TR', tr: '日本語' },
    welcome: { ja: 'ようこそ', en: 'Welcome', tr: 'Merhaba' },
    share: { ja: '友だちに送る', en: 'Share', tr: 'Paylaş' },
    streak: { ja: '連続', en: 'STREAK', tr: 'SERİ' },
    days: { ja: '日', en: 'd', tr: 'gün' },
    dailyTitle: { ja: '今日の仕事', en: 'TODAY’S TASKS', tr: 'BUGÜNÜN GÖREVLERİ' },
    dailyBonus: {
      ja: '今日のボーナス +3 元気！連続 %d 日。',
      en: 'Daily bonus +3 energy! Streak: %d days.',
      tr: 'Günlük bonus +3 enerji! Seri: %d gün.'
    },
    questClaim: { ja: '受け取る', en: 'Claim', tr: 'Al' },
    questClaimed: { ja: '受取済', en: 'Claimed', tr: 'Alındı' },
    questDone: { ja: '受け取れるよ', en: 'Ready!', tr: 'Hazır!' },
    questQ_merge: { ja: '%d個を合成', en: 'Merge %d items', tr: '%d kez birleştir' },
    questQ_deliver: { ja: '%d件を届ける', en: 'Deliver %d orders', tr: '%d sipariş teslim et' },
    questQ_harvest: { ja: '%d枚を摘む', en: 'Harvest %d leaves', tr: '%d yaprak topla' },
    questReward: { ja: '+%d 小判', en: '+%d coins', tr: '+%d para' },
    questRewardEnergy: { ja: '+%d 元気', en: '+%d energy', tr: '+%d enerji' },
    album: { ja: 'アルバム', en: 'ALBUM', tr: 'ALBÜM' },
    albumHint: { ja: 'カードを集めよう', en: 'Collect the cards', tr: 'Kartları topla' },
    locked: { ja: 'まだ', en: 'locked', tr: 'kilitli' },
    chapter: { ja: '第%d章', en: 'Chapter %d', tr: 'Bölüm %d' },
    inviteTitle: { ja: '友だちを誘う', en: 'Invite a friend', tr: 'Arkadaşını davet et' },
    inviteHint: {
      ja: '招待された友だちは +5 元気でスタート。',
      en: 'A friend who joins with your link starts with +5 energy.',
      tr: 'Linkinle gelen arkadaşın +5 enerji ile başlar.'
    },
    shareText: {
      ja: '灯り横丁でひと休み。小さな茶屋を灯そう！',
      en: 'Take a break in Akari Yokocho — light up a little tea house!',
      tr: 'Akari Yokocho’da mola ver — küçük çayevini yeniden aydınlat!'
    },
    shareProgress: { ja: '横丁 %d/%d 修復 · 連続 %d 日', en: 'Street %d/%d restored · streak %d', tr: 'Sokak %d/%d onarıldı · seri %d gün' },
    cardUnlocked: { ja: '新しいカード！', en: 'New card unlocked!', tr: 'Yeni kart açıldı!' },
    questClaimedMsg: { ja: 'ご褒美を受け取ったよ。', en: 'Reward collected.', tr: 'Ödül alındı.' },
    referralWelcome: { ja: '招待ボーナス +5 元気！', en: 'Invite bonus +5 energy!', tr: 'Davet bonusu +5 enerji!' },
    storeNote: { ja: '', en: '', tr: '' }
  };

  var MESSAGES = {
    cannot_merge: { ja: '同じアイテムを2つ選んで合成しよう。', en: 'Choose two matching items to merge.', tr: 'Birleştirmek için aynı iki ürünü seç.' },
    merged: { ja: '合成できた！もう一段上のアイテムになった。', en: 'Nice merge! Your item is one tier higher.', tr: 'Birleşti! Ürün bir üst seviyeye çıktı.' },
    harvested: { ja: '茶葉を収穫したよ。', en: 'Fresh tea leaves added to the board.', tr: 'Tahtaya yeni çay yaprağı eklendi.' },
    board_full: { ja: '空きマスがないよ。合成して場所を作ろう。', en: 'Board is full. Merge items to make room.', tr: 'Tahta dolu. Yer açmak için birleştir.' },
    no_energy: { ja: '元気が足りないよ。注文を届けるか、少し待って回復しよう。', en: 'Out of energy. Deliver an order or wait for it to come back.', tr: 'Enerji bitti. Sipariş teslim et ya da biraz bekle.' },
    order_missing: { ja: '注文のアイテムがまだできていないよ。', en: 'That order item is not ready yet.', tr: 'Sipariş ürünü henüz hazır değil.' },
    order_complete: { ja: 'お届けありがとう！横丁が少し明るくなった。', en: 'Order delivered! The street shines a little brighter.', tr: 'Sipariş teslim edildi! Sokak biraz daha aydınlandı.' },
    street_restored: { ja: '横丁がひとつ修復された！', en: 'Another piece of the street is restored.', tr: 'Sokağın bir parçası daha onarıldı!' },
    street_locked: { ja: '小判が足りないよ。注文を届けて貯めよう。', en: 'Not enough coins for this repair yet.', tr: 'Bu onarım için para yetmiyor.' },
    shuffled: { ja: 'アイテムを並べ替えたよ。', en: 'Items shuffled.', tr: 'Ürünler karıştırıldı.' },
    energy_refilled: { ja: '元気が少し回復したよ。', en: 'A little energy came back.', tr: 'Biraz enerji geri geldi.' },
    selected: { ja: '同じアイテムをもうひとつ選んでね。', en: 'Now choose another matching item.', tr: 'Şimdi eşleşen diğer ürünü seç.' },
    welcome: { ja: '同じアイテムを2つ合成して、注文を届けよう。', en: 'Merge matching items and deliver neighborhood orders.', tr: 'Aynı ürünleri birleştir, mahalle siparişlerini teslim et.' },
    quest_claimed: { ja: 'ご褒美を受け取ったよ。', en: 'Reward collected.', tr: 'Ödül alındı.' },
    card_unlocked: { ja: '新しいカード！', en: 'New card unlocked!', tr: 'Yeni kart açıldı!' },
    referral_bonus: { ja: '招待ボーナス +5 元気！', en: 'Invite bonus +5 energy!', tr: 'Davet bonusu +5 enerji!' }
  };

  var BLOCKED = {
    ja: '手詰まりだよ。🎲「並べ替え」で続けよう。',
    en: 'No moves left. Tap Shuffle to keep going.',
    tr: 'Hamle kalmadı. 🎲 Karıştır ile devam et.'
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
      'Help Mika bring her grandmother’s tea house back to life.',
      'A neighbor brings over an old lantern.',
      'A traveler shares a story from the town’s past.',
      'Lights return to the lane, and old friends gather.',
      'Prepare a tea gathering to celebrate the reopening.'
    ],
    tr: [
      'Mika’nın büyükannesinin çayevini yeniden hayata döndürmesine yardım et.',
      'Bir komşu eski bir fener getirdi.',
      'Bir gezgin, sokağın eski hikâyesini anlattı.',
      'Sokağa ışık döndü, eski dostlar toplanmaya başladı.',
      'Yeniden açılışı kutlamak için ilk çay buluşmasını hazırla.'
    ]
  };

  var STREET_STAGES = {
    ja: ['提灯', '茶屋の看板', '縁台', '暖簾', '開店', '茶器棚', '石畳', '植木鉢', '囲炉裏', '二階の窓', '招き猫', '大提灯'],
    en: ['lanterns', 'tea-house sign', 'bench', 'noren curtain', 'reopening', 'tea shelf', 'stone path', 'planters', 'hearth', 'upstairs window', 'beckoning cat', 'grand lantern'],
    tr: ['fenerler', 'çayevi tabelası', 'ahşap bank', 'noren perdesi', 'yeniden açılış', 'çay rafı', 'taş yol', 'saksılar', 'ocak', 'üst kat penceresi', 'davetçi kedi', 'büyük fener']
  };

  var CHAPTERS = {
    ja: ['灯りともる路地', '茶屋の再建', '横丁の祭り'],
    en: ['The lantern lane', 'Rebuilding the tea house', 'The yokocho festival'],
    tr: ['Fenerli sokak', 'Çayevinin yeniden doğuşu', 'Yokocho şenliği']
  };

  var CARDS = [
    { id: 'first_merge', emoji: '🍃', ja: ['初めての合成', '二つの葉をひとつに。'], en: ['First merge', 'Two leaves became one.'], tr: ['İlk birleşme', 'İki yaprak bir oldu.'] },
    { id: 'tier3', emoji: '🫖', ja: ['急須', '湯気の立つひととき。'], en: ['Teapot', 'A warm, steaming moment.'], tr: ['Çaydanlık', 'Buharı tüten bir an.'] },
    { id: 'tier4', emoji: '🍵', ja: ['抹茶椀', 'おもてなしの心。'], en: ['Matcha bowl', 'The heart of hospitality.'], tr: ['Matcha kâsesi', 'Misafirperverliğin kalbi.'] },
    { id: 'tier5', emoji: '🍡', ja: ['和菓子', '季節を味わう甘さ。'], en: ['Wagashi', 'A sweetness for the season.'], tr: ['Wagashi', 'Mevsimin tatlısı.'] },
    { id: 'orders5', emoji: '📜', ja: ['常連さん', '5件のお届け。'], en: ['Regulars', 'Five orders delivered.'], tr: ['Müdavimler', 'Beş sipariş teslim edildi.'] },
    { id: 'orders15', emoji: '🤝', ja: ['町の評判', '15件のお届け。'], en: ['Town favourite', 'Fifteen orders delivered.'], tr: ['Mahallenin gözdesi', 'On beş sipariş teslim edildi.'] },
    { id: 'street3', emoji: '🏮', ja: ['灯り戻る', '横丁3/12修復。'], en: ['Lights return', 'Street 3/12 restored.'], tr: ['Işıklar döndü', 'Sokak 3/12 onarıldı.'] },
    { id: 'street8', emoji: '🌙', ja: ['夜の横丁', '横丁8/12修復。'], en: ['Evening lane', 'Street 8/12 restored.'], tr: ['Akşam sokağı', 'Sokak 8/12 onarıldı.'] },
    { id: 'street_all', emoji: '🎎', ja: ['横丁の完成', 'すべての修復。'], en: ['Yokocho complete', 'Every repair finished.'], tr: ['Yokocho tamam', 'Tüm onarımlar bitti.'] },
    { id: 'streak3', emoji: '🔥', ja: ['三日連続', '毎日来てくれてありがとう。'], en: ['Three days', 'Thanks for coming back.'], tr: ['Üç gün', 'Geri döndüğün için teşekkürler.'] },
    { id: 'streak7', emoji: '⭐', ja: ['七日連続', '一週間の常連さん。'], en: ['Seven days', 'A week of regulars.'], tr: ['Yedi gün', 'Bir haftalık müdavim.'] },
    { id: 'quests3', emoji: '🎁', ja: ['働き者', '3つの仕事を達成。'], en: ['Hard worker', 'Three tasks completed.'], tr: ['Çalışkan', 'Üç görev tamamlandı.'] }
  ];

  var QUESTS_TEXT = {
    merge: 'questQ_merge',
    deliver: 'questQ_deliver',
    harvest: 'questQ_harvest'
  };

  var el = {};
  var tiles = [];
  var audio = { music: null, merge: null, score: null };
  var lastCardCount = -1;

  function code() { return S.get().language || 'ja'; }
  function pick(pair) { return pair[code()] !== undefined ? pair[code()] : pair.en; }

  /* %s / %d yer tutucularını sırayla doldurur. */
  function fmt(template, ...args) {
    var i = 0;
    return String(template).replace(/%[sd]/g, function () {
      var v = args[i]; i += 1;
      return v === undefined || v === null ? '' : String(v);
    });
  }

  function L(key) {
    var args = Array.prototype.slice.call(arguments, 1);
    return fmt(pick(T[key]), ...args);
  }

  function tierName(tier) {
    var list = TIER_NAMES[code()] || TIER_NAMES.en;
    return list[Math.max(0, Math.min(list.length - 1, tier))];
  }

  function setText(node, value) {
    if (node && node.textContent !== value) node.textContent = value;
  }

  /* ---------------- ses ---------------- */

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
    var p = audio.music.play();
    if (p && p.catch) p.catch(function () {});
  }

  function stopMusic() {
    if (audio.music) { audio.music.pause(); audio.music.currentTime = 0; }
  }

  function chime(kind) {
    var node = kind === 'merge' ? audio.merge : audio.score;
    if (!node) return;
    try { node.currentTime = 0; var p = node.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
  }

  /* ---------------- tahta ---------------- */

  function buildBoard() {
    el.board.innerHTML = '';
    tiles = [];
    for (var i = 0; i < 25; i++) {
      var tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'tile';
      tile.dataset.index = String(i);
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
      } else {
        icon.textContent = ITEM_ICONS[Math.max(0, Math.min(ITEM_ICONS.length - 1, tier))];
        label.textContent = String(tier + 1);
      }
      tile.setAttribute('aria-label', tier === null ? 'empty' : tierName(tier));
      tile.setAttribute('aria-pressed', selected ? 'true' : 'false');
    }
  }

  /* ---------------- günlük + koleksiyon ---------------- */

  function buildQuestRows() {
    el.questList.innerHTML = '';
    S.QUESTS.forEach(function (quest) {
      var row = document.createElement('div');
      row.className = 'quest';
      row.dataset.quest = quest.id;
      row.innerHTML =
        '<div class="quest-top">' +
          '<span class="quest-label"></span>' +
          '<span class="quest-reward"></span>' +
        '</div>' +
        '<div class="quest-bottom">' +
          '<div class="quest-track"><div class="quest-bar"></div></div>' +
          '<button type="button" class="quest-claim">' + L('questClaim') + '</button>' +
        '</div>';
      row.querySelector('.quest-claim').addEventListener('click', function () {
        if (S.claimQuest(quest.id)) { TG.haptic('success'); chime('score'); A.event('quest'); }
        else TG.haptic('warning');
      });
      el.questList.appendChild(row);
    });
  }

  function renderQuests(state) {
    var rows = el.questList.querySelectorAll('.quest');
    Array.prototype.forEach.call(rows, function (row) {
      var id = row.dataset.quest;
      var info = S.questState(id);
      var quest = info.quest;
      var label = L(QUESTS_TEXT[id], quest.target);
      setText(row.querySelector('.quest-label'), label);
      var pct = Math.round((info.progress / quest.target) * 100);
      row.querySelector('.quest-bar').style.width = pct + '%';
      var reward = quest.coins ? L('questReward', quest.coins) : L('questRewardEnergy', quest.energy);
      setText(row.querySelector('.quest-reward'), reward + '  ' + info.progress + '/' + quest.target);
      var btn = row.querySelector('.quest-claim');
      btn.textContent = info.claimed ? L('questClaimed') : (info.ready ? L('questDone') : L('questClaim'));
      btn.disabled = !info.ready;
      row.classList.toggle('is-ready', info.ready);
      row.classList.toggle('is-claimed', info.claimed);
    });
  }

  function buildCollection() {
    el.collectionGrid.innerHTML = '';
    CARDS.forEach(function (card) {
      var cell = document.createElement('div');
      cell.className = 'card-cell';
      cell.dataset.card = card.id;
      cell.innerHTML = '<span class="card-emoji"></span><span class="card-title"></span>';
      cell.addEventListener('click', function () {
        if (!cell.classList.contains('is-locked')) {
          cell.classList.toggle('is-flipped');
          TG.haptic('soft');
        }
      });
      el.collectionGrid.appendChild(cell);
    });
  }

  function renderCollection(state) {
    var cells = el.collectionGrid.querySelectorAll('.card-cell');
    Array.prototype.forEach.call(cells, function (cell) {
      var id = cell.dataset.card;
      var card = CARDS.filter(function (c) { return c.id === id; })[0];
      var unlocked = state.collection.indexOf(id) !== -1;
      cell.classList.toggle('is-locked', !unlocked);
      var texts = card[code()] || card.en;
      cell.querySelector('.card-emoji').textContent = unlocked ? card.emoji : '？';
      setText(cell.querySelector('.card-title'), unlocked ? texts[0] : L('locked'));
      cell.setAttribute('title', unlocked ? texts[0] + ' — ' + texts[1] : L('locked'));
    });
    setText(el.albumCount, state.collection.length + ' / ' + CARDS.length);
    if (lastCardCount >= 0 && state.collection.length > lastCardCount) {
      A.event('card');
      el.album.classList.add('has-new');
      setTimeout(function () { el.album.classList.remove('has-new'); }, 1200);
    }
    lastCardCount = state.collection.length;
  }

  /* ---------------- ana render ---------------- */

  function render(state) {
    var lang = code();
    var now = Date.now();

    setText(el.title, lang === 'ja' ? '灯り横丁' : 'AKARI YOKOCHO');
    setText(el.subtitle, L('subtitle'));
    setText(el.langButton, L('langButton'));
    document.documentElement.lang = lang;
    A.setLang(lang);

    setText(el.coinsLabel, '🪙  ' + L('coins'));
    setText(el.coinsValue, String(state.coins));
    setText(el.energyLabel, '⚡  ' + L('energy'));
    setText(el.energyValue, state.energy + ' / ' + S.MAX_ENERGY);
    setText(el.energyHint, S.regenHint(now, lang));
    setText(el.ordersLabel, '📜  ' + L('orders'));
    setText(el.ordersValue, String(state.ordersCompleted));
    setText(el.streakChip, '🔥 ' + state.streak + ' ' + L('days'));

    setText(el.orderLabel, L('orderLabel'));
    setText(el.orderRequest, L('orderRequest', tierName(state.requestedTier)));
    setText(el.orderReward, '+' + (25 + state.requestedTier * 10) + ' 🪙');
    setText(el.orderHint, L('orderHint', tierName(state.requestedTier)));

    var storyList = STORY[lang] || STORY.en;
    var storyIdx = Math.min(storyList.length - 1, Math.floor(state.ordersCompleted / 3));
    setText(el.story, storyList[Math.max(0, storyIdx)]);

    var message = S.hasMove() ? pick(MESSAGES[state.lastAction] || MESSAGES.welcome) : BLOCKED[lang];
    if (state.lastAction === 'daily_bonus') message = L('dailyBonus', state.streak);
    setText(el.message, message);

    renderBoard(state);

    setText(el.harvestButton, L('harvest'));
    setText(el.deliverButton, L('deliver'));

    /* günlük */
    setText(el.dailyTitle, L('dailyTitle'));
    setText(el.dailyStreak, '🔥 ' + state.streak);
    renderQuests(state);

    /* sokak */
    var stageList = STREET_STAGES[lang] || STREET_STAGES.en;
    var chapterList = CHAPTERS[lang] || CHAPTERS.en;
    var chapter = E.chapterOf(state.streetLevel);
    setText(el.streetLabel, L('streetLabel') + ' · ' + fmt(pick(T.chapter), chapter + 1));
    setText(el.chapterName, chapterList[chapter] || chapterList[chapterList.length - 1]);
    setText(el.streetValue, state.streetLevel + ' / ' + E.STREET_MAX_LEVEL);
    el.streetBar.style.width = Math.round((state.streetLevel / E.STREET_MAX_LEVEL) * 100) + '%';
    for (var s = 0; s < el.streetLanterns.length; s++) {
      el.streetLanterns[s].classList.toggle('is-on', s < E.CHAPTER_SIZE && (s + chapter * E.CHAPTER_SIZE) < state.streetLevel);
    }
    setText(el.chapterProgress, Math.min(E.CHAPTER_SIZE, state.streetLevel - chapter * E.CHAPTER_SIZE) + ' / ' + E.CHAPTER_SIZE);

    if (state.streetLevel >= E.STREET_MAX_LEVEL) {
      setText(el.streetHint, L('streetDone'));
      setText(el.restoreButton, L('restoreDone'));
      el.restoreButton.disabled = true;
    } else {
      var cost = S.streetCost();
      var missing = Math.max(0, cost - state.coins);
      setText(el.streetHint, missing > 0
        ? L('streetNext', stageList[state.streetLevel], missing)
        : L('streetReady', stageList[state.streetLevel], cost));
      setText(el.restoreButton, L('restore', cost));
      el.restoreButton.disabled = !S.canRestoreStreet();
    }

    /* koleksiyon + davet */
    setText(el.albumTitle, L('album'));
    setText(el.albumHint, L('albumHint'));
    renderCollection(state);
    setText(el.inviteTitle, L('inviteTitle'));
    setText(el.inviteHint, L('inviteHint'));

    setText(el.musicButton, '♫ ' + L(state.musicEnabled ? 'musicOn' : 'musicOff'));
    setText(el.shuffleButton, '🎲 ' + L('shuffle'));
    setText(el.restartButton, L('restart'));

    if (!state.musicEnabled) stopMusic();
  }

  /* ---------------- etkileşim ---------------- */

  function onTileClick(event) {
    var index = Number(event.currentTarget.dataset.index);
    var points = S.tapCell(index);
    if (points > 0) { TG.haptic('light'); chime('merge'); A.merge(); }
    else TG.haptic('soft');
  }

  function onHarvest() {
    if (S.harvestLeaf()) { TG.haptic('soft'); chime('score'); }
    else TG.haptic('warning');
    playMusic();
  }

  function onDeliver() {
    if (S.deliverOrder() > 0) { TG.haptic('success'); chime('score'); A.event('order'); }
    else TG.haptic('error');
    playMusic();
  }

  function onRestore() {
    if (S.restoreStreet()) { TG.haptic('success'); chime('score'); A.event('street'); }
    else TG.haptic('warning');
  }

  function onShuffle() {
    if (S.shuffleBoard()) { TG.haptic('soft'); chime('score'); }
    else TG.haptic('warning');
  }

  function onRestart() {
    if (global.confirm(L('confirmRestart'))) {
      S.reset();
      TG.haptic('warning');
    }
  }

  function onLang() { S.nextLanguage(); }

  function onMusic() {
    S.toggleMusic();
    if (S.get().musicEnabled) playMusic(); else stopMusic();
  }

  function onAlbumToggle() {
    el.album.classList.toggle('is-open');
    TG.haptic('soft');
  }

  /* Bot hazır olunca: 'https://t.me/AkariYokochoBot'. Boşsa site adresi kullanılır. */
  var BOT_LINK = '';

  function shareLink() {
    var id = TG.userId() || '';
    var ref = id ? 'ref_' + id : '';
    if (BOT_LINK) return BOT_LINK + (ref ? '?startapp=' + ref : '');
    var base = global.location.origin + global.location.pathname;
    return ref ? base + '?start=' + ref : base;
  }

  function onShare() {
    var state = S.get();
    var progress = L('shareProgress', state.streetLevel, E.STREET_MAX_LEVEL, state.streak);
    TG.share(shareLink(), L('shareText') + ' — ' + progress);
    A.event('share');
  }

  /* ---------------- başlat ---------------- */

  function cacheNodes() {
    el.title = document.getElementById('title');
    el.subtitle = document.getElementById('subtitle');
    el.langButton = document.getElementById('lang-button');
    el.shareButton = document.getElementById('share-button');
    el.welcome = document.getElementById('welcome');
    el.streakChip = document.getElementById('streak-chip');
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
    el.dailyTitle = document.getElementById('daily-title');
    el.dailyStreak = document.getElementById('daily-streak');
    el.questList = document.getElementById('quest-list');
    el.streetLabel = document.getElementById('street-label');
    el.chapterName = document.getElementById('chapter-name');
    el.chapterProgress = document.getElementById('chapter-progress');
    el.streetValue = document.getElementById('street-value');
    el.streetBar = document.getElementById('street-bar');
    el.streetHint = document.getElementById('street-hint');
    el.restoreButton = document.getElementById('restore-button');
    el.album = document.getElementById('album');
    el.albumTitle = document.getElementById('album-title');
    el.albumHint = document.getElementById('album-hint');
    el.albumCount = document.getElementById('album-count');
    el.albumToggle = document.getElementById('album-toggle');
    el.collectionGrid = document.getElementById('collection-grid');
    el.inviteTitle = document.getElementById('invite-title');
    el.inviteHint = document.getElementById('invite-hint');
    el.inviteButton = document.getElementById('invite-button');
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
    el.albumToggle.addEventListener('click', onAlbumToggle);
    el.inviteButton.addEventListener('click', onShare);
  }

  function start() {
    TG.init();
    A.init({ lang: code() });
    cacheNodes();
    buildBoard();
    buildQuestRows();
    buildCollection();
    bind();
    setupAudio();

    var name = TG.firstName();
    el.welcome.textContent = name ? L('welcome') + ', ' + name : '';

    S.subscribe(render);

    /* İlk açılış: Telegram/cihaz diline göre başla (kayıt varsa dile dokunma). */
    var hasSave = false;
    try { hasSave = !!global.localStorage.getItem('akari_yokocho_save_v1'); } catch (e) {}
    if (!hasSave) {
      var deviceLang = (TG.languageCode() || 'en').slice(0, 2);
      S.setLanguage(deviceLang === 'ja' ? 'ja' : (deviceLang === 'tr' ? 'tr' : 'en'));
    }

    S.load(function () {
      render(S.get());
      A.session();
    });

    setInterval(function () { S.tickEnergy(); render(S.get()); }, 1000);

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
