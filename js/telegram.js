/* Telegram Mini App köprüsü.
   Telegram içinde açıldığında WebApp API'sini kullanır, tarayıcıda sessizce devre dışı kalır. */
(function (global) {
  'use strict';

  var tg = global.Telegram && global.Telegram.WebApp ? global.Telegram.WebApp : null;
  var available = !!(tg && tg.initData !== undefined);

  function call(name, arg) {
    if (!available || typeof tg[name] !== 'function') return undefined;
    try { return tg[name](arg); } catch (e) { return undefined; }
  }

  function init() {
    if (!available) return;
    call('ready');
    call('expand');
    call('disableVerticalSwipes');
    call('setHeaderColor', '#FFF0DA');
    call('setBackgroundColor', '#EBD2B5');
    if (typeof tg.enableClosingConfirmation === 'function') {
      // oyun sırasında yanlışlıkla kapatmayı azaltır
      call('enableClosingConfirmation');
    }
    var theme = tg.themeParams || {};
    document.documentElement.dataset.tgTheme = tg.colorScheme || 'light';
    if (theme.header_bg_color) document.documentElement.style.setProperty('--tg-header', theme.header_bg_color);
  }

  function user() {
    if (!available) return null;
    return (tg.initDataUnsafe && tg.initDataUnsafe.user) || null;
  }

  function firstName() {
    var u = user();
    return u && u.first_name ? u.first_name : '';
  }

  function languageCode() {
    if (!available) return (navigator.language || 'ja').slice(0, 2);
    var u = user();
    return (u && u.language_code ? u.language_code : (navigator.language || 'ja')).slice(0, 2);
  }

  function userId() {
    var u = user();
    return u && u.id ? String(u.id) : '';
  }

  /* ?startapp=ref_123 veya ?start=ref_123 → 'ref_123' (tarayıcıda da çalışır). */
  function startParam() {
    if (available) {
      var unsafe = tg.initDataUnsafe || {};
      if (unsafe.start_param) return String(unsafe.start_param);
    }
    try {
      var params = new URLSearchParams(global.location.search || '');
      return params.get('startapp') || params.get('start') || '';
    } catch (e) {
      return '';
    }
  }

  /* Hafif dokunma geri bildirimi (desteklenmeyen istemcilerde sessiz geçer). */
  function haptic(style) {
    if (!available) return;
    var hf = tg.HapticFeedback;
    if (!hf) return;
    try {
      if (style === 'success') hf.notificationOccurred('success');
      else if (style === 'warning') hf.notificationOccurred('warning');
      else if (style === 'error') hf.notificationOccurred('error');
      else hf.impactOccurred('medium');
    } catch (e) { /* yoksay */ }
  }

  /* Kayıt: Telegram CloudStorage varsa oraya (cihazlar arası), yoksa localStorage. */
  var CLOUD_KEY = 'akari_yokocho_save_v1';

  function saveLocal(payload) {
    try { global.localStorage.setItem(CLOUD_KEY, payload); } catch (e) { /* kota */ }
  }

  function loadLocal() {
    try { return global.localStorage.getItem(CLOUD_KEY); } catch (e) { return null; }
  }

  function cloudSupported() {
    return available && tg.CloudStorage &&
      typeof tg.CloudStorage.setItem === 'function' &&
      typeof tg.CloudStorage.getItem === 'function';
  }

  function saveCloud(payload, done) {
    saveLocal(payload);
    if (!cloudSupported()) { if (done) done(false); return; }
    try {
      tg.CloudStorage.setItem(CLOUD_KEY, payload, function (err) { if (done) done(!err); });
    } catch (e) { if (done) done(false); }
  }

  function loadCloud(done) {
    var local = loadLocal();
    if (!cloudSupported()) { done(local); return; }
    try {
      tg.CloudStorage.getItem(CLOUD_KEY, function (err, value) {
        if (err || !value) { done(local); return; }
        // bulut kaydı daha yeniyse onu kullan
        try {
          var cloud = JSON.parse(value);
          var cached = local ? JSON.parse(local) : null;
          if (!cached || (cloud.savedAt || 0) >= (cached.savedAt || 0)) { done(value); return; }
        } catch (e) { /* bozuk kayıt: yerel kalsın */ }
        done(local);
      });
    } catch (e) { done(local); }
  }

  function share(url, text) {
    var link = 'https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text);
    if (available && typeof tg.openTelegramLink === 'function') {
      try { tg.openTelegramLink(link); return; } catch (e) { /* aşağı düş */ }
    }
    global.open(link, '_blank');
  }

  global.YokochoTg = {
    available: available,
    init: init,
    firstName: firstName,
    languageCode: languageCode,
    userId: userId,
    startParam: startParam,
    haptic: haptic,
    save: saveCloud,
    load: loadCloud,
    share: share,
    raw: tg
  };
})(window);
