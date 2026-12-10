/* 灯り横丁 — oyun durumu, enerji yenilenmesi, günlük seri/görevler, koleksiyon, kayıt.
   Kotlin YokochoViewModel portu + Telegram sürümü için eklenen retention katmanı. */
(function (global) {
  'use strict';

  var E = global.YokochoEngine;
  var TG = global.YokochoTg;

  var STARTING_ENERGY = 18;
  var MAX_ENERGY = 30;
  var ENERGY_REGEN_MS = 120000; // 2 dakikada 1 enerji
  var DAILY_ENERGY_BONUS = 3;
  var REFERRAL_ENERGY_BONUS = 5;
  var SAVE_VERSION = 2;

  /* Günlük 3 görev — her gün sıfırlanır. */
  var QUESTS = [
    { id: 'merge', target: 6, coins: 40, energy: 0 },
    { id: 'deliver', target: 2, coins: 60, energy: 0 },
    { id: 'harvest', target: 5, coins: 0, energy: 6 }
  ];

  /* Koleksiyon kartları — açılma koşulları saf veri. */
  var CARDS = [
    { id: 'first_merge', test: function (s) { return s.stats.merges >= 1; } },
    { id: 'tier3', test: function (s) { return s.stats.maxTier >= 3; } },
    { id: 'tier4', test: function (s) { return s.stats.maxTier >= 4; } },
    { id: 'tier5', test: function (s) { return s.stats.maxTier >= 5; } },
    { id: 'orders5', test: function (s) { return s.ordersCompleted >= 5; } },
    { id: 'orders15', test: function (s) { return s.ordersCompleted >= 15; } },
    { id: 'street3', test: function (s) { return s.streetLevel >= 3; } },
    { id: 'street8', test: function (s) { return s.streetLevel >= 8; } },
    { id: 'street_all', test: function (s) { return s.streetLevel >= E.STREET_MAX_LEVEL; } },
    { id: 'streak3', test: function (s) { return s.streak >= 3; } },
    { id: 'streak7', test: function (s) { return s.streak >= 7; } },
    { id: 'quests3', test: function (s) { return s.stats.questsClaimed >= 3; } }
  ];

  function dayKey(ts) {
    var d = new Date(ts || Date.now());
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }

  function yesterdayKey(now) {
    return dayKey((now || Date.now()) - 86400000);
  }

  function defaultQuests(date) {
    var progress = {};
    QUESTS.forEach(function (q) { progress[q.id] = 0; });
    return { date: date, progress: progress, claimed: [] };
  }

  function defaultState() {
    return {
      board: E.freshBoard(),
      selectedIndex: null,
      coins: 0,
      energy: STARTING_ENERGY,
      ordersCompleted: 0,
      requestedTier: 2,
      streetLevel: 0,
      lastRegenAt: 0,
      language: 'ja',
      musicEnabled: true,
      lastAction: 'welcome',
      /* retention katmanı */
      streak: 0,
      lastPlayDate: '',
      daily: defaultQuests(''),
      dailyBonusDay: '',
      stats: { merges: 0, harvests: 0, maxTier: 0, questsClaimed: 0 },
      collection: [],
      invitedBy: '',
      referralBonusDay: '',
      savedAt: 0
    };
  }

  var state = defaultState();
  var listeners = [];
  var saveTimer = null;

  function emit() {
    for (var i = 0; i < listeners.length; i++) listeners[i](state);
  }

  function subscribe(fn) { listeners.push(fn); }

  function streetCost() { return E.streetCost(state.streetLevel); }
  function canRestoreStreet() { var c = streetCost(); return c !== null && state.coins >= c; }
  function hasMove() { return E.hasMove(state.board); }
  function questById(id) {
    for (var i = 0; i < QUESTS.length; i++) if (QUESTS[i].id === id) return QUESTS[i];
    return null;
  }

  /* ---------- günlük döngü: seri + görev sıfırlama + günlük enerji ---------- */

  function dailyLifecycle(now) {
    var today = dayKey(now);
    if (state.lastPlayDate === today) return;

    if (state.lastPlayDate === yesterdayKey(now)) state.streak += 1;
    else state.streak = 1;
    state.lastPlayDate = today;

    if (state.daily.date !== today) state.daily = defaultQuests(today);

    if (state.dailyBonusDay !== today) {
      state.dailyBonusDay = today;
      state.energy = Math.min(MAX_ENERGY, state.energy + DAILY_ENERGY_BONUS);
      state.lastAction = 'daily_bonus';
    }
  }

  function addQuestProgress(id, amount) {
    var q = questById(id);
    if (!q) return;
    if (!state.daily || !state.daily.progress) state.daily = defaultQuests(dayKey());
    if ((state.daily.claimed || []).indexOf(id) !== -1) return;
    var current = state.daily.progress[id] || 0;
    state.daily.progress[id] = Math.min(q.target, current + (amount || 1));
  }

  function questState(id) {
    var q = questById(id);
    if (!q) return null;
    var progress = (state.daily.progress && state.daily.progress[id]) || 0;
    var claimed = (state.daily.claimed || []).indexOf(id) !== -1;
    return { quest: q, progress: progress, claimed: claimed, ready: progress >= q.target && !claimed };
  }

  function claimQuest(id) {
    var info = questState(id);
    if (!info || !info.ready) return false;
    state.daily.claimed.push(id);
    state.stats.questsClaimed += 1;
    if (info.quest.coins) state.coins += info.quest.coins;
    if (info.quest.energy) {
      var before = state.energy;
      state.energy = Math.min(MAX_ENERGY, state.energy + info.quest.energy);
      if (before >= MAX_ENERGY) state.lastRegenAt = Date.now();
    }
    state.lastAction = 'quest_claimed';
    checkCollection();
    emit(); scheduleSave();
    return true;
  }

  /* ---------- koleksiyon ---------- */

  function checkCollection() {
    var unlocked = [];
    CARDS.forEach(function (card) {
      var has = state.collection.indexOf(card.id) !== -1;
      if (!has && card.test(state)) unlocked.push(card.id);
    });
    if (unlocked.length) {
      state.collection = state.collection.concat(unlocked);
      var keep = ['merged', 'order_complete', 'street_restored', 'harvested', 'quest_claimed'];
      if (keep.indexOf(state.lastAction) === -1) state.lastAction = 'card_unlocked';
      return unlocked;
    }
    return [];
  }

  /* ---------- kayıt ---------- */

  function serialise() {
    state.savedAt = Date.now();
    return JSON.stringify({
      v: SAVE_VERSION,
      board: state.board,
      coins: state.coins,
      energy: state.energy,
      ordersCompleted: state.ordersCompleted,
      requestedTier: state.requestedTier,
      streetLevel: state.streetLevel,
      lastRegenAt: state.lastRegenAt,
      language: state.language,
      musicEnabled: state.musicEnabled,
      streak: state.streak,
      lastPlayDate: state.lastPlayDate,
      daily: state.daily,
      dailyBonusDay: state.dailyBonusDay,
      stats: state.stats,
      collection: state.collection,
      invitedBy: state.invitedBy,
      referralBonusDay: state.referralBonusDay,
      savedAt: state.savedAt
    });
  }

  function scheduleSave() {
    if (saveTimer) return;
    saveTimer = setTimeout(function () {
      saveTimer = null;
      TG.save(serialise());
    }, 400);
  }

  function normaliseBoard(board) {
    if (!Array.isArray(board) || board.length !== 25) return null;
    var ok = board.every(function (t) { return t === null || (typeof t === 'number' && t >= 0 && t <= E.MAX_TIER); });
    return ok ? board.slice() : null;
  }

  function applySave(raw) {
    var data;
    try { data = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { return false; }
    if (!data || typeof data !== 'object') return false;

    var next = defaultState();
    next.board = normaliseBoard(data.board) || E.freshBoard();
    next.coins = Math.max(0, Number(data.coins) || 0);
    next.energy = Math.min(MAX_ENERGY, Math.max(0, Number(data.energy) || 0));
    next.ordersCompleted = Math.max(0, Number(data.ordersCompleted) || 0);
    next.requestedTier = E.requestedTierFor(next.ordersCompleted);
    next.streetLevel = Math.min(E.STREET_MAX_LEVEL, Math.max(0, Number(data.streetLevel) || 0));
    next.lastRegenAt = Number(data.lastRegenAt) || 0;
    next.language = (data.language === 'en' || data.language === 'tr' || data.language === 'ja') ? data.language : 'ja';
    next.musicEnabled = data.musicEnabled !== false;
    next.streak = Math.max(0, Number(data.streak) || 0);
    next.lastPlayDate = typeof data.lastPlayDate === 'string' ? data.lastPlayDate : '';
    next.dailyBonusDay = typeof data.dailyBonusDay === 'string' ? data.dailyBonusDay : '';
    if (data.daily && typeof data.daily === 'object' && typeof data.daily.date === 'string') {
      var progress = {};
      QUESTS.forEach(function (q) {
        progress[q.id] = Math.min(q.target, Math.max(0, Number(data.daily.progress && data.daily.progress[q.id]) || 0));
      });
      next.daily = {
        date: data.daily.date,
        progress: progress,
        claimed: Array.isArray(data.daily.claimed)
          ? data.daily.claimed.filter(function (id) { return !!questById(id); })
          : []
      };
    }
    if (data.stats && typeof data.stats === 'object') {
      next.stats = {
        merges: Math.max(0, Number(data.stats.merges) || 0),
        harvests: Math.max(0, Number(data.stats.harvests) || 0),
        maxTier: Math.min(E.MAX_TIER, Math.max(0, Number(data.stats.maxTier) || 0)),
        questsClaimed: Math.max(0, Number(data.stats.questsClaimed) || 0)
      };
    }
    next.collection = Array.isArray(data.collection)
      ? data.collection.filter(function (id, i, arr) {
          return arr.indexOf(id) === i && CARDS.some(function (c) { return c.id === id; });
        })
      : [];
    next.invitedBy = typeof data.invitedBy === 'string' ? data.invitedBy : '';
    next.referralBonusDay = typeof data.referralBonusDay === 'string' ? data.referralBonusDay : '';
    next.savedAt = Number(data.savedAt) || 0;
    state = next;
    return true;
  }

  function load(done) {
    TG.load(function (raw) {
      if (raw) applySave(raw);

      /* Davet: ?startapp=ref_<id> ile gelen oyuncuya bir kez enerji bonusu. */
      var ref = TG.startParam ? TG.startParam() : '';
      if (ref && ref.indexOf('ref_') === 0 && !state.referralBonusDay) {
        var refId = ref.slice(4);
        var self = TG.userId ? TG.userId() : '';
        if (!self || String(self) !== refId) {
          state.invitedBy = refId;
          state.referralBonusDay = dayKey();
          state.energy = Math.min(MAX_ENERGY, state.energy + REFERRAL_ENERGY_BONUS);
          state.lastAction = 'referral_bonus';
        }
      }

      dailyLifecycle();
      tickEnergy();
      checkCollection();
      emit();
      scheduleSave();
      if (done) done();
    });
  }

  /* ---------- eylemler ---------- */

  function tapCell(index) {
    if (index < 0 || index >= state.board.length) return 0;
    if (state.board[index] === null) {
      state.selectedIndex = null;
      state.lastAction = 'welcome';
      emit(); scheduleSave();
      return 0;
    }
    if (state.selectedIndex === null) {
      state.selectedIndex = index;
      state.lastAction = 'selected';
      emit(); scheduleSave();
      return 0;
    }
    if (state.selectedIndex === index) {
      state.selectedIndex = null;
      state.lastAction = 'welcome';
      emit(); scheduleSave();
      return 0;
    }
    var merged = E.merge(state.board, state.selectedIndex, index);
    if (!merged) {
      state.selectedIndex = index;
      state.lastAction = 'cannot_merge';
      emit(); scheduleSave();
      return 0;
    }
    state.board = merged.board;
    state.selectedIndex = null;
    state.lastAction = 'merged';
    state.stats.merges += 1;
    if (merged.createdTier > state.stats.maxTier) state.stats.maxTier = merged.createdTier;
    addQuestProgress('merge', 1);
    checkCollection();
    emit(); scheduleSave();
    return merged.createdTier * 12;
  }

  function harvestLeaf() {
    if (state.energy <= 0) { state.lastAction = 'no_energy'; emit(); return false; }
    var emptySlot = state.board.indexOf(null);
    if (emptySlot < 0) { state.lastAction = 'board_full'; emit(); return false; }
    var startRegen = state.energy >= MAX_ENERGY ? Date.now() : state.lastRegenAt;
    state.board[emptySlot] = 0;
    state.energy -= 1;
    state.lastRegenAt = startRegen;
    state.selectedIndex = null;
    state.lastAction = 'harvested';
    state.stats.harvests += 1;
    addQuestProgress('harvest', 1);
    emit(); scheduleSave();
    return true;
  }

  function deliverOrder() {
    var index = -1;
    for (var i = 0; i < state.board.length; i++) {
      if (state.board[i] !== null && state.board[i] >= state.requestedTier) { index = i; break; }
    }
    if (index < 0) { state.lastAction = 'order_missing'; emit(); return 0; }

    var result = E.deliverOrder(state.board, index, state.requestedTier);
    if (!result) return 0;

    var startRegen = state.energy >= MAX_ENERGY ? Date.now() : state.lastRegenAt;
    state.board = result.board;
    state.selectedIndex = null;
    state.coins += result.coinsAwarded;
    state.energy = Math.min(MAX_ENERGY, state.energy + 4);
    state.lastRegenAt = startRegen;
    state.ordersCompleted += 1;
    state.requestedTier = E.requestedTierFor(state.ordersCompleted);
    state.lastAction = 'order_complete';
    addQuestProgress('deliver', 1);
    checkCollection();
    emit(); scheduleSave();
    return result.coinsAwarded;
  }

  function restoreStreet() {
    var cost = streetCost();
    if (cost === null || state.coins < cost) {
      state.lastAction = 'street_locked';
      emit();
      return false;
    }
    state.coins -= cost;
    state.streetLevel += 1;
    state.lastAction = 'street_restored';
    checkCollection();
    emit(); scheduleSave();
    return true;
  }

  function shuffleBoard() {
    // Orijinal davranış: tahta doluysa ve birleşme varsa karıştırmaya izin verilmez.
    if (state.board.indexOf(null) === -1 && E.hasMerge(state.board)) return false;
    state.board = E.shuffle(state.board);
    state.selectedIndex = null;
    state.lastAction = 'shuffled';
    emit(); scheduleSave();
    return true;
  }

  function tickEnergy(now) {
    var t = now || Date.now();
    if (state.energy >= MAX_ENERGY) {
      if (state.lastRegenAt !== 0) { state.lastRegenAt = 0; emit(); scheduleSave(); }
      return;
    }
    if (state.lastRegenAt <= 0) { state.lastRegenAt = t; emit(); return; }
    var elapsed = t - state.lastRegenAt;
    if (elapsed < ENERGY_REGEN_MS) return;
    var gained = Math.floor(elapsed / ENERGY_REGEN_MS);
    var newEnergy = Math.min(MAX_ENERGY, state.energy + gained);
    var remainder = newEnergy >= MAX_ENERGY ? 0 : elapsed % ENERGY_REGEN_MS;
    state.energy = newEnergy;
    state.lastRegenAt = newEnergy >= MAX_ENERGY ? 0 : t - remainder;
    if (newEnergy < MAX_ENERGY) state.lastAction = 'energy_refilled';
    emit(); scheduleSave();
  }

  var LANG_ORDER = ['ja', 'en', 'tr'];

  function nextLanguage() {
    var i = LANG_ORDER.indexOf(state.language);
    state.language = LANG_ORDER[(i + 1) % LANG_ORDER.length];
    emit(); scheduleSave();
  }

  function setLanguage(code) {
    if (LANG_ORDER.indexOf(code) === -1) return;
    if (state.language === code) return;
    state.language = code;
    emit(); scheduleSave();
  }

  function toggleMusic() {
    state.musicEnabled = !state.musicEnabled;
    emit(); scheduleSave();
  }

  function reset() {
    var language = state.language;
    var musicEnabled = state.musicEnabled;
    state = defaultState();
    state.language = language;
    state.musicEnabled = musicEnabled;
    state.lastRegenAt = Date.now();
    dailyLifecycle();
    emit(); scheduleSave();
  }

  /* ---------- yardımcılar ---------- */

  function regenHint(now, lang) {
    var code = lang || state.language;
    if (state.energy >= MAX_ENERGY) {
      return code === 'ja' ? '満タン' : (code === 'tr' ? 'DOLU' : 'FULL');
    }
    if (state.lastRegenAt <= 0) return '…';
    var remaining = Math.max(0, ENERGY_REGEN_MS - ((now || Date.now()) - state.lastRegenAt));
    var totalSeconds = Math.floor(remaining / 1000);
    var time = Math.floor(totalSeconds / 60) + ':' + ('0' + (totalSeconds % 60)).slice(-2);
    if (code === 'ja') return '次の1まで ' + time;
    if (code === 'tr') return 'sonraki ' + time;
    return 'next in ' + time;
  }

  global.YokochoState = {
    MAX_ENERGY: MAX_ENERGY,
    ENERGY_REGEN_MS: ENERGY_REGEN_MS,
    QUESTS: QUESTS,
    CARDS: CARDS,
    get: function () { return state; },
    subscribe: subscribe,
    load: load,
    save: function () { TG.save(serialise()); },
    streetCost: streetCost,
    canRestoreStreet: canRestoreStreet,
    hasMove: hasMove,
    regenHint: regenHint,
    questState: questState,
    claimQuest: claimQuest,
    dailyLifecycle: dailyLifecycle,
    dayKey: dayKey,
    tapCell: tapCell,
    harvestLeaf: harvestLeaf,
    deliverOrder: deliverOrder,
    restoreStreet: restoreStreet,
    shuffleBoard: shuffleBoard,
    tickEnergy: tickEnergy,
    nextLanguage: nextLanguage,
    setLanguage: setLanguage,
    toggleMusic: toggleMusic,
    reset: reset,
    applySave: applySave
  };
})(window);
