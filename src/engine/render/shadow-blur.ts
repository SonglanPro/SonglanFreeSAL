import * as THREE from 'three';
import {vertex} from './shaders';

const downFragment=`varying vec2 vUv;uniform sampler2D image;uniform vec2 sourceSize,destinationSize;
void main(){vec2 lo=floor(gl_FragCoord.xy)*sourceSize/destinationSize,hi=(floor(gl_FragCoord.xy)+1.)*sourceSize/destinationSize,base=floor(lo);float alpha=0.;
for(int y=0;y<3;y++)for(int x=0;x<3;x++){vec2 p=base+vec2(float(x),float(y));vec2 coverage=max(vec2(0.),min(hi,p+1.)-max(lo,p));alpha+=texture2D(image,(p+.5)/sourceSize).r*coverage.x*coverage.y;}
gl_FragColor=vec4(alpha/((hi.x-lo.x)*(hi.y-lo.y)),0.,0.,1.);}`;
const gaussianFragment=`varying vec2 vUv;uniform sampler2D image;uniform vec2 direction;uniform float sigma;uniform float weights[33];
float sampleAlpha(vec2 uv){if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return 0.;return texture2D(image,uv).r;}
float pairAlpha(vec2 uv,vec2 axis,float first,float second,float index){
 if(first+second<=0.)return 0.;
 vec2 a=uv+axis*index,b=a+axis;
 if(any(lessThan(min(a,b),vec2(0.)))||any(greaterThan(max(a,b),vec2(1.))))return sampleAlpha(a)*first+sampleAlpha(b)*second;
 return sampleAlpha(uv+axis*(index+second/(first+second)))*(first+second);
}
void main(){float alpha=sampleAlpha(vUv)*weights[0];for(int i=1;i<=32;i+=2){if(float(i)>ceil(3.*sigma))break;float a=weights[i],b=i<32&&float(i+1)<=ceil(3.*sigma)?weights[i+1]:0.;alpha+=pairAlpha(vUv,direction,a,b,float(i))+pairAlpha(vUv,-direction,a,b,float(i));}gl_FragColor=vec4(alpha,0.,0.,1.);}`;
const copyFragment='varying vec2 vUv;uniform sampler2D image;void main(){gl_FragColor=vec4(0.,0.,0.,texture2D(image,vUv).r);}';
const silhouetteFragment='varying vec2 vUv;uniform sampler2D image;void main(){gl_FragColor=vec4(texture2D(image,vUv).a>0.?1.:0.,0.,0.,1.);}';

/** Alpha-only Gaussian stored in R16F; the output keeps the caller's RGBA layout.
 * Each area-reduction step covers every source texel,
 * including fractional odd-size edges, before any wide kernel is evaluated. */
export function createShadowBlurRenderer(){
 const scene=new THREE.Scene(),camera=new THREE.Camera(),geometry=new THREE.PlaneGeometry(2,2),quad=new THREE.Mesh(geometry);scene.add(quad);
 const targets=new Map<string,THREE.WebGLRenderTarget>(),materials=new Map<string,THREE.ShaderMaterial>();let disposed=false;
 const target=(key:string,width:number,height:number)=>{let value=targets.get(key);if(!value){value=new THREE.WebGLRenderTarget(width,height,{depthBuffer:false,format:THREE.RedFormat,type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});targets.set(key,value);}else value.setSize(width,height);return value;};
 const draw=(renderer:THREE.WebGLRenderer,key:string,fragment:string,destination:THREE.WebGLRenderTarget,values:Record<string,unknown>)=>{
  let material=materials.get(key);if(!material){material=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,depthTest:false,depthWrite:false,blending:THREE.NoBlending,uniforms:Object.fromEntries(Object.entries(values).map(([name,value])=>[name,{value}]))});materials.set(key,material);}
  for(const[name,value]of Object.entries(values))material.uniforms[name].value=value;quad.material=material;renderer.setRenderTarget(destination);renderer.render(scene,camera);return destination.texture;
 };
 return {dispose(){if(disposed)return;disposed=true;materials.forEach(value=>value.dispose());targets.forEach(value=>value.dispose());geometry.dispose();},render(renderer:THREE.WebGLRenderer,input:THREE.Texture,output:THREE.WebGLRenderTarget,radius:number,width:number,height:number){
  if(disposed)throw new Error('投影模糊已释放');if(input===output.texture)throw new Error('投影模糊输入输出不能相同');
  const previous=renderer.getRenderTarget(),autoClear=renderer.autoClear;let current=input,w=width,h=height,level=0;
  try{
   renderer.autoClear=false;
   current=draw(renderer,'silhouette',silhouetteFragment,target('silhouette',w,h),{image:current});
   while(w>32&&radius*w/width>16||h>32&&radius*h/height>16){
    const nextW=Math.max(1,Math.ceil(w/2)),nextH=Math.max(1,Math.ceil(h/2));
    current=draw(renderer,'down',downFragment,target('down'+level++,nextW,nextH),{image:current,sourceSize:new THREE.Vector2(w,h),destinationSize:new THREE.Vector2(nextW,nextH)});w=nextW;h=nextH;
   }
   for(const [axis,sigma]of [[0,radius*.5*w/width],[1,radius*.5*h/height]]){
    if(sigma<=0)continue;const support=Math.ceil(3*sigma),weights=new Float32Array(33);let total=1;
    for(let i=1;i<=support;i++)total+=2*Math.exp(-.5*(i/sigma)**2);
    for(let i=0;i<=Math.min(32,support);i++)weights[i]=Math.exp(-.5*(i/sigma)**2)/total;
    current=draw(renderer,'gaussian',gaussianFragment,target('axis'+axis,w,h),{image:current,direction:new THREE.Vector2(axis===0?1/w:0,axis===1?1/h:0),sigma,weights});
   }
   draw(renderer,'copy',copyFragment,output,{image:current});
  }finally{renderer.autoClear=autoClear;renderer.setRenderTarget(previous);}
 }};
}
