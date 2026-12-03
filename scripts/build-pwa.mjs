import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

export function buildPwa(src, dist, routes) {
  const manifest = {
    id: './',
    name: 'РусРесурс',
    short_name: 'РусРесурс',
    lang: 'ru',
    start_url: './',
    scope: './',
    display: 'standalone',
    background_color: '#101e2b',
    theme_color: '#101e2b',
    icons: [192, 512].map(size => ({ src: 'assets/img/icon-' + size + '.png', sizes: size + 'x' + size, type: 'image/png' })),
  };
  manifest.icons.push({ src: 'assets/img/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' });
  fs.writeFileSync(path.join(dist, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2));
  fs.copyFileSync(path.join(src, 'pwa', 'offline.html'), path.join(dist, 'offline.html'));

  const walk = part => fs.readdirSync(path.join(dist, part), { withFileTypes: true })
    .flatMap(entry => entry.isDirectory() ? walk(part + '/' + entry.name) : [part + '/' + entry.name]);
  const files = ['./', ...routes, 'manifest.webmanifest', 'offline.html', ...walk('assets').filter(name =>
    /\.(css|js|woff2|svg|png)$/.test(name) || /warehouse-hero(?:-compact)?\.webp$/.test(name))];
  const worker = fs.readFileSync(path.join(src, 'pwa', 'sw.js'), 'utf8');
  const hash = createHash('sha256').update(worker);
  for (const name of files.slice(1)) hash.update(fs.readFileSync(path.join(dist, name)));
  const prefix = 'rusresurs-static-';
  fs.writeFileSync(path.join(dist, 'sw.js'),
    'const CACHE_PREFIX = ' + JSON.stringify(prefix) + ';\n' +
    'const CACHE = CACHE_PREFIX + ' + JSON.stringify(hash.digest('hex').slice(0, 12)) + ';\n' +
    'const FILES = ' + JSON.stringify(files) + ';\n' + worker);
}
