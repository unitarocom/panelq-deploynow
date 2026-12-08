const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const icons = require('lucide-react');
const { QRCodeSVG } = require('qrcode.react');
const sharp = require('sharp');
const dest = path.join(__dirname, '..', 'assets');
fs.mkdirSync(dest, { recursive: true });
const names = ['ArrowRight','ArrowDown','ArrowUpRight','Play','Smartphone','Laptop','Monitor','Tablet','Users','Radio','PenLine','Keyboard','QrCode','Eye','RefreshCcw','Check','X','Trophy','Volume2','VolumeX','PartyPopper','Sparkles','Grid2X2','ScanText','ShieldCheck','ChevronDown','ChevronRight','Menu','Plus','MousePointer2','Timer','CircleCheck','Wifi','LockKeyhole','CircleHelp','Globe','Compass','Chrome','Maximize2','RotateCcw'];
for (const name of names) fs.writeFileSync(path.join(dest, `icon-${name}.svg`), renderToStaticMarkup(React.createElement(icons[name], { size: 24, strokeWidth: 1.6, color: '#101827', 'aria-hidden': true })));
fs.writeFileSync(path.join(dest, 'demo-qr.svg'), renderToStaticMarkup(React.createElement(QRCodeSVG, { xmlns: 'http://www.w3.org/2000/svg', value: 'https://panel-q-preview.pages.dev/#demo', size: 160, marginSize: 2 })));
fs.copyFileSync(path.join(__dirname, '../../node_modules/canvas-confetti/dist/confetti.browser.js'), path.join(dest,'confetti.min.js'));
for (const [pkg,name] of [['lucide-react','lucide'],['canvas-confetti','confetti'],['qrcode.react','qrcode']]) fs.copyFileSync(path.join(__dirname, '../../node_modules', pkg, 'LICENSE'), path.join(dest,`LICENSE-${name}.txt`));
async function prepareRaster() {
  await sharp(path.join(dest,'hero-devices.png')).webp({quality:88}).toFile(path.join(dest,'hero-devices.webp'));
  await sharp(path.join(dest,'hero-devices.png')).extract({left:960,top:538,width:300,height:500}).webp({quality:92}).toFile(path.join(dest,'participant-phone.webp'));
}
prepareRaster().catch(error=>{console.error(error);process.exitCode=1;});
