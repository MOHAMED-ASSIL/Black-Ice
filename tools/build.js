// Combines the whole game into one file that can be shared: dist/black-ice.html
'use strict';

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8').trim();

// Puts font files inside the styles.
const withFonts = (css) =>
  css.replace(/url\(\.\.\/(fonts\/[^)]+)\)/g, (_, file) => {
    const data = fs.readFileSync(path.join(root, file)).toString('base64');
    return `url(data:font/woff2;base64,${data})`;
  });

const html = read('index.html')
  .replace(
    /<link rel="stylesheet" href="(styles\/[^"]+)" \/>/g,
    (_, file) => `<style>\n${withFonts(read(file))}\n</style>`,
  )
  .replace(/<script src="(src\/[^"]+)"><\/script>/g, (_, file) => `<script>\n${read(file)}\n</script>`);

if (/(src|href)="(src|styles)\/|url\(\.\.\//.test(html))
  throw new Error('A local file was not included in the build');

fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/black-ice.html'), html + '\n');
console.log(`dist/black-ice.html, ${Math.round(html.length / 1024)} KB`);
