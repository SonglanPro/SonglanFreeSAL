import type { Mask, OwnerKind, ParameterValue, Project } from './types';
import {OBS_FX_EFFECTS,OBS_FX_PARAMETERS} from './obs-fx';
import {KAGEE_EFFECTS,KAGEE_PARAMETERS} from './kagee-effects';
import {LAB_EFFECTS,LAB_PARAMETERS} from './lab-effects';
import {COLOR_CORRECTION_PARAMETERS,COLOR_CORRECTION_DEFAULTS} from './color-correction';

export type ParameterDefinition = { id: string; label: string; owners: readonly OwnerKind[]; type: 'number' | 'boolean' | 'string'; min?: number; max?: number; step?: number; unit?: string; defaultValue: ParameterValue; additive: boolean; angle?: boolean; choices?: readonly string[]; choiceLabels?:readonly string[] };
const numeric = (id: string, label: string, owners: OwnerKind[], min: number, max: number, defaultValue: number, step = 0.01, unit = '', additive = true): ParameterDefinition => ({ id, label, owners, type: 'number', min, max, defaultValue, step, unit, additive });
export const BLEND_MODES = ['normal', 'darken', 'multiply', 'lighten', 'screen', 'overlay', 'softLight', 'hardLight', 'colorDodge', 'colorBurn', 'difference', 'exclusion', 'add', 'subtract'] as const;
export const BLEND_NAMES = ['正常','变暗','正片叠底','变亮','滤色','叠加','柔光','强光','颜色减淡','颜色加深','差值','排除','线性减淡（添加）','减去'];
// Blend IDs are also shader and animation values. Only reorder the displayed choices.
export const BLEND_DISPLAY_ORDER = [0,1,2,9,3,4,8,12,5,6,7,10,11,13];
export function parameterChoiceOrder(labels:readonly string[]){
  if(labels.length===BLEND_NAMES.length&&labels.every((label,i)=>label===BLEND_NAMES[i]))return BLEND_DISPLAY_ORDER;
  if(labels.includes('正常')&&labels.includes('滤色')){
    const order:string[]=BLEND_DISPLAY_ORDER.map(i=>BLEND_NAMES[i]);
    const rank=labels.map(label=>{
      const index=order.indexOf(label==='线性相加'?'线性减淡（添加）':label);
      return index<0?order.length:index;
    });
    return labels.map((_,i)=>i).sort((a,b)=>rank[a]-rank[b]);
  }
  return labels.map((_,i)=>i);
}
export const EFFECT_DEFINITIONS = [
  { id: 'rimLight', panel: 'lighting', name: '描边', targets: ['layer','composition'], parameters: ['amount', 'radius', 'color.r', 'color.g', 'color.b'] },
  { id: 'shadow', panel: 'lighting', name: '投影', targets: ['layer','composition'], parameters: ['amount', 'shadowOpacity', 'radius', 'offset.x', 'offset.y', 'shadowColor.r', 'shadowColor.g', 'shadowColor.b'] },
  { id: 'color', panel: 'lighting', name: '色彩调整', targets: ['layer', 'composition'], parameters: ['exposure', 'saturation', 'hue', 'tintEnabled', 'tint.r', 'tint.g', 'tint.b',...COLOR_CORRECTION_PARAMETERS.map(parameter=>parameter.id)] },
  { id: 'bloom', panel: 'lighting', name: '辉光', targets: ['layer', 'composition'], parameters: ['amount', 'threshold', 'radius'] },
  { id: 'depthOfField', panel: 'camera', name: '景深', targets: ['composition'], parameters: ['amount', 'focusDistance', 'fStop', 'aperture'] },
  { id: 'chromatic', panel: 'effects', name: 'RGB 色差', targets: ['layer', 'composition'], parameters: ['amount'] },
  { id: 'glitch', panel: 'effects', name: '数字故障', targets: ['layer', 'composition'], parameters: ['amount', 'speed'] },
  { id: 'distortion', panel: 'effects', name: '扭曲', targets: ['layer', 'composition'], parameters: ['amount', 'speed'] },
  { id: 'crt', panel: 'effects', name: '老式显像屏', targets: ['layer', 'composition'], parameters: ['amount', 'frequency'] },
  { id: 'pixelate', panel: 'effects', name: '像素化', targets: ['layer', 'composition'], parameters: ['amount', 'pixelSize'] },
  { id: 'halftone', panel: 'effects', name: '漫画网点', targets: ['layer', 'composition'], parameters: ['amount', 'pixelSize'] },
  { id: 'vignette', panel: 'lighting', name: '暗角', targets: ['layer', 'composition'], parameters: ['amount', 'radius'] },
  { id: 'fisheye', panel: 'camera', name: '镜头畸变', targets: ['composition'], parameters: ['amount'] },
  ...OBS_FX_EFFECTS,
  ...KAGEE_EFFECTS,
  { id: 'sharpen', panel: 'lighting', name: '锐化', targets: ['layer', 'composition'], parameters: ['sharpness'] },
  ...LAB_EFFECTS,
  { id: 'actionOutput', panel: 'effects', name: '动作输出', targets: ['layer', 'composition'], parameters: ['opacity'] },
] as const;
export const PARAMETERS: readonly ParameterDefinition[] = [
  ...COLOR_CORRECTION_PARAMETERS,
  ...OBS_FX_PARAMETERS,
  ...KAGEE_PARAMETERS,
  ...(['x', 'y', 'z'] as const).flatMap(axis => [
    numeric(`position.${axis}`, `位置 ${axis.toUpperCase()}`, ['layer', 'camera', 'mask'], -10000, 10000, axis === 'z' ? 0 : 0),
    { ...numeric(`rotation.${axis}`, `旋转 ${axis.toUpperCase()}`, ['layer', 'camera', 'mask'], -36000, 36000, 0, 0.1, '°'), angle: true },
    numeric(`scale.${axis}`, `缩放 ${axis.toUpperCase()}`, ['layer', 'mask'], 0.001, 100, 1),
    numeric(`target.${axis}`, `目标 ${axis.toUpperCase()}`, ['camera'], -10000, 10000, 0),
  ]),
  numeric('opacity', '不透明度', ['layer', 'effect'], 0, 1, 1),
  numeric('depth', '深度', ['layer'], -10000, 10000, 0),
  ...(['top','bottom','left','right'] as const).map((side,index)=>numeric(`crop.${side}`,['上裁剪','下裁剪','左裁剪','右裁剪'][index],['layer'],0,100,0,.1,'%')),
  numeric('exposure', '曝光', ['layer', 'effect'], -8, 8, 0, 0.01, 'EV'),
  numeric('saturation', '饱和度', ['layer', 'effect'], 0, 3, 1),
  numeric('hue', '色相', ['layer', 'effect'], -180, 180, 0, 1, '°'),
  numeric('atmosphereWeight', '受光权重', ['layer'], 0, 1, 1),
  numeric('fov', '视野', ['camera'], 5, 150, 45, 0.1, '°'),
  numeric('orthographicSize', '正交取景半高', ['camera'], 0.001, 100000, 648, 0.1, 'u'),
  numeric('near', '近裁面', ['camera'], 0.001, 10000, 0.1),
  numeric('far', '远裁面', ['camera'], 0.01, 100000, 5000),
  numeric('strength', '氛围强度', ['atmosphere', 'mask'], 0, 1, 0.5),
  numeric('colorBlend', '色彩融合', ['atmosphere'], 0, 1, 0.25),
  numeric('brightnessAdapt', '明暗适配', ['atmosphere'], 0, 1, 0.2),
  numeric('edgeLight', '边缘环境光', ['atmosphere'], 0, 1, 0),
  numeric('edgeWidth', '融合宽度', ['atmosphere'], 2, 64, 16, 1, 'px'),
  numeric('amount', '强度', ['effect', 'mask'], 0, 1, 0.5),
  numeric('sharpness', '锐化强度', ['effect'], 0, 300, 0, 1, '%'),
  { id: 'tintEnabled', label: '着色', owners: ['effect'], type: 'boolean', defaultValue: false, additive: false },
  ...['r', 'g', 'b'].map(c => numeric(`tint.${c}`, `着色 ${c.toUpperCase()}`, ['effect'], 0, 1, 1)),
  numeric('radius', '半径', ['effect', 'mask'], 0, 500, 10, 0.1, 'px'),
  numeric('threshold', '阈值', ['effect', 'mask'], 0, 1, 0.5),
  numeric('softness', '软范围', ['mask'], 0, 1, 0.1),
  numeric('feather', '羽化', ['mask'], 0, 500, 0, 0.1, 'px'),
  numeric('corners', '圆角', ['mask'], 0, 1, 0),
  numeric('sides', '边数', ['mask'], 3, 128, 5, 1, '', false),
  numeric('formula.m', '对称次数', ['mask'], 0, 32, 6, 0.1),
  numeric('formula.n1', '形状指数 N1', ['mask'], 0.01, 20, 1, 0.01),
  numeric('formula.n2', '形状指数 N2', ['mask'], 0.01, 20, 1, 0.01),
  numeric('formula.n3', '形状指数 N3', ['mask'], 0.01, 20, 1, 0.01),
  numeric('historyMs', '历史衰减', ['mask'], 1, 10000, 500, 1, 'ms'),
  numeric('focusDistance', '焦平面距离', ['effect'], 0.01, 100000, 1000, 1, 'mm'),
  numeric('fStop', '光圈 f/', ['effect'], 0.7, 32, 2.8, 0.1),
  numeric('aperture', '旧版光圈强度', ['effect'], 0, 1, 0.1),
  numeric('speed', '速度', ['effect'], 0, 20, 1),
  numeric('frequency', '频率', ['effect'], 0, 1000, 300),
  numeric('pixelSize', '像素大小', ['effect'], 1, 200, 6, 1),
  ...['r', 'g', 'b', 'a'].map(c => numeric(`color.${c}`, `颜色 ${c.toUpperCase()}`, ['effect', 'mask'], 0, 1, 1)),
  numeric('shadowOpacity', '不透明度', ['effect'], 0, 1, 1, 0.01),
  ...['r', 'g', 'b'].map(c => numeric(`shadowColor.${c}`, `投影颜色 ${c.toUpperCase()}`, ['effect'], 0, 1, 0)),
  ...['x', 'y'].map(c => numeric(`offset.${c}`, `偏移 ${c.toUpperCase()}`, ['effect'], -1000, 1000, 0)),
  numeric('gainDb', '音量', ['audio'], -96, 24, 0, 0.1, 'dB'),
  { id: 'visible', label: '可见', owners: ['layer'], type: 'boolean', defaultValue: true, additive: false },
  { id: 'enabled', label: '启用', owners: ['effect'], type: 'boolean', defaultValue: true, additive: false },
  { id: 'muted', label: '静音', owners: ['audio'], type: 'boolean', defaultValue: false, additive: false },
  { id: 'invert', label: '反转', owners: ['mask'], type: 'boolean', defaultValue: false, additive: false },
  { id: 'blendMode', label: '混合模式', owners: ['layer'], type: 'string', defaultValue: 'normal', additive: false, choices: BLEND_MODES, choiceLabels: BLEND_NAMES },
  { id: 'sourceLayer', label: '来源图层', owners: ['mask'], type: 'string', defaultValue: '', additive: false },
  ...LAB_PARAMETERS,
];
export const parameterIdWithComponent = (id: string, component?: string) => component ? `${id}.${component}` : id;
// Read old documents/tracks without offering this retired control for new edits.
const legacyAtmosphereResponse=numeric('responseMs','响应时间（旧数据）',['atmosphere'],0,5000,500,1,'ms');
const parametersByOwner=new Map<OwnerKind,Map<string,ParameterDefinition>>();
for(const parameter of PARAMETERS)for(const owner of parameter.owners){
  let entries=parametersByOwner.get(owner);if(!entries){entries=new Map();parametersByOwner.set(owner,entries);}
  if(!entries.has(parameter.id))entries.set(parameter.id,parameter);
}
export function getParameter(kind: OwnerKind, id: string, component?: string): ParameterDefinition | undefined { const key=parameterIdWithComponent(id,component);return parametersByOwner.get(kind)?.get(key)??(kind==='atmosphere'&&key==='responseMs'?legacyAtmosphereResponse:undefined); }
export function parameterKey(ownerId: string, parameterId: string, component?: string) { return JSON.stringify([ownerId, parameterIdWithComponent(parameterId, component)]); }
export function clampParameter(value: number, parameter: ParameterDefinition) { return Math.max(parameter.min ?? -Infinity, Math.min(parameter.max ?? Infinity, value)); }
export function clampBackgroundScale(_project:Project,_kind:OwnerKind,_ownerId:string,_parameterId:string,value:number){return value;}
export function readBaseValues(project: Project): Record<string, ParameterValue> {
  const values: Record<string, ParameterValue> = {};
  const put = (id: string, params: Record<string, ParameterValue>) => { for (const [key, value] of Object.entries(params)) values[parameterKey(id, key)] = value; };
  const vectors = (id: string, group: string, vector: { x: number; y: number; z: number }) => put(id, Object.fromEntries(Object.entries(vector).map(([c, v]) => [`${group}.${c}`, v])));
  const mask = (value?: Mask) => { if (value) { put(value.id, value.params); if (value.source.kind === 'layer') put(value.id, { sourceLayer: value.source.layerId }); } };
  const effects = (list: Project['composition']['globalEffects']) => { for (const effect of list) { put(effect.id, { ...(effect.definitionId==='color'?{...COLOR_CORRECTION_DEFAULTS,tintEnabled:false,'tint.r':1,'tint.g':1,'tint.b':1}:{}), ...effect.params, enabled: effect.enabled }); mask(effect.mask); } };
  for (const layer of project.layers) {
    put(layer.id, { opacity: layer.opacity, visible: layer.visible, blendMode: layer.blendMode, depth: layer.depth, ...layer.lighting });
    put(layer.id, Object.fromEntries((['top','bottom','left','right'] as const).map(side=>[`crop.${side}`,layer.crop?.[side]??0])));
    for (const group of ['position', 'rotation', 'scale'] as const) vectors(layer.id, group, layer.transform[group]);
    mask(layer.mask); effects(layer.effects);
  }
  const { camera, atmosphere, id } = project.composition;
  for (const group of ['position', 'rotation', 'target'] as const) vectors(id, group, camera[group]);
  put(id, { fov: camera.fov, near: camera.near, far: camera.far, ...(camera.projection==='orthographic'?{orthographicSize:camera.orthographicSize!}:{}), edgeLight:0,edgeWidth:16,...atmosphere }); effects(project.composition.globalEffects);
  return values;
}

