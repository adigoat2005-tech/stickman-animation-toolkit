import {createRig,preset,sampleClip,drawSVG,exportFrames} from '../src/index.js';
import {writeFile,mkdir} from 'node:fs/promises';
const dir=new URL('../out/',import.meta.url);
await mkdir(dir,{recursive:true});
const rig=createRig(),clip=preset('punch');
await writeFile(new URL('punch.json',dir),JSON.stringify(exportFrames(rig,clip),null,2));
await writeFile(new URL('punch.svg',dir),drawSVG(rig,sampleClip(clip,.46)));
console.log('Exported out/punch.json and out/punch.svg');
