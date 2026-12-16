import {ACTION_OUTPUT_EFFECT} from '../model/action-visual-policy';
import {EFFECT_DEFINITIONS,getParameter} from '../model/parameters';
import type {ActionDefinition,ObjectRef,Project} from '../model/types';
import {ensureBinding,localResource,uid} from './operations';

const actionTarget=(action:ActionDefinition,ref:ObjectRef)=>ref.kind==='local'?ref.localId:action.bindings.find(binding=>binding.id===ref.bindingId)?.defaultObjectId;
/** Finds effects in the current action stage only; base effects remain in the preview input. */
export function actionEffects(project:Project,actionId:string|undefined,targetId:string){
 const list=targetId===project.composition.id?project.composition.globalEffects:project.layers.find(layer=>layer.id===targetId)?.effects??[],action=project.actions.find(action=>action.id===actionId);
 if(!actionId)return list;if(!action)return [];
 const ids=new Set<string>();for(const resource of action.ownedResources){
  if(resource.kind==='effect'){const target=actionTarget(action,resource.owner);if(target===targetId)ids.add(resource.localId);}
  else if(resource.kind==='layer'&&resource.localId===targetId)for(const effect of resource.layer.effects)ids.add(effect.id);
 }
 return list.filter((effect,index)=>ids.has(effect.id)&&list.slice(index+1).every(item=>item.id!==effect.id));
}
export function ensureActionEffect(project:Project,actionId:string,targetId:string,definitionId:string,enabled=true):string{
 if(!project.actions.some(action=>action.id===actionId))throw Error('请先选择或创建动作');
 return actionEffects(project,actionId,targetId).find(effect=>effect.definitionId===definitionId)?.id??createActionEffect(project,actionId,targetId,definitionId,enabled);
}
export function createActionEffect(project:Project,actionId:string,targetId:string,definitionId:string,enabled=true):string{
 const action=project.actions.find(action=>action.id===actionId);if(!action)throw Error('请先选择或创建动作');
 const definition=EFFECT_DEFINITIONS.find(definition=>definition.id===definitionId);if(!definition)throw Error('未知效果');
 const id=uid('effect'),effect={id,definitionId,enabled,params:Object.fromEntries(definition.parameters.map(id=>[id,getParameter('effect',id)?.defaultValue??0]))},list=targetId===project.composition.id?project.composition.globalEffects:project.layers.find(layer=>layer.id===targetId)?.effects;
 if(!list)throw Error('效果目标不存在');
 const local=localResource(action,'layer',targetId);
 action.ownedResources.push({kind:'effect',localId:id,effect:structuredClone(effect),owner:local?{kind:'local',localId:local.localId}:{kind:'binding',bindingId:ensureBinding(project,action,targetId===project.composition.id?'camera':'layer',targetId)}});const output=list.findIndex(item=>item.definitionId===ACTION_OUTPUT_EFFECT&&localResource(action,'effect',item.id));list.splice(definitionId!==ACTION_OUTPUT_EFFECT&&output>=0?output:list.length,0,effect);return id;
}
