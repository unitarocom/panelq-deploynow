const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
const html = fs.readFileSync(path.join(root,'index.html'),'utf8');
const assets = [...html.matchAll(/(?:src|href)="(assets\/[^"]+)"/g)].map(m=>m[1]);
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
const anchors = [...html.matchAll(/href="#([^"]+)"/g)].map(m=>m[1]).filter(id=>id!=='demo');
const problems = [
  ...assets.filter(a=>!fs.existsSync(path.join(root,a))).map(a=>`Missing asset: ${a}`),
  ...anchors.filter(a=>!ids.includes(a)).map(a=>`Missing anchor: ${a}`),
  ...ids.filter((id,index)=>ids.indexOf(id)!==index).map(id=>`Duplicate ID: ${id}`),
];
if ((html.match(/<h1[\s>]/g)||[]).length!==1) problems.push('Expected one H1');
if (html.includes('lp-v4.png') || html.includes('hero-crop') || html.includes('continuation')) problems.push('Legacy full-page screenshot still used');
console.log(JSON.stringify({assets:assets.length,anchors:anchors.length,ids:ids.length,problems},null,2));
process.exitCode=problems.length?1:0;
