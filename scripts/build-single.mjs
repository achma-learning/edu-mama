// Produit dist/edu-mama.html : toute l'application dans un seul fichier, à copier sur une clé USB.
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('..', import.meta.url);
const read = (p, enc = 'utf8') => readFile(new URL(p, root), enc);
let html = await read('index.html');

let fonts = await read('css/fonts.css');
for (const [ref, file] of fonts.matchAll(/url\('\.\.\/(fonts\/[^']+)'\)/g)) {
  fonts = fonts.replace(ref, `url(data:font/woff2;base64,${await read(file, 'base64')})`);
}
const icon = await read('icons/icon.svg', 'base64');
const sub = (re, text) => { html = html.replace(re, () => text); };
sub(/<link rel="manifest"[^>]*>\n/, '');
sub(/<link rel="apple-touch-icon"[^>]*>\n/, '');
sub(/href="icons\/icon\.svg"/, `href="data:image/svg+xml;base64,${icon}"`);
sub(/<link rel="stylesheet" href="css\/fonts\.css">/, `<style>${fonts}</style>`);
sub(/<link rel="stylesheet" href="css\/app\.css">/, `<style>${await read('css/app.css')}</style>`);
for (const [tag, src] of html.matchAll(/<script src="([^"]+)"><\/script>/g)) {
  const code = await read(src);
  if (/<\/script/i.test(code)) throw new Error(src + ' contient </script>');
  html = html.replace(tag, () => `<script>${code}</script>`);
}
if (/(?:src|href)="(?:js|css|icons|fonts)\//.test(html)) throw new Error('une ressource externe est restée');
await mkdir(new URL('dist/', root), { recursive: true });
await writeFile(new URL('dist/edu-mama.html', root), html);
console.log('dist/edu-mama.html', Math.round(html.length / 1024) + ' Ko');
