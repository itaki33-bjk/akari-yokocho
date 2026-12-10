/* Akari Yokocho (web) — kural, günlük döngü, koleksiyon ve kayıt testleri.
   Çalıştırma: node test/engine.test.mjs */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function makeContext(startParam = '') {
  const ctx = {
    console, setTimeout, clearTimeout, setInterval, Date, Math, JSON, Number, Array, Object,
    localStorage: {
      store: new Map(),
      getItem(k) { return this.store.has(k) ? this.store.get(k) : null; },
      setItem(k, v) { this.store.set(k, String(v)); },
      removeItem(k) { this.store.delete(k); }
    }
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  ctx.navigator = { language: 'ja-JP' };
  ctx.location = { search: '' };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(root, 'js/engine.js'), 'utf8'), ctx, { filename: 'engine.js' });

  ctx.YokochoTg = {
    available: false,
    init() {},
    firstName() { return ''; },
    languageCode() { return 'ja'; },
    userId() { return '4242'; },
    startParam() { return startParam; },
    haptic() {},
    save(payload) { ctx.localStorage.setItem('akari_yokocho_save_v1', payload); },
    load(done) { done(ctx.localStorage.getItem('akari_yokocho_save_v1')); },
    share() {}
  };
  vm.runInContext(fs.readFileSync(path.join(root, 'js/state.js'), 'utf8'), ctx, { filename: 'state.js' });
  return ctx;
}

const ctx = makeContext();
const E = ctx.YokochoEngine;
const S = ctx.YokochoState;

const results = [];
function test(name, fn) {
  try { fn(); results.push(['PASS', name]); }
  catch (err) { results.push(['FAIL', name + ' → ' + err.message]); }
}

/* ---------- motor ---------- */

test('aynı seviye iki öğe bir üst seviyeye çıkar, bir slot boşalır', () => {
  const r = E.merge([1, 1, 0, null], 0, 1);
  assert.deepEqual(r.board, [2, null, 0, null]);
  assert.equal(r.createdTier, 2);
});

test('farklı seviyeler birleşmez, giriş değişmez', () => {
  const board = [1, 2, null];
  assert.equal(E.merge(board, 0, 1), null);
  assert.deepEqual(board, [1, 2, null]);
});

test('maksimum seviye (5) birleşmez', () => {
  assert.equal(E.merge([5, 5], 0, 1), null);
});

test('sipariş teslimi istenen öğeyi tüketir, 25+tier*10 verir', () => {
  const r = E.deliverOrder([2, 1, null], 0, 2);
  assert.deepEqual(r.board, [null, 1, null]);
  assert.equal(r.coinsAwarded, 45);
  assert.equal(E.deliverOrder([4], 0, 4).coinsAwarded, 65);
});

test('taze tahta 25 hücre, birleşme ve hamle içerir', () => {
  const board = E.freshBoard();
  assert.equal(board.length, 25);
  assert.equal(E.hasMerge(board), true);
  assert.equal(E.hasMove(board), true);
});

test('karıştırma öğeleri ve boş slotları korur', () => {
  const board = [0, null, 1, 2, null, 3];
  const shuffled = E.shuffle(board, () => 0.5);
  assert.deepEqual(shuffled.map((v) => v === null), board.map((v) => v === null));
  assert.deepEqual([...shuffled.filter((v) => v !== null)].sort(), [...board.filter((v) => v !== null)].sort());
});

test('tamamen dolu ve maks seviye tahtada hamle yok', () => {
  assert.equal(E.hasMove(Array.from({ length: 25 }, () => 5)), false);
});

test('sokak 12 aşama, 3 bölüm; fiyatlar artarak biter', () => {
  assert.equal(E.STREET_MAX_LEVEL, 12);
  assert.equal(E.CHAPTER_SIZE, 4);
  assert.equal(E.streetCost(0), 100);
  assert.equal(E.streetCost(4), 300);
  assert.equal(E.streetCost(11), 1100);
  assert.equal(E.streetCost(12), null);
  assert.equal(E.chapterOf(0), 0);
  assert.equal(E.chapterOf(3), 0);
  assert.equal(E.chapterOf(4), 1);
  assert.equal(E.chapterOf(11), 2);
});

test('sipariş isteği büyür: 2 → 3 → 3/4', () => {
  assert.equal(E.requestedTierFor(0), 2);
  assert.equal(E.requestedTierFor(3), 2);
  assert.equal(E.requestedTierFor(4), 3);
  assert.equal(E.requestedTierFor(9), 3);
  assert.equal(E.requestedTierFor(10), 3);
  assert.equal(E.requestedTierFor(11), 4);
});

/* ---------- durum ---------- */

function freshSave(extra = {}) {
  return Object.assign({
    board: Array(25).fill(null),
    coins: 0, energy: 20, ordersCompleted: 0, streetLevel: 0, lastRegenAt: 0, language: 'en'
  }, extra);
}

test('tapCell birleşince seviye*12 puan döner ve kart açılır', () => {
  S.applySave(freshSave({ board: [1, 1, ...Array(23).fill(null)] }));
  S.tapCell(0);
  assert.equal(S.tapCell(1), 24);
  assert.equal(S.get().board[0], 2);
  assert.equal(S.get().selectedIndex, null);
  assert.equal(S.get().stats.merges, 1);
  assert.ok(S.get().collection.includes('first_merge'));
});

test('boş hücreye dokunmak seçimi temizler', () => {
  S.applySave(freshSave({ board: [0, null, ...Array(23).fill(null)] }));
  S.tapCell(0);
  assert.equal(S.get().selectedIndex, 0);
  S.tapCell(1);
  assert.equal(S.get().selectedIndex, null);
});

test('hasat enerji düşürür, ilk boş slota yaprak koyar', () => {
  S.applySave(freshSave({ energy: 5 }));
  assert.equal(S.harvestLeaf(), true);
  assert.equal(S.get().energy, 4);
  assert.equal(S.get().board[0], 0);
  assert.equal(S.get().stats.harvests, 1);
});

test('enerji yoksa hasat reddedilir', () => {
  S.applySave(freshSave({ energy: 0 }));
  assert.equal(S.harvestLeaf(), false);
  assert.equal(S.get().lastAction, 'no_energy');
});

test('sipariş teslimi kazanç, +4 enerji ve doğru sonraki istek', () => {
  S.applySave(freshSave({ board: [3, ...Array(24).fill(null)], energy: 10 }));
  assert.equal(S.deliverOrder(), 45);
  assert.equal(S.get().coins, 45);
  assert.equal(S.get().energy, 14);
  assert.equal(S.get().ordersCompleted, 1);
  assert.equal(S.get().requestedTier, 2);
  assert.equal(S.deliverOrder(), 0);
  assert.equal(S.get().lastAction, 'order_missing');
});

test('sokak onarımı parayı düşürür, seviyeyi artırır', () => {
  S.applySave(freshSave({ coins: 120 }));
  assert.equal(S.restoreStreet(), true);
  assert.equal(S.get().coins, 20);
  assert.equal(S.get().streetLevel, 1);
  assert.equal(S.restoreStreet(), false);
  assert.equal(S.get().lastAction, 'street_locked');
});

test('enerji 2 dakikada 1 yenilenir, kapalı süre sayılır', () => {
  const now = 10_000_000;
  S.applySave(freshSave({ energy: 10, lastRegenAt: now }));
  S.tickEnergy(now + 60_000);
  assert.equal(S.get().energy, 10);
  S.tickEnergy(now + 240_000);
  assert.equal(S.get().energy, 12);
  S.tickEnergy(now + 8_000_000);
  assert.equal(S.get().energy, 30);
  assert.equal(S.get().lastRegenAt, 0);
});

test('dolu tahta + birleşme varsa karıştırma reddedilir', () => {
  S.applySave(freshSave({ board: Array.from({ length: 25 }, (_, i) => (i < 2 ? 0 : 5)) }));
  assert.equal(S.shuffleBoard(), false);
});

test('günlük görev: ilerleme sayar, ödül bir kez alınır', () => {
  S.applySave(freshSave({ board: Array(25).fill(null), energy: 20 }));
  for (let i = 0; i < 6; i++) {
    const live = S.get();
    live.board[0] = 0;
    live.board[1] = 0;
    live.selectedIndex = null;
    S.tapCell(0);
    S.tapCell(1);
  }
  const info = S.questState('merge');
  assert.equal(info.progress, 6);
  assert.equal(info.ready, true);
  const before = S.get().coins;
  assert.equal(S.claimQuest('merge'), true);
  assert.equal(S.get().coins, before + 40);
  assert.equal(S.claimQuest('merge'), false);
});

test('günlük seri: ilk gün 1, ertesi gün 2, boşluktan sonra 1 + enerji bonusu', () => {
  const d1 = new Date(2026, 11, 10, 9, 0, 0).getTime();
  const d2 = new Date(2026, 11, 11, 9, 0, 0).getTime();
  const d5 = new Date(2026, 11, 15, 9, 0, 0).getTime();

  S.applySave(freshSave({ energy: 10, lastPlayDate: '', dailyBonusDay: '' }));
  S.dailyLifecycle(d1);
  assert.equal(S.get().streak, 1);
  assert.equal(S.get().energy, 13);

  S.dailyLifecycle(d2);
  assert.equal(S.get().streak, 2);

  S.dailyLifecycle(d5);
  assert.equal(S.get().streak, 1);
});

test('gün değişince görevler sıfırlanır', () => {
  const d1 = new Date(2026, 11, 10, 9, 0, 0).getTime();
  const d2 = new Date(2026, 11, 11, 9, 0, 0).getTime();
  S.applySave(freshSave({ lastPlayDate: '', dailyBonusDay: '' }));
  S.dailyLifecycle(d1);
  S.tapCell(0);
  S.applySave(Object.assign(JSON.parse(JSON.stringify(S.get())), { board: [0, 0, ...Array(23).fill(null)] }));
  S.tapCell(0); S.tapCell(1);
  assert.ok(S.questState('merge').progress >= 1);
  S.dailyLifecycle(d2);
  assert.equal(S.questState('merge').progress, 0);
});

test('koleksiyon: seviye ve seri kartları açılır', () => {
  S.applySave(freshSave({ stats: { merges: 10, harvests: 0, maxTier: 4, questsClaimed: 0 }, streak: 3, lastPlayDate: S.dayKey() }));
  S.setLanguage('en');
  S.restoreStreet(); // para yok → etkisiz
  S.applySave(freshSave({ coins: 500, stats: { merges: 10, harvests: 0, maxTier: 4, questsClaimed: 0 }, streak: 3, lastPlayDate: S.dayKey() }));
  S.load(() => {});
  // koleksiyon kontrolü load içinde çalışır
  const col = S.get().collection;
  assert.ok(col.includes('tier3') && col.includes('tier4'), 'tier kartları açılmalı: ' + col.join(','));
  assert.ok(col.includes('streak3'), 'streak3 açılmalı');
});

test('dil döngüsü ja → en → tr → ja', () => {
  S.applySave(freshSave({ language: 'ja' }));
  S.nextLanguage(); assert.equal(S.get().language, 'en');
  S.nextLanguage(); assert.equal(S.get().language, 'tr');
  S.nextLanguage(); assert.equal(S.get().language, 'ja');
});

test('kayıt yazılıp geri yüklenebilir (yeni alanlarla)', () => {
  S.applySave(freshSave({ coins: 77, streetLevel: 2, ordersCompleted: 4, language: 'tr', streak: 5 }));
  S.save();
  const saved = ctx.localStorage.getItem('akari_yokocho_save_v1');
  assert.ok(saved.includes('"coins":77'));
  assert.ok(saved.includes('"language":"tr"'));
  S.applySave(freshSave({ coins: 3 }));
  assert.equal(S.get().coins, 3);
  S.applySave(saved);
  assert.equal(S.get().coins, 77);
  assert.equal(S.get().streetLevel, 2);
  assert.equal(S.get().streak, 5);
  assert.equal(S.get().language, 'tr');
});

test('bozuk kayıt oyunu kilitlemez', () => {
  assert.equal(S.applySave('{bozuk json'), false);
  assert.equal(S.applySave({ board: [1, 2], coins: 'x' }), true);
  assert.equal(S.get().board.length, 25);
});

/* ---------- davet ---------- */

test('davet linkiyle gelen oyuncu +5 enerji alır (bir kez)', () => {
  const refCtx = makeContext('ref_999');
  refCtx.localStorage.setItem('akari_yokocho_save_v1', JSON.stringify({
    board: Array(25).fill(null), coins: 0, energy: 10, ordersCompleted: 0, streetLevel: 0,
    language: 'en', lastRegenAt: 0, lastPlayDate: refCtx.YokochoState.dayKey(), dailyBonusDay: refCtx.YokochoState.dayKey()
  }));
  let done = false;
  refCtx.YokochoState.load(() => { done = true; });
  assert.equal(done, true);
  assert.equal(refCtx.YokochoState.get().energy, 15);
  assert.equal(refCtx.YokochoState.get().invitedBy, '999');
});

const failed = results.filter((r) => r[0] === 'FAIL');
for (const [status, name] of results) console.log(`${status === 'PASS' ? '✓' : '✗'} ${name}`);
console.log(`\n${results.length - failed.length}/${results.length} test geçti`);
process.exit(failed.length ? 1 : 0);
