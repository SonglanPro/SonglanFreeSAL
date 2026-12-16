import { EFFECT_DEFINITIONS, getParameter, parameterIdWithComponent, parameterKey, readBaseValues, clampBackgroundScale} from '../model/parameters';
import type { ActionDefinition, ActionEffect, ActionLayer, ActionMask, NumberKey, ObjectRef, OwnerKind, ParameterValue, Project } from '../model/types';
import {sampleNumberTrack} from '../engine/timeline/sampling';
import {Quaternion} from 'three';
import {rotationQuaternion,rotationFromQuaternion} from '../engine/timeline/rotation-math';
import {actionEditableParameter} from '../model/action-visual-policy';
import {parameterGroup} from '../model/action-objects';

export type CameraEditContext={values:Readonly<Record<string,ParameterValue>>;tick:number;contributions?:import('../model/types').ActionContribution[]};

export const uid = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;
export const ticks = (second: number) => Math.max(0, Math.round(second * 48000));
export function zoomAt(start: number, scale: number, nextScale: number, x: number, bounds?: {width:number;duration:number}) {
  const minimum = bounds ? bounds.width / bounds.duration : 8;
  const next = Math.max(minimum, Math.min(Math.max(2400,minimum*16), nextScale));
  const maximumStart = bounds ? Math.max(0,bounds.duration-bounds.width/next) : Infinity;
  return { scale: next, start: Math.max(0, Math.min(maximumStart,start + x / scale - x / next)) };
}
export function moveNumberKey(keys: NumberKey[], id: string, tick: number, value: number, duration: number) {
  const others = new Set(keys.filter(k => k.id !== id).map(k => k.tick));
  let nextTick = Math.max(0, Math.min(duration, Math.round(tick)));
  if (others.has(nextTick)) for (let distance=1; distance<=duration+1; distance++) {
    if(nextTick-distance>=0&&!others.has(nextTick-distance)){nextTick-=distance;break;}
    if(nextTick+distance<=duration&&!others.has(nextTick+distance)){nextTick+=distance;break;}
  }
  return keys.map(k => k.id === id ? { ...k, tick: nextTick, value } : k).sort((a, b) => a.tick - b.tick);
}
export function ensureBinding(project: Project, action: ActionDefinition, kind: OwnerKind, ownerId: string): string {
  let binding = action.bindings.find(b => b.expectedKind === kind && b.defaultObjectId === ownerId);
  if (binding) return binding.id;
  const layer = project.layers.find(l => l.id === ownerId || l.mask?.id === ownerId || l.effects.some(e => e.id === ownerId || e.mask?.id === ownerId));
  const allEffects = [...project.composition.globalEffects, ...project.layers.flatMap(l => l.effects)];
  const effect = allEffects.find(e => e.id === ownerId || e.mask?.id === ownerId);
  const parentId: string | undefined = kind === 'effect' ? ensureBinding(project, action, layer ? 'layer' : 'camera', layer?.id ?? project.composition.id) : kind === 'mask' && layer?.mask?.id===ownerId ? ensureBinding(project, action, 'layer', layer.id) : kind === 'mask' && effect ? ensureBinding(project, action, 'effect', effect.id) : undefined;
  binding = { id: uid('binding'), role: kind === 'camera' ? '总镜头' : kind === 'atmosphere' ? '背景氛围' : layer?.name ?? effect?.definitionId ?? '主合成', expectedKind: kind, required: true, defaultObjectId: ownerId, ...(kind==='layer'&&ownerId===project.composition.performerLayerId?{semanticRole:'performer' as const}:kind==='layer'&&ownerId===project.composition.backgroundLayerId?{semanticRole:'background' as const}:{}), ...(parentId ? { ownerBindingId: parentId } : {}), ...(kind === 'effect' && effect ? { definitionId: effect.definitionId } : {}) };
  action.bindings.push(binding);
  return binding.id;
}
export function actionTrack(action:ActionDefinition,kind:OwnerKind,ownerId:string,parameterId:string){
 const local=localResource(action,kind,ownerId);
 return action.tracks.find((track):track is Extract<import('../model/types').Track,{kind:'number'|'event'}>=>(track.kind==='number'||track.kind==='event')&&track.target.ownerKind===kind&&parameterIdWithComponent(track.target.parameterId,track.target.component)===parameterId&&(track.target.owner.kind==='local'?track.target.owner.localId===(local?.localId??ownerId):!local&&action.bindings.some(binding=>binding.id===(track.target.owner.kind==='binding'?track.target.owner.bindingId:'')&&binding.defaultObjectId===ownerId)));
}
type LocalResource={kind:'layer';localId:string;layer:ActionLayer}|{kind:'effect';localId:string;effect:ActionEffect}|{kind:'mask';localId:string;mask:ActionMask};
export function actionLocalResources(action:ActionDefinition):LocalResource[]{
 const resources:LocalResource[]=[];const mask=(value:ActionMask|undefined)=>{if(value)resources.push({kind:'mask',localId:value.id,mask:value});};
 for(const resource of action.ownedResources){resources.push(resource);if(resource.kind==='layer'){mask(resource.layer.mask);for(const effect of resource.layer.effects){resources.push({kind:'effect',localId:effect.id,effect});mask(effect.mask);}}else if(resource.kind==='effect')mask(resource.effect.mask);}
 return resources;
}
export function localResource(action:ActionDefinition,kind:OwnerKind,id:string){return actionLocalResources(action).find(resource=>resource.kind===kind&&(resource.localId===id||(resource.kind==='effect'?resource.effect.id:resource.kind==='mask'?resource.mask.id:resource.layer.id)===id));}
export function readActionBaseValues(project:Project,action:ActionDefinition):Record<string,ParameterValue>{
 const values=readBaseValues(action.objectAction?.camera?{...project,composition:{...project.composition,camera:action.objectAction.camera}}:project),resources=actionLocalResources(action),localIds=new Set(resources.map(resource=>resource.localId)),put=(id:string,params:Record<string,ParameterValue>)=>{for(const [parameter,value]of Object.entries(params))values[parameterKey(id,parameter)]=value;};
 for(const key of Object.keys(values))if(localIds.has(JSON.parse(key)[0]))delete values[key];
 const maskDefaults={amount:1,threshold:.001,softness:0,feather:0,'position.x':0,'position.y':0,'rotation.z':0,'scale.x':1,'scale.y':1,invert:false,corners:0,sides:5,'formula.m':6,'formula.n1':1,'formula.n2':1,'formula.n3':1,historyMs:500,'color.r':0,'color.g':1,'color.b':0};
 for(const resource of resources){if(resource.kind==='effect')put(resource.localId,{...Object.fromEntries((EFFECT_DEFINITIONS.find(definition=>definition.id===resource.effect.definitionId)?.parameters??[]).map(id=>[id,getParameter('effect',id)!.defaultValue])),...resource.effect.params,enabled:resource.effect.enabled});else if(resource.kind==='mask'){put(resource.localId,{...maskDefaults,...resource.mask.params});if(resource.mask.source.kind==='layer'){const ref=resource.mask.source.layer,id=ref.kind==='local'?ref.localId:action.bindings.find(binding=>binding.id===ref.bindingId)?.defaultObjectId;if(id)put(resource.localId,{sourceLayer:id});}}else{const layer=resource.layer;put(resource.localId,{opacity:layer.opacity,visible:layer.visible,blendMode:layer.blendMode,depth:layer.depth,...layer.lighting});put(resource.localId,Object.fromEntries((['top','bottom','left','right'] as const).map(side=>[`crop.${side}`,layer.crop?.[side]??0])));for(const group of ['position','rotation','scale']as const)put(resource.localId,Object.fromEntries(Object.entries(layer.transform[group]).map(([axis,value])=>[`${group}.${axis}`,value])));}}
 return values;
}
function parameterOwner(project:Project,action:ActionDefinition,kind:OwnerKind,id:string):ObjectRef {const local=localResource(action,kind,id);return local?{kind:'local',localId:local.localId}:{kind:'binding',bindingId:ensureBinding(project,action,kind,id)};}
function requireActionParameters(project:Project,action:ActionDefinition,kind:OwnerKind,id:string,parameters:readonly string[]){for(const parameter of parameters)if(!actionEditableParameter(project,action,kind,id,parameter))throw Error(`动作“${action.name}”不能编辑 ${kind}.${parameter}，请使用本动作的独立效果或蒙版。`);}
export function actionTrackValue(track:Extract<import('../model/types').Track,{kind:'number'|'event'}>,tick:number):ParameterValue|undefined {
 if(track.animationEnabled===false)return track.constant;
 if(track.kind==='number')return sampleNumberTrack(track.keys,tick)??track.constant;
 const event=[...track.events].reverse().find(event=>event.tick<=tick);return event?.inherit?undefined:event?.value??track.constant;
}
function numberTrack(project:Project,action:ActionDefinition,kind:OwnerKind,id:string,parameterId:string){
 const existing=actionTrack(action,kind,id,parameterId);if(existing?.kind==='number')return existing;
 const owner=parameterOwner(project,action,kind,id),operation=action.objectAction||owner.kind==='local'?'absolute':/^scale\./.test(parameterId)?'multiply':'delta';
 const track:Extract<import('../model/types').Track,{kind:'number'}>={kind:'number',id:uid('track'),target:{owner,ownerKind:kind,parameterId},operation,keys:[],animationEnabled:false,...(!action.objectAction&&owner.kind==='binding'&&/^position\.[xyz]$/.test(parameterId)?{space:'canvas' as const}:{})};action.tracks.push(track);return track;
}
function eventTrack(project:Project,action:ActionDefinition,kind:OwnerKind,id:string,parameterId:string){
 const existing=actionTrack(action,kind,id,parameterId);if(existing?.kind==='event')return existing;
 const track:Extract<import('../model/types').Track,{kind:'event'}>={kind:'event',id:uid('track'),target:{owner:parameterOwner(project,action,kind,id),ownerKind:kind,parameterId},events:[],animationEnabled:false};action.tracks.push(track);return track;
}
export function keyNumber(track:Extract<import('../model/types').Track,{kind:'number'}>,tick:number,value:number){
 const neutral=track.operation==='multiply'?1:track.operation==='absolute'?value:0;
 if(!track.keys.length&&tick>0)track.keys.push({id:uid('key'),tick:0,value:track.constant??neutral,easeOut:'linear'});
 const key=track.keys.find(key=>key.tick===tick);if(key)key.value=value;else track.keys.push({id:uid('key'),tick,value,easeOut:'easeInOut'});
 track.keys.sort((a,b)=>a.tick-b.tick);track.animationEnabled=true;
}
function keyEvent(track:Extract<import('../model/types').Track,{kind:'event'}>,tick:number,value:string|boolean|undefined){
 if(!track.events.length&&tick>0)track.events.push({tick:0,value:track.constant??false,...(track.constant===undefined?{inherit:true}:{})});
 const event={tick,value:value??false,...(value===undefined?{inherit:true}:{})},index=track.events.findIndex(entry=>entry.tick===tick);if(index<0)track.events.push(event);else track.events[index]=event;
 track.events.sort((a,b)=>a.tick-b.tick);track.animationEnabled=true;
}
export function addParameterKey(project:Project,actionId:string,kind:OwnerKind,ownerId:string,parameterId:string,tick:number,value:number){
 const action=project.actions.find(action=>action.id===actionId);if(!action||!getParameter(kind,parameterId)||!Number.isFinite(value))return;
 requireActionParameters(project,action,kind,ownerId,[parameterId]);
 if(action.objectAction){
  const at=Math.max(0,Math.round(tick)),base=readActionBaseValues(project,action);action.durationTicks=Math.max(action.durationTicks,at);
  for(const id of parameterGroup(parameterId)){requireActionParameters(project,action,kind,ownerId,[id]);const track=numberTrack(project,action,kind,ownerId,id),current=Number(actionTrackValue(track,at)??base[parameterKey(ownerId,id)]??getParameter(kind,id)!.defaultValue);if(!track.keys.length)track.constant=current;keyNumber(track,at,id===parameterId?value:current);if(track.keys[0]?.tick===0)track.keys[0].easeOut='easeInOut';}
 }else keyNumber(numberTrack(project,action,kind,ownerId,parameterId),Math.min(action.durationTicks,Math.max(0,Math.round(tick))),value);action.revision++;
}
export function setParameterAnimation(project:Project,actionId:string,kind:OwnerKind,ownerId:string,parameterId:string,enabled:boolean,tick:number){
 const action=project.actions.find(action=>action.id===actionId),spec=getParameter(kind,parameterId);if(!action||!spec)return;
 requireActionParameters(project,action,kind,ownerId,[parameterId]);
 if(action.objectAction&&spec.type==='number'){
  const base=readActionBaseValues(project,action),current=actionTrack(action,kind,ownerId,parameterId),value=Number((current&&actionTrackValue(current,tick))??base[parameterKey(ownerId,parameterId)]??spec.defaultValue);
  if(enabled)addParameterKey(project,actionId,kind,ownerId,parameterId,tick,value);else{for(const id of parameterGroup(parameterId)){const track=numberTrack(project,action,kind,ownerId,id);track.constant=Number(actionTrackValue(track,tick)??base[parameterKey(ownerId,id)]??getParameter(kind,id)!.defaultValue);track.animationEnabled=false;}action.revision++;}return;
 }
 const track=spec.type==='number'?numberTrack(project,action,kind,ownerId,parameterId):eventTrack(project,action,kind,ownerId,parameterId);
 if(enabled){const at=Math.min(action.durationTicks,Math.max(0,Math.round(tick))),base=readActionBaseValues(project,action)[parameterKey(ownerId,parameterId)]??spec.defaultValue;if(track.kind==='number'&&!track.keys.length)keyNumber(track,at,track.constant??(track.operation==='multiply'?1:track.operation==='absolute'?Number(base):0));if(track.kind==='event'&&!track.events.length)keyEvent(track,at,track.constant);}
 track.animationEnabled=enabled;action.revision++;
}
export function inheritParameter(project:Project,actionId:string,kind:OwnerKind,ownerId:string,parameterId:string){const action=project.actions.find(action=>action.id===actionId);if(action)requireActionParameters(project,action,kind,ownerId,[parameterId]);const track=action&&actionTrack(action,kind,ownerId,parameterId);if(track){delete track.constant;track.animationEnabled=false;action!.revision++;}}
function resolveEffect(project:Project,action:ActionDefinition,target:string|ObjectRef){
 const local=typeof target==='string'?localResource(action,'effect',target):target.kind==='local'?localResource(action,'effect',target.localId):undefined;
 if(local?.kind==='effect')return {effect:local.effect,id:local.localId};
 const id=typeof target==='string'?target:target.kind==='binding'?action.bindings.find(binding=>binding.id===target.bindingId)?.defaultObjectId:undefined;
 const effect=[...project.composition.globalEffects,...project.layers.flatMap(layer=>layer.effects)].find(effect=>effect.id===id);return effect?{effect,id:effect.id}:undefined;
}
export function hasEffectKeyframes(project:Project,actionId:string,target:string|ObjectRef):boolean {const action=project.actions.find(action=>action.id===actionId),effect=action&&resolveEffect(project,action,target);return Boolean(action&&effect&&(EFFECT_DEFINITIONS.find(def=>def.id===effect.effect.definitionId)?.parameters??[]).some(id=>{const track=actionTrack(action,'effect',effect.id,id);return track&&track.animationEnabled!==false&&(track.kind==='number'?track.keys.length:track.events.length)>0;}));}
export function recordEffectKeyframe(project:Project,actionId:string,target:string|ObjectRef,tick:number,patch:Record<string,ParameterValue>={}):boolean {
 const action=project.actions.find(action=>action.id===actionId),resolved=action&&resolveEffect(project,action,target),definition=resolved&&EFFECT_DEFINITIONS.find(def=>def.id===resolved.effect.definitionId);if(!action||!resolved||!definition)return false;
 if(typeof target!=='string'&&target.kind==='binding')throw Error(`动作“${action.name}”不能编辑共享效果，请使用本动作的独立效果。`);
 requireActionParameters(project,action,'effect',resolved.id,[...definition.parameters,...Object.keys(patch)]);
 const at=Math.min(action.durationTicks,Math.max(0,Math.round(tick)));
 for(const id of definition.parameters){const spec=getParameter('effect',id);if(!spec)continue;
  if(spec.type==='number'){const track=numberTrack(project,action,'effect',resolved.id,id),sample=actionTrackValue(track,at),base=Number(resolved.effect.params[id]??spec.defaultValue),value=patch[id];if(at>0&&!track.keys.length&&track.operation==='absolute')keyNumber(track,0,track.constant??base);keyNumber(track,at,typeof value==='number'?(track.operation==='absolute'?value:value-base):typeof sample==='number'?sample:track.operation==='absolute'?base:0);}
  else{const track=eventTrack(project,action,'effect',resolved.id,id),value=patch[id]??actionTrackValue(track,at);keyEvent(track,at,typeof value==='number'?undefined:value);}
 }
 action.revision++;return true;
}
export function applyCameraEdit(project:Project,actionId:string|undefined,values:Record<string,number>,tick:number,autoKey:boolean,context?:CameraEditContext){if(actionId)applyParameterEdit(project,actionId,'camera',project.composition.id,values,tick,autoKey,context);}
export function applyEffectEventEdit(project:Project,actionId:string|undefined,ownerId:string,parameterId:string,value:string|boolean,tick:number,autoKey:boolean){applyDiscreteEdit(project,actionId,'effect',ownerId,parameterId,value,tick,autoKey);}
export function applyDiscreteEdit(project:Project,actionId:string|undefined,kind:OwnerKind,ownerId:string,parameterId:string,value:string|boolean,tick:number,autoKey:boolean){
 const action=project.actions.find(action=>action.id===actionId);if(actionId&&!action)throw Error('动作已不存在，请重新选择动作');if(!action){writeParameter(project,kind,ownerId,parameterId,value);return;}
 requireActionParameters(project,action,kind,ownerId,[parameterId]);
 if(kind==='effect'&&parameterId==='enabled'){
  const track=eventTrack(project,action,kind,ownerId,parameterId);
  const at=Math.max(0,Math.round(tick));
  if(action.objectAction)action.durationTicks=Math.max(action.durationTicks,at);
  keyEvent(track,Math.min(at,action.durationTicks),value);
  action.revision++;return;
 }
 if(kind==='mask'&&parameterId==='sourceLayer'&&typeof value==='string')value=localResource(action,'layer',value)?.localId??ensureBinding(project,action,'layer',value);
 if(action.objectAction){const track=eventTrack(project,action,kind,ownerId,parameterId);if(track.animationEnabled!==false&&track.events.length){const at=Math.max(0,Math.round(tick));action.durationTicks=Math.max(action.durationTicks,at);keyEvent(track,at,value);}else{track.constant=value;track.animationEnabled=false;}action.revision++;return;}
 if(kind==='effect'&&(autoKey||hasEffectKeyframes(project,action.id,ownerId))){recordEffectKeyframe(project,action.id,ownerId,tick,{[parameterId]:value});return;}
 const track=eventTrack(project,action,kind,ownerId,parameterId);if(autoKey||track.animationEnabled!==false&&track.events.length)keyEvent(track,Math.min(action.durationTicks,Math.max(0,Math.round(tick))),value);else{track.constant=value;track.animationEnabled=false;}action.revision++;
}
function inversePreviewNumber(action:ActionDefinition,ownerId:string,id:string,operation:'delta'|'absolute'|'multiply',baseline:number,requested:number,context?:CameraEditContext,local=false){
 if(!context?.contributions)return operation==='absolute'?requested:operation==='multiply'?requested/(baseline||1):requested-baseline;
 const all=context.contributions,own=all.find(item=>item.actionId===action.id&&item.ownerId===ownerId&&item.parameterId===id),reference=own??all.find(item=>item.actionId===action.id),order=reference?.order??Math.max(-1,...all.map(item=>item.order))+1,weight=local?1:own?.weight??reference?.weight??action.playback.weight;
 const steps=[...all.filter(item=>item.actionId!==action.id&&item.ownerId===ownerId&&item.parameterId===id),{order,weight,operation,value:0,actionId:action.id}].sort((a,b)=>a.order-b.order);let coefficient=0,offset=baseline;
 for(const item of steps){if(item.actionId===action.id){if(operation==='multiply'){coefficient=offset*weight;offset*=1-weight;}else if(operation==='absolute'){coefficient=weight;offset*=1-weight;}else coefficient=weight;}else if(typeof item.value==='number'){if(item.operation==='multiply'){const factor=1+(item.value-1)*item.weight;coefficient*=factor;offset*=factor;}else if(item.operation==='absolute'){coefficient*=1-item.weight;offset=offset*(1-item.weight)+item.value*item.weight;}else offset+=item.value*item.weight;}}
 if(Math.abs(coefficient)<1e-10)throw Error('当前动作被零强度或后续动作完全覆盖，请在参数面板编辑本动作。');return (requested-offset)/coefficient;
}
function inversePreviewRotation(action:ActionDefinition,kind:OwnerKind,ownerId:string,values:Record<string,number>,base:Record<string,ParameterValue>,context?:CameraEditContext):Record<string,number>|undefined{
 if(!context?.contributions||!Object.keys(values).some(id=>/^rotation\.[xyz]$/.test(id)))return;
 const local=Boolean(localResource(action,kind,ownerId)),all=context.contributions,own=all.find(item=>item.actionId===action.id&&item.ownerId===ownerId&&/^rotation\./.test(item.parameterId)),reference=own??all.find(item=>item.actionId===action.id),order=reference?.order??Math.max(-1,...all.map(item=>item.order))+1,weight=local?1:own?.weight??reference?.weight??action.playback.weight;if(weight<=0)throw Error('当前动作强度为零，请在参数面板编辑本动作。');
 const axes=['x','y','z'] as const,quat=(read:(axis:typeof axes[number])=>number)=>rotationQuaternion(kind,{x:read('x'),y:read('y'),z:read('z')});
 const absolute=own?.operation==='absolute'||!own&&local,before=absolute?new Quaternion():quat(axis=>Number(base[parameterKey(ownerId,'rotation.'+axis)]??0)),after=new Quaternion(),groups=new Set<string>();
 for(const item of [...all].sort((a,b)=>a.order-b.order)){if(item.actionId===action.id||item.ownerId!==ownerId||!/^rotation\./.test(item.parameterId)||groups.has(item.instanceId)||absolute&&item.order<order)continue;groups.add(item.instanceId);const tracks=all.filter(track=>track.instanceId===item.instanceId&&track.ownerId===ownerId&&/^rotation\./.test(track.parameterId));if(tracks.some(track=>track.operation!=='delta'))throw Error('该旋转被绝对轨道覆盖，请在参数面板编辑本动作。');const q=new Quaternion().slerp(quat(axis=>Number(tracks.find(track=>track.parameterId==='rotation.'+axis)?.value??0)),item.weight);(item.order<order?before:after).multiply(q);}
 const wanted=quat(axis=>values['rotation.'+axis]??Number(context.values[parameterKey(ownerId,'rotation.'+axis)]??base[parameterKey(ownerId,'rotation.'+axis)]??0)),weighted=before.invert().multiply(wanted).multiply(after.invert());if(weighted.w<0){weighted.x*=-1;weighted.y*=-1;weighted.z*=-1;weighted.w*=-1;}const angle=2*Math.acos(Math.max(-1,Math.min(1,weighted.w))),sine=Math.sin(angle/2),factor=Math.abs(sine)<1e-10?0:Math.sin(angle/weight/2)/sine,q=new Quaternion(weighted.x*factor,weighted.y*factor,weighted.z*factor,Math.cos(angle/weight/2)),rotation=rotationFromQuaternion(q,kind,Object.fromEntries(axes.map(axis=>[axis,Number(all.find(item=>item.actionId===action.id&&item.ownerId===ownerId&&item.parameterId==='rotation.'+axis)?.value??0)])) as {x:number;y:number;z:number});return Object.fromEntries(axes.map(axis=>['rotation.'+axis,rotation[axis]]));
}
export function applyParameterEdit(project:Project,actionId:string|undefined,kind:OwnerKind,ownerId:string,values:Record<string,number>,tick:number,autoKey:boolean,context?:CameraEditContext){
 const action=project.actions.find(action=>action.id===actionId),base=action?readActionBaseValues(project,action):readBaseValues(project);if(actionId&&!action)throw Error('动作已不存在，请重新选择动作');
 if(!action){if(kind!=='camera')for(const [id,value]of Object.entries(values))writeParameter(project,kind,ownerId,id,value);return;}
 requireActionParameters(project,action,kind,ownerId,Object.keys(values));
 if(action.objectAction){
  const at=Math.max(0,Math.round(context?.tick??tick)),groups=new Set<string>();
  for(const changed of Object.keys(values)){
   const ids=parameterGroup(changed),group=ids.join('|');if(groups.has(group))continue;groups.add(group);
   const animated=ids.some(id=>{const track=actionTrack(action,kind,ownerId,id);return track?.kind==='number'&&track.animationEnabled!==false&&track.keys.length>0;});
   for(const id of ids){requireActionParameters(project,action,kind,ownerId,[id]);const track=numberTrack(project,action,kind,ownerId,id),value=values[id]??Number(actionTrackValue(track,at)??context?.values[parameterKey(ownerId,id)]??base[parameterKey(ownerId,id)]??getParameter(kind,id)!.defaultValue);if(!Number.isFinite(value))continue;if(animated){action.durationTicks=Math.max(action.durationTicks,at);keyNumber(track,at,value);}else{track.constant=value;track.animationEnabled=false;}}
  }
  action.revision++;return;
 }
 if(kind==='effect'&&(autoKey||hasEffectKeyframes(project,action.id,ownerId))){recordEffectKeyframe(project,action.id,ownerId,tick,values);return;}
 const rotation=inversePreviewRotation(action,kind,ownerId,values,base,context);
 const edits: {id:string;value:number}[]=[];
 for(const [id,requested]of Object.entries({...values,...rotation})){
  if(!getParameter(kind,id)||!Number.isFinite(requested))continue;
  const existing=actionTrack(action,kind,ownerId,id),local=localResource(action,kind,ownerId),operation=existing?.kind==='number'?existing.operation:local?'absolute':/^scale\./.test(id)?'multiply':'delta',key=parameterKey(ownerId,id),baseline=Number(base[key]??getParameter(kind,id)!.defaultValue);
  let value=rotation&&id in rotation?rotation[id]:inversePreviewNumber(action,ownerId,id,operation,baseline,requested,context,Boolean(local));
  if(existing?.kind==='number'?existing.space==='canvas':!local&&/^position\.[xyz]$/.test(id))value/=id==='position.x'?project.output.width:project.output.height;
  edits.push({id,value});
 }
 for(const {id,value}of edits){
  const track=numberTrack(project,action,kind,ownerId,id);
  if(autoKey||track.animationEnabled!==false&&track.keys.length){const at=Math.min(action.durationTicks,Math.max(0,Math.round(context?.tick??tick)));if(at>0&&!track.keys.length&&track.operation==='absolute')keyNumber(track,0,track.constant??Number(base[parameterKey(ownerId,id)]??getParameter(kind,id)!.defaultValue));keyNumber(track,at,value);}else{track.constant=value;track.animationEnabled=false;}
 }
 action.revision++;
}
export function resetParameterDefaults(project:Project,actionId:string|undefined,kind:OwnerKind,ownerId:string,ids:readonly string[],tick:number,autoKey:boolean){const action=project.actions.find(action=>action.id===actionId);if(action)requireActionParameters(project,action,kind,ownerId,ids);for(const id of ids){const spec=getParameter(kind,id);if(!spec)continue;if(typeof spec.defaultValue==='number')applyParameterEdit(project,actionId,kind,ownerId,{[id]:spec.defaultValue},tick,autoKey);else applyDiscreteEdit(project,actionId,kind,ownerId,id,spec.defaultValue,tick,autoKey);}}

export function setDepthOfFieldEnabled(project:Project,enabled:boolean,focusDistance=project.composition.camera.position.z-project.composition.camera.target.z) {
  const existing=project.composition.globalEffects.find(effect=>effect.definitionId==='depthOfField');
  if(existing){existing.enabled=enabled;return;}
  if(!enabled)return;
  const definition=EFFECT_DEFINITIONS.find(effect=>effect.id==='depthOfField')!;
  project.composition.globalEffects.push({id:uid('depth-of-field'),definitionId:definition.id,enabled:true,params:{...Object.fromEntries(definition.parameters.map(id=>[id,getParameter('effect',id)!.defaultValue])),focusDistance:Math.max(.01,focusDistance)}});
}
export function setFisheyeEnabled(project:Project,enabled:boolean) {
  const existing=project.composition.globalEffects.find(effect=>effect.definitionId==='fisheye');
  if(existing){existing.enabled=enabled;return;}
  if(enabled)project.composition.globalEffects.push({id:uid('fisheye'),definitionId:'fisheye',enabled:true,params:{amount:.2}});
}
export function moveMediaClip(action:ActionDefinition,trackId:string,clipId:string,nextTick:number):ActionDefinition {
  const result=structuredClone(action),track=result.tracks.find(t=>t.id===trackId);
  if(track?.kind!=='video'&&track?.kind!=='audio')return result;
  const clip=track.clips.find(c=>c.id===clipId);if(!clip)return result;
  clip.startTick=Math.max(0,Math.min(action.durationTicks-clip.durationTicks,Math.round(nextTick)));
  const linkedId='linkedAudioClipId'in clip?clip.linkedAudioClipId:'linkedVideoClipId'in clip?clip.linkedVideoClipId:undefined;
  for(const other of result.tracks)if(other.kind==='video'||other.kind==='audio')for(const linked of other.clips)if(linked.id===linkedId)linked.startTick=clip.startTick;
  result.revision++;return result;
}
export function releaseRemovedBindings(previous:ActionDefinition,next:ActionDefinition) {
  const referenced=(action:ActionDefinition)=>{
    const ids=new Set<string>();
    if(action.cameraMotion)ids.add(action.cameraMotion.cameraBindingId);
    const ref=(value:ObjectRef)=>{if(value.kind==='binding')ids.add(value.bindingId);};
    const mask=(value:ActionMask|undefined)=>{if(value?.source.kind==='layer')ref(value.source.layer);};
    const effect=(value:ActionEffect)=>{mask(value.mask);if(value.focusLayer)ref(value.focusLayer);};
    for(const track of action.tracks){
      if(track.kind==='number'||track.kind==='event'){ref(track.target.owner);if(track.kind==='event'&&track.target.parameterId==='sourceLayer'){if(typeof track.constant==='string')ids.add(track.constant);for(const event of track.events)if(!event.inherit&&typeof event.value==='string')ids.add(event.value);}}
      else if(track.kind==='video')for(const clip of track.clips)if(clip.placement.kind==='slot')ids.add(clip.placement.targetLayerBindingId);
    }
    for(const resource of action.ownedResources){if(resource.kind==='layer'){ref(resource.anchor);mask(resource.layer.mask);resource.layer.effects.forEach(effect);}else{ref(resource.owner);if(resource.kind==='effect')effect(resource.effect);else mask(resource.mask);}}
    return ids;
  };
  if(next.objectAction){const owners=new Set(next.tracks.flatMap(track=>track.kind==='number'||track.kind==='event'?[JSON.stringify([track.target.ownerKind,track.target.owner])]:[]));for(const local of actionLocalResources(next))owners.add(JSON.stringify([local.kind,{kind:'local',localId:local.localId}]));next.objectAction.controls=next.objectAction.controls.filter(control=>owners.has(JSON.stringify([control.ownerKind,control.owner])));}
  const old=referenced(previous),used=referenced(next),candidates=new Set([...old].filter(id=>!used.has(id)));
  let changed=true;while(changed){changed=false;next.bindings=next.bindings.filter(binding=>{
    if(!candidates.has(binding.id)||used.has(binding.id)||next.bindings.some(b=>b.ownerBindingId===binding.id))return true;
    if(binding.ownerBindingId)candidates.add(binding.ownerBindingId);changed=true;return false;
  });}
}
export function writeParameter(project: Project, kind: OwnerKind, ownerId: string, parameterId: string, value: ParameterValue) {
  if(typeof value==='number')value=clampBackgroundScale(project,kind,ownerId,parameterId,value);
  const layer = project.layers.find(l => l.id === ownerId);
  if (kind === 'camera') {
    const [group, axis] = parameterId.split('.');
    if (axis && ['position', 'rotation', 'target'].includes(group)) (project.composition.camera[group as 'position'] as unknown as Record<string, ParameterValue>)[axis] = value;
    else (project.composition.camera as unknown as Record<string, ParameterValue>)[parameterId] = value;
  } else if (kind === 'atmosphere') (project.composition.atmosphere as unknown as Record<string, ParameterValue>)[parameterId] = value;
  else if (kind === 'layer' && layer) {
    if((parameterId==='depth'&&value!==layer.depth)||(parameterId==='position.z'&&value!==layer.transform.position.z))layer.depthMode='manual';
    const [group, axis] = parameterId.split('.');
    if (axis && ['position', 'rotation', 'scale'].includes(group)) (layer.transform[group as 'position'] as unknown as Record<string, ParameterValue>)[axis] = value;
    else if(group==='crop'&&['top','bottom','left','right'].includes(axis))layer.crop={top:0,bottom:0,left:0,right:0,...layer.crop,[axis]:Number(value)};
    else if (parameterId in layer.lighting) (layer.lighting as unknown as Record<string, ParameterValue>)[parameterId] = value;
    else (layer as unknown as Record<string, ParameterValue>)[parameterId] = value;
  } else {
    const effect = [...project.composition.globalEffects, ...project.layers.flatMap(l => l.effects)].find(e => e.id === ownerId || e.mask?.id === ownerId);
    if (kind === 'effect' && effect) { if (parameterId === 'enabled') effect.enabled = Boolean(value); else effect.params[parameterId] = value; }
    if (kind === 'mask') {const mask=project.layers.find(l=>l.mask?.id===ownerId)?.mask??effect?.mask;if(mask){if(parameterId==='sourceLayer'&&mask.source.kind==='layer'&&typeof value==='string')mask.source.layerId=value;else mask.params[parameterId]=value;}}
  }
}
