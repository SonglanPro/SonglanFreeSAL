import grade from '../effects/lab/selected-hq-grade.json';
import type {ParameterDefinition} from './parameters';

export const COLOR_CORRECTION_PARAMETERS:readonly ParameterDefinition[]=grade.parameters.filter(parameter=>!['exposure','saturation'].includes(parameter.key)).map(parameter=>({id:`correction.${parameter.key}`,label:parameter.label,owners:['effect'],type:'number',min:parameter.min,max:parameter.max,step:parameter.step,defaultValue:parameter.default,additive:true}));
export const COLOR_CORRECTION_DEFAULTS=Object.fromEntries(COLOR_CORRECTION_PARAMETERS.map(parameter=>[parameter.id,parameter.defaultValue]));
export const COLOR_CORRECTION_GROUPS=[
 {label:'白平衡',parameters:['correction.temperature','correction.tint']},
 {label:'对比与自然饱和',parameters:['correction.contrast','correction.pivot','correction.vibrance']},
 {label:'阴影 RGB',parameters:['correction.liftRed','correction.liftGreen','correction.liftBlue']},
 {label:'中间调 RGB',parameters:['correction.gammaRed','correction.gammaGreen','correction.gammaBlue']},
 {label:'高光 RGB',parameters:['correction.gainRed','correction.gainGreen','correction.gainBlue']},
] as const;
