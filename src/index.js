/** Coordinates: x right, y down; distance units are arbitrary. */
export const JOINTS = Object.freeze(['hip','neck','head','leftElbow','leftHand','rightElbow','rightHand','leftKnee','leftFoot','rightKnee','rightFoot']);
export const BONES = Object.freeze([['hip','neck'],['neck','head'],['neck','leftElbow'],['leftElbow','leftHand'],['neck','rightElbow'],['rightElbow','rightHand'],['hip','leftKnee'],['leftKnee','leftFoot'],['hip','rightKnee'],['rightKnee','rightFoot']].map(Object.freeze));
const finite=(n,label)=>{if(!Number.isFinite(n))throw new TypeError(label+' must be finite');return n};
const positive=(n,label)=>{finite(n,label);if(n<=0)throw new RangeError(label+' must be positive');return n};
const point=(p,label='point')=>{if(!Array.isArray(p)||p.length!==2)throw new TypeError(label+' must be [x,y]');return p.map(n=>finite(n,label));};
const add=(p,q)=>[p[0]+q[0],p[1]+q[1]];
const scale=(p,s)=>p.map(n=>n*s);
const lerp=(a,b,t)=>a+(b-a)*t;
const mix=(p,q,t)=>p.map((v,i)=>lerp(v,q[i],t));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function distance(a,b){a=point(a);b=point(b);return Math.hypot(a[0]-b[0],a[1]-b[1])}
export const defaultRig=Object.freeze({torso:50,headOffset:18,headRadius:13,upperArm:31,lowerArm:29,upperLeg:43,lowerLeg:43});
export function createRig(overrides={}){
 const r={...defaultRig,...overrides};for(const k of Object.keys(r)){if(!(k in defaultRig))throw new TypeError('Unknown rig parameter '+k);positive(r[k],k)}return Object.freeze(r);
}
/** Solve a two-bone chain with a bend preference of -1 or +1. Unreachable
 * targets are clamped to the limb's reach; residual reports target error. */
export function solveIK(origin,target,upper,lower,bend=1){
 origin=point(origin,'origin');target=point(target,'target');positive(upper,'upper');positive(lower,'lower');
 if(bend!==1&&bend!==-1)throw new RangeError('bend must be +1 or -1');
 const delta=[target[0]-origin[0],target[1]-origin[1]],raw=Math.hypot(...delta);
 const d=clamp(raw,Math.abs(upper-lower),upper+lower);
 const unit=raw>0?scale(delta,1/raw):[1,0];
 const perpendicular=[-unit[1],unit[0]];
 if(d===0){const elbow=add(origin,scale(perpendicular,bend*upper));return {elbow,end:[...origin],residual:raw}}
 const along=(upper*upper-lower*lower+d*d)/(2*d);
 const height=Math.sqrt(Math.max(0,upper*upper-along*along));
 const elbow=add(add(origin,scale(unit,along)),scale(perpendicular,bend*height));
 const end=add(origin,scale(unit,d));return {elbow,end,residual:distance(end,target)};
}
const KEYS=['hip','leftHand','rightHand','leftFoot','rightFoot'];
export function validatePose(p){
 if(!p||typeof p!=='object')throw new TypeError('pose is required');
 const result=Object.fromEntries(KEYS.map(k=>[k,point(p[k],k)]));
 result.lean=finite(p.lean??0,'lean');
 if(Math.abs(result.lean)>Math.PI/2)throw new RangeError('lean outside +/- pi/2');
 return result;
}
/** Pose uses world-space hand/foot targets. IK preserves limb length while blending. */
export function resolvePose(rig,pose){
 rig=createRig(rig);pose=validatePose(pose);
 const hip=pose.hip,dir=[Math.sin(pose.lean),-Math.cos(pose.lean)];
 const neck=add(hip,scale(dir,rig.torso)),head=add(neck,scale(dir,rig.headOffset));
 const la=solveIK(neck,pose.leftHand,rig.upperArm,rig.lowerArm,-1),ra=solveIK(neck,pose.rightHand,rig.upperArm,rig.lowerArm,1);
 const ll=solveIK(hip,pose.leftFoot,rig.upperLeg,rig.lowerLeg,-1),rl=solveIK(hip,pose.rightFoot,rig.upperLeg,rig.lowerLeg,1);
 return {joints:{hip,neck,head,leftElbow:la.elbow,leftHand:la.end,rightElbow:ra.elbow,rightHand:ra.end,leftKnee:ll.elbow,leftFoot:ll.end,rightKnee:rl.elbow,rightFoot:rl.end},residuals:{leftHand:la.residual,rightHand:ra.residual,leftFoot:ll.residual,rightFoot:rl.residual}};
}
export function blendPose(a,b,t,easing='smooth'){
 a=validatePose(a);b=validatePose(b);finite(t,'t');
 if(t<0||t>1)throw new RangeError('blend t must be in [0,1]');
 if(easing==='smooth')t=t*t*(3-2*t);else if(easing!=='linear')throw new RangeError('unknown easing');
 return {...Object.fromEntries(KEYS.map(k=>[k,mix(a[k],b[k],t)])),lean:lerp(a.lean,b.lean,t)};
}
export function createClip(frames,{loop=false,easing='smooth'}={}){
 if(!Array.isArray(frames)||frames.length<2)throw new TypeError('at least two keyframes required');
 if(typeof loop!=='boolean'||!['linear','smooth'].includes(easing))throw new TypeError('invalid clip options');
 const keys=frames.map(({time,pose})=>({time:finite(time,'keyframe time'),pose:validatePose(pose)}));
 if(keys[0].time!==0||keys.some((k,i)=>i>0&&k.time<=keys[i-1].time))throw new RangeError('keyframes must start at zero and strictly increase');
 // Make clips immutable (avoid accidental mutations changing sampling results).
 for(const k of keys){for(const name of KEYS)Object.freeze(k.pose[name]);Object.freeze(k.pose);Object.freeze(k)}
 return Object.freeze({frames:Object.freeze(keys),duration:keys.at(-1).time,loop,easing});
}
export function sampleClip(clip,time){
 finite(time,'time');const {frames,duration,loop,easing}=clip;
 time=loop?((time%duration)+duration)%duration:clamp(time,0,duration);
 let lo=0,hi=frames.length-1;while(hi-lo>1){const m=(hi+lo)>>1;if(frames[m].time<=time)lo=m;else hi=m}
 return blendPose(frames[lo].pose,frames[hi].pose,(time-frames[lo].time)/(frames[hi].time-frames[lo].time),easing);
}
function pose(hip,leftHand,rightHand,leftFoot,rightFoot,lean=0){return {hip,leftHand,rightHand,leftFoot,rightFoot,lean}}
const standing=pose([0,0],[-23,-9],[23,-9],[-16,81],[16,81]);
export function preset(name){
 const p=(h,l,r,lf,rf,q=0)=>pose(h,l,r,lf,rf,q);
 const clips={
 idle:[[0,standing],[0.5,p([0,1],[-22,-8],[22,-8],[-16,81],[16,81],0.015)],[1,standing]],
 walk:[[0,p([0,0],[34,-20],[-28,-15],[-29,76],[28,76],.08)],[.25,p([0,1],[0,-8],[0,-8],[-10,81],[8,57],.04)],[.5,p([0,0],[-28,-15],[34,-20],[28,76],[-29,76],.08)],[.75,p([0,1],[0,-8],[0,-8],[8,57],[-10,81],.04)],[1,p([0,0],[34,-20],[-28,-15],[-29,76],[28,76],.08)]],
 punch:[[0,standing],[.22,p([-4,2],[-25,-34],[20,-38],[-16,81],[16,81],-.09)],[.46,p([5,2],[-17,-31],[65,-45],[-16,81],[16,81],.22)],[.68,p([1,1],[-13,-28],[24,-31],[-16,81],[16,81],.06)],[1,standing]]
 };
 if(!Object.hasOwn(clips,name))throw new RangeError('Unknown preset: '+name);
 return createClip(clips[name].map(([time,pose])=>({time,pose})),{loop:true});
}
const safeColor=c=>{if(typeof c!=='string'||!/^#[0-9a-fA-F]{6}$/.test(c))throw new TypeError('color must be #RRGGBB');return c};
const fmt=n=>Number(finite(n,'coordinate').toFixed(4));
export function drawSVG(rig,pose,{color='#55d6be',width=360,height=360,offset=[180,137],strokeWidth=5}={}){
 rig=createRig(rig);safeColor(color);positive(width,'width');positive(height,'height');positive(strokeWidth,'strokeWidth');offset=point(offset);
 const {joints}=resolvePose(rig,pose);const v=k=>add(joints[k],offset).map(fmt);
 const lines=BONES.filter(([a,b])=>b!=='head').map(([a,b])=>{const [x1,y1]=v(a),[x2,y2]=v(b);return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'"/>'}).join('');
 const [cx,cy]=v('head');
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+fmt(width)+'" height="'+fmt(height)+'" viewBox="0 0 '+fmt(width)+' '+fmt(height)+'"><g fill="none" stroke="'+color+'" stroke-width="'+fmt(strokeWidth)+'" stroke-linecap="round" stroke-linejoin="round">'+lines+'<circle cx="'+cx+'" cy="'+cy+'" r="'+fmt(rig.headRadius)+'"/></g></svg>';
}
/** Export resolved joints at regular sample times, including final endpoint. */
export function exportFrames(rig,clip,{fps=30}={}){
 rig=createRig(rig);positive(fps,'fps');if(!Number.isInteger(fps)||fps>120)throw new RangeError('fps must be integer 1..120');
 const duration=positive(clip.duration,'duration');if(duration*fps>36000)throw new RangeError('export exceeds 36000 intervals');
 const count=Math.ceil(duration*fps);
 const frames=Array.from({length:count+1},(_,i)=>{const time=Math.min(i/fps,duration);return {time,joints:resolvePose(rig,sampleClip(clip,time)).joints}});
 return {schemaVersion:1,coordinates:'x-right-y-down',fps,duration,rig,bones:BONES,frames};
}
