import {EFFECT_DEFINITIONS,getParameter} from '../model/parameters';
import type {Project} from '../model/types';
import {actionEffects} from './action-stage';
import {isRetiredEffect} from '../model/retired-effects';

export const EFFECT_FAMILIES=[
 {id:'particles',name:'动画效果',label:'动画类型',definitions:['sal.falling-petals','sal.rain','sal.dust-particles','sal.star-particles','sal.glitter-particles','sal.glow-particles','sal.selected-hq-particles','sal.snow-particles','sal.bubble-particles','sal.confetti-particles','sal.firefly-particles']},
 {id:'lights',name:'光照效果',label:'光照类型',definitions:['sal.tyndall-rays','sal.point-light','sal.halo-light']},
 {id:'blur',name:'模糊效果',label:'模糊类型',definitions:['kageeBlur','sal.box-blur','sal.gaussian-blur-advanced','sal.motion-blur','sal.selected-hq-bokeh','sal.curated-radial-blur','sal.curated-zoom-blur','sal.curated-tilt-shift','obsFxMotionBlur']},
 {id:'outline',name:'描边',label:'描边类型',definitions:['rimLight','sal.curated-outline']},
 {id:'retro',name:'复古影像',label:'复古类型',definitions:['obsFxRetroGame','kageeRetro']},
 {id:'glitch',name:'故障',label:'故障类型',definitions:['kageeGlitch','glitch','obsFxGlitch','sal.glitch-analog']},
 {id:'rgb',name:'RGB 分离与色差',label:'通道类型',definitions:['sal.rgb-split','sal.chromatic-aberration','chromatic']},
 {id:'distortion',name:'扭曲',label:'扭曲类型',definitions:['distortion','sal.swirl','sal.drunk','sal.heat-wave','sal.twist']},
 {id:'halftone',name:'漫画网点',label:'漫画网点类型',definitions:['halftone','sal.halftone','sal.curated-color-halftone']},
] as const;
export function effectFamily(id:string){return EFFECT_FAMILIES.find(family=>(family.definitions as readonly string[]).includes(id));}
export function effectMenuDefinitions(definitions:readonly typeof EFFECT_DEFINITIONS[number][]){return definitions.filter(definition=>{const family=effectFamily(definition.id);return !family||definitions.find(item=>(family.definitions as readonly string[]).includes(item.id))===definition;});}
export function effectTypeUsesAudio(project:Project,id:string,definitionId:string,actionId?:string){
 const definition=EFFECT_DEFINITIONS.find(definition=>definition.id===definitionId);
 return !actionId&&project.audioRules.some(rule=>rule.mode!=='trigger'&&rule.target.ownerKind==='effect'&&rule.target.ownerId===id&&!(definition?.parameters as readonly string[]).includes(rule.target.parameterId));
}
export function changeEffectType(project:Project,id:string,definitionId:string,actionId?:string,targetId=project.composition.id){
 const effect=actionEffects(project,actionId,targetId).find(effect=>effect.id===id),family=effect&&effectFamily(effect.definitionId);
 if(!effect||!family||!(family.definitions as readonly string[]).includes(definitionId))throw Error('请选择同一分类中的效果类型');
 if(effect.definitionId===definitionId)return;
 if(isRetiredEffect(definitionId))throw Error('此类型仅保留旧工程兼容，请选择其他类型');
 if(effectTypeUsesAudio(project,id,definitionId,actionId))throw Error('请先取消当前类型专属参数的音频联动');
 const definition=EFFECT_DEFINITIONS.find(definition=>definition.id===definitionId)!;
 if(!(definition.targets as readonly string[]).includes(targetId===project.composition.id?'composition':'layer'))throw Error('此类型不支持当前目标');
 effect.definitionId=definitionId;
 effect.params=Object.fromEntries(definition.parameters.map(parameter=>[parameter,getParameter('effect',parameter)?.defaultValue??0]));
 // 切回旧类型时重新使用其参数轨，蒙版继续沿用。
 if(!actionId)for(const action of project.actions)for(const binding of action.bindings)if(binding.expectedKind==='effect'&&binding.defaultObjectId===id)binding.definitionId=definitionId;
}
