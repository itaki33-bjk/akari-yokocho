/* 灯り横丁 — oyun durumu, enerji yenilenmesi ve kayıt.
   Kotlin YokochoViewModel + YokochoRepository davranışının birebir portu. */
(function (global) {
  'use strict';

  var E = global.YokochoEngine;
  var TG = global.YokochoTg;

  var STARTING_ENERGY = 18;
  var MAX_ENERGY = 30;
  var ENERGY_REGEN_MS = 120000; // 2 dakikada 1 enerji
  var SAVE_VERSION = 1;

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
    next.requestedTier = data.requestedTier === 3 ? 3 : 2;
    next.streetLevel = Math.min(E.STREET_MAX_LEVEL, Math.max(0, Number(data.streetLevel) || 0));
    next.lastRegenAt = Number(data.lastRegenAt) || 0;
    next.language = data.language === 'en' ? 'en' : 'ja';
    next.musicEnabled = data.musicEnabled !== false;
    next.savedAt = Number(data.savedAt) || 0;
    state = next;
    return true;
  }

  function load(done) {
    TG.load(function (raw) {
      if (raw) applySave(raw);
      tickEnergy();
      emit();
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
    state.requestedTier = state.ordersCompleted % 2 === 0 ? 2 : 3;
    state.lastAction = 'order_complete';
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

  function toggleLanguage() {
    state.language = state.language === 'ja' ? 'en' : 'ja';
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
    emit(); scheduleSave();
  }

  /* ---------- yardımcılar ---------- */

  function regenHint(now) {
    var ja = state.language === 'ja';
    if (state.energy >= MAX_ENERGY) return ja ? '満タン' : 'FULL';
    if (state.lastRegenAt <= 0) return '…';
    var remaining = Math.max(0, ENERGY_REGEN_MS - ((now || Date.now()) - state.lastRegenAt));
    var totalSeconds = Math.floor(remaining / 1000);
    var time = Math.floor(totalSeconds / 60) + ':' + ('0' + (totalSeconds % 60)).slice(-2);
    return ja ? '次の1まで ' + time : 'next in ' + time;
  }

  global.YokochoState = {
    MAX_ENERGY: MAX_ENERGY,
    ENERGY_REGEN_MS: ENERGY_REGEN_MS,
    get: function () { return state; },
    subscribe: subscribe,
    load: load,
    save: function () { TG.save(serialise()); },
    streetCost: streetCost,
    canRestoreStreet: canRestoreStreet,
    hasMove: hasMove,
    regenHint: regenHint,
    tapCell: tapCell,
    harvestLeaf: harvestLeaf,
    deliverOrder: deliverOrder,
    restoreStreet: restoreStreet,
    shuffleBoard: shuffleBoard,
    tickEnergy: tickEnergy,
    toggleLanguage: toggleLanguage,
    toggleMusic: toggleMusic,
    reset: reset,
    applySave: applySave
  };
})(window);
