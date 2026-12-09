'use strict';
/* Само в приложението за Android. В браузър файлът не прави нищо. */
if (NATIVE) {
  const nat = (m, o = {}) => { const r = JSON.parse(prompt('jabka:' + JSON.stringify({ m, ...o })) || 'null'); if (r?.err) throw Error(r.err); return r; };
  const b64 = async b => { const a = new Uint8Array(await b.arrayBuffer()); let t = ''; for (let i = 0; i < a.length; i += 8192) t += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(t); };
  const push = async (name, blob) => { const id = nat('fbegin', { name, type: blob.type || 'application/octet-stream' }); for (let i = 0; i < blob.size; i += 300000) nat('fadd', { id, d: await b64(blob.slice(i, i + 300000)) }); return id; };
  download = async (n, b) => { try { if (nat('fsave', { id: await push(n, b) }) === 1) toast('Записано в „Изтегляния“: ' + n); } catch (e) { toast('Файлът не се записа: ' + e.message); } };
  shareText = async (text, files = []) => { const ids = []; for (const f of files) ids.push(await push(f.name, f)); nat('share', { text, files: ids }); return true; };
  window.open = u => { if (/^https:/.test(u)) nat('open', { u }); return null; };
  A.reg = (id, k) => nat('reg', { id, k, plate: car(id).plate });
  A.vigOpen = id => nat('reg', { id, k: 'vignette', plate: car(id).plate });
  A.notif = () => nat('notif');
  window.natSharedCheck = async () => { const s = nat('shared'); if (!s) return; try { const b = await (await fetch('shared/' + s.id)).blob(); await sharedDoc(new File([b], s.type === 'application/pdf' ? 'doc.pdf' : 'doc.jpg', { type: s.type })); } catch { toast('Споделеният файл не се отвори.'); } };
  window.natNotif = () => nat('notifState') === 1;
  window.onSaved = () => nat('dues', { list: allDues().filter(d => d.date).map(d => ({ n: d.name, c: carName(d.car), d: d.date })) });
  window.jabkaReg = async (id, k, text) => {
    const c = car(id); if (!c) return; const r = readReg(k, text);
    // прегледът и застраховката се записват направо, ако в резултата е номерът на колата и има дата
    if ((k === 'inspection' || k === 'go') && r.date && normPlate(text.replace(/\s/g, '')).includes(c.plate)) {
      c.due ||= {}; c.due[k] = r.date; (c.chk ||= {})[k] = today(); (c.how ||= {})[k] = 'reg'; if (r.vin && !c.vin) { c.vin = r.vin; c.make ||= vinInfo(r.vin).make; }
      await save(); await render(true); toast((k === 'go' ? 'Застраховката „Гражданска отговорност“' : 'Прегледът') + ' е записан' + (k === 'go' ? 'а' : '') + ' до ' + fd(r.date)); return;
    }
    if (!r.date) toast('Не намерих дата. Въведи я ръчно.');
    regForm(id, k, r);
  };
}
