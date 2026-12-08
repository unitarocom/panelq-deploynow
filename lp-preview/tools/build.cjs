const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
execFileSync(process.execPath, [path.join(__dirname, 'check-site.cjs')], { stdio: 'inherit' });
const out = path.join(root, 'dist');
fs.mkdirSync(path.join(out, 'assets'), { recursive: true });
for (const file of ['index.html', 'styles.css', 'app.js', '_headers', 'THIRD_PARTY_NOTICES.txt']) {
  fs.copyFileSync(path.join(root, file), path.join(out, file));
}
const assets = fs.readdirSync(path.join(root, 'assets')).filter(file =>
  /\.(svg|webp|js|txt)$/.test(file) || /^answer-\d{2}\.png$/.test(file) || file === 'hero-devices.png'
);
for (const file of assets) fs.copyFileSync(path.join(root, 'assets', file), path.join(out, 'assets', file));
console.log(`Built ${assets.length} assets into lp-preview/dist (no development tools or reference images).`);
