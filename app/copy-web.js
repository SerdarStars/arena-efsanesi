// Oyunun web dosyalarını uygulama paketine (www) kopyalar.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.join(__dirname, 'www');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const files = ['index.html', 'net.js', 'config.js', 'manifest.json', 'en.js'];
const dirs = ['icons', 'gizlilik', 'iletisim', 'img'];
// Firebase kütüphanesi uygulamanın içine gömülü (internetten indirilmez)
fs.cpSync(path.join(__dirname, 'vendor', 'fb'), path.join(out, 'fb'), { recursive: true });
for (const f of files) fs.copyFileSync(path.join(root, f), path.join(out, f));
for (const d of dirs) fs.cpSync(path.join(root, d), path.join(out, d), { recursive: true });
fs.mkdirSync(path.join(out, 'music'));
for (const f of fs.readdirSync(path.join(root, 'music'))) if (f.endsWith('.mp3')) fs.copyFileSync(path.join(root, 'music', f), path.join(out, 'music', f));
// uygulama içinde olduğunu oyuna bildir
const ix = path.join(out, 'index.html');
fs.writeFileSync(ix, fs.readFileSync(ix, 'utf8').replace('<head>', '<head><script>window.APPNATIVE="ios"</script>'));
console.log('www hazır');
