// Показва правилните стъпки според телефона.
const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), and = /Android/.test(ua);
if (ios) { document.getElementById('and').hidden = true; if (/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua)) document.getElementById('notSafari').hidden = false; }
else if (and) document.getElementById('ios').hidden = true;
else document.getElementById('pc').hidden = false;
