// iPhone katmanı: kayıtları cihazda saklar, bildirim kurar, görsel paylaşır. İnternete hiçbir veri göndermez.
import { Preferences } from '@capacitor/preferences';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Clipboard } from '@capacitor/clipboard';

const KEY = 'kayitlar', BKEY = 'hatirlatici';
let data = null, listener = null;
const load = (async () => { const { value } = await Preferences.get({ key: KEY }); data = value ? JSON.parse(value) : {}; })();
load.catch(() => {});
const emit = () => listener && listener({ docs: Object.values(data).map(d => ({ id: d.id, data: () => d })), metadata: { fromCache: false } });
const save = async change => {
  await load;
  const next = { ...data }; change(next);
  await Preferences.set({ key: KEY, value: JSON.stringify(next) });
  data = next; emit();
};
const db = {
  doc: p => { const id = p.split('/').pop(); return { set: o => save(d => { d[id] = JSON.parse(JSON.stringify(o)); }), delete: () => save(d => { delete d[id]; }) }; },
  collection: () => ({ onSnapshot: (ok, err) => { listener = ok; load.then(emit, err); } })
};
const downloads = {
  async save({ filename, data: blob }) {
    const b64 = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
    const { uri } = await Filesystem.writeFile({ path: filename, data: b64, directory: Directory.Cache });
    await Share.share({ files: [uri] });
    return { status: 'saved' };
  }
};
const ns = { db, user: { id: async () => 'cihaz' }, downloads };
window.claude = { use: async n => ns[n] ?? null };
Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: t => Clipboard.write({ string: t }) } });

// Hatırlatıcılar: her iş için 7 gün ve 1 gün önce saat 10.00
let list = [], on = false, timer = 0;
const btn = () => document.getElementById('ics');
const label = t => { const b = btn(); if (b) b.textContent = t || (on ? 'Hatırlatıcı açık' : 'Bana hatırlat'); };
async function plan() {
  const old = (await LocalNotifications.getPending()).notifications;
  if (old.length) await LocalNotifications.cancel({ notifications: old.map(n => ({ id: n.id })) });
  if (!on) return;
  const now = Date.now(), out = [];
  for (const a of list) for (const i of a.isler) for (const g of [7, 1]) {
    const [y, m, d] = i.t.split('-').map(Number), at = new Date(y, m - 1, d - g, 10);
    if (at > now) out.push({ title: a.ad, body: i.n + (g === 1 ? ' için son gün yarın.' : ' tarihine 7 gün kaldı.'), schedule: { at } });
  }
  out.sort((a, b) => a.schedule.at - b.schedule.at);
  const notifications = out.slice(0, 60).map((n, k) => ({ ...n, id: k + 1 })); // iOS en çok 64 bekleyen bildirim tutar
  if (notifications.length) await LocalNotifications.schedule({ notifications });
}
window.onDues = l => { list = l; clearTimeout(timer); timer = setTimeout(() => plan().catch(() => {}), 1200); };
addEventListener('click', async e => {
  if (!e.target.closest?.('#ics')) return;
  e.stopImmediatePropagation(); e.preventDefault();
  try {
    if (!on) { const p = await LocalNotifications.requestPermissions(); if (p.display !== 'granted') return label('Ayarlar’dan izin ver'); }
    on = !on; await Preferences.set({ key: BKEY, value: on ? '1' : '' }); await plan(); label();
  } catch { label('Kurulamadı, tekrar dene'); }
}, true);
addEventListener('DOMContentLoaded', () => { label(); Preferences.get({ key: BKEY }).then(r => { on = r.value === '1'; label(); }); });
