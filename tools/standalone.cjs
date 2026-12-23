// Optional exporter. The web game itself needs no build or package manager.
const fs = require('node:fs');
const path = require('node:path');
const { resolve } = path;
const root = resolve(__dirname, '..');
const file = (p) => fs.readFileSync(resolve(root, p));
const text = (p) => file(p).toString('utf8');
const target = resolve(process.argv[2] || 'X-Caliber-Starfall.html');
const mime = { woff: 'font/woff', mp3: 'audio/mpeg', png: 'image/png', svg: 'image/svg+xml' };
const inline = (p) => 'data:' + mime[path.extname(p).slice(1)] + ';base64,' + file(p).toString('base64');
const single = text('index.html')
  .replace(
    /<link rel="stylesheet" href="style.css"\s*\/?>/g,
    () => '<style>\n' + text('style.css') + '\n</style>',
  )
  .replace(/<script src="(.+?)"><\/script>/g, (_, source) => '<script>\n' + text(source) + '\n</script>')
  .replace(/assets\/[a-z]+\.(woff|mp3|png|svg)/g, inline);
if (/<script src=|<link rel="stylesheet"|["']assets\//.test(single)) throw Error('Unbundled asset found');
fs.writeFileSync(target, single);
console.log('Wrote ' + target);
