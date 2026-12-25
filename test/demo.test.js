import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
// Exercise generated browser JS using a minimal DOM harness; not visual browser QA.
test('standalone demo builds, controls update, exports deliver correct blobs',async()=>{
 const html=await readFile(new URL('../demo.html',import.meta.url),'utf8');
 const script=html.match(/<script type="module">([\s\S]+?)<\/script>/)[1].replaceAll(/^export\s+/gm,'');
 const e=Object.fromEntries(['figure','scrub','time','residual','motion','color','play','reset','svg','json','speed'].map(id=>[id,{value:'',textContent:'',innerHTML:''}]));
 e.motion.value='idle';e.color.value='#55d6be';e.speed.value='1';let callback,blob,filename;
 const document={getElementById:id=>e[id],createElement:()=>({click(){filename=this.download}})};
 const global={document,performance:{now:()=>0},requestAnimationFrame:fn=>{callback=fn},URL:{createObjectURL:b=>{blob=b;return 'blob:test'},revokeObjectURL:()=>{}},Blob,setTimeout:()=>{}};
 vm.runInNewContext(script,global);assert.match(e.figure.innerHTML,/<svg/);
 e.motion.value='punch';e.motion.onchange();e.scrub.value='460';e.scrub.oninput();assert.match(e.time.textContent,/^0.46/);
 e.color.value='#ff1234';e.color.oninput();assert.match(e.figure.innerHTML,/#ff1234/);
 e.svg.onclick();assert.equal(filename,'stickman-pose.svg');assert.match(await blob.text(),/^<svg/);
 e.json.onclick();assert.equal(filename,'stickman-clip.json');assert.equal(JSON.parse(await blob.text()).frames.length,31);
 e.play.onclick();assert.equal(e.play.textContent,'Pause');callback(100);assert.match(e.time.textContent,/^0.56/);
 e.reset.onclick();assert.match(e.time.textContent,/^0.00/);assert.equal(e.play.textContent,'Play');
});
