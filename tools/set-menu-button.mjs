#!/usr/bin/env node
/* Akari Yokocho'yu bir Telegram botuna bağlar.
   Kullanım:
     BOT_TOKEN=123456:ABC... node tools/set-menu-button.mjs [url]
   Yaptığı: sohbet menüsüne "Oyun" adında Web App butonu ekler (setChatMenuButton).
   Geri almak için: BOT_TOKEN=... node tools/set-menu-button.mjs --reset */

const TOKEN = process.env.BOT_TOKEN;
const DEFAULT_URL = 'https://itaki33-bjk.github.io/akari-yokocho/';

if (!TOKEN) {
  console.error('BOT_TOKEN ortam değişkeni gerekli. Örnek:\n  BOT_TOKEN=123:abc node tools/set-menu-button.mjs');
  process.exit(1);
}

const reset = process.argv.includes('--reset');
const url = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : DEFAULT_URL;

const api = (method) => `https://api.telegram.org/bot${TOKEN}/${method}`;

async function call(method, body) {
  const res = await fetch(api(method), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await res.json();
  if (!data.ok) throw new Error(`${method}: ${data.description || res.status}`);
  return data.result;
}

const me = await call('getMe', {});
console.log(`Bot: @${me.username} (${me.first_name})`);

if (reset) {
  await call('setChatMenuButton', { menu_button: { type: 'default' } });
  console.log('Menü butonu varsayılana döndürüldü.');
  process.exit(0);
}

await call('setChatMenuButton', {
  menu_button: {
    type: 'web_app',
    text: 'Oyun',
    web_app: { url }
  }
});
console.log(`Menü butonu eklendi: "Oyun" → ${url}`);
console.log('Telegram\'da bota gir, sol alttaki butona dokun.');
console.log('Not: kullanıcılar ilk açılışta sohbeti yenilemeli (buton önbelleğe alınır).');
