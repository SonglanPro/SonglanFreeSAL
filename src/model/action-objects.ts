import {clampParameter,getParameter,parameterKey,readBaseValues} from './parameters';
import type {ActionDefinition,ActionObjectControl,Camera,ObjectRef,OwnerKind,Project,Track} from './types';

export const objectRefKey=(kind:OwnerKind,owner:ObjectRef)=>JSON.stringify([kind,owner.kind,owner.kind==='binding'?owner.bindingId:owner.localId]);

/** Identity and playback policy of one object controlled by an action. */
export class ActionObject {
 constructor(readonly ownerKind:OwnerKind,readonly owner:ObjectRef,readonly label:string){}
 get key(){return objectRefKey(this.ownerKind,this.owner);}
 resolve(bindings:Record<string,string>,locals:Record<string,string>):string|undefined{return this.owner.kind==='binding'?bindings[this.owner.bindingId]:locals[this.owner.localId];}
 end(action:ActionDefinition){return action.objectAction?.controls.find(control=>objectRefKey(control.ownerKind,control.owner)===this.key)?.end??action.playback.end;}
 control(end:'hold'|'restore'):ActionObjectControl{return {ownerKind:this.ownerKind,owner:{...this.owner},end};}
}

export function actionObjects(action:ActionDefinition):ActionObject[]{
 const objects=new Map<string,ActionObject>();
 const add=(kind:OwnerKind,owner:ObjectRef,label?:string)=>{const name=label??(owner.kind==='binding'?action.bindings.find(binding=>binding.id===owner.bindingId)?.role:undefined)??(kind==='camera'?'总镜头':kind==='layer'?'图层':kind==='effect'?'特效':'蒙版'),object=new ActionObject(kind,owner,name);objects.set(object.key,object);};
 for(const track of action.tracks)if(track.kind==='number'||track.kind==='event')add(track.target.ownerKind,track.target.owner);
 for(const resource of action.ownedResources){
  add(resource.kind,{kind:'local',localId:resource.localId},resource.kind==='layer'?resource.layer.name:resource.kind==='effect'?resource.effect.definitionId:'蒙版');
  if(resource.kind==='layer'){if(resource.layer.mask)add('mask',{kind:'local',localId:resource.layer.mask.id});for(const effect of resource.layer.effects){add('effect',{kind:'local',localId:effect.id},effect.definitionId);if(effect.mask)add('mask',{kind:'local',localId:effect.mask.id});}}
  else if(resource.kind==='effect'&&resource.effect.mask)add('mask',{kind:'local',localId:resource.effect.mask.id});
 }
 return [...objects.values()];
}

function cameraReference(camera:Camera):Camera{const next=structuredClone(camera);delete next.focusFollow;return next;}

export function createObjectAction(project:Project,id:string,name:string):ActionDefinition{
 return {id,revision:1,name,durationTicks:384000,bindings:[],ownedResources:[],tracks:[],objectAction:{controls:[],camera:cameraReference(project.composition.camera)},playback:{mode:'once',retrigger:'restart',end:'restore',channel:'additive',switchGroup:'effects',weight:1,loop:'none',speed:1,exitTicks:48000},transition:{kind:'camera',durationTicks:48000,audio:'cut'}};
}

export function parameterGroup(parameterId:string):string[]{
 const match=/^(position|rotation|scale|target)\.[xyz]$/.exec(parameterId);
 return match?['x','y','z'].map(axis=>`${match[1]}.${axis}`):[parameterId];
}

export function lastActionTick(action:ActionDefinition):number{
 return Math.max(1,...action.tracks.flatMap(track=>track.kind==='number'?track.keys.map(key=>key.tick):track.kind==='event'?track.events.map(event=>event.tick):track.clips.map(clip=>clip.startTick+clip.durationTicks)),...action.playback.weightKeys?.map(key=>key.tick)??[],...action.composition?.children.map(child=>child.startTick+child.durationTicks)??[]);
}

export const actionEndTick=(action:ActionDefinition):number=>Math.min(action.durationTicks,action.playback.endTick??action.durationTicks);

export function resizeObjectAction(action:ActionDefinition,duration:number):ActionDefinition{
 const durationTicks=Math.max(lastActionTick(action),Math.round(duration));
 return {...action,durationTicks,playback:{...action.playback,...(action.playback.endTick!==undefined?{endTick:Math.min(durationTicks,action.playback.endTick)}:{})},revision:action.revision+1,transition:{...action.transition,durationTicks:Math.min(durationTicks,action.transition.durationTicks)}};
}

export function cameraReferenceValues(_project:Project,camera:Camera):Record<string,number>{
 const values:Record<string,number>={fov:camera.fov,near:camera.near,far:camera.far};if(camera.orthographicSize!==undefined)values.orthographicSize=camera.orthographicSize;
 for(const group of ['position','rotation','target']as const)for(const axis of ['x','y','z']as const)values[group+'.'+axis]=camera[group][axis];return values;
}

/** Existing documents retain their meaning until the user edits an action. */
export function adoptObjectAction(project:Project,action:ActionDefinition):ActionDefinition{
 if(action.objectAction)return action;
 const next=structuredClone(action),base=readBaseValues(project);
 if(next.cameraMotion?.spatial)delete next.cameraMotion;
 next.objectAction={controls:[],camera:cameraReference(project.composition.camera)};
 next.tracks=next.tracks.map((track):Track=>{
  if(track.kind!=='number'||track.target.owner.kind!=='binding')return track;
  const owner=next.bindings.find(binding=>binding.id===(track.target.owner as {bindingId:string}).bindingId)?.defaultObjectId;if(!owner)return track;
  const baseline=Number(base[parameterKey(owner,track.target.parameterId,track.target.component)]??0),factor=track.space==='canvas'?(track.target.parameterId==='position.x'?project.output.width:project.output.height):1;
  const spec=getParameter(track.target.ownerKind,track.target.parameterId,track.target.component)!;
  const absolute=(value:number)=>clampParameter(track.operation==='absolute'?value*factor:track.operation==='multiply'?baseline*value:baseline+value*factor,spec);
  return {...track,operation:'absolute',space:undefined,...(track.constant!==undefined?{constant:absolute(track.constant)}:{}),keys:track.keys.map(key=>({...key,value:absolute(key.value)}))};
 });
 return next;
}
