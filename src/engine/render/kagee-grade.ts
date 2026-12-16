// CPU grade and .cube sampling ported from KAGEE fx-grade.c (MIT, hakoniwa).
// The original preset constants match c4aaed5; see kagee/NOTICE.txt.
import {KAGEE_PARAMETERS} from '../../model/kagee-effects';
import {KAGEE_GRADE_PRESETS,type Grade} from '../../model/kagee-grade-presets';
type Rgb=[number,number,number];
type Values=Readonly<Record<string,unknown>>;
const clamp=(v:number,min=0,max=1)=>Math.max(min,Math.min(max,v));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const luma=(c:Rgb)=>c[0]*.2126+c[1]*.7152+c[2]*.0722;
const identity=():Grade=>({exposure:0,temp:0,tint:0,contrast:1,pivot:.45,sat:1,vib:0,hue:0,lift:0,gamma:1,gain:1,sh_col:[0,0,0],sh_amt:0,mid_col:[0,0,0],mid_amt:0,hi_col:[0,0,0],hi_amt:0,fade:0,bleach:0,mono:0,mono_col:[1,1,1]});
const linear=(c:number)=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
const srgb=(c:number)=>{c=Math.max(0,c);return c<=.0031308?c*12.92:1.055*c**(1/2.4)-.055;};
function applyGrade(input:Rgb,g:Grade):Rgb{
 let c=input.map((v,i)=>srgb(linear(v)*2**g.exposure*[1+.25*g.temp,1-.25*g.tint,1-.25*g.temp][i])) as Rgb;
 c=c.map(v=>clamp(v*g.gain+g.lift*(1-v),0,4)**(1/Math.max(g.gamma,.05))) as Rgb;
 c=c.map(v=>(v-g.pivot)*g.contrast+g.pivot) as Rgb;
 let l=clamp(luma(c));
 for(const [col,amt,weight] of [[g.sh_col,g.sh_amt,(1-l)**2],[g.mid_col,g.mid_amt,1-Math.abs(l-.5)*2],[g.hi_col,g.hi_amt,l*l]] as [Rgb,number,number][]){if(amt>0&&weight>0){const lum=luma(col);c=c.map((v,i)=>v+(col[i]-lum)*amt*weight*.5) as Rgb;}}
 if(g.hue!==0){const [r,green,b]=c,y=.299*r+.587*green+.114*b,ii=.596*r-.274*green-.322*b,q=.211*r-.523*green+.312*b,a=g.hue*Math.PI/180,i2=ii*Math.cos(a)-q*Math.sin(a),q2=ii*Math.sin(a)+q*Math.cos(a);c=[y+.956*i2+.621*q2,y-.272*i2-.647*q2,y-1.106*i2+1.703*q2];}
 l=luma(c);const chroma=Math.max(...c)-Math.min(...c),s=g.sat*(1+g.vib*(1-clamp(chroma*2)));c=c.map(v=>l+(v-l)*s) as Rgb;
 if(g.bleach>0){l=clamp(luma(c));c=c.map(v=>{const b=clamp(v),ov=l<.5?2*b*l:1-2*(1-b)*(1-l);return mix(v,ov,g.bleach);}) as Rgb;}
 if(g.mono>0){l=luma(c);c=c.map((v,i)=>mix(v,l*g.mono_col[i],g.mono)) as Rgb;}
 return c.map(v=>clamp(v*(1-g.fade*1.3)+g.fade,-65504,65504)) as Rgb;
}
export type KageeCube={size:number;data:Float32Array;min:Rgb;max:Rgb};
export function parseKageeCube(text:string):KageeCube{
 let size=0,min:Rgb=[0,0,0],max:Rgb=[1,1,1];const data:number[]=[];
 for(const raw of text.split(/\r?\n/)){const line=raw.split('#')[0].trim();if(!line||line.startsWith('TITLE'))continue;const [key,...rest]=line.split(/\s+/);
  if(key==='LUT_3D_SIZE')size=Number(rest[0]);else if(key==='DOMAIN_MIN')min=rest.map(Number) as Rgb;else if(key==='DOMAIN_MAX')max=rest.map(Number) as Rgb;else if(key==='LUT_1D_SIZE')throw new Error('仅支持三维 .cube LUT');else{const row=[key,...rest].map(Number);if(row.length===3&&row.every(Number.isFinite))data.push(...row);}
 }
 if(!Number.isInteger(size)||size<2||size>256||data.length!==size**3*3||min.length!==3||max.length!==3||[...min,...max].some(v=>!Number.isFinite(v)))throw new Error('无效的三维 .cube LUT');
 return {size,data:new Float32Array(data),min,max};
}
export function sampleKageeCube(cube:KageeCube,input:Rgb):Rgb{
 const p=input.map((v,i)=>clamp((v-cube.min[i])/Math.max(cube.max[i]-cube.min[i],1e-6))*(cube.size-1)),lo=p.map(Math.floor),hi=lo.map(v=>Math.min(v+1,cube.size-1)),f=p.map((v,i)=>v-lo[i]),out:Rgb=[0,0,0];
 for(let corner=0;corner<8;corner++){const r=corner&1?hi[0]:lo[0],g=corner&2?hi[1]:lo[1],b=corner&4?hi[2]:lo[2],weight=(corner&1?f[0]:1-f[0])*(corner&2?f[1]:1-f[1])*(corner&4?f[2]:1-f[2]),index=((b*cube.size+g)*cube.size+r)*3;for(let k=0;k<3;k++)out[k]+=cube.data[index+k]*weight;}
 return out;
}
export function createKageeGrade(values:Values,cube?:KageeCube){
 const defaults=Object.fromEntries(KAGEE_PARAMETERS.filter(p=>p.id.startsWith('kagee.grade.')).map(p=>[p.id,p.defaultValue]));
 const num=(key:string)=>Number(values[`kagee.grade.${key}`]??defaults[`kagee.grade.${key}`]),manual=identity();
 for(const key of ['temp','tint','contrast','sat','vib','lift','gamma','gain','sh_amt','mid_amt','hi_amt','fade'] as const)manual[key]=num(key)/100;
 manual.exposure=num('exposure');manual.hue=num('hue');for(const key of ['sh_col','mid_col','hi_col'] as const)manual[key]=['r','g','b'].map(c=>num(`${key}.${c}`)) as Rgb;
 const presetId=values['kagee.grade.preset']??defaults['kagee.grade.preset'];
 const preset=KAGEE_GRADE_PRESETS.find(preset=>preset.id===presetId)?.grade;
 const pg=preset?{...identity(),...preset}:null,presetAmount=num('preset_amt')/100,amount=num('amount')/100,cubeAmount=num('cube_amt')/100;
 return (input:Rgb):Rgb=>{if(amount===0)return [...input];let c:Rgb=[...input];if(pg&&presetAmount>0){const p=applyGrade(c,pg);c=c.map((v,i)=>mix(v,p[i],presetAmount)) as Rgb;}c=applyGrade(c,manual);if(cube&&cubeAmount>0){const q=sampleKageeCube(cube,c);c=c.map((v,i)=>mix(v,q[i],cubeAmount)) as Rgb;}return c.map((v,i)=>clamp(mix(input[i],v,amount),-65504,65504)) as Rgb;};
}
export function kageeGradePixel(input:Rgb,values:Values,cube?:KageeCube){return createKageeGrade(values,cube)(input);}
export function buildKageeGradeLut(values:Values,cube?:KageeCube){
 const size=33,data=new Float32Array(size**3*4),grade=createKageeGrade(values,cube);
 for(let b=0;b<size;b++)for(let g=0;g<size;g++)for(let r=0;r<size;r++){const pixel=(g*size*size+b*size+r)*4;data.set([...grade([r/(size-1),g/(size-1),b/(size-1)]),1],pixel);}
 return {data,width:size*size,height:size,size};
}
