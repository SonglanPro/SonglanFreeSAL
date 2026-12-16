import * as THREE from 'three';
import {TICKS_PER_SECOND} from '../../model/types';
import {vertex} from './shaders';
import {GLASS_REGION} from '../../model/obs-fx';
import blurRegion from '../../effects/lab/blur-region.glsl?raw';

// OBS 效果包重实现的渲染器。
// 磨砂玻璃(全画面随机加权采样)、递归(环形纹理队列反馈+防同帧重复)、
// 冻结(抓帧保持+周期重抓+区域合成)、故障(时间门控+横块错位+RGB分离)、
// 色彩飞溅(HSV距离软遮罩)、复古像素(Bayer抖动+4色调色板+跳帧锁存)。
// 所有 GLSL 均为按理解新写，未复制原始 HLSL。
export type ObsFxContext = { tick: number; generation: number; identity: string };

const palettes = {
  gameboy: [[.055, .219, .055], [.196, .388, .196], [.554, .674, .362], [.914, .929, .749]],
  urban: [[.055, .086, .231], [.294, .361, .502], [.733, .698, .612], [.965, .976, .929]],
} as const;

function sdRoundBox(): string {
  return `float sdRoundBox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,vec2(0.)))+min(max(q.x,q.y),0.)-r;}`;
}

const frostedGlassFragment = `precision highp float;
varying vec2 vUv;
uniform sampler2D image;
uniform vec2 resolution;
uniform float blur;
uniform float brightness;
uniform float region_enabled;
uniform float region_center_x;
uniform float region_center_y;
uniform float region_width;
uniform float region_height;
uniform float region_curvature;
uniform float region_feather;
uniform float premultiplied;
${blurRegion}
float hash12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
  float coverage=region_enabled<.5?1.:blurOutsideRegion(vec2(vUv.x,1.-vUv.y),resolution,
    vec2(region_center_x,region_center_y)*.01,vec2(region_width,region_height)*.01,region_curvature*.01,region_feather*.01);
  vec4 base;
  if(coverage<1.){
    base=texture2D(image,vUv);
    if(coverage<=0.){gl_FragColor=base;return;}
    if(premultiplied<.5)base.rgb*=base.a;
  }
  vec4 acc=vec4(0.);
  float total=0.;
  float spread=blur*.06;
  for(int i=0;i<32;i++){
    float fi=float(i);
    vec2 h=vec2(hash12(vUv*resolution+fi*17.13),hash12(vUv*resolution+fi*29.71))*2.-1.;
    float w=exp(-dot(h,h));
    vec4 sampleColor=texture2D(image,clamp(vUv+h*spread,vec2(0.),vec2(1.)));
    if(premultiplied<.5)sampleColor.rgb*=sampleColor.a;
    acc+=sampleColor*w;
    total+=w;
  }
  acc/=max(total,1e-4);
  acc.rgb*=1.+brightness;
  if(coverage<1.)acc=mix(base,acc,coverage);
  if(premultiplied<.5)acc.rgb=acc.a>1e-6?acc.rgb/acc.a:vec3(0.);
  gl_FragColor=acc;
}`;

const glitchFragment = `precision highp float;
varying vec2 vUv;
uniform sampler2D image;
uniform float time;
uniform float frequency;
uniform float strength;
uniform float density;
uniform float rgbSplit;
uniform float premultiplied;
float hash11(float n){return fract(sin(n)*43758.5453123);}
float vnoise(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hash11(i),hash11(i+1.),f);}
vec4 sampleAt(vec2 uv){
  if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return vec4(0.);
  vec4 c=texture2D(image,uv);
  if(premultiplied>.5)c.rgb=c.a>1e-6?c.rgb/c.a:vec3(0.);
  return c;
}
void main(){
  float segment=floor(time*8.);
  float gate=frequency>=100.?1.:frequency<=0.?0.:step(1.-frequency*.01,hash11(segment*7.31));
  float bandCount=floor(mix(4.,40.,clamp(density,0.,100.)*.01));
  float band=floor(vUv.y*bandCount);
  float shift=(vnoise(band*3.7+time*9.)-.5)*strength*.04*gate;
  float split=rgbSplit*.005*gate;
  vec2 uv=vUv+vec2(shift,0.);
  vec4 c=sampleAt(uv);
  if(split!=0.){
    c.r=sampleAt(uv+vec2(split,0.)).r;
    c.b=sampleAt(uv-vec2(split,0.)).b;
  }
  if(c.a<=0.)c.rgb=vec3(0.);
  if(premultiplied>.5)c.rgb*=c.a;
  gl_FragColor=c;
}`;

const colorSplashFragment = `precision highp float;
varying vec2 vUv;
uniform sampler2D image;
uniform vec3 keyColor;
uniform float tolerance;
uniform float saturation;
uniform float contrast;
uniform float brightness;
uniform float premultiplied;
vec3 rgb2hsv(vec3 c){
  vec4 k=vec4(0.,-1./3.,2./3.,-1.);
  vec4 p=mix(vec4(c.bg,k.wz),vec4(c.gb,k.xy),step(c.b,c.g));
  vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));
  float d=q.x-min(q.w,q.y);
  return vec3(abs(q.z+(q.w-q.y)/(6.*d+1e-10)),d/(q.x+1e-10),q.x);
}
void main(){
  vec4 c=texture2D(image,vUv);
  if(premultiplied>.5)c.rgb=c.a>1e-6?c.rgb/c.a:vec3(0.);
  vec3 hsv=rgb2hsv(c.rgb),key=rgb2hsv(keyColor);
  float dh=abs(hsv.x-key.x);dh=min(dh,1.-dh);
  float dist=sqrt(dh*dh+(hsv.y-key.y)*(hsv.y-key.y)*.25);
  float tol=max(tolerance*.01,.001);
  float m=1.-smoothstep(tol*.5,tol,dist);
  float l=dot(c.rgb,vec3(.2126,.7152,.0722));
  l=clamp((l-.5)*contrast+.5+brightness,0.,1.);
  vec3 gray=mix(vec3(l),c.rgb,clamp(saturation,0.,2.));
  vec3 rgb=mix(gray,c.rgb,m);
  if(premultiplied>.5)rgb*=c.a;
  gl_FragColor=vec4(rgb,c.a);
}`;

const retroGameFragment = `precision highp float;
varying vec2 vUv;
uniform sampler2D image;
uniform vec2 resolution;
uniform float pixelSize;
uniform float brightness;
uniform vec3 palette0;
uniform vec3 palette1;
uniform vec3 palette2;
uniform vec3 palette3;
uniform float premultiplied;
float bayer2(vec2 a){a=floor(a);return fract(a.x*.5+a.y*a.y*.75);}
float bayer4(vec2 a){return bayer2(.5*a)*.25+bayer2(a);}
void main(){
  vec2 cells=resolution/max(pixelSize*max(1.,resolution.y/1080.),1.);
  vec2 cell=floor(vUv*cells);
  vec4 c=texture2D(image,(cell+.5)/cells);
  if(premultiplied>.5)c.rgb=c.a>1e-6?c.rgb/c.a:vec3(0.);
  float l=clamp(dot(c.rgb,vec3(.2126,.7152,.0722))*(1.+brightness),0.,1.);
  float v=l*3.999+(bayer4(cell)-.4375)*1.5;
  float idx=floor(clamp(v,0.,3.999));
  vec3 rgb=idx<.5?palette0:idx<1.5?palette1:idx<2.5?palette2:palette3;
  if(c.a<=0.)rgb=vec3(0.);
  if(premultiplied>.5)rgb*=c.a;
  gl_FragColor=vec4(rgb,c.a);
}`;

const recursionFragment = `precision highp float;
varying vec2 vUv;
uniform sampler2D image;
uniform sampler2D history;
uniform vec2 offset;
uniform float scale;
uniform float rotation;
uniform float decay;
uniform float inverse;
uniform float premultiplied;
void main(){
  vec4 cur=texture2D(image,vUv);
  vec2 p=vUv-.5;
  float co=cos(rotation),si=sin(rotation);
  p=mat2(co,-si,si,co)*p/max(scale,.001);
  p-=offset*.5;
  vec2 huv=p+.5;
  vec4 old=vec4(0.);
  if(all(greaterThanEqual(huv,vec2(0.)))&&all(lessThanEqual(huv,vec2(1.))))old=texture2D(history,huv);
  vec3 curRgb=premultiplied>.5?cur.rgb:cur.rgb*cur.a;
  vec3 oldRgb=(premultiplied>.5?old.rgb:old.rgb*old.a)*decay;
  float oldA=old.a*decay;
  vec3 topRgb=inverse>.5?oldRgb:curRgb;
  float topA=inverse>.5?oldA:cur.a;
  vec3 bottomRgb=inverse>.5?curRgb:oldRgb;
  float bottomA=inverse>.5?cur.a:oldA;
  float a=topA+bottomA*(1.-topA);
  vec3 rgb=topRgb+bottomRgb*(1.-topA);
  if(premultiplied<.5)rgb=a>1e-6?rgb/a:vec3(0.);
  gl_FragColor=vec4(rgb,a);
}`;

const freezeFragment = `precision highp float;
varying vec2 vUv;
uniform sampler2D image;
uniform sampler2D hold;
uniform vec2 resolution;
uniform vec4 region;
uniform float premultiplied;
${sdRoundBox()}
void main(){
  vec2 p=vUv*resolution;
  vec2 b=region.zw*resolution;
  float d=sdRoundBox(p-region.xy*resolution,b,0.);
  float m=1.-smoothstep(-1.5,1.5,d);
  gl_FragColor=mix(texture2D(image,vUv),texture2D(hold,vUv),m);
}`;

const copyFragment = `precision highp float;
varying vec2 vUv;
uniform sampler2D image;
void main(){gl_FragColor=texture2D(image,vUv);}`;

// 原 OBS shader: lerp(current, previous_output, 1 - exp2(-7 * strength)).
// 历史保持输入的 Alpha 表示，混合时统一为预乘颜色，避免透明边缘变暗。
const motionBlurFragment = `varying vec2 vUv;
uniform sampler2D image;uniform sampler2D previous;
uniform float weight;uniform float premultiplied;
void main(){
 vec4 c=texture2D(image,vUv),p=texture2D(previous,vUv);
 if(premultiplied<.5){c.rgb*=c.a;p.rgb*=p.a;}
 vec4 result=mix(c,p,weight);
 if(premultiplied<.5)result.rgb=result.a>1e-6?result.rgb/result.a:vec3(0.);
 if(result.a<=0.)result.rgb=vec3(0.);
 gl_FragColor=result;
}`;

const number = (values: Readonly<Record<string, unknown>>, key: string, fallback: number, min: number, max: number) => {
  const raw = values[key];
  const value = typeof raw === 'number' && Number.isFinite(raw) ? raw : fallback;
  return Math.max(min, Math.min(max, value));
};
const flag = (values: Readonly<Record<string, unknown>>, key: string, fallback = false) => {
  const raw = values[key];
  return typeof raw === 'boolean' ? raw : fallback;
};

/** 每个效果实例一个渲染器（经 RenderPipeline.auxiliary 保管生命周期）。
 * reset 释放历史/保持/锁存目标；dispose 终结且幂等。 */
export function createObsFxRenderer(definitionId: string) {
  const known = ['obsFxFrostedGlass', 'obsFxRecursion', 'obsFxFreeze', 'obsFxGlitch', 'obsFxColorSplash', 'obsFxRetroGame', 'obsFxMotionBlur'];
  if (!known.includes(definitionId)) throw new Error(`未知 OBS 效果：${definitionId}`);
  const geometry = new THREE.PlaneGeometry(2, 2);
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const makeMaterial = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) =>
    new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  const copy = makeMaterial(copyFragment, { image: { value: null } });
  const mesh = new THREE.Mesh(geometry, copy);
  scene.add(mesh);
  const materials: Record<string, THREE.ShaderMaterial> = {
    obsFxMotionBlur: makeMaterial(motionBlurFragment, { image: { value: null }, previous: { value: null }, weight: { value: 0 }, premultiplied: { value: 0 } }),
    obsFxFrostedGlass: makeMaterial(frostedGlassFragment, { image: { value: null }, resolution: { value: new THREE.Vector2() }, ...Object.fromEntries(GLASS_REGION.map(p=>[p.key,{value:p.default}])), blur: { value: .35 }, brightness: { value: .1 }, premultiplied: { value: 0 } }),
    obsFxGlitch: makeMaterial(glitchFragment, { image: { value: null }, time: { value: 0 }, frequency: { value: 20 }, strength: { value: 40 }, density: { value: 40 }, rgbSplit: { value: 40 }, premultiplied: { value: 0 } }),
    obsFxColorSplash: makeMaterial(colorSplashFragment, { image: { value: null }, keyColor: { value: new THREE.Vector3(1, 0, 0) }, tolerance: { value: 30 }, saturation: { value: 0 }, contrast: { value: 1 }, brightness: { value: 0 }, premultiplied: { value: 0 } }),
    obsFxRetroGame: makeMaterial(retroGameFragment, { image: { value: null }, resolution: { value: new THREE.Vector2() }, pixelSize: { value: 4 }, brightness: { value: 0 }, palette0: { value: new THREE.Vector3(...palettes.gameboy[0]) }, palette1: { value: new THREE.Vector3(...palettes.gameboy[1]) }, palette2: { value: new THREE.Vector3(...palettes.gameboy[2]) }, palette3: { value: new THREE.Vector3(...palettes.gameboy[3]) }, premultiplied: { value: 0 } }),
    obsFxRecursion: makeMaterial(recursionFragment, { image: { value: null }, history: { value: null }, offset: { value: new THREE.Vector2() }, scale: { value: .96 }, rotation: { value: 0 }, decay: { value: .88 }, inverse: { value: 0 }, premultiplied: { value: 0 } }),
    obsFxFreeze: makeMaterial(freezeFragment, { image: { value: null }, hold: { value: null }, resolution: { value: new THREE.Vector2() }, region: { value: new THREE.Vector4(.5, .5, .5, .5) }, premultiplied: { value: 0 } }),
  };
  const material = materials[definitionId];
  const target = (width: number, height: number) => new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  // 递归: 环形队列 + 一个工作目标；冻结/复古: 单个保持/锁存目标。
  let ring: THREE.WebGLRenderTarget[] = [], ringHead = 0, ringWork: THREE.WebGLRenderTarget | undefined;
  let hold: THREE.WebGLRenderTarget | undefined;
  let latch: THREE.WebGLRenderTarget | undefined;
  let motion: THREE.WebGLRenderTarget[] = [], motionIndex = 0, motionTick = -1, motionSignature = '', motionHasHistory = false;
  let lastTick = -1, lastAdvance = -1, glitchTime = 0, latchBucket = -1, latchSignature = '', captured = false, captureTick = 0;
  let disposed = false;
  const releaseTemporal = () => {
    ring.forEach(item => item.dispose()); ring = []; ringHead = 0;
    ringWork?.dispose(); ringWork = undefined;
    hold?.dispose(); hold = undefined;
    latch?.dispose(); latch = undefined;
    motion.forEach(item => item.dispose()); motion = []; motionIndex = 0; motionTick = -1; motionSignature = ''; motionHasHistory = false;
    lastTick = -1; lastAdvance = -1; glitchTime = 0; latchBucket = -1; latchSignature = ''; captured = false; captureTick = 0;
  };
  const ensureSize = (item: THREE.WebGLRenderTarget, width: number, height: number) => { if (item.width !== width || item.height !== height) item.setSize(width, height); return item; };
  return {
    render(renderer: THREE.WebGLRenderer, image: THREE.Texture, output: THREE.WebGLRenderTarget, values: Readonly<Record<string, unknown>>, width: number, height: number, premultiplied: boolean, context: ObsFxContext, time: number) {
      if (disposed) throw new Error('OBS 效果渲染器已释放');
      if (image === output.texture) throw new Error('OBS 效果输入与输出不能是同一纹理');
      const prior = renderer.getRenderTarget(), autoClear = renderer.autoClear;
      const draw = (mat: THREE.ShaderMaterial, destination: THREE.WebGLRenderTarget) => { mesh.material = mat; renderer.setRenderTarget(destination); renderer.render(scene, camera); };
      const blit = (texture: THREE.Texture, destination: THREE.WebGLRenderTarget) => { copy.uniforms.image.value = texture; draw(copy, destination); };
      try {
        renderer.autoClear = false;
        if (definitionId === 'obsFxMotionBlur') {
          const signature = JSON.stringify([width, height, premultiplied, context.generation, context.identity]);
          if (signature !== motionSignature || context.tick < motionTick || context.tick - motionTick > TICKS_PER_SECOND) {
            motion.forEach(item => item.dispose()); motion = []; motionTick = -1; motionIndex = 0; motionHasHistory = false; motionSignature = signature;
          }
          if (!motion.length) motion = [target(width, height), target(width, height)];
          const strength = number(values, 'obsfx.motionBlur.strength', .3, 0, 1);
          // 只有时间推进才把上次输出提交为前帧；草稿重绘只更新当帧输出。
          if (motionTick >= 0 && context.tick > motionTick) { motionIndex = 1 - motionIndex; motionHasHistory = true; }
          motionTick = context.tick;
          if (!motionHasHistory || strength === 0) {
            blit(image, motion[motionIndex]);
          } else {
            const uniforms = material.uniforms;
            uniforms.image.value = image; uniforms.previous.value = motion[1 - motionIndex].texture;
            uniforms.weight.value = 1 - Math.pow(2, -7 * strength); uniforms.premultiplied.value = premultiplied ? 1 : 0;
            draw(material, motion[motionIndex]);
          }
          blit(motion[motionIndex].texture, output); return;
        }
        if (definitionId === 'obsFxFrostedGlass') {
          const uniforms = material.uniforms;
          uniforms.image.value = image; uniforms.resolution.value.set(width, height);
          for(const p of GLASS_REGION){
            const id='obsfx.glass.'+p.key;
            uniforms[p.key].value=p.boolean?Number(flag(values,id)):number(values,id,p.default,p.min,p.max);
          }
          uniforms.blur.value = number(values, 'obsfx.glass.blur', .35, 0, 1);
          uniforms.brightness.value = number(values, 'obsfx.glass.brightness', .1, -1, 1);
          uniforms.premultiplied.value = premultiplied ? 1 : 0;
          draw(material, output); return;
        }
        if (definitionId === 'obsFxGlitch') {
          const paused = flag(values, 'obsfx.glitch.paused');
          const advanced = lastTick >= 0 && context.tick > lastTick && context.tick - lastTick < TICKS_PER_SECOND;
          if (advanced && !paused) glitchTime += (context.tick - lastTick) / TICKS_PER_SECOND;
          lastTick = context.tick;
          const uniforms = material.uniforms;
          uniforms.image.value = image;
          uniforms.time.value = glitchTime;
          uniforms.frequency.value = number(values, 'obsfx.glitch.frequency', 20, 0, 100);
          uniforms.strength.value = number(values, 'obsfx.glitch.strength', 40, 0, 100);
          uniforms.density.value = number(values, 'obsfx.glitch.density', 40, 0, 100);
          uniforms.rgbSplit.value = number(values, 'obsfx.glitch.rgbSplit', 40, 0, 100);
          uniforms.premultiplied.value = premultiplied ? 1 : 0;
          draw(material, output); return;
        }
        if (definitionId === 'obsFxColorSplash') {
          const uniforms = material.uniforms;
          uniforms.image.value = image;
          (uniforms.keyColor.value as THREE.Vector3).set(number(values, 'color.r', 1, 0, 1), number(values, 'color.g', 0, 0, 1), number(values, 'color.b', 0, 0, 1));
          uniforms.tolerance.value = number(values, 'obsfx.splash.tolerance', 30, 0, 100);
          uniforms.saturation.value = number(values, 'obsfx.splash.saturation', 0, 0, 2);
          uniforms.contrast.value = number(values, 'obsfx.splash.contrast', 1, .5, 2);
          uniforms.brightness.value = number(values, 'obsfx.splash.brightness', 0, -1, 1);
          uniforms.premultiplied.value = premultiplied ? 1 : 0;
          draw(material, output); return;
        }
        if (definitionId === 'obsFxRecursion') {
          // 槽数 = 延迟时长折算的帧数（按 48k tick 的 60fps 帧长），至少 1 至多 64。
          const frameTicks = TICKS_PER_SECOND / 60;
          const slots = Math.max(1, Math.min(64, Math.floor(number(values, 'obsfx.recursion.delayMs', 250, 0, 2000) * TICKS_PER_SECOND / 1000 / frameTicks) || 1));
          if (ring.length !== slots) {
            ring.forEach(item => item.dispose());
            ringWork?.dispose();
            ring = Array.from({ length: slots + 1 }, () => target(width, height));
            for (const item of ring) { renderer.setRenderTarget(item); renderer.clear(); }
            ringHead = 0;
            ringWork = ring.pop()!;
          }
          if (ring[0].width !== width || ring[0].height !== height) {
            for (const item of [...ring, ringWork!]) { item.setSize(width, height); renderer.setRenderTarget(item); renderer.clear(); }
            ringHead = 0;
          }
          const advance = lastAdvance < 0 || (context.tick > lastAdvance && context.tick - lastAdvance < TICKS_PER_SECOND);
          lastAdvance = Math.max(lastAdvance, context.tick);
          if (advance) {
            const oldest = ring[ringHead];
            ringHead = (ringHead + 1) % ring.length;
            const uniforms = material.uniforms;
            uniforms.image.value = image; uniforms.history.value = oldest.texture;
            (uniforms.offset.value as THREE.Vector2).set(number(values, 'obsfx.recursion.offset.x', 0, -1, 1), number(values, 'obsfx.recursion.offset.y', 0, -1, 1));
            uniforms.scale.value = number(values, 'obsfx.recursion.scale', .96, .1, 2);
            uniforms.rotation.value = number(values, 'obsfx.recursion.rotation', 0, -360, 360) * Math.PI / 180;
            uniforms.decay.value = number(values, 'obsfx.recursion.decay', .88, 0, 1);
            uniforms.inverse.value = flag(values, 'obsfx.recursion.inverse') ? 1 : 0;
            uniforms.premultiplied.value = premultiplied ? 1 : 0;
            draw(material, ringWork!);
            const free = (ringHead - 1 + ring.length) % ring.length;
            const recycled = ring[free];
            ring[free] = ringWork!;
            ringWork = recycled;
          }
          blit(ring[(ringHead - 1 + ring.length) % ring.length].texture, output);
          return;
        }
        if (definitionId === 'obsFxFreeze') {
          const holdMs = number(values, 'obsfx.freeze.holdMs', 0, 0, 60000);
          const refreshMs = number(values, 'obsfx.freeze.refreshMs', 0, 0, 60000);
          hold ??= target(width, height);
          if (hold.width !== width || hold.height !== height) { hold.setSize(width, height); captured = false; }
          const elapsedMs = captured ? (context.tick - captureTick) / TICKS_PER_SECOND * 1000 : Infinity;
          if (!captured || (refreshMs > 0 && elapsedMs >= refreshMs)) {
            blit(image, hold); captured = true; captureTick = context.tick;
          }
          if (holdMs > 0 && (context.tick - captureTick) / TICKS_PER_SECOND * 1000 >= holdMs) {
            blit(image, output); return;
          }
          const uniforms = material.uniforms;
          uniforms.image.value = image; uniforms.hold.value = hold.texture;
          uniforms.resolution.value.set(width, height);
          (uniforms.region.value as THREE.Vector4).set(number(values, 'obsfx.freeze.center.x', .5, -.5, 1.5), number(values, 'obsfx.freeze.center.y', .5, -.5, 1.5), number(values, 'obsfx.freeze.size.w', 1, 0, 1) * .5, number(values, 'obsfx.freeze.size.h', 1, 0, 1) * .5);
          uniforms.premultiplied.value = premultiplied ? 1 : 0;
          draw(material, output); return;
        }
        // obsFxRetroGame
        const fps = Math.round(number(values, 'obsfx.retro.frameRate', 0, 0, 60));
        const palette = values['obsfx.retro.palette'] === 'urban' ? palettes.urban : palettes.gameboy;
        const signature = JSON.stringify([width, height, palette, fps, premultiplied, values['obsfx.retro.pixelSize'], values['obsfx.retro.brightness']]);
        if (signature !== latchSignature) {
          latch?.dispose(); latch = target(width, height);
          latchSignature = signature; latchBucket = -1;
        }
        ensureSize(latch!, width, height);
        const bucket = fps === 0 ? context.tick : Math.floor(context.tick * fps / TICKS_PER_SECOND);
        if (fps === 0 || bucket !== latchBucket) {
          const uniforms = material.uniforms;
          uniforms.image.value = image; uniforms.resolution.value.set(width, height);
          uniforms.pixelSize.value = number(values, 'obsfx.retro.pixelSize', 4, 1, 32);
          uniforms.brightness.value = number(values, 'obsfx.retro.brightness', 0, -1, 1);
          (uniforms.palette0.value as THREE.Vector3).set(...palette[0] as [number, number, number]);
          (uniforms.palette1.value as THREE.Vector3).set(...palette[1] as [number, number, number]);
          (uniforms.palette2.value as THREE.Vector3).set(...palette[2] as [number, number, number]);
          (uniforms.palette3.value as THREE.Vector3).set(...palette[3] as [number, number, number]);
          uniforms.premultiplied.value = premultiplied ? 1 : 0;
          draw(material, latch!);
          latchBucket = bucket;
        }
        blit(latch!.texture, output);
        void time;
      } finally {
        renderer.autoClear = autoClear;
        renderer.setRenderTarget(prior);
      }
    },
    reset() { releaseTemporal(); },
    dispose() {
      if (disposed) return;
      disposed = true;
      releaseTemporal();
      for (const item of Object.values(materials)) item.dispose();
      copy.dispose();
      geometry.dispose();
    },
  };
}
