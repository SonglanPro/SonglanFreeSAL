import * as THREE from 'three';
import {KAGEE_EFFECTS,KAGEE_PARAMETERS} from '../../model/kagee-effects';
import {TICKS_PER_SECOND} from '../../model/types';
import {vertex} from './shaders';
import rimBand from '../../effects/lab/directional-rim-band.glsl?raw';
import shadowKernel from '../../effects/lab/projected-shadow.glsl?raw';
import programs from './kagee/shaders.json';
import {buildKageeGradeLut,parseKageeCube,type KageeCube} from './kagee-grade';

type Values=Readonly<Record<string,unknown>>;
type UniformValues=Record<string,number|number[]>;
export type KageeContext={tick:number;generation:number;identity:string;flashCaster?:THREE.Texture};
const rad=(v:number)=>v*Math.PI/180;
export function kageeDepthOfFieldRadius(viewDepth:number,focusDepth:number,strength:number,maxRadius:number,screenPerTexel:number){return Math.min(Math.abs(viewDepth-focusDepth)*strength*.0015,maxRadius)/Math.max(screenPerTexel,.01);}
export function kageeUniformValues(definitionId:string,values:Values,width:number,height:number,time:number):UniformValues{
 const group=definitionId.slice(5).toLowerCase(),params=KAGEE_PARAMETERS.filter(p=>p.id.startsWith(`kagee.${group}.`)),raw:Record<string,number|string|boolean>={};
 for(const p of params){const v=values[p.id]??p.defaultValue;raw[p.id.slice(`kagee.${group}.`.length)]=p.type==='number'?Math.max(p.min!,Math.min(p.max!,typeof v==='number'&&Number.isFinite(v)?v:p.defaultValue as number)):p.type==='string'&&p.choices?(typeof v==='string'&&p.choices.includes(v)?v:p.defaultValue as string):p.type==='boolean'?Boolean(v):String(v);}
 const n=(key:string)=>Number(raw[key]),pct=(key:string)=>n(key)/100,col=(key:string)=>['r','g','b','a'].map(c=>n(`${key}.${c}`)),index=(key:string)=>params.find(p=>p.id===`kagee.${group}.${key}`)!.choices!.indexOf(String(raw[key]));
 const out:UniformValues={size:[width,height],texel:[1/width,1/height],aspect:width/height,time,seed:(Math.floor(time*60)*1.618)%97};
 if(group==='blur')Object.assign(out,{shape:raw.mode==='iris'?1:raw.mode==='tilt'?2:0,center:[pct('center_x'),pct('center_y')],focus:pct('focus'),softness:pct('softness'),angle:rad(n('angle')),invert:raw.invert?1:0,zoom:pct('zoom')*.5,spin:rad(n('spin')),mode:index('mode'),radius:n('radius')});
 if(group==='lens'){const distortion=pct('distortion')*.6;Object.assign(out,{distortion,dist_zoom:distortion>0?1/(1+distortion*(.25*(width/height)**2+.25)):1,ca_amount:pct('ca'),sharpen:pct('sharpen')*1.5,grain:pct('grain'),grain_size:n('grain_size'),vig_amount:pct('vig_amount'),vig_radius:pct('vig_radius'),vig_soft:pct('vig_soft'),vig_round:pct('vig_round'),vig_color:col('vig_color'),lb_ratio:n('lb_ratio'),lb_color:col('lb_color')});}
 if(group==='retro')Object.assign(out,{mode:index('mode'),palette:index('palette'),mix_amount:pct('mix'),noise_amt:pct('noise'),scanline:pct('scanline'),jitter:pct('jitter'),curvature:pct('curvature'),fade:pct('fade'),pixel_size:n('pixel_size'),levels:n('levels'),dither:pct('dither'),frame_seed:(Math.floor(time*18)*7.31)%911});
 if(group==='glow')Object.assign(out,{threshold:pct('threshold'),knee:pct('knee')*.5+.001,saturation:pct('saturation'),bloom_int:pct('intensity'),radius:n('radius'),tint:col('tint'),flare:index('flare'),streak_len:n('streak_len'),streak_int:pct('streak_int')*Math.sqrt(Math.max(1,Math.min(40,n('streak_len')/40))),streak_angle:rad(n('streak_angle')),streak_tint:col('streak_tint')});
 if(group==='trail')Object.assign(out,{decay:pct('decay'),mode:index('mode'),tint:col('tint'),drift:[n('drift_x')/1000,n('drift_y')/1000],zoom:1+n('zoom')/1000,fps_limit:n('fps_limit')});
 if(group==='flash'){
  const hz=n('frequency'),cycles=time*hz,shot=Math.floor(cycles),age=(cycles-shot)/hz;
  const pulse=Math.max(0,Math.min(1,(.13-age)/.10));
  const angle=-Math.PI/2+kageeNoise(shot+1)*Math.PI/3;
  Object.assign(out,{amount:n('amount')*pulse*pulse,toLight:[Math.cos(angle),Math.sin(angle)]});
 }
 if(group==='glitch'){const period=60/Math.max(1,n('bpm'))*n('bpm_every'),since=time%period,burst=Math.max(n('burst'),raw.bpm_on&&since<n('burst_dur')?1-since/n('burst_dur'):0);Object.assign(out,{amount:pct('base')+pct('burst_gain')*burst*burst,seed:(Math.floor(time*n('rate'))*13.37)%997,rgb_split:pct('rgb_split'),block_amt:pct('block'),block_size:n('block_size'),tear:pct('tear'),warp:pct('warp'),warp_scale:n('warp_scale'),warp_speed:n('warp_speed'),color_amt:pct('color'),scan_noise:pct('scan')});}
 if(group==='light'){
  const ambient=col('ambient_color');out.ambient=ambient.slice(0,3).map(c=>c*pct('ambient'));out.haze_alpha=raw.haze_alpha?1:0;
  for(let i=0;i<4;i++){const k=`L${i+1}`,phase=i*1.7,t=time*n(`${k}_speed`)+phase,amt=pct(`${k}_anim_amt`),type=index(`${k}_type`);let x=pct(`${k}_x`),y=pct(`${k}_y`),angle=n(`${k}_angle`),intensity=pct(`${k}_int`);
   switch(raw[`${k}_anim`]){case 'sweep':if(type===0)x+=Math.sin(t*Math.PI*2)*.4*amt;else angle+=Math.sin(t*Math.PI*2)*40*amt;break;case 'orbit':x+=Math.cos(t*Math.PI*2)*.3*amt;y+=Math.sin(t*Math.PI*2)*.2*amt;angle+=t*360*amt;break;case 'pulse':intensity*=1-amt+amt*(.5+.5*Math.sin(t*Math.PI*2));break;case 'flicker':intensity*=1-amt*(.5+.5*kageeNoise(time*(4+n(`${k}_speed`)*20)+phase*10));break;case 'beat':{const beat=60/Math.max(1,n('bpm'));intensity*=1-amt+amt*Math.exp(-(time%beat)*6/beat);break;}}
   out[`l${i}a`]=[x,y,pct(`${k}_radius`),pct(`${k}_soft`)];out[`l${i}b`]=[...col(`${k}_color`).slice(0,3),intensity];out[`l${i}c`]=[type,rad(angle),type===1?rad(n(`${k}_width`)):n(`${k}_width`),raw[`${k}_on`]?1:0];
  }
 }
 return out;
}
// Same smooth lattice-noise shape used for KAGEE's light flicker.
function kageeNoise(x:number){const hash=(v:number)=>{let t=Math.imul(v,0x27d4eb2d)>>>0;t^=t>>>15;t=Math.imul(t,0x85ebca6b)>>>0;t^=t>>>13;t=Math.imul(t,0xc2b2ae35)>>>0;t^=t>>>16;return (t&0xffffff)/0xffffff*2-1;},i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return hash(i)+(hash(i+1)-hash(i))*u;}
export function createKageeTrailClock(){
 let prior:{tick:number;last:number;key:string}|undefined;
 return {next(context:KageeContext,width:number,height:number,fps:number){const key=JSON.stringify([context.generation,context.identity,width,height]),reset=!prior||prior.key!==key||context.tick<prior.tick||context.tick-prior.tick>TICKS_PER_SECOND,advance=reset||(context.tick!==prior!.tick&&(fps<=0||context.tick-prior!.last>=TICKS_PER_SECOND/fps));prior={tick:context.tick,last:advance?context.tick:prior!.last,key};return {reset,advance};},reset(){prior=undefined;}};
}
const copyFragment=`varying vec2 vUv;uniform sampler2D image;uniform float inputStraight;uniform float outputStraight;void main(){vec4 c=texture2D(image,vUv);if(inputStraight>.5)c.rgb*=c.a;if(outputStraight>.5)c.rgb=c.a>1e-6?c.rgb/c.a:vec3(0.);gl_FragColor=c;}`;
const gradeFragment=`varying vec2 vUv;uniform sampler2D image;uniform sampler2D clut;uniform float split;uniform float detail;uniform vec2 texel;
vec3 lookup(vec3 p,float b){return texture2D(clut,vec2((b*33.+p.r*32.+.5)/1089.,(p.g*32.+.5)/33.)).rgb;}
void main(){
 vec4 c=texture2D(image,vUv);
 if(split>=0.&&vUv.x<split){gl_FragColor=split-vUv.x<.0015?vec4(1.):c;return;}
 vec3 rgb=c.rgb/max(c.a,.0001);
 float peak=max(1.,max(rgb.r,max(rgb.g,rgb.b)));
 vec3 p=clamp(rgb/peak,0.,1.);
 if(detail>0.&&c.a>.001){vec4 neighbours=texture2D(image,vUv+vec2(texel.x,0.))+texture2D(image,vUv-vec2(texel.x,0.))+texture2D(image,vUv+vec2(0.,texel.y))+texture2D(image,vUv-vec2(0.,texel.y));float edge=dot(p-neighbours.rgb/(max(neighbours.a,.001)*peak),vec3(.2126,.7152,.0722));p=clamp(p+clamp(edge,-.12,.12)*smoothstep(.005,.025,abs(edge))*detail,0.,1.);}
 float b=p.b*32.;
 vec3 graded=mix(lookup(p,floor(b)),lookup(p,min(floor(b)+1.,32.)),fract(b));
 gl_FragColor=vec4(clamp(graded*(peak*c.a),-65504.,65504.),c.a);
}`;
const flashFragment=`varying vec2 vUv;
uniform sampler2D image;
uniform sampler2D caster;
uniform float amount;
uniform vec2 texel;
uniform float flipCaster;
uniform vec2 toLight;
float coverage(vec2 uv){
 if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return 0.;
 if(flipCaster>.5)uv.y=1.-uv.y;
 return texture2D(caster,uv).a;
}
float rimReadAlpha(vec2 uv,vec2 pixel){
 return coverage(clamp(uv,.5*pixel,1.-.5*pixel));
}
float shadowTap(int casterIndex,vec2 uv){return coverage(uv);}
${rimBand}
${shadowKernel}
void main(){
 vec4 c=texture2D(image,vUv);
 if(amount<=0.){gl_FragColor=c;return;}
 vec2 scale=vec2(texel.x/texel.y,1.);
 float subject=coverage(vUv);
 float facing=clamp(.5+dot((vUv-.5)/scale,toLight),0.,1.);
 vec3 base=c.rgb/max(c.a,.00001);
 vec3 reflected=base*(amount*mix(.30,.65+1.15*facing,subject)*(.25+.75*facing));
 vec3 lit=base+max(1.-base,0.)*reflected/(1.+reflected);
 if(subject>0.){
  float band=directionalRimBand(vUv,toLight*scale*(.012*1.6/18.),texel,subject,false);
  lit=directionalRimColor(base,lit,vec3(1.),band*amount*subject);
 }
 float shadow=0.;
 if(subject<1.)shadow=.42*amount*projectedShadowCoverage(0,vUv+.045*toLight*scale,.006*2.2*scale);
 gl_FragColor=vec4(lit*(c.a-shadow*max(c.a-subject,0.)),c.a+(1.-c.a)*shadow);
}`;
const shader=(key:string)=>(programs as Record<string,string>)[key];

/** Each effect / stream owns its textures. Inputs are never attached as outputs.
 * All KAGEE programs run premultiplied; only the Sylph layer boundary is straight RGBA. */
export function createKageeEffectRenderer(definitionId:string){
 if(!KAGEE_EFFECTS.some(d=>d.id===definitionId))throw new Error(`未知舞台效果：${definitionId}`);
 const scene=new THREE.Scene(),camera=new THREE.Camera(),geometry=new THREE.PlaneGeometry(2,2),materials=new Map<string,THREE.ShaderMaterial>(),targets=new Map<string,THREE.WebGLRenderTarget>(),clock=createKageeTrailClock();
 let disposed=false,lut:THREE.DataTexture|undefined,gradeSignature='',cubeText='',cube:KageeCube|undefined,hasTrail=false,hasTrailHistory=false,trailTick=-1;
 const mesh=new THREE.Mesh(geometry);scene.add(mesh);
 const target=(key:string,width:number,height:number)=>{let t=targets.get(key);if(!t){t=new THREE.WebGLRenderTarget(width,height,{type:THREE.HalfFloatType,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});targets.set(key,t);}else if(t.width!==width||t.height!==height)t.setSize(width,height);return t;};
 const material=(key:string,fragment:string)=>{let m=materials.get(key);if(!m){const uniforms:Record<string,THREE.IUniform>={};for(const match of fragment.matchAll(/uniform\s+(\w+)\s+(\w+)\s*;/g))uniforms[match[2]]={value:match[1]==='vec2'?[0,0]:match[1]==='vec3'?[0,0,0]:match[1]==='vec4'?[0,0,0,0]:match[1].startsWith('sampler')?null:0};m=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,depthTest:false,depthWrite:false,blending:THREE.NoBlending});materials.set(key,m);}return m;};
 const reset=()=>{clock.reset();hasTrail=false;hasTrailHistory=false;trailTick=-1;};
 return {reset,dispose(){if(disposed)return;disposed=true;materials.forEach(m=>m.dispose());targets.forEach(t=>t.dispose());lut?.dispose();geometry.dispose();},render(renderer:THREE.WebGLRenderer,input:THREE.Texture,output:THREE.WebGLRenderTarget,values:Values,width:number,height:number,premultiplied:boolean,context:KageeContext,time=context.tick/TICKS_PER_SECOND,blurRadius?:number){
  if(disposed)throw new Error('特效渲染器已释放');if(input===output.texture)throw new Error('特效输入与输出必须独立');
  const previous=renderer.getRenderTarget(),autoClear=renderer.autoClear,uniforms=kageeUniformValues(definitionId,values,width,height,time);
  const draw=(key:string,fragment:string,source:THREE.Texture,destination:THREE.WebGLRenderTarget,extra:Record<string,unknown>={})=>{const m=material(key,fragment);for(const [k,v] of Object.entries({...uniforms,image:source,...extra}))if(m.uniforms[k])m.uniforms[k].value=v;mesh.material=m;renderer.setRenderTarget(destination);renderer.render(scene,camera);return destination.texture;};
  const copy=(source:THREE.Texture,destination:THREE.WebGLRenderTarget,inputStraight=false,outputStraight=false)=>draw('copy',copyFragment,source,destination,{inputStraight:inputStraight?1:0,outputStraight:outputStraight?1:0});
  const blur=(key:string,source:THREE.Texture,radius:number,w:number,h:number,direction?:readonly number[],destination?:THREE.WebGLRenderTarget)=>{
   if(radius<.5)return source;const ds=radius>96?8:radius>40?4:radius>16?2:1,bw=Math.max(1,Math.floor(w/ds)),bh=Math.max(1,Math.floor(h/ds));let current=source;
   if(ds>1)current=draw('down',shader('blur:PSDown'),current,target(`${key}:down`,bw,bh),{src_texel:[1/w,1/h],down_scale:ds*.5});
   let slot=0;const axis=(sigma:number,dx:number,dy:number,last=false)=>{const pass=(s:number,last=false)=>{const spacing=Math.max(1,3*s/16),output=last&&ds===1&&destination?destination:target(`${key}:${slot++%2}`,bw,bh);current=draw('gaussian',shader('blur:PSBlur'),current,output,{tap_step:[dx*spacing/bw,dy*spacing/bh],sigma:Math.max(s/spacing,.01)});};const spacing=Math.max(1,3*sigma/16);if(spacing>1.5){const pre=spacing*.75;pass(pre);sigma=Math.sqrt(Math.max(sigma*sigma-pre*pre,.25));}pass(sigma,last);};
   const sigma=radius/ds*.5;if(direction)axis(sigma,direction[0],direction[1],true);else{axis(sigma,1,0);axis(sigma,0,1,true);}return current;
  };
  try{
   renderer.autoClear=false;
   const base=premultiplied?input:copy(input,target('input',width,height),true);let result=premultiplied&&output.texture.type===THREE.HalfFloatType&&definitionId!=='kageeTrail'?output:target('result',width,height),resultTexture:THREE.Texture;
   if(definitionId==='kageeBlur'){
    if(blurRadius!==undefined)uniforms.radius=blurRadius;const mode=uniforms.mode as number;if(mode===4)resultTexture=draw('zoom',shader('blurfx:PSZoom'),base,result);else {
     // Keep the half-float rounding, upsampling and straight-alpha boundaries.
     const direct=(mode===0||mode===3)&&premultiplied&&output.texture.type===THREE.HalfFloatType&&output.width===width&&output.height===height;
     const angle=uniforms.angle as number,blurred=blur('blur',base,uniforms.radius as number,width,height,mode===3?[Math.cos(angle),Math.sin(angle)]:undefined,direct?output:undefined);resultTexture=mode===1||mode===2?draw('focus',shader('blurfx:PSMask'),base,result,{blurred}):blurred;
    }
   }else if(definitionId==='kageeGlow'){
    const hw=Math.max(1,Math.floor(width/2)),hh=Math.max(1,Math.floor(height/2)),bright=draw('bright',shader('glow:PSBright'),base,target('bright',hw,hh)),radius=uniforms.radius as number,ba=blur('bloomA',bright,radius*.35,hw,hh),bb=blur('bloomB',bright,radius*1.2,hw,hh),flare=uniforms.flare as number,angle=(uniforms.streak_angle as number)+(flare===2?Math.PI/4:0);let sa=ba,sb=ba;
    if(flare>0)sa=blur('streakA',bright,(uniforms.streak_len as number)*.5,hw,hh,[Math.cos(angle),Math.sin(angle)]);if(flare>1)sb=blur('streakB',bright,(uniforms.streak_len as number)*.5,hw,hh,[-Math.sin(angle),Math.cos(angle)]);
    resultTexture=draw('glow',shader('glow:PSComposite'),base,result,{bloom_a:ba,bloom_b:bb,streak_a:sa,streak_b:sb,streaks:flare===0?0:flare===1?1:2});
   }else if(definitionId==='kageeTrail'){
    const state=clock.next(context,width,height,uniforms.fps_limit as number),repeat=context.tick===trailTick;let history=target('history',width,height);trailTick=context.tick;if(state.reset){hasTrail=false;hasTrailHistory=false;}
    if(!hasTrail){copy(base,result);hasTrail=true;}else if(state.advance||repeat){
     if(state.advance){[result,history]=[history,result];targets.set('result',result);targets.set('history',history);hasTrailHistory=true;}
     // Repaint a paused frame against its fixed preceding history, without accumulating it again.
     if(hasTrailHistory)draw('trail',shader('trail:PSTrail'),base,result,{prev:history.texture});else copy(base,result);
    }resultTexture=result.texture;
   }else if(definitionId==='kageeGrade'){
    const nextCube=String(values['kagee.grade.cube']??'');if(nextCube!==cubeText){cube=nextCube?parseKageeCube(nextCube):undefined;cubeText=nextCube;}
    const signature=JSON.stringify(KAGEE_PARAMETERS.filter(p=>p.id.startsWith('kagee.grade.')&&!['kagee.grade.split','kagee.grade.compare'].includes(p.id)).map(p=>values[p.id]??p.defaultValue));
    if(!lut||signature!==gradeSignature){const generated=buildKageeGradeLut(values,cube);lut?.dispose();lut=new THREE.DataTexture(generated.data,generated.width,generated.height,THREE.RGBAFormat,THREE.FloatType);lut.minFilter=lut.magFilter=THREE.LinearFilter;lut.needsUpdate=true;gradeSignature=signature;}
    resultTexture=draw('grade',gradeFragment,base,result,{clut:lut,split:values['kagee.grade.compare']?Number(values['kagee.grade.split']??50)/100:-1});
   }else if(definitionId==='kageeFlash')resultTexture=draw('flash',flashFragment,base,result,{caster:context.flashCaster??base,flipCaster:0});
   else {const name=definitionId.slice(5).toLowerCase(),entry=name==='light'?'PSLight':name==='lens'?'PSLens':name==='retro'?'PSRetro':'PSGlitch';resultTexture=draw(name,shader(`${name}:${entry}`),base,result);}
   if(resultTexture!==output.texture)copy(resultTexture,output,false,!premultiplied);
  }finally{renderer.autoClear=autoClear;renderer.setRenderTarget(previous);}
 }};
}
