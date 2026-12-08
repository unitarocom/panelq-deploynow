const sharp = require('sharp');
const path = require('node:path');
const root = path.resolve(__dirname,'../..');
const dir=path.join(root,'docs/design');
async function main(){
  const reference=path.join(dir,'panel-q-lp-concept-3-v4.png');
  const actual=path.join(dir,'lp-desktop-final.jpg');
  const meta=await sharp(actual).metadata();
  const referenceHero=await sharp(reference).extract({left:0,top:0,width:748,height:420}).toBuffer();
  const actualHero=await sharp(actual).extract({left:0,top:0,width:meta.width,height:Math.round(meta.width*740/1309)}).resize({width:748}).toBuffer();
  const actualHeroMeta=await sharp(actualHero).metadata();
  await sharp({create:{width:1516,height:Math.max(420,actualHeroMeta.height),channels:3,background:'#e6eaf0'}}).composite([{input:referenceHero,left:0,top:0},{input:actualHero,left:768,top:0}]).jpeg({quality:92}).toFile(path.join(dir,'lp-qa-hero-comparison.jpg'));
  const normalized=await sharp(actual).resize({width:748}).toBuffer();
  const normalMeta=await sharp(normalized).metadata();
  await sharp({create:{width:1516,height:normalMeta.height,channels:3,background:'#e6eaf0'}}).composite([{input:reference,left:0,top:0},{input:normalized,left:768,top:0}]).jpeg({quality:86}).toFile(path.join(dir,'lp-qa-full-comparison.jpg'));
  console.log(JSON.stringify({reference:{width:748,height:2101},implementation:{width:meta.width,height:meta.height},normalized:{width:748,height:normalMeta.height}},null,2));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
