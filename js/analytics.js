/* Tea Lane (灯り横丁) — hafif olay ölçümü (cPanel/PHP ucu).
   Uç tanımlı değilse hiçbir istek yapmaz; oyun çevrimdışı da çalışır. */
(function (global) {
  'use strict';

  /* Yayına alınca doldur: 'https://<alan-adin>/akari/api/track.php' */
  var ENDPOINT = '';

  var uid = '';
  var lang = 'en';
  var enabled = false;
  var mergeCounter = 0;
  var sessionKey = 'akari_session_day';

  function localId() {
    try {
      var key = 'akari_guest_id';
      var id = localStorage.getItem(key);
      if (!id) {
        id = 'g_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
        localStorage.setItem(key, id);
      }
      return id;
    } catch (e) {
      return 'g_anon';
    }
  }

  function init(options) {
    var opts = options || {};
    uid = opts.uid || (global.YokochoTg && global.YokochoTg.userId ? global.YokochoTg.userId() : '') || localId();
    lang = opts.lang || 'en';
    if (opts.endpoint !== undefined) ENDPOINT = opts.endpoint;
    enabled = !!ENDPOINT;
  }

  function setLang(code) { lang = code || 'en'; }

  function send(event) {
    if (!enabled) return;
    var payload = JSON.stringify({ uid: uid, event: event, lang: lang, v: 2 });
    try {
      if (navigator.sendBeacon) {
        var blob = new Blob([payload], { type: 'application/json' });
        if (navigator.sendBeacon(ENDPOINT, blob)) return;
      }
    } catch (e) { /* fetch'e düş */ }
    try {
      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
        mode: 'cors'
      }).catch(function () {});
    } catch (e) { /* ölçüm asla oyunu bozmaz */ }
  }

  /* Günde bir kez "session" — D1/D7 hesabı bunun üzerinden yapılır. */
  function session() {
    if (!enabled) return;
    var today = new Date().toISOString().slice(0, 10);
    try {
      if (localStorage.getItem(sessionKey) === today) return;
      localStorage.setItem(sessionKey, today);
    } catch (e) { /* özel mod */ }
    send('session');
  }

  /* Birleşmeleri örnekle: her 10 birleşmede 1 olay (trafiği şişirmemek için). */
  function merge() {
    mergeCounter += 1;
    if (mergeCounter % 10 === 0) send('merge');
  }

  global.YokoAnalytics = {
    init: init,
    setLang: setLang,
    session: session,
    event: send,
    merge: merge,
    enabled: function () { return enabled; },
    setEndpoint: function (url) { ENDPOINT = url || ''; enabled = !!ENDPOINT; }
  };
})(window);
