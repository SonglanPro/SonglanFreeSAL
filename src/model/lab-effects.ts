import type {ParameterDefinition} from './parameters';
import selectedHqBloom from '../effects/lab/selected-hq-bloom.json';
import bloom from '../effects/lab/bloom.json';
import dropShadow from '../effects/lab/drop-shadow.json';
import shine from '../effects/lab/shine.json';
import spotlight from '../effects/lab/spotlight.json';
import vignette from '../effects/lab/vignette.json';
import chromaticAberration from '../effects/lab/chromatic-aberration.json';
import rgbSplit from '../effects/lab/rgb-split.json';
import boxBlur from '../effects/lab/box-blur.json';
import gaussianBlurAdvanced from '../effects/lab/gaussian-blur-advanced.json';
import ledPanel from '../effects/lab/led-panel.json';
import motionBlur from '../effects/lab/motion-blur.json';
import smartDenoise from '../effects/lab/smart-denoise.json';
import swirl from '../effects/lab/swirl.json';
import bentCamera from '../effects/lab/bent-camera.json';
import drunk from '../effects/lab/drunk.json';
import fisheyeXy from '../effects/lab/fisheye-xy.json';
import fisheye from '../effects/lab/fisheye.json';
import heatWave from '../effects/lab/heat-wave.json';
import ripple from '../effects/lab/ripple.json';
import shake from '../effects/lab/shake.json';
import twist from '../effects/lab/twist.json';
import vcr from '../effects/lab/vcr.json';
import vhs from '../effects/lab/vhs.json';
import cartoon from '../effects/lab/cartoon.json';
import cellShaded from '../effects/lab/cell-shaded.json';
import doodle from '../effects/lab/doodle.json';
import drawings from '../effects/lab/drawings.json';
import glass from '../effects/lab/glass.json';
import glitchAnalog from '../effects/lab/glitch-analog.json';
import halftone from '../effects/lab/halftone.json';
import pixelation from '../effects/lab/pixelation.json';
import scanLines from '../effects/lab/scan-lines.json';
import selectedHqAuto from '../effects/lab/selected-hq-auto.json';
import selectedHqGrade from '../effects/lab/selected-hq-grade.json';
import selectedHqSharpen from '../effects/lab/selected-hq-sharpen.json';
import selectedHqLight from '../effects/lab/selected-hq-light.json';
import selectedHqParticles from '../effects/lab/selected-hq-particles.json';
import selectedHqBokeh from '../effects/lab/selected-hq-bokeh.json';
import selectedHqEdge from '../effects/lab/selected-hq-edge.json';
import directionalRimLight from '../effects/lab/directional-rim-light.json';
import {MULTI_ANGLE_LIGHT} from './multi-angle-light';
import colorTemperature from '../effects/lab/color-temperature.json';
import colorLevels from '../effects/lab/color-levels.json';
import colorWheels from '../effects/lab/color-wheels.json';
import groupGrade from '../effects/lab/group-grade.json';
import fallingPetals from '../effects/lab/falling-petals.json';
import rain from '../effects/lab/rain.json';
import dustParticles from '../effects/lab/dust-particles.json';
import starParticles from '../effects/lab/star-particles.json';
import glitterParticles from '../effects/lab/glitter-particles.json';
import glowParticles from '../effects/lab/glow-particles.json';
import tyndallRays from '../effects/lab/tyndall-rays.json';
import fanRays from '../effects/lab/fan-rays.json';
import {coneSpotlight} from './cone-spotlight';
import pointLight from '../effects/lab/point-light.json';
import haloLight from '../effects/lab/halo-light.json';
import snowParticles from '../effects/lab/snow-particles.json';
import bubbleParticles from '../effects/lab/bubble-particles.json';
import confettiParticles from '../effects/lab/confetti-particles.json';
import fireflyParticles from '../effects/lab/firefly-particles.json';
import feather from '../effects/lab/feather.json';
import letterbox from '../effects/lab/letterbox.json';
import chromaKey from '../effects/lab/chroma-key.json';
import {CURATED_COLOR_DESCRIPTORS} from './curated-color-effects';
import {CURATED_VISUAL_DESCRIPTORS} from './curated-visual-effects';
import {REFERENCE_EFFECTS} from './reference-effects';

export type LabNativeInput={NAME:string;TYPE:'image'|'float'|'long'|'bool'|'event'|'point2D'|'color'|'audio'|'audioFFT';LABEL?:string;DEFAULT?:number|boolean|readonly number[];MIN?:number|readonly number[];MAX?:number|readonly number[];VALUES?:readonly number[];LABELS?:readonly string[]};
export type LabNativePass={TARGET?:string;WIDTH?:string|number;HEIGHT?:string|number;FLOAT?:boolean;PERSISTENT?:boolean};
export type LabNativeDescriptor={format:'isf';colorSpace?:'linear';previousParameters?:readonly string[];inputs:readonly LabNativeInput[];passes:readonly LabNativePass[];bindings:Readonly<Record<string,readonly string[]>>;imported:Readonly<Record<string,{PATH:string}>>;vertex?:string;credit?:string;source?:string};
export type LabDescriptor={apiVersion:1|2|3;id:`sal.${string}`;name:string;description:string;fragment:string;targets?:readonly ('layer'|'composition')[];foreground?:boolean;alpha:'preserve'|'modify';history?:'previous-output';native?:LabNativeDescriptor;parameters:readonly {key:string;label:string;min:number;max:number;step:number;default:number;boolean?:boolean;choiceLabels?:readonly string[]}[]};
// Both stored kinds retain their parameter IDs, defaults and keyframe bindings.
const apertureFields=selectedHqBokeh.parameters.filter(p=>p.key!=='radius');
const regionFields=gaussianBlurAdvanced.parameters.filter(p=>!['radius','quality','directions'].includes(p.key));
const blurMode={key:'blur_mode',label:'模糊类型',min:0,max:1,step:1,default:0,choiceLabels:['模糊','光斑模糊']};
const regionalBlur={...gaussianBlurAdvanced,parameters:[...gaussianBlurAdvanced.parameters,blurMode,...apertureFields]};
const legacyBokeh={...selectedHqBokeh,id:'sal.selected-hq-bokeh',name:'模糊',
 parameters:[...selectedHqBokeh.parameters,...gaussianBlurAdvanced.parameters.filter(p=>p.key!=='radius'),{...blurMode,default:1}],
 native:{...selectedHqBokeh.native,
  inputs:[...selectedHqBokeh.native.inputs,...regionFields.map(p=>({NAME:p.key,TYPE:'float',DEFAULT:p.default,MIN:p.min,MAX:p.max}))],
  bindings:{...selectedHqBokeh.native.bindings,...Object.fromEntries(regionFields.map(p=>[p.key,[p.key]]))}}};
const highlightBloom={
 apiVersion:1,alpha:'modify',id:'sal.highlight-bloom',name:'发光',fragment:'highlight-bloom.frag',description:'将高亮颜色柔和扩散到素材轮廓外。',
 parameters:[
  {key:'radius',label:'扩散半径（像素）',min:0,max:64,default:18,step:.5},
  {key:'threshold',label:'亮部阈值（线性）',min:0,max:1,default:.6,step:.01},
  {key:'intensity',label:'发光强度',min:0,max:3,default:1,step:.01},
 ],
} satisfies LabDescriptor;
// 固定打包的描述；GLSL仅由渲染模块加载，不属于工程存档或模型依赖。
export const LAB_DESCRIPTORS:readonly LabDescriptor[]=[bloom,dropShadow,shine,spotlight,vignette,chromaticAberration,rgbSplit,boxBlur,regionalBlur,motionBlur,smartDenoise,swirl,bentCamera,drunk,fisheyeXy,fisheye,heatWave,ripple,shake,twist,vcr,vhs,cartoon,cellShaded,doodle,drawings,glass,glitchAnalog,halftone,pixelation,scanLines,selectedHqAuto,selectedHqGrade,selectedHqSharpen,selectedHqLight,selectedHqParticles,legacyBokeh,selectedHqEdge,...CURATED_VISUAL_DESCRIPTORS,...CURATED_COLOR_DESCRIPTORS,directionalRimLight,MULTI_ANGLE_LIGHT,colorTemperature,colorLevels,fallingPetals,rain,dustParticles,starParticles,glitterParticles,glowParticles,snowParticles,bubbleParticles,confettiParticles,fireflyParticles,tyndallRays,fanRays,coneSpotlight,pointLight,feather,letterbox,chromaKey,ledPanel,haloLight,colorWheels,groupGrade,highlightBloom,{...selectedHqBloom,id:'sal.selected-hq-bloom'},...REFERENCE_EFFECTS] as readonly LabDescriptor[];
const globalLighting=new Set([groupGrade.id,ledPanel.id,letterbox.id,fallingPetals.id,rain.id,dustParticles.id,starParticles.id,glitterParticles.id,glowParticles.id,snowParticles.id,bubbleParticles.id,confettiParticles.id,fireflyParticles.id,fanRays.id]);
const layerLighting=new Set([directionalRimLight.id,MULTI_ANGLE_LIGHT.id,feather.id]);
const lighting=new Set([chromaKey.id,highlightBloom.id,haloLight.id,tyndallRays.id,coneSpotlight.id,pointLight.id,'sal.selected-hq-particles','sal.curated-outline','sal.bloom','sal.drop-shadow','sal.shine','sal.spotlight','sal.selected-hq-auto','sal.selected-hq-grade','sal.selected-hq-sharpen','sal.selected-hq-light','sal.selected-hq-edge','sal.box-blur','sal.gaussian-blur-advanced','sal.motion-blur','sal.selected-hq-bokeh','sal.curated-radial-blur','sal.curated-zoom-blur','sal.curated-tilt-shift','sal.smart-denoise','sal.vignette','sal.curated-old-film','sal.curated-reflection']);
const glowControlOrder=['mode','intensity','threshold','softness','radius','saturation','tint.r','tint.g','tint.b','count','angle','opacity'];
export const LAB_CONTROL_ORDER:Readonly<Record<string,readonly string[]>>={
 'sal.reference-glow':glowControlOrder,'sal.reference-layer-glow':glowControlOrder,
 'sal.halo-light':['mode','angle','distance','size','intensity','red','green','blue'],
 'sal.vignette':['shape','amount','inner','outer','radius','softness','feather','roundness','center_x','center_y','color.r','color.g','color.b','opacity'],
};
export const LAB_EFFECTS=LAB_DESCRIPTORS.map(descriptor=>({
 id:descriptor.id,name:`${descriptor.name}（SAL）`,panel:(lighting.has(descriptor.id)||globalLighting.has(descriptor.id)||descriptor.id.startsWith('sal.color-')||layerLighting.has(descriptor.id)||descriptor.targets)?'lighting' as const:'effects' as const,targets:descriptor.targets??(globalLighting.has(descriptor.id)?['composition'] as const:layerLighting.has(descriptor.id)?['layer'] as const:['layer','composition'] as const),
 parameters:[...descriptor.parameters.map(parameter=>`lab.${descriptor.id.slice(4)}.${parameter.key}`),...(descriptor.id==='sal.falling-petals'?['lab.falling-petals.image']:[]),`lab.${descriptor.id.slice(4)}.mix`],
}));
export const LAB_PARAMETERS:readonly ParameterDefinition[]=LAB_DESCRIPTORS.flatMap(descriptor=>[
 ...descriptor.parameters.map((parameter):ParameterDefinition=>({id:`lab.${descriptor.id.slice(4)}.${parameter.key}`,label:parameter.label,owners:['effect'],type:'number',min:parameter.min,max:parameter.max,step:parameter.step,defaultValue:parameter.default,choiceLabels:parameter.choiceLabels,additive:!parameter.choiceLabels})),
 {id:`lab.${descriptor.id.slice(4)}.mix`,label:descriptor.id===haloLight.id?'透明度':'总强度',owners:['effect'],type:'number',min:0,max:1,step:.01,defaultValue:1,additive:true} as ParameterDefinition,
 ...(descriptor.id==='sal.falling-petals'?[{id:'lab.falling-petals.image',label:'粒子图片',owners:['effect'],type:'string',defaultValue:'',additive:false} as ParameterDefinition]:[]),
]);
export function isLabEffect(id:string):id is LabDescriptor['id']{return LAB_DESCRIPTORS.some(descriptor=>descriptor.id===id);}
export function isSelectedHqEffect(id:string):boolean{return id.startsWith('sal.selected-hq-')&&isLabEffect(id);}
