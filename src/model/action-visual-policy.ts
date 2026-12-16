import {EFFECT_DEFINITIONS,getParameter,parameterIdWithComponent} from './parameters';
import {projectObjects} from './objects';
import type {ActionDefinition,ActionEffect,ActionMask,OwnerKind,Project} from './types';

export const ACTION_OUTPUT_EFFECT='actionOutput';

function localOwners(action:ActionDefinition){
 const owners=new Map<string,{kind:OwnerKind;effect?:ActionEffect;mask?:ActionMask}>();
 const mask=(value:ActionMask|undefined)=>{if(value)owners.set(value.id,{kind:'mask',mask:value});};
 const effect=(value:ActionEffect)=>{owners.set(value.id,{kind:'effect',effect:value});mask(value.mask);};
 for(const resource of action.ownedResources){
  if(resource.kind==='layer'){const owner={kind:'layer' as const};owners.set(resource.localId,owner);owners.set(resource.layer.id,owner);mask(resource.layer.mask);resource.layer.effects.forEach(effect);}
  else if(resource.kind==='effect'){effect(resource.effect);owners.set(resource.localId,{kind:'effect',effect:resource.effect});}
  else{mask(resource.mask);owners.set(resource.localId,{kind:'mask',mask:resource.mask});}
 }
 return owners;
}
export const actionSpatialParameter=(kind:OwnerKind,id:string)=>kind==='layer'?/^(?:position|rotation|scale)\.[xyz]$/.test(id)||id==='depth':kind==='camera'?/^(?:position|rotation|target)\.[xyz]$/.test(id)||['fov','near','far','orthographicSize'].includes(id):false;

export function actionEditableParameter(project:Project,action:ActionDefinition,kind:OwnerKind,ownerId:string,parameterId:string):boolean{
 if(!getParameter(kind,parameterId))return false;
 const local=localOwners(action).get(ownerId);
 if(local){
  if(local.kind!==kind)return false;
  if(local.effect)return parameterId==='enabled'||Boolean(EFFECT_DEFINITIONS.find(def=>def.id===local.effect!.definitionId)?.parameters.some(id=>id===parameterId));
  if(local.mask&&parameterId==='sourceLayer')return local.mask.source.kind==='layer';
  return true;
 }
 return projectObjects(project).get(ownerId)?.kind===kind&&actionSpatialParameter(kind,parameterId);
}

function bindingId(project:Project,action:ActionDefinition,id:string):string|undefined{
 const binding=action.bindings.find(binding=>binding.id===id);if(!binding)return;
 const objects=projectObjects(project),accepts=(id:string|undefined)=>{const found=id&&objects.get(id);return found&&(found.kind===binding.expectedKind||binding.expectedKind==='atmosphere'&&id===project.composition.id)&&(!binding.definitionId||found.definitionId===binding.definitionId);};
 const role=binding.semanticRole==='performer'?project.composition.performerLayerId:binding.semanticRole==='background'?project.composition.backgroundLayerId:undefined;
 return accepts(binding.defaultObjectId)?binding.defaultObjectId:role??undefined;
}

/** Compatibility belongs to execution/editing, so legacy documents remain readable. */
export function actionVisualIssue(project:Project,action:ActionDefinition):string|undefined{
 const issue=(field:string)=>`动作“${action.name}”的${field}不能控制共享视觉参数，请使用本动作的独立效果或蒙版。`;
 for(const track of action.tracks){
  if(track.kind!=='number'&&track.kind!=='event')return issue(`轨道“${track.id}”`);
  const ref=track.target.owner,id=ref.kind==='local'?ref.localId:bindingId(project,action,ref.bindingId),parameter=parameterIdWithComponent(track.target.parameterId,track.target.component);
  const editable=ref.kind==='binding'?Boolean(id&&projectObjects(project).get(id)?.kind===track.target.ownerKind&&getParameter(track.target.ownerKind,parameter)&&actionSpatialParameter(track.target.ownerKind,parameter)):Boolean(id&&actionEditableParameter(project,action,track.target.ownerKind,id,parameter));
  if(!editable)return issue(`轨道“${track.id} / ${parameter}”`);
 }
 for(const resource of action.ownedResources)if(resource.kind==='mask'&&resource.owner.kind==='binding'){
  const binding=action.bindings.find(binding=>binding.id===(resource.owner.kind==='binding'?resource.owner.bindingId:'')),id=bindingId(project,action,resource.owner.bindingId);
  if(binding?.expectedKind==='effect'||id&&projectObjects(project).get(id)?.kind==='effect')return issue(`蒙版“${resource.localId}”的基础效果目标`);
 }
 for(const child of action.composition?.children??[]){
  const definition=project.actions.find(candidate=>candidate.id===child.actionId);if(!definition||definition===action||definition.composition)return issue(`子动作“${child.actionId}”`);
  const mapped={...definition,bindings:definition.bindings.map(binding=>({...binding,...(child.bindings?.[binding.id]?{defaultObjectId:bindingId(project,action,child.bindings[binding.id])}:{})}))};
  const childIssue=actionVisualIssue(project,mapped);if(childIssue)return childIssue;
 }
}
