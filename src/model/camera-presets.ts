// Adapted from KAGEE stage-source.c / common.c, MIT © 2026 hakoniwa.
// Source revision: c4aaed5e71ee9701c2ca70ba7fe6502a56589e3d; license: licenses/third-party/KAGEE-MIT.txt.
import {TICKS_PER_SECOND,type ActionDefinition,type CameraMotion,type ParameterValue,type Project,type Track} from './types';
import {kageeShotValues,sampleKageeMotion} from './kagee-camera';
import {createKageeSpatialPreset} from './kagee-spatial-presets';

export const CAMERA_PRESETS=[
 {id:'front',name:'标准动作',kind:'shot',description:'恢复正面标准构图。'},
 {id:'close',name:'近景特写',kind:'shot',description:'向人物推进，略微抬高取景。'},
 {id:'wide',name:'远景拉开',kind:'shot',description:'后移镜头，展现更大舞台。'},
 {id:'left',name:'左侧机位',kind:'shot',description:'从左侧环绕拍摄，保留前后景视差。'},
 {id:'right',name:'右侧机位',kind:'shot',description:'从右侧环绕拍摄，保留前后景视差。'},
 {id:'low',name:'低位仰拍',kind:'shot',description:'从下方仰拍并适度推进。'},
 {id:'high',name:'高位俯拍',kind:'shot',description:'从上方俯拍舞台。'},
 {id:'dutch',name:'荷兰倾斜',kind:'shot',description:'倾斜画面并推进，增强张力。'},
 {id:'truck',name:'侧向移轨',kind:'shot',description:'横移机位，配合轻微环绕。'},
 {id:'tele',name:'长焦压缩',kind:'shot',description:'18度长焦后移，保持参考平面大小。'},
 {id:'wide-angle',name:'广角透视',kind:'shot',description:'75度广角并靠近，强化空间纵深。'},
 {id:'drama',name:'戏剧特写',kind:'shot',description:'大幅推进，配合侧角与画面倾斜。'},
 {id:'handheld',name:'手持微晃',kind:'motion',description:'以连续平滑噪声轻动机位与角度。'},
 {id:'sway',name:'缓慢摇摆',kind:'motion',description:'左右缓慢摇摆镜头。'},
 {id:'orbit',name:'环绕巡航',kind:'motion',description:'横向环绕配合上下起伏。'},
 {id:'breathe',name:'呼吸推拉',kind:'motion',description:'缓慢推近再回到原机位。'},
 {id:'drift',name:'空间漂移',kind:'motion',description:'横向和纵向以不同周期漂移。'},
 {id:'beat',name:'节拍缩放',kind:'motion',description:'按BPM收缩视角并指数衰减。'},
 {id:'impact',name:'冲击抖动',kind:'motion',description:'短促冲击后逐渐衰减归零。'},
] as const;
export type CameraPresetId=typeof CAMERA_PRESETS[number]['id'];
type Options={durationSeconds?:number;amount?:number;bpm?:number;startValues?:Readonly<Record<string,ParameterValue>>};
const MOTION_PARAMETERS:Record<CameraMotion['kind'],string[]>={
 handheld:['position.x','position.y','rotation.x','rotation.y','rotation.z'],sway:['rotation.y'],orbit:['rotation.x','rotation.y'],
 breathe:['position.z'],drift:['position.x','position.y'],beat:['fov'],impact:['position.x','position.y','rotation.z'],
};

/** These editable samples are the sole source of runtime motion. */
export function rebuildCameraMotionTracks(project:Project,action:ActionDefinition):void {
 const motion=action.cameraMotion;if(!motion)return;
 const retained=action.tracks.filter(track=>!((track.kind==='number'||track.kind==='event')&&track.target.ownerKind==='camera'&&track.target.owner.kind==='binding'&&track.target.owner.bindingId===motion.cameraBindingId));
 if(motion.spatial){const rebuilt=createKageeSpatialPreset(project,{id:motion.kind,name:action.name,kind:'motion'},{durationSeconds:motion.periodSeconds,amount:motion.amount,bpm:motion.bpm,speed:motion.speed},action.id);for(const track of rebuilt.tracks)if(track.kind==='number'&&track.target.owner.kind==='binding')track.target.owner.bindingId=motion.cameraBindingId;action.tracks=[...retained,...rebuilt.tracks];action.durationTicks=Math.max(rebuilt.durationTicks,...retained.flatMap(track=>track.kind==='number'?track.keys.map(key=>key.tick):track.kind==='event'?track.events.map(event=>event.tick):track.clips.map(clip=>clip.startTick+clip.durationTicks)));if(action.playback.endTick!==undefined)action.playback.endTick=Math.min(action.playback.endTick,action.durationTicks);return;}
 const constant=new Set(retained.filter(track=>track.kind==='number'?track.keys.every(key=>key.value===track.keys[0]?.value):track.kind==='event'&&track.events.every(event=>event.value===track.events[0]?.value)));
 const duration=motion.kind==='beat'?60/motion.bpm:motion.kind==='drift'?motion.periodSeconds*2:['sway','orbit','breathe','impact'].includes(motion.kind)?motion.periodSeconds:action.durationTicks/TICKS_PER_SECOND;
 const floor=retained.reduce((end,track)=>Math.max(end,constant.has(track)?0:track.kind==='number'?track.keys.at(-1)?.tick??0:track.kind==='event'?track.events.at(-1)?.tick??0:Math.max(0,...track.clips.map(clip=>clip.startTick+clip.durationTicks))),0);
 const previousDuration=action.durationTicks;action.durationTicks=Math.max(floor,Math.round(duration*TICKS_PER_SECOND));
 for(const track of constant)for(const key of track.kind==='number'?track.keys:track.kind==='event'?track.events:[])key.tick=Math.round(key.tick*action.durationTicks/previousDuration);
 const durationSeconds=action.durationTicks/TICKS_PER_SECOND;
 const camera=project.composition.camera,parameters=MOTION_PARAMETERS[motion.kind];
 const generated:Track[]=parameters.map((parameterId,i)=>{
  let phases=[0,.25,.5,.75,1];
  if(motion.kind==='beat')phases=[0,.2,.4,.7,1];
  if(motion.kind==='orbit'&&parameterId==='rotation.x'||motion.kind==='drift'&&parameterId==='position.x'||durationSeconds>=motion.periodSeconds*2&&parameterId==='rotation.y')phases=[0,.125,.375,.625,1];
  if(motion.kind==='drift'&&parameterId==='position.y'){const peak=(Math.PI/2-1.3)/(2*Math.PI);phases=[0,peak,peak+.25,peak+.5,1];}
  const position=parameterId.startsWith('position.'),unit=position?(parameterId==='position.x'?project.output.width:project.output.height):1;
  return {kind:'number',id:`${action.id}-track-${i}`,target:{owner:{kind:'binding',bindingId:motion.cameraBindingId},ownerKind:'camera',parameterId},operation:'delta',constant:0,animationEnabled:true,...(position?{space:'canvas' as const}:{}),keys:phases.map((phase,j)=>{
   const tick=Math.round(phase*action.durationTicks),time=motion.kind==='handheld'&&j===4?0:motion.kind==='beat'&&j===4?Math.max(0,durationSeconds-1/TICKS_PER_SECOND):tick/TICKS_PER_SECOND;
   return {id:`${action.id}-key-${i}-${j}`,tick,value:(sampleKageeMotion(camera,motion,time)[parameterId]??0)/unit,easeOut:'autoBezier'};
  })};
 });
 action.tracks=[...retained,...generated];
 action.transition.durationTicks=Math.min(action.transition.durationTicks,action.durationTicks);
}

function cameraPresetAction(project:Project,presetId:CameraPresetId,options:Options,id:string):ActionDefinition {
 const preset=CAMERA_PRESETS.find(p=>p.id===presetId);
 if(!preset)throw Error('未知镜头预设');
 const camera=project.composition.camera;
 if(camera.cameraType)return createKageeSpatialPreset(project,preset,options,id);
 if(camera.projection!=='perspective'||!camera.parallaxOrigin)throw Error('这些预设需要透视舞台相机。');
 const motion=preset.kind==='motion',periodSeconds=options.durationSeconds??(presetId==='impact'?.6:12);
 const amount=options.amount??(presetId==='handheld'?.15:presetId==='beat'?.5:presetId==='impact'?1:.1),bpm=options.bpm??120;
 if(!Number.isFinite(periodSeconds)||periodSeconds<.1||periodSeconds>60||!Number.isFinite(amount)||amount<0||amount>1||!Number.isFinite(bpm)||bpm<30||bpm>300)throw Error('运镜的时长、强度或BPM不在范围内');
 const duration=motion?periodSeconds:Math.max(1.2,options.durationSeconds??1.2),durationTicks=Math.round(duration*TICKS_PER_SECOND),bindingId=`${id}-camera`;
 const home=camera.parallaxOrigin,pivot=camera.parallaxPivotZ??0,distance=home.z-pivot,halfHeight=camera.orthographicSize??648;
 const shot=kageeShotValues(presetId,distance,halfHeight,halfHeight*2*project.output.width/project.output.height),values:Record<string,number>=motion?{}:{...shot,fov:shot.fov+40-camera.fov};
 const motionGroup=presetId==='handheld'?'camera-handheld':presetId==='beat'?'camera-beat':presetId==='impact'?'camera-impact':'camera-idle';
 const action:ActionDefinition={id,revision:1,name:preset.name,durationTicks,bindings:[{id:bindingId,role:'总镜头',expectedKind:'camera',required:true,defaultObjectId:project.composition.id}],ownedResources:[],
  tracks:Object.entries(values).map(([parameterId,value],i)=>({kind:'number',id:`${id}-track-${i}`,target:{owner:{kind:'binding',bindingId},ownerKind:'camera',parameterId},operation:'delta',constant:0,animationEnabled:true,...(parameterId.startsWith('position.')?{space:'canvas' as const}:{}),
   keys:Array.from({length:5},(_,j)=>{
    const tick=Math.round(j*durationTicks/4),t=j/4,ease=t<.5?4*t*t*t:1-(-2*t+2)**3/2;
    const unit=parameterId.startsWith('position.')?(parameterId==='position.x'?project.output.width:project.output.height):1;
    return {id:`${id}-key-${i}-${j}`,tick,value:value*ease/unit,easeOut:'autoBezier'};
   })})),
  ...(motion?{cameraMotion:{kind:presetId as CameraMotion['kind'],amount,speed:.35,periodSeconds,bpm,cameraBindingId:bindingId}}:{}),
  ...(!motion?{cameraShot:presetId==='front'?{}:{targetOrigin:{...camera.target}}}:{}),
  playback:{mode:motion&&presetId!=='impact'?'toggle':'once',loop:motion&&presetId!=='impact'?'repeat':'none',retrigger:'restart',end:motion?'restore':'hold',channel:motion?'additive':'switch',switchGroup:motion?motionGroup:'main-camera',weight:1,exitTicks:48000},
  transition:motion&&motionGroup==='camera-idle'?{kind:'camera',durationTicks:Math.min(durationTicks,48000),audio:'cut',ease:'kageeSmooth'}:{kind:'cut',durationTicks:0,audio:'cut'}};
 if(motion)rebuildCameraMotionTracks(project,action);
 return action;
}

export function createCameraPresetAction(project:Project,presetId:CameraPresetId,options:Options={}):ActionDefinition {
 return cameraPresetAction(project,presetId,options,`camera-preset-${crypto.randomUUID()}`);
}

export function createCameraActionLibrary(_project:Project):ActionDefinition[] {
 return [];
}

export const BUILTIN_CAMERA_PRESETS=CAMERA_PRESETS.map(preset=>({...preset,durationSeconds:preset.kind==='shot'?1.2:preset.id==='impact'?.6:preset.id==='beat'?.5:preset.id==='drift'?24:12}));
export const KAGEE_AUTO_SHOTS=['front','close','left','right','low','wide','dutch','high'] as const;

export function addBuiltinCameraPreset(project:Project,presetId:string):{project:Project;actionId:string}{
 if(presetId==='auto-shots'){let next=project,actionId='';for(const id of KAGEE_AUTO_SHOTS){const added=addBuiltinCameraPreset(next,id);next=added.project;actionId||=added.actionId;}return {project:next,actionId};}
 const preset=BUILTIN_CAMERA_PRESETS.find(item=>item.id===presetId);if(!preset)throw Error('未知镜头预设');
 const action=createCameraPresetAction(project,preset.id);action.name=preset.name;
 const next=structuredClone(project);next.actions.push(action);
 next.library.push({actionId:action.id,category:'camera',shortcut:null,thumbnail:null,displayOrder:Math.max(-1,...next.library.map(entry=>entry.displayOrder))+1});next.revision++;
 return {project:next,actionId:action.id};
}
