import * as THREE from 'three';
import descriptor from '../../effects/lab/point-light.json';
import source from '../../effects/lab/point-light.frag?raw';

const header=`precision highp float;varying vec2 vUv;uniform vec2 uResolution;
${descriptor.parameters.map(p=>`uniform float p_${p.key};`).join('\n')}
${source.split('vec4 salEffect')[0]}`;
export function pointLightUniforms(values:Readonly<Record<string,unknown>>,width:number,height:number){
 const uniforms:Record<string,unknown>={uResolution:new THREE.Vector2(width,height)};
 for(const p of descriptor.parameters){const value=values[`lab.point-light.${p.key}`];uniforms[`p_${p.key}`]=typeof value==='number'&&Number.isFinite(value)?Math.max(p.min,Math.min(p.max,value)):p.default;}
 return uniforms;
}
// Move the whole caster away from the emitter by the displacement at its center.
// Bounded sampling prevents silhouettes on the texture border from smearing.
export const pointShadowFragment=`${header}
uniform sampler2D previous,caster;uniform float casterDepth,receiverDepth,casterOpacity;
uniform vec2 casterCenter;
float alphaAt(vec2 uv){if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return 0.;return texture2D(caster,uv).a;}
void main(){
 float gap=receiverDepth-casterDepth;
 vec2 uv=vUv-(casterCenter-pointSource())*gap/(pointLightHeight+casterDepth);
 vec2 radius=vec2(p_softness*min(uResolution.x,uResolution.y)/1080.)/uResolution*gap/(pointLightHeight+receiverDepth);
 float alpha=alphaAt(uv)*.25;
 for(int i=0;i<8;i++){float angle=float(i)*.785398163;alpha+=alphaAt(uv+vec2(cos(angle),sin(angle))*radius)*.09375;}
 float transmission=texture2D(previous,vUv).r*(1.-alpha*casterOpacity*p_shadow);
 gl_FragColor=vec4(transmission);
}`;
export const pointReceiveFragment=`${header}
uniform sampler2D previous,receiver,transmission;uniform float receiverOpacity,receiverDepth;
// The receiver is clipped to the canvas. Clamp sampling keeps that crop from creating a rim.
void main(){
 vec4 back=texture2D(previous,vUv);float alpha=texture2D(receiver,vUv).a,coverage=alpha*receiverOpacity;
 float rim=0.;
 if(p_rim_enabled>=.5&&p_rim>0.&&alpha>0.){
  vec2 stepUv=pointEdgeStep(vUv);
  for(int i=1;i<=4;i++)rim+=max(alpha-texture2D(receiver,vUv+stepUv*float(i)).a-alpha/1024.,0.);
  rim=pointEdgeWeight(alpha,rim);
 }
 float through=texture2D(transmission,vUv).r;
 float ambient=1.-(1.-p_ambient)*min(p_intensity,1.);
 vec3 direct=pointColor()*p_intensity*pointAttenuation(vUv,receiverDepth)*(1.+rim*p_rim*2.);
 vec3 light=direct*through+vec3(ambient*(through-1.));
 gl_FragColor=vec4(light*coverage+back.rgb*(1.-coverage),coverage+back.a*(1.-coverage));
}`;
export const pointAccumulateFragment=`${header}
uniform sampler2D previous,lighting,mask;uniform float weight,emissionPass;
void main(){
 vec4 accumulated=texture2D(previous,vUv);float amount=texture2D(mask,vUv).a*weight*p_opacity;
 if(emissionPass>.5){gl_FragColor=vec4(accumulated.rgb+pointGlow(vUv)*amount,0.);return;}
 vec4 lit=texture2D(lighting,vUv);vec3 light=lit.a>0.?lit.rgb/lit.a:pointColor()*p_intensity*pointAttenuation(vUv,0.);
 gl_FragColor=vec4(accumulated.rgb+light*amount,max(accumulated.a,(1.-p_ambient)*min(p_intensity,1.)*amount));
}`;
export const pointCombineFragment=`precision highp float;varying vec2 vUv;uniform sampler2D original,lighting,emission;
void main(){vec4 base=texture2D(original,vUv),light=texture2D(lighting,vUv);gl_FragColor=vec4(base.rgb*max(vec3(0.),vec3(1.-light.a)+light.rgb)+base.a*texture2D(emission,vUv).rgb,base.a);}`;
