import source from '../../effects/lab/selected-hq-grade.frag?raw';
import {COLOR_CORRECTION_PARAMETERS} from '../../model/color-correction';

// 复用精细调色的白平衡方程，旧效果的着色器和参数保持原样。
const helpers=source.slice(source.indexOf('vec3 hqSignedPower'),source.indexOf('vec4 salEffect')).replaceAll('p_temperature','cc_temperature').replaceAll('p_tint','cc_tint');
export const colorCorrectionFragment=`uniform float correctionActive;
${COLOR_CORRECTION_PARAMETERS.map(parameter=>`uniform float cc_${parameter.id.slice('correction.'.length)};`).join('\n')}
${helpers}
vec3 applyColorCorrection(vec3 c){
 if(cc_temperature!=6504.||cc_tint!=0.)c=hqWhiteBalance(c);
 if(cc_contrast!=1.)c=cc_pivot*hqSignedPower(c/cc_pivot,vec3(cc_contrast));
 vec3 lift=vec3(cc_liftRed,cc_liftGreen,cc_liftBlue),gamma=vec3(cc_gammaRed,cc_gammaGreen,cc_gammaBlue);
 c=c*(vec3(1.5)-.5*lift)+.5*lift-.5;
 c*=vec3(cc_gainRed,cc_gainGreen,cc_gainBlue);
 if(any(notEqual(gamma,vec3(1.))))c=hqSignedPower(c,vec3(1.)/gamma);
 if(cc_vibrance!=0.){
  float luma=dot(c,vec3(.212656,.715158,.072186));
  float saturation=(max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)))/max(1.,max(abs(c.r),max(abs(c.g),abs(c.b))));
  c=mix(vec3(luma),c,1.+cc_vibrance*(1.-sign(cc_vibrance)*saturation));
 }
 return clamp(c,vec3(-65504.),vec3(65504.));
}`;
export function colorCorrectionUniforms(value:(id:string,fallback:number)=>number){
 const result:Record<string,number>={correctionActive:0};
 for(const parameter of COLOR_CORRECTION_PARAMETERS){const next=value(parameter.id,Number(parameter.defaultValue));result['cc_'+parameter.id.slice('correction.'.length)]=next;if(parameter.id!=='correction.pivot'&&next!==parameter.defaultValue)result.correctionActive=1;}
 return result;
}
