/* Akari Yokocho (web port) — kural ve durum testleri.
   Kotlin MergeEngineTest + YokochoViewModelTest ile aynı beklentiler.
   Çalıştırma: node test/engine.test.mjs */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function makeContext() {
  const ctx = {
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    Date,
    Math,
    JSON,
    Number,
    Array,
    Object,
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
  vm.createContext(ctx);
  for (const file of ['js/engine.js']) {
    vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), ctx, { filename: file });
  }
  // Telegram köprüsünü taklit et: bulut yok, yalnız yerel kayıt.
  ctx.YokochoTg = {
    available: false,
    init() {},
    firstName() { return ''; },
    languageCode() { return 'ja'; },
    haptic() {},
    save(payload) { ctx.localStorage.setItem('akari_yokocho_save_v1', payload); },
    load(done) { done(ctx.localStorage.getItem('akari_yokocho_save_v1')); },
    share() {}
  };
  for (const file of ['js/state.js']) {
    vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), ctx, { filename: file });
  }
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

/* ---------- MergeEngineTest ---------- */

test('aynı seviye iki öğe bir üst seviyeye çıkar ve bir slot boşalır', () => {
  const r = E.merge([1, 1, 0, null], 0, 1);
  assert.deepEqual(r.board, [2, null, 0, null]);
  assert.equal(r.createdTier, 2);
});

test('farklı seviyeler birleşmez, tahta değişmez', () => {
  const board = [1, 2, null];
  assert.equal(E.merge(board, 0, 1), null);
  assert.deepEqual(board, [1, 2, null]);
});

test('maksimum seviye (5) birleşmez', () => {
  assert.equal(E.merge([5, 5], 0, 1), null);
});

test('sipariş teslimi istenen öğeyi tüketir ve kazanç verir', () => {
  const r = E.deliverOrder([2, 1, null], 0, 2);
  assert.deepEqual(r.board, [null, 1, null]);
  assert.equal(r.coinsAwarded, 45);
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
  assert.equal(shuffled.length, board.length);
  assert.deepEqual(shuffled.map((v) => v === null), board.map((v) => v === null));
  assert.deepEqual([...shuffled.filter((v) => v !== null)].sort(), [...board.filter((v) => v !== null)].sort());
});

test('tamamen dolu ve maks seviye tahtada hamle yok', () => {
  assert.equal(E.hasMove(Array.from({ length: 25 }, () => 5)), false);
});

test('sokak fiyatları 50 artar, 5 aşamada biter', () => {
  assert.equal(E.streetCost(0), 100);
  assert.equal(E.streetCost(1), 150);
  assert.equal(E.streetCost(4), 300);
  assert.equal(E.streetCost(5), null);
  assert.equal(E.STREET_MAX_LEVEL, 5);
});

/* ---------- YokochoViewModelTest (davranış) ---------- */

test('tapCell birleşince seviye*12 puan döner', () => {
  S.applySave({ board: [1, 1, null, ...Array(22).fill(null)], language: 'ja' });
  S.tapCell(0);
  assert.equal(S.get().selectedIndex, 0);
  const points = S.tapCell(1);
  assert.equal(points, 2 * 12);
  assert.equal(S.get().board[0], 2);
  assert.equal(S.get().board[1], null);
  assert.equal(S.get().selectedIndex, null);
});

test('boş hücreye dokunmak seçimi temizler', () => {
  S.applySave({ board: [0, null, ...Array(23).fill(null)], language: 'ja' });
  S.tapCell(0);
  assert.equal(S.get().selectedIndex, 0);
  S.tapCell(1);
  assert.equal(S.get().selectedIndex, null);
});

test('hasat enerji düşürür ve ilk boş slota yaprak koyar', () => {
  S.applySave({ board: Array(25).fill(null), energy: 5, lastRegenAt: 0, language: 'ja' });
  assert.equal(S.harvestLeaf(), true);
  assert.equal(S.get().energy, 4);
  assert.equal(S.get().board[0], 0);
  assert.equal(S.get().board[1], null);
});

test('enerji yoksa hasat reddedilir', () => {
  S.applySave({ board: Array(25).fill(null), energy: 0, language: 'ja' });
  assert.equal(S.harvestLeaf(), false);
  assert.equal(S.get().lastAction, 'no_energy');
});

test('sipariş teslimi kazanç verir, enerji +4 ve sıradaki istek değişir', () => {
  S.applySave({ board: [3, null, ...Array(23).fill(null)], coins: 0, energy: 10, requestedTier: 2, language: 'ja' });
  const coins = S.deliverOrder();
  assert.equal(coins, 45);
  assert.equal(S.get().coins, 45);
  assert.equal(S.get().energy, 14);
  assert.equal(S.get().ordersCompleted, 1);
  assert.equal(S.get().requestedTier, 3); // 1. sipariş sonrası 3, 2. sonrası tekrar 2
  assert.equal(S.deliverOrder(), 0);
  assert.equal(S.get().lastAction, 'order_missing');
});

test('sokak onarımı parayı düşürür ve seviyeyi artırır', () => {
  S.applySave({ coins: 120, streetLevel: 0, language: 'ja' });
  assert.equal(S.restoreStreet(), true);
  assert.equal(S.get().coins, 20);
  assert.equal(S.get().streetLevel, 1);
  assert.equal(S.restoreStreet(), false);
  assert.equal(S.get().lastAction, 'street_locked');
});

test('enerji 2 dakikada 1 yenilenir, kapatılan süre de sayılır', () => {
  const now = 10_000_000;
  S.applySave({ energy: 10, lastRegenAt: now, language: 'ja' });
  S.tickEnergy(now + 60_000);
  assert.equal(S.get().energy, 10);
  S.tickEnergy(now + 240_000);          // 2 tam dilim
  assert.equal(S.get().energy, 12);
  S.tickEnergy(now + 8_000_000);        // uzun aradan sonra tavana kadar
  assert.equal(S.get().energy, 30);
  assert.equal(S.get().lastRegenAt, 0);
});

test('dolu tahta + birleşme varsa karıştırma reddedilir', () => {
  S.applySave({ board: Array.from({ length: 25 }, (_, i) => (i < 2 ? 0 : 5)), language: 'ja' });
  assert.equal(S.shuffleBoard(), false);
});

test('kayıt yazılıp geri yüklenebilir', () => {
  S.applySave({ coins: 77, energy: 12, streetLevel: 2, ordersCompleted: 4, requestedTier: 2, language: 'en' });
  S.save();
  const saved = ctx.localStorage.getItem('akari_yokocho_save_v1');
  assert.ok(saved && saved.includes('"coins":77'));
  S.applySave({ coins: 3, energy: 1, language: 'ja' });  // durumu boz
  assert.equal(S.get().coins, 3);
  S.applySave(saved);
  assert.equal(S.get().coins, 77);
  assert.equal(S.get().streetLevel, 2);
  assert.equal(S.get().language, 'en');
});

test('bozuk kayıt oyunu kilitlemez, taze tahtaya döner', () => {
  assert.equal(S.applySave('{bozuk json'), false);
  assert.equal(S.applySave({ board: [1, 2], coins: 'x' }), true);
  assert.equal(S.get().board.length, 25);
});

const failed = results.filter((r) => r[0] === 'FAIL');
for (const [status, name] of results) console.log(`${status === 'PASS' ? '✓' : '✗'} ${name}`);
console.log(`\n${results.length - failed.length}/${results.length} test geçti`);
process.exit(failed.length ? 1 : 0);
