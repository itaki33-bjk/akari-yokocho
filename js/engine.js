/* 灯り横丁 — Akari Yokocho
   Saf oyun kuralları (Kotlin MergeEngine ile birebir aynı davranış). */
(function (global) {
  'use strict';

  var MAX_TIER = 5;
  var STREET_COSTS = [100, 150, 200, 250, 300];

  function merge(board, first, second) {
    if (first < 0 || first >= board.length) return null;
    if (second < 0 || second >= board.length) return null;
    if (first === second) return null;
    var firstTier = board[first];
    var secondTier = board[second];
    if (firstTier === null || firstTier === undefined) return null;
    if (secondTier === null || secondTier === undefined) return null;
    if (firstTier !== secondTier || firstTier >= MAX_TIER) return null;

    var changed = board.slice();
    changed[first] = firstTier + 1;
    changed[second] = null;
    return { board: changed, createdTier: firstTier + 1 };
  }

  function deliverOrder(board, itemIndex, requestedTier) {
    if (itemIndex < 0 || itemIndex >= board.length) return null;
    var tier = board[itemIndex];
    if (tier === null || tier === undefined) return null;
    if (tier < requestedTier) return null;
    var changed = board.slice();
    changed[itemIndex] = null;
    return { board: changed, coinsAwarded: 25 + requestedTier * 10 };
  }

  function freshBoard() {
    return [
      0, 0, 1, 0, 0,
      0, 1, 0, 0, 0,
      1, 0, null, 0, 1,
      0, 0, 1, 0, 0,
      0, null, 0, 1, 0
    ];
  }

  function hasMerge(board) {
    for (var i = 0; i < board.length; i++) {
      var tier = board[i];
      if (tier === null || tier === undefined || tier >= MAX_TIER) continue;
      var count = 0;
      for (var j = 0; j < board.length; j++) if (board[j] === tier) count++;
      if (count >= 2) return true;
    }
    return false;
  }

  function hasMove(board) {
    return board.indexOf(null) !== -1 || hasMerge(board);
  }

  /* Dolu karelerin içeriğini kendi aralarında karıştırır; boş kareler boş kalır. */
  function shuffle(board, random) {
    var rnd = random || Math.random;
    var filledSlots = [];
    for (var i = 0; i < board.length; i++) if (board[i] !== null && board[i] !== undefined) filledSlots.push(i);
    var items = filledSlots.map(function (slot) { return board[slot]; });
    for (var k = items.length - 1; k > 0; k--) {
      var r = Math.floor(rnd() * (k + 1));
      var tmp = items[k]; items[k] = items[r]; items[r] = tmp;
    }
    var changed = board.slice();
    filledSlots.forEach(function (slot, index) { changed[slot] = items[index]; });
    return changed;
  }

  function streetCost(level) {
    return level >= 0 && level < STREET_COSTS.length ? STREET_COSTS[level] : null;
  }

  global.YokochoEngine = {
    MAX_TIER: MAX_TIER,
    STREET_COSTS: STREET_COSTS,
    STREET_MAX_LEVEL: STREET_COSTS.length,
    merge: merge,
    deliverOrder: deliverOrder,
    freshBoard: freshBoard,
    hasMerge: hasMerge,
    hasMove: hasMove,
    shuffle: shuffle,
    streetCost: streetCost
  };
})(typeof window !== 'undefined' ? window : globalThis);
