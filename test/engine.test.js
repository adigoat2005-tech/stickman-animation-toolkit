import test from 'node:test';import assert from 'node:assert/strict';
import {JOINTS,BONES,createRig,solveIK,distance,resolvePose,validatePose,blendPose,createClip,preset,sampleClip,drawSVG,exportFrames} from '../src/index.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
const rig=createRig(),p=sampleClip(preset('idle'),0);
test('rig rejects unknown and invalid dimensions',()=>{assert.throws(()=>createRig({foo:3}));assert.throws(()=>createRig({upperArm:0}));assert.throws(()=>createRig({torso:Infinity}));assert.ok(Object.isFrozen(rig));});
for(const [name,origin,target,a,b,bend] of [
 ['normal',[0,0],[4,2],4,3,1],['reversed',[0,0],[4,2],4,3,-1],['too far',[0,0],[20,0],4,3,1],['too close',[0,0],[.1,0],4,3,1],['overlapping equal',[5,5],[5,5],4,4,1],['overlapping unequal',[5,5],[5,5],4,2,-1],['full extension',[0,0],[7,0],4,3,1],['minimum reach',[0,0],[1,0],4,3,-1]
])test('IK '+name,()=>{const r=solveIK(origin,target,a,b,bend);near(distance(origin,r.elbow),a);near(distance(r.elbow,r.end),b);near(r.residual,Math.abs(distance(origin,target)-Math.min(a+b,Math.max(Math.abs(a-b),distance(origin,target)))));});
test('IK mirror bend',()=>{const a=solveIK([0,0],[4,0],3,3,1),b=solveIK([0,0],[4,0],3,3,-1);near(a.elbow[0],b.elbow[0]);near(a.elbow[1],-b.elbow[1]);});
test('IK input guards',()=>{assert.throws(()=>solveIK([NaN,0],[0,0],3,3));assert.throws(()=>solveIK([0,0],[0,0],0,3));assert.throws(()=>solveIK([0,0],[0,0],3,3,0));});
test('pose validation and defensive copying',()=>{const a=validatePose(p);a.hip[0]=10;assert.equal(p.hip[0],0);assert.throws(()=>validatePose({}));assert.throws(()=>validatePose({...p,lean:Math.PI}));});
test('blend endpoints and midpoint',()=>{const b={...p,hip:[10,20]};assert.deepEqual(blendPose(p,b,0),p);assert.deepEqual(blendPose(p,b,1),b);assert.deepEqual(blendPose(p,b,.5).hip,[5,10]);assert.notDeepEqual(blendPose(p,b,.25).hip,blendPose(p,b,.25,'linear').hip);});
test('blend invalid inputs',()=>{assert.throws(()=>blendPose(p,p,-.1));assert.throws(()=>blendPose(p,p,NaN));assert.throws(()=>blendPose(p,p,.5,'bogus'));});
test('valid keyframes immutable',()=>{const frame={time:0,pose:validatePose(p)},clip=createClip([frame,{time:1,pose:p}]);frame.pose.hip[0]=99;assert.equal(sampleClip(clip,0).hip[0],0);assert.ok(Object.isFrozen(clip.frames[0].pose.hip));});
test('invalid keyframe orders',()=>{assert.throws(()=>createClip([]));assert.throws(()=>createClip([{time:1,pose:p},{time:2,pose:p}]));assert.throws(()=>createClip([{time:0,pose:p},{time:0,pose:p}]));assert.throws(()=>createClip([{time:0,pose:p},{time:Infinity,pose:p}]));});
test('non-looping sample clamps',()=>{const q={...p,hip:[10,0]},clip=createClip([{time:0,pose:p},{time:1,pose:q}]);assert.deepEqual(sampleClip(clip,-1),p);assert.deepEqual(sampleClip(clip,2),q);assert.throws(()=>sampleClip(clip,NaN));});
test('looping sample repeats both ways',()=>{const clip=preset('walk');assert.deepEqual(sampleClip(clip,0),sampleClip(clip,1));assert.deepEqual(sampleClip(clip,-.25),sampleClip(clip,.75));});
test('unknown presets reject',()=>assert.throws(()=>preset('toString')));
const lengths=[rig.torso,rig.headOffset,rig.upperArm,rig.lowerArm,rig.upperArm,rig.lowerArm,rig.upperLeg,rig.lowerLeg,rig.upperLeg,rig.lowerLeg];
for(const name of ['idle','walk','punch']){
 test(name+' has consistent bones across 121 poses',()=>{const clip=preset(name);for(let i=0;i<=120;i++){const {joints,residuals}=resolvePose(rig,sampleClip(clip,i/120));assert.equal(Object.keys(joints).length,JOINTS.length);BONES.forEach(([a,b],j)=>near(distance(joints[a],joints[b]),lengths[j]));Object.values(residuals).forEach(r=>assert.ok(r>=0&&Number.isFinite(r)));}});
 test(name+' blends seamlessly at loop boundary',()=>{assert.deepEqual(sampleClip(preset(name),0),sampleClip(preset(name),1))});
}
test('punch feet remain planted and within reach',()=>{const clip=preset('punch');for(let i=0;i<=60;i++){const {joints,residuals}=resolvePose(rig,sampleClip(clip,i/60));near(residuals.leftFoot,0);near(residuals.rightFoot,0);near(joints.leftFoot[0],-16);near(joints.rightFoot[0],16);near(joints.leftFoot[1],81);near(joints.rightFoot[1],81);}});
test('SVG export safe and deterministic',()=>{const svg=drawSVG(rig,p);assert.equal(svg,drawSVG(rig,p));assert.match(svg,/^<svg /);assert.equal((svg.match(/<line /g)||[]).length,9);assert.match(svg,/<circle /);assert.throws(()=>drawSVG(rig,p,{color:'" onclick="evil()'}));assert.throws(()=>drawSVG(rig,p,{width:0}));});
test('JSON export includes endpoints, schema and count',()=>{const c=preset('punch');const out=exportFrames(rig,c,{fps:24});assert.equal(out.frames.length,25);assert.equal(out.frames[0].time,0);assert.equal(out.frames.at(-1).time,1);assert.deepEqual(out.frames[0].joints,out.frames.at(-1).joints);assert.equal(out.schemaVersion,1);assert.equal(JSON.parse(JSON.stringify(out)).frames.length,25);});
test('JSON nonintegral duration includes exact endpoint',()=>{const clip=createClip([{time:0,pose:p},{time:.13,pose:p}]);const out=exportFrames(rig,clip,{fps:30});assert.equal(out.frames.length,5);assert.equal(out.frames.at(-1).time,.13);});
test('JSON export limits resources and fps',()=>{assert.throws(()=>exportFrames(rig,preset('idle'),{fps:121}));assert.throws(()=>exportFrames(rig,preset('idle'),{fps:1.5}));const long=createClip([{time:0,pose:p},{time:10000,pose:p}]);assert.throws(()=>exportFrames(rig,long,{fps:30}));});
