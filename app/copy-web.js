// Web dosyalarını uygulama paketine (www) kopyalar; yazı tipi ve 3D kütüphane pakete gömülür.
const fs = require('fs'), path = require('path'), W = path.join(__dirname, 'www'), src = path.join(__dirname, '..', 'web'), nm = p => path.join(__dirname, 'node_modules', p);
fs.rmSync(W, { recursive: true, force: true }); fs.mkdirSync(path.join(W, 'fonts'), { recursive: true });
fs.copyFileSync(path.join(src, 'extra.js'), path.join(W, 'extra.js')); fs.copyFileSync(path.join(src, 'car.js'), path.join(W, 'car.js'));
fs.copyFileSync(nm('three/build/three.min.js'), path.join(W, 'three.min.js'));
let css = '';
for (const [f, n, ws] of [['barlow', 'Barlow', [400, 500, 600]], ['barlow-semi-condensed', 'Barlow Semi Condensed', [600, 700]]])
  for (const w of ws) for (const [sub, r] of [['latin-ext', 'U+0100-02BA,U+1E00-1E9F,U+20A0-20AB,U+20AD-20C0'], ['latin', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02DC,U+2000-206F,U+20AC,U+2122']]) {
    const file = `${f}-${sub}-${w}-normal.woff2`; fs.copyFileSync(nm(`@fontsource/${f}/files/${file}`), path.join(W, 'fonts', file));
    css += `@font-face{font-family:"${n}";font-weight:${w};src:url(fonts/${file}) format("woff2");unicode-range:${r}}`;
  }
let h = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
const rep = (a, b) => { const n = h.replace(a, () => b); if (n === h) throw new Error('Bulunamadı: ' + a); h = n; };
rep(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>/, `<style>${css}
html{-webkit-text-size-adjust:100%}body{-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none}
.top{padding-top:calc(12px + env(safe-area-inset-top))!important}#askBox{display:none!important}
#ov .ub{top:calc(30px + env(safe-area-inset-top))!important}#ov .sx{top:calc(84px + env(safe-area-inset-top))!important}</style><script src="native.bundle.js"></script>`);
rep('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'three.min.js');
rep('content="width=device-width,initial-scale=1"', 'content="width=device-width,initial-scale=1,viewport-fit=cover"');
rep(/<meta name="claude:search"[^>]*>/, '');
rep(/<div class="box span" id="askBox"[\s\S]*?Plakan gönderilmez\.<\/p><\/div>/, '<div id="askBox" hidden><textarea id="ask"></textarea><div id="chips"></div><button id="askB"></button><div id="ans"></div></div>');
fs.writeFileSync(path.join(W, 'index.html'), h);
require('esbuild').buildSync({ entryPoints: [path.join(__dirname, 'native.js')], bundle: true, format: 'iife', target: 'safari16', outfile: path.join(W, 'native.bundle.js') });
if (/https:\/\//.test(h.replace(/https:\/\/(www\.w3\.org)[^"']*/g, ''))) console.warn('UYARI: dış adres kaldı');
console.log('www hazır');
