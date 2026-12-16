import * as THREE from 'three';
import {coneSpotlight} from '../../model/cone-spotlight';
import source from '../../effects/lab/cone-spotlight.frag?raw';

const declarations=coneSpotlight.parameters.map(parameter=>`uniform float p_${parameter.key.replaceAll('.','_')};`).join('\n');
const [fields,composite]=source.split('vec3 spotComposite');
const shared=`varying vec2 vUv;uniform vec2 uResolution;${declarations}
${fields}`;
export const coneAccumulateFragment=`${shared}
uniform sampler2D accumulated,mask;uniform float weight,emissionPass;
void main(){vec4 light;vec3 spill;spotFields(vUv,light,spill);
 float w=clamp(weight*texture2D(mask,vUv).a,0.,1.);
 gl_FragColor=max(texture2D(accumulated,vUv),(emissionPass>.5?vec4(spill,0.):light)*w);}`;
export const coneCombineFragment=`varying vec2 vUv;uniform sampler2D original,light,emission;uniform float straightAlpha;
vec3 spotComposite${composite.split('vec4 salEffect')[0]}
void main(){vec4 base=texture2D(original,vUv);
 float coverage=straightAlpha>.5?min(sign(base.a),1.):base.a;
 gl_FragColor=vec4(spotComposite(base.rgb,texture2D(light,vUv),texture2D(emission,vUv).rgb,coverage),base.a);}`;
export function coneSpotlightUniforms(values:Readonly<Record<string,unknown>>,width:number,height:number,time:number){
 const uniforms:Record<string,unknown>={uResolution:new THREE.Vector2(width,height),uTime:time};
 for(const parameter of coneSpotlight.parameters){const value=values[`lab.cone-spotlight.${parameter.key}`];uniforms[`p_${parameter.key.replaceAll('.','_')}`]=typeof value==='number'&&Number.isFinite(value)?Math.max(parameter.min,Math.min(parameter.max,value)):parameter.default;}
 return uniforms;
}
