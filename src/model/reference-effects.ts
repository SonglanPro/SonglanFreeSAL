import type {LabDescriptor, LabNativePass} from './lab-effects';
import groupGrade from '../effects/lab/group-grade.json';

type Field = LabDescriptor['parameters'][number];
type Target = 'layer' | 'composition';
const number = (key:string, label:string, min:number, max:number, value = 0, step = .01):Field =>
 ({key,label,min,max,default:value,step});
const select = (key:string, label:string, choiceLabels:readonly string[], value = 0):Field =>
 ({...number(key,label,0,choiceLabels.length-1,value,1),choiceLabels});
const toggle = (key:string,label:string,value = false):Field =>
 ({...number(key,label,0,1,Number(value),1),boolean:true});
const color = (key:string,label:string,value = 1) => ['r','g','b'].map((channel,index)=>
 number(`${key}.${channel}`,`${label} ${['R','G','B'][index]}`,0,1,value));
const half = (target:string, divide = 2):LabNativePass =>
 ({TARGET:target,WIDTH:`max(1,floor($WIDTH/${divide}))`,HEIGHT:`max(1,floor($HEIGHT/${divide}))`});
const layer:readonly Target[] = ['layer'];
const group:readonly Target[] = ['composition'];
const both:readonly Target[] = ['layer','composition'];

function effect(id:`sal.${string}`,name:string,targets:readonly Target[],parameters:readonly Field[],passes?:readonly LabNativePass[],fragment=id.slice(4)+'.frag',inputs=parameters):LabDescriptor{
 if(!passes)return {id,name,description:name,targets,apiVersion:1,alpha:'modify',fragment,parameters};
 return {id,name,description:name,targets,apiVersion:3,alpha:'modify',fragment,parameters,native:{
  format:'isf',colorSpace:'linear',passes,imported:{},
  inputs:[{NAME:'inputImage',TYPE:'image'},...inputs.map(p=>({NAME:p.key.replaceAll('.','_'),TYPE:'float' as const,DEFAULT:p.default}))],
  bindings:Object.fromEntries(parameters.map(p=>[p.key.replaceAll('.','_'),[p.key]])),
 }};
}

const correction = [number('brightness','亮度',-1,1),number('contrast','对比度',-1,1),number('saturation','饱和度',-1,1)];
const gradeControls = [...groupGrade.parameters.filter(field=>
 ['exposure','hue','tint'].includes(field.key)),number('temperature','色温',4000,12000,6504,1)];
const glow = [
 select('mode','辉光模式',['普通','条纹','星芒']),number('threshold','阈值',0,1,.2),number('softness','羽化',0,1),
 number('radius','范围',0,6,3),number('intensity','辉光强度',0,10),number('saturation','辉光饱和度',-1,1),
 ...color('tint','辉光颜色'),number('opacity','不透明度',0,1,1),number('count','星芒数量',1,5,3,1),number('angle','星芒角度',-180,180,0,1),
];
const glowPasses=[half('downsampled'),half('bright'),...Array.from({length:6},(_,index)=>[
 half(`level${index}`,2**(index+2)),half(`glow${index}`,2**(index+2)),
 ]).flat(),{}];
const iris=effect('sal.iris-blur','光圈模糊',group,[number('radius','模糊大小',0,5,1),number('centerRadius','清晰区域半径',0,1,.8),
 number('softness','柔和度',0,1,.1),number('centerX','中心 X',-1,1),number('centerY','中心 Y',-1,1)],
 [half('halfDown'),half('quarterDown',4),half('halfUp'),half('softened'),{}]);
const selection=[select('mode','模式',['抠像','混合']),toggle('flip','反选'),number('tolerance','颜色容差',0,1,.1),...color('tint','混合颜色'),
 ...Array.from({length:10},(_,index)=>[toggle(`color${index+1}_enabled`,`启用颜色 ${index+1}`),
 ...color(`color${index+1}`,`目标颜色 ${index+1}`)]).flat()];
const stageLights=[select('mode','混合',['正常','添加']),number('opacity','不透明度',0,1,1),number('darkness','背景压暗',0,1),
 toggle('excludeBackground','排除背景'),toggle('hideBeam','隐藏光束'),...Array.from({length:9},(_,index)=>{
  const key=`lamp${index+1}.`;
  return [toggle(`${key}enabled`,'启用',index===0),number(`${key}intensity`,'强度',0,1),number(`${key}opacity`,'不透明度',0,1,1),
   number(`${key}centerX`,'中心 X',-1,1),number(`${key}centerY`,'中心 Y',-1,1),number(`${key}distance`,'距离',-1,1),
   number(`${key}rotationX`,'方向',-180,180),number(`${key}rotationY`,'俯仰',-90,90,10),number(`${key}spotAngle`,'光锥角度',0,90,30),
   ...color(`${key}color`,'灯光颜色')];
 }).flat()];
const colorShift=[...['红','黄','绿','青','蓝','洋红'].flatMap((label,index)=>[
 number(`hue${index}` ,`${label}色色相`,-180,180,0,1),number(`saturation${index}`,`${label}色饱和度`,-1,1),
 number(`lightness${index}`,`${label}色明度`,-1,1),
 ]),...['阴影','暗部','中间调','亮部','高亮','高光'].map((label,index)=>number(`luminance${index}`,`${label}饱和度`,-1,1))];
const weather=[select('mode','天气',['雨','雪','烟雾']),...['rain','snow','smoke'].flatMap(key=>[
 number(`${key}.rate`,'密度',0,1),number(`${key}.opacity`,'不透明度',0,1,1),...color(`${key}.color`,'颜色'),
 ])];
const wheels=['lift','gamma','gain','shadows','midtones','highlights'].flatMap((key,index)=>[
 ...color(key,['Lift','Gamma','Gain','阴影','中间调','高光'][index]),number(`${key}_intensity`,'强度',-1,1),
 ]);
const screen=[select('mode','光效',['关闭','正常','扩散','辉光']),number('brightness','亮度',-1,1),number('saturation','饱和度',-1,1),
 number('normalIntensity','正常强度',0,1),number('normalOpacity','正常不透明度',0,1,1),
 number('diffusionRadius','扩散半径',0,5,2),number('diffusionIntensity','扩散强度',0,1,.3),
 number('diffusionContrast','扩散对比度',0,1),number('diffusionOpacity','扩散不透明度',0,1,1),
 number('glowThreshold','辉光阈值',0,1,.2),number('glowRadius','辉光半径',0,5,5),number('glowIntensity','辉光强度',0,1,.1),number('glowOpacity','辉光不透明度',0,1,1)];
const monitorLevels=Array.from({length:6},(_,i)=>({WIDTH:Math.floor(960/2**(i+1)),HEIGHT:Math.floor(540/2**(i+1))}));
const lutModes=['无','自然鲜明','自然深色 1','自然深色 2','青橙电影 1','青橙电影 2','暖色电影','深青电影','冷色电影 1','冷色电影 2',
 '绿色电影 1','绿色电影 2','鲜艳自然','鲜艳暖色','鲜艳冷色','复古 1','复古 2','复古 3','高对比度','红色单色','自然单色','柔和单色','清晰单色','暖色单色'];

export const REFERENCE_EFFECTS = [
 effect('sal.white-balance','白平衡',both,[number('temperature','色温',-1,1),number('tint','色调',-1,1),toggle('preserve','保持明度',true)]),
 effect('sal.layer-color','图层色彩校正',layer,[...correction,...color('tint','叠加颜色'),number('overlay_strength','叠加强度',0,1,1),...gradeControls,number('opacity','图层不透明度',0,1,1)]),
 effect('sal.global-color','画面校色',group,[...correction,...color('tint','叠加颜色'),number('overlay_strength','叠加强度',0,1,1),...gradeControls]),
 effect('sal.center-color','中心区域校色',group,[...correction,toggle('invert','反转区域'),number('radius','半径',0,1,.5),
  number('softness','柔和度',0,1,.5),number('center_x','中心 X',-1,1),number('center_y','中心 Y',-1,1),number('opacity','不透明度',0,1,1)]),
 effect('sal.crop','裁剪',layer,['左','右','上','下'].map((label,index)=>number(['left','right','top','bottom'][index],label,0,1))),
 effect('sal.select-color','选择颜色',layer,selection),
 effect('sal.reference-sharpen','锐化',group,[number('strength','强度',0,10)]),
 effect('sal.antialias','方向抗锯齿',group,[number('sharpness','锐度',0,1)]),
 effect('sal.morphological-aa','形态抗锯齿',both,[number('sharpness','锐度',0,1)],
  [{TARGET:'edges'},{TARGET:'weights'},{TARGET:'reconstructed'},{}]),
 effect('sal.six-color-shift','六色色彩偏移',both,colorShift),
 effect('sal.reference-grade','六段色轮',both,wheels),
 effect('sal.reference-lut','LUT 查找表',group,[select('mode','查找表',lutModes),number('contribution','强度',0,1,1)],[{}]),
 effect('sal.reference-film','影调',both,[...color('tint','色彩滤镜'),
  number('fade','褪色',0,1),number('contrast','对比度',-.5,.5),number('saturation','饱和度',-1,1)],[{}]),
 {...effect('sal.subject-brightness','主体亮度',group,[number('brightness','主体亮度',-5,5)]),foreground:true},
 {...effect('sal.stage-light','舞台灯光',group,stageLights),foreground:true},
 {...effect('sal.reference-flash','相机闪光',group,[number('speed','闪光速度',0,1)]),foreground:true},
 effect('sal.reference-flare','炫光与光芒',group,[select('mode','混合',['相加','滤色','颜色减淡']),number('intensity','强度',0,2),
  number('contrast','半径',0,1),number('angle','角度',-180,180),number('opacity','不透明度',0,1,1),...color('tint','炫光颜色'),
  toggle('raysEnabled','启用光芒'),select('raysMode','光芒',['太阳光芒','十字光芒']),number('raysScale','光芒大小',0,1),
  number('raysRate','光芒密度',0,1),number('raysOpacity','光芒不透明度',0,1,1),...color('raysTint','光芒颜色')]),
 {...effect('sal.group-shadow','分组投影',group,[...color('color','投影颜色',0),number('distance','距离',0,1,.5),
  number('angle','角度',-180,180),number('size','柔化',0,1),number('opacity','不透明度',0,1,1)]),foreground:true},
 {...effect('sal.group-outline','分组描边',group,[...color('color','描边颜色',0),select('quality','质量',['低','中','高'],1),
  number('size','大小',0,1,.2),number('opacity','不透明度',0,1,1)]),foreground:true},
 {...effect('sal.group-rim','分组轮廓光',group,[select('mode','边缘类型',['单边','双边','单边锐化','双边锐化']),...color('color','光色'),
  number('size','范围',0,1,.5),number('intensity','强度',0,5),number('contrast','对比度',0,1),number('angle','角度',-180,180),
  number('opacity','不透明度',0,1,1)]),foreground:true},
 {...iris,native:{...iris.native!,previousParameters:iris.parameters.map(p=>p.key)}},
 effect('sal.reference-layer-blur','图层模糊',layer,[select('mode','模糊模式',['高斯','散景']),number('size','模糊大小',0,5),toggle('highQuality','高质量')],
  [half('blurInput'),half('firstBlur'),half('secondBlur'),half('thirdBlur'),{}]),
 effect('sal.reference-glow','辉光',group,glow,glowPasses,'reference-glow.frag'),
 effect('sal.reference-layer-glow','辉光',layer,glow,glowPasses,'reference-glow.frag'),
 effect('sal.screen-light','屏幕光效',group,screen,[{TARGET:'prefilter',WIDTH:960,HEIGHT:540},
  ...monitorLevels.map((level,i)=>({...level,TARGET:`down${i}`})),...monitorLevels.map((level,i)=>({...level,TARGET:`up${i}`})),{}]),
 effect('sal.turbulence','湍流置换',group,[number('intensity','强度',0,1,.2),number('speed','速度',0,5,1),number('blend','混合',0,1,1)]),
 effect('sal.weather','天气',group,weather),
] as const;
