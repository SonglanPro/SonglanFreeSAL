// KAGEE stage-source.c / common.c, MIT © 2026 hakoniwa, c4aaed5e71ee9701c2ca70ba7fe6502a56589e3d.
import {Euler,Quaternion,Vector3} from 'three';
import {cameraSpaceCamera} from '../engine/render/coordinates';
import {kageeShotValues,kageeSmooth,sampleKageeMotion} from './kagee-camera';
import {TICKS_PER_SECOND,type ActionDefinition,type Camera,type CameraMotion,type Project} from './types';

type Output=Project['output'];
const rad=Math.PI/180;
/** The original orbit, independent pan, dolly and roll, resolved to physical world points. */
export function applySpatialKageeDelta(camera:Camera,delta:Readonly<Record<string,number>>,output:Pick<Output,'width'|'height'>):Camera{
 const view=cameraSpaceCamera(camera,output.width/output.height),euler=new Euler().setFromQuaternion(view.quaternion,'YXZ'),distance=Math.max(1,view.position.distanceTo(new Vector3(camera.target.x,camera.target.y,camera.target.z)));
 const target=view.position.clone().addScaledVector(view.getWorldDirection(new Vector3()),distance).add(new Vector3(delta['position.x']??0,delta['position.y']??0,0));
 const orbit=new Quaternion().setFromEuler(new Euler(euler.x-(delta['rotation.x']??0)*rad,euler.y+(delta['rotation.y']??0)*rad,0,'YXZ'));
 const position=new Vector3(0,0,Math.max(1,distance+(delta['position.z']??0))).applyQuaternion(orbit).add(target);
 return {...camera,cameraType:'two-node',parallaxOrigin:undefined,parallaxPivotZ:undefined,orbitAnchor:undefined,position:{x:position.x,y:position.y,z:position.z},target:{x:target.x,y:target.y,z:target.z},rotation:{x:0,y:0,z:euler.z/rad-(delta['rotation.z']??0)},fov:camera.fov+(delta.fov??0)};
}

/** Motion lengths/noise scale use the stage home; beat pulse uses the currently presented FOV. */
export function spatialKageeMotionDelta(reference:Camera,motion:CameraMotion,time:number,output:Pick<Output,'width'|'height'>,fov=reference.fov):Record<string,number>{
 const view=cameraSpaceCamera(reference,output.width/output.height),distance=view.position.distanceTo(new Vector3(reference.target.x,reference.target.y,reference.target.z));
 return sampleKageeMotion({...reference,fov,orthographicSize:output.height/2,parallaxOrigin:{x:0,y:0,z:distance},parallaxPivotZ:0},motion,time);
}

export function spatialCameraValues(camera:Camera):Record<string,number>{
 const values:Record<string,number>={fov:camera.fov};for(const group of ['position','target','rotation']as const)for(const axis of ['x','y','z']as const)values[`${group}.${axis}`]=camera[group][axis];return values;
}

/** Upstream cam_lerp interpolates orbit angles and dolly, rather than the world-space chord. */
export function interpolateSpatialKageeCamera(from:Camera,to:Camera,t:number,output:Pick<Output,'width'|'height'>):Camera{
 const a=applySpatialKageeDelta(from,{},output),b=applySpatialKageeDelta(to,{},output),av=cameraSpaceCamera(a,output.width/output.height),bv=cameraSpaceCamera(b,output.width/output.height),ae=new Euler().setFromQuaternion(av.quaternion,'YXZ'),be=new Euler().setFromQuaternion(bv.quaternion,'YXZ');
 const target=new Vector3(a.target.x,a.target.y,a.target.z).lerp(new Vector3(b.target.x,b.target.y,b.target.z),t),ad=av.position.distanceTo(new Vector3(a.target.x,a.target.y,a.target.z)),bd=bv.position.distanceTo(new Vector3(b.target.x,b.target.y,b.target.z));
 const orbit=new Quaternion().setFromEuler(new Euler(ae.x+(be.x-ae.x)*t,ae.y+(be.y-ae.y)*t,0,'YXZ')),position=new Vector3(0,0,ad+(bd-ad)*t).applyQuaternion(orbit).add(target);
 return {...a,position:{x:position.x,y:position.y,z:position.z},target:{x:target.x,y:target.y,z:target.z},rotation:{x:0,y:0,z:(ae.z+(be.z-ae.z)*t)/rad},fov:a.fov+(b.fov-a.fov)*t};
}

export function createKageeSpatialPreset(project:Project,preset:{id:string;name:string;kind:'shot'|'motion'},options:{durationSeconds?:number;amount?:number;bpm?:number;speed?:number}={},id=`camera-preset-${crypto.randomUUID()}`):ActionDefinition{
 const camera=applySpatialKageeDelta(project.composition.camera,{},project.output),bindingId=`${id}-camera`,motion=preset.kind==='motion',periodSeconds=options.durationSeconds??(preset.id==='impact'?.6:12),amount=options.amount??(preset.id==='handheld'?.15:preset.id==='beat'?.5:preset.id==='impact'?1:.1),bpm=options.bpm??120;
 if(!Number.isFinite(periodSeconds)||periodSeconds<(preset.id==='impact'?.05:.1)||periodSeconds>60||!Number.isFinite(amount)||amount<0||amount>1||!Number.isFinite(bpm)||bpm<30||bpm>300||options.speed!==undefined&&(!Number.isFinite(options.speed)||options.speed<.05||options.speed>3))throw Error('运镜的时长、强度、速度或BPM不在范围内');
 const config:CameraMotion={spatial:true,kind:preset.id as CameraMotion['kind'],amount,speed:options.speed??.35,periodSeconds,bpm,cameraBindingId:bindingId};
 const duration=motion?(preset.id==='beat'?60/bpm:preset.id==='drift'?periodSeconds*2:periodSeconds):options.durationSeconds??1.2,durationTicks=Math.round(duration*TICKS_PER_SECOND),count=7;
 const base=spatialCameraValues(camera),distance=new Vector3(camera.position.x,camera.position.y,camera.position.z).distanceTo(new Vector3(camera.target.x,camera.target.y,camera.target.z));
 const shot=kageeShotValues(preset.id,distance,distance*Math.tan(camera.fov*rad/2),project.output.width,camera.fov);
 const samples=Array.from({length:count+1},(_,index)=>{
  const time=index/count*duration,ease=kageeSmooth(index/count),delta=motion?spatialKageeMotionDelta(camera,config,time,project.output):Object.fromEntries(Object.entries(shot).map(([key,value])=>[key,value*ease]));
  return spatialCameraValues(applySpatialKageeDelta(camera,delta,project.output));
 });
 const group=preset.id==='handheld'?'camera-handheld':preset.id==='beat'?'camera-beat':preset.id==='impact'?'camera-impact':'camera-idle';
 return {id,revision:1,name:preset.name,durationTicks,bindings:[{id:bindingId,role:'总镜头',expectedKind:'camera',required:true,defaultObjectId:project.composition.id}],ownedResources:[],
  tracks:Object.keys(base).map(parameterId=>({kind:'number',id:`${id}-${parameterId}`,target:{owner:{kind:'binding',bindingId},ownerKind:'camera',parameterId},operation:motion?'delta':'absolute',animationEnabled:true,constant:motion?0:base[parameterId],keys:samples.map((sample,index)=>({id:`${id}-${parameterId}-${index}`,tick:Math.round(index/count*durationTicks),value:sample[parameterId]-(motion?base[parameterId]:0),easeOut:'autoBezier'}))})),
  ...(motion?{cameraMotion:config}:{cameraShot:{},objectAction:{camera,controls:[{ownerKind:'camera',owner:{kind:'binding',bindingId},end:'hold'}]}}),
  playback:{mode:motion&&preset.id!=='impact'?'toggle':'once',loop:motion&&preset.id!=='impact'?'repeat':'none',retrigger:'restart',end:motion?'restore':'hold',channel:motion?'additive':'switch',switchGroup:motion?group:'main-camera',weight:1,exitTicks:48000},
  transition:{kind:'cut',durationTicks:0,audio:'cut',ease:'kageeSmooth'}};
}
