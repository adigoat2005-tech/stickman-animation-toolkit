import {readFile,writeFile} from 'node:fs/promises';
const source=await readFile(new URL('../src/index.js',import.meta.url),'utf8');
const template=await readFile(new URL('../examples/demo-template.html',import.meta.url),'utf8');
await writeFile(new URL('../demo.html',import.meta.url),template.replace('/* ENGINE_SOURCE */',()=>source));
