import fs from 'node:fs/promises';
import path from 'node:path';
const dir = new URL('./dist/assets/', import.meta.url); await fs.mkdir(dir,{recursive:true});
const root='https://inv.galipat-story.com';
const names=['bg','tl','tr','tl-2','tr-2','gunungan','bl-1','br-1','sinta','rama','bl-3','br-3','bm','bl-2','br-2'];
for(const name of names){const r=await fetch(`${root}/themes/maroon-art/${name}.webp`);if(!r.ok)throw Error(name+': '+r.status);await fs.writeFile(new URL(name+'.webp',dir),Buffer.from(await r.arrayBuffer()));}
for(const font of ['javassoul','laraboyok']){const url=`${root}/fonts/${font}/style.css`; const r=await fetch(url);if(!r.ok)throw Error(url);let css=await r.text();for(const match of [...css.matchAll(/url\(['"]?([^)'"\s]+)['"]?\)/g)]){const asset=new URL(match[1],url);const file=font+'-'+path.basename(asset.pathname);const data=await fetch(asset);if(!data.ok)throw Error(asset.href);await fs.writeFile(new URL(file,dir),Buffer.from(await data.arrayBuffer()));css=css.replaceAll(match[1],file);}await fs.writeFile(new URL(font+'.css',dir),css);}
const music=await fetch('https://assets.satumomen.com/musics/jawa-happy-javanese-backsound-mp3cutnet.mp3');if(music.ok)await fs.writeFile(new URL('music.mp3',dir),Buffer.from(await music.arrayBuffer()));
console.log('Artwork, fonts and music downloaded.');
