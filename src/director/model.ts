import {directorItemVisible} from './source-groups';
import {validLyricActions,type LyricActionSettings} from './lyric-actions';
export type DirectorSourceKind='composition'|'spout'|'image'|'media'|'camera'|'window'|'display'|'text'|'color'|'microphone'|'desktop';
export type DirectorSourceFilter={id:string;typeId:string;name:string;enabled:boolean;settings:Record<string,string|number|boolean>};
export type DirectorSource={id:string;name:string;kind:DirectorSourceKind;settings:Record<string,string|number|boolean>;volumeDb:number;muted:boolean;enabled:boolean;global:boolean;filters?:DirectorSourceFilter[]};
export const directorBlendModes=[['normal','正常'],['darken','变暗'],['multiply','正片叠底'],['lighten','变亮'],['screen','滤色'],['additive','线性减淡（添加）'],['subtract','减去']] as const;
export type DirectorItemTransition={kind:'none'|'fade'|'slide';durationMs:number;direction:'left'|'right'|'up'|'down'};
export type DirectorItem={id:string;sourceId:string;visible:boolean;locked:boolean;x:number;y:number;scaleX:number;scaleY:number;rotation:number;crop:{left:number;right:number;top:number;bottom:number};opacity:number;blendMode?:typeof directorBlendModes[number][0];showTransition?:DirectorItemTransition;hideTransition?:DirectorItemTransition};
export type DirectorSourceGroup={id:string;name:string;itemIds:string[];visible:boolean;locked:boolean;collapsed:boolean;beforeId?:string};
export type DirectorScene={id:string;name:string;items:DirectorItem[];groups?:DirectorSourceGroup[];transition?:DirectorTransition};
export type DirectorHotkeyCommand='scene'|'show'|'hide'|'toggle-visible'|'mute'|'unmute'|'toggle-mute'|'push-to-talk'|'push-to-mute'|'play-pause'|'restart'|'spout-start'|'spout-stop'|'camera-start'|'camera-stop'|'action';
export type DirectorHotkey={id:string;command:DirectorHotkeyCommand;targetId:string;keys:string[]};
export const directorTransitions=[['cut','硬切'],['fade','淡化'],['dreamy-zoom','柔光推近'],['directional-warp','极速穿梭'],['swirl','微旋柔切'],['glitch-memories','RGB 冲击'],['water-drop','流动融合']] as const;
export type DirectorTransition={kind:typeof directorTransitions[number][0];durationMs:number};
export function directorSceneTransition(config:DirectorConfig,sceneId=config.activeSceneId):DirectorTransition{
 return config.scenes.find(scene=>scene.id===sceneId)?.transition??config.transition;
}
export type DirectorConfig={lyricActions?:LyricActionSettings;version:1;sources:DirectorSource[];scenes:DirectorScene[];activeSceneId:string;transition:DirectorTransition;master:{volumeDb:number;muted:boolean};hotkeys:DirectorHotkey[];hotkeyFocus:'always'|'in-focus'|'out-of-focus'};
export type DirectorHotkeyConflict={keys:string;bindingIds:string[]};
export type DirectorActionBinding={actionId:string;shortcut:string|null};

const sourceNames:Record<DirectorSourceKind,string>={composition:'实时合成画面',spout:'Spout 输入',image:'图片',media:'媒体文件',camera:'摄像头',window:'窗口捕获',display:'显示器捕获',text:'文本',color:'纯色',microphone:'麦克风',desktop:'桌面音频'};
const commands:DirectorHotkeyCommand[]=['scene','show','hide','toggle-visible','mute','unmute','toggle-mute','push-to-talk','push-to-mute','play-pause','restart','spout-start','spout-stop','camera-start','camera-stop','action'];

export function createDirectorItem(sourceId:string):DirectorItem {
 return {id:crypto.randomUUID(),sourceId,visible:true,locked:false,x:0,y:0,scaleX:1,scaleY:1,rotation:0,crop:{left:0,right:0,top:0,bottom:0},opacity:1};
}
export function createDirectorConfig():DirectorConfig {
 const config:DirectorConfig={version:1,sources:[],scenes:[],activeSceneId:'',transition:{kind:'cut',durationMs:300},master:{volumeDb:0,muted:false},hotkeys:[],hotkeyFocus:'always'};
 addDirectorSource(config,'composition');
 config.activeSceneId=addDirectorScene(config,'主场景').id;
 return config;
}
export function addDirectorSource(config:DirectorConfig,kind:DirectorSourceKind,name=sourceNames[kind],settings:DirectorSource['settings']={}):DirectorSource {
 if(kind==='composition'&&!settings.filePath&&!settings.embeddedFilterId){const existing=config.sources.find(source=>source.kind==='composition'&&!source.settings.filePath&&!source.settings.embeddedFilterId);if(existing)return existing;}
 const defaults:Partial<Record<DirectorSourceKind,DirectorSource['settings']>>={image:{file:''},media:{local_file:'',is_local_file:true,looping:true},spout:{sender:''},window:{cursor:false},text:{text:''},color:{color:0xff000000,width:1920,height:1080}};
 const source:DirectorSource={id:crypto.randomUUID(),name,kind,settings:{...defaults[kind],...settings},volumeDb:0,muted:false,enabled:kind!=='microphone'&&kind!=='desktop',global:false};
 config.sources.push(source);return source;
}
export function addDirectorScene(config:DirectorConfig,name:string):DirectorScene {
 const composition=config.sources.find(source=>source.kind==='composition');
 const scene:DirectorScene={id:crypto.randomUUID(),name,items:composition?[createDirectorItem(composition.id)]:[]};
 config.scenes.push(scene);return scene;
}
export function duplicateDirectorScene(config:DirectorConfig,sceneId:string):DirectorScene|null {
 const original=config.scenes.find(scene=>scene.id===sceneId);if(!original)return null;
 const scene:DirectorScene={id:crypto.randomUUID(),name:`${original.name} 副本`,transition:{...directorSceneTransition(config,sceneId)},items:original.items.map(item=>({...structuredClone(item),id:crypto.randomUUID()}))};
 if(original.groups){const ids=new Map(original.items.map((item,index)=>[item.id,scene.items[index].id]));for(const group of original.groups)ids.set(group.id,crypto.randomUUID());scene.groups=original.groups.map(group=>({...structuredClone(group),id:ids.get(group.id)!,itemIds:group.itemIds.map(id=>ids.get(id)!),...(group.beforeId?{beforeId:ids.get(group.beforeId)??group.beforeId}:{})}));}
 config.scenes.splice(config.scenes.indexOf(original)+1,0,scene);return scene;
}
export function removeDirectorScene(config:DirectorConfig,sceneId:string):boolean {
 const index=config.scenes.findIndex(scene=>scene.id===sceneId);if(index<0||config.scenes.length===1)return false;
 const [scene]=config.scenes.splice(index,1),removed=new Set([scene.id,...scene.items.map(item=>item.id)]);
 config.hotkeys=config.hotkeys.filter(binding=>!removed.has(binding.targetId));
 if(config.activeSceneId===sceneId)config.activeSceneId=config.scenes[Math.min(index,config.scenes.length-1)].id;
 return true;
}
export function addDirectorItem(config:DirectorConfig,sceneId:string,sourceId:string):DirectorItem|null {
 const scene=config.scenes.find(scene=>scene.id===sceneId);if(!scene||!config.sources.some(source=>source.id===sourceId))return null;
 const item=createDirectorItem(sourceId);scene.items.push(item);return item;
}
export function duplicateDirectorItem(config:DirectorConfig,sceneId:string,itemId:string,independentSource=false):DirectorItem|null {
 const scene=config.scenes.find(scene=>scene.id===sceneId),item=scene?.items.find(item=>item.id===itemId);if(!scene||!item)return null;
 const copy={...structuredClone(item),id:crypto.randomUUID()};
 if(independentSource){const source=config.sources.find(source=>source.id===item.sourceId);if(!source)return null;if(source.kind!=='composition'){const duplicate={...structuredClone(source),id:crypto.randomUUID(),name:`${source.name} 副本`};config.sources.push(duplicate);copy.sourceId=duplicate.id;}}
 scene.items.splice(scene.items.indexOf(item)+1,0,copy);const group=scene.groups?.find(group=>group.itemIds.includes(itemId));group?.itemIds.push(copy.id);return copy;
}
export function removeDirectorItem(config:DirectorConfig,sceneId:string,itemId:string):boolean {
 const scene=config.scenes.find(scene=>scene.id===sceneId),index=scene?.items.findIndex(item=>item.id===itemId)??-1;if(!scene||index<0)return false;
 scene.items.splice(index,1);for(const group of scene.groups??[])group.itemIds=group.itemIds.filter(id=>id!==itemId);config.hotkeys=config.hotkeys.filter(binding=>binding.targetId!==itemId);return true;
}
export function moveDirectorItem(config:DirectorConfig,sceneId:string,itemId:string,toIndex:number):boolean {
 const scene=config.scenes.find(scene=>scene.id===sceneId),index=scene?.items.findIndex(item=>item.id===itemId)??-1;
 if(!scene||index<0||!Number.isInteger(toIndex)||toIndex<0||toIndex>=scene.items.length)return false;
 const [item]=scene.items.splice(index,1);scene.items.splice(toIndex,0,item);return true;
}
export function removeDirectorSource(config:DirectorConfig,sourceId:string):boolean {
 const index=config.sources.findIndex(source=>source.id===sourceId);if(index<0)return false;
 const removed=new Set([sourceId]);config.sources.splice(index,1);
 for(const scene of config.scenes){scene.items=scene.items.filter(item=>{if(item.sourceId!==sourceId)return true;removed.add(item.id);return false;});for(const group of scene.groups??[])group.itemIds=group.itemIds.filter(id=>!removed.has(id));}
 config.hotkeys=config.hotkeys.filter(binding=>!removed.has(binding.targetId));return true;
}
/** 返回激活来源的唯一 ID。静音不改变实例生命周期，也不改变图层显隐。 */
export function activeDirectorSourceIds(config:DirectorConfig):string[] {
 const scene=config.scenes.find(scene=>scene.id===config.activeSceneId),visible=new Set(scene?.items.filter(item=>directorItemVisible(scene,item)).map(item=>item.sourceId));
 return config.sources.filter(source=>source.enabled&&(source.global||visible.has(source.id))).map(source=>source.id);
}

const keyAliases:Record<string,string>={control:'Ctrl',ctrl:'Ctrl',controlleft:'Ctrl',controlright:'Ctrl',shift:'Shift',shiftleft:'Shift',shiftright:'Shift',alt:'Alt',altleft:'Alt',altright:'Alt',option:'Alt',meta:'Meta',metaleft:'Meta',metaright:'Meta',super:'Meta',win:'Meta',windows:'Meta',cmd:'Meta',command:'Meta',escape:'Esc',esc:'Esc',space:'Space',' ':'Space',spacebar:'Space',return:'Enter',enter:'Enter',arrowup:'Up',arrowdown:'Down',arrowleft:'Left',arrowright:'Right',up:'Up',down:'Down',left:'Left',right:'Right',del:'Delete',ins:'Insert',backspace:'Backspace',delete:'Delete',insert:'Insert',home:'Home',end:'End',pageup:'PageUp',pagedown:'PageDown',tab:'Tab',capslock:'CapsLock',numlock:'NumLock',scrolllock:'ScrollLock',printscreen:'PrintScreen',pause:'Pause',minus:'Minus',equal:'Equal',bracketleft:'BracketLeft',bracketright:'BracketRight',backslash:'Backslash',semicolon:'Semicolon',quote:'Quote',backquote:'Backquote',comma:'Comma',period:'Period',slash:'Slash',plus:'Plus'};
const modifiers=['Ctrl','Alt','Shift','Meta'];
export function normalizeHotkey(value:string):string {
 const parts=[...new Set(value.split('+').map(key=>key.trim()).filter(Boolean).map(key=>keyAliases[key.toLowerCase()]??(/^Key[A-Z]$/i.test(key)?key.slice(3).toUpperCase():/^Digit[0-9]$/i.test(key)?key.slice(5):key.toUpperCase())))];
 return [...modifiers.filter(key=>parts.includes(key)),...parts.filter(key=>!modifiers.includes(key)).sort()].join('+');
}
export function validHotkey(value:string):boolean {
 const parts=normalizeHotkey(value).split('+'),keys=parts.filter(key=>!modifiers.includes(key));
 return keys.length===1&&(/^[A-Z0-9]$|^F([1-9]|1[0-9]|2[0-4])$|^NUMPAD([0-9]|ADD|SUBTRACT|MULTIPLY|DIVIDE|DECIMAL|ENTER)$/.test(keys[0])||Object.values(keyAliases).includes(keys[0]))&&value.split('+').every(key=>key.trim().length>0);
}
function compatibleHotkeys(a:DirectorHotkey,b:DirectorHotkey):boolean {
 if(a.targetId!==b.targetId)return false;
 if(a.command===b.command)return true;
 return [['show','hide'],['mute','unmute'],['spout-start','spout-stop'],['camera-start','camera-stop']].some(pair=>pair.includes(a.command)&&pair.includes(b.command));
}
export function hotkeyConflicts(config:DirectorConfig,actionBindings:readonly DirectorActionBinding[]=[]):DirectorHotkeyConflict[] {
 const groups=new Map<string,DirectorHotkey[]>();
 const bindings=[...config.hotkeys,...actionBindings.filter(binding=>binding.shortcut).map(binding=>({id:`action:${binding.actionId}`,command:'action' as const,targetId:binding.actionId,keys:[binding.shortcut!]}))];
 for(const binding of bindings)for(const keys of new Set(binding.keys.map(normalizeHotkey).filter(Boolean))){const group=groups.get(keys)??[];group.push(binding);groups.set(keys,group);}
 return [...groups].filter(([,group])=>group.some((a,index)=>group.slice(index+1).some(b=>!compatibleHotkeys(a,b)))).map(([keys,group])=>({keys,bindingIds:[...new Set(group.map(binding=>binding.id))]}));
}

function check(condition:unknown,message:string):asserts condition {if(!condition)throw new Error(message);}
function record(value:unknown):asserts value is Record<string,unknown> {check(value!==null&&typeof value==='object'&&!Array.isArray(value),'导播字段需要对象');}
function list(value:unknown):asserts value is unknown[] {check(Array.isArray(value),'导播字段需要数组');}
function text(value:unknown):asserts value is string {check(typeof value==='string'&&value.trim().length>0,'导播字段需要非空字符串');}
function finite(value:unknown,min=-Infinity,max=Infinity):asserts value is number {check(typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max,'导播数值超出有效范围');}
function bool(value:unknown):asserts value is boolean {check(typeof value==='boolean','导播字段需要布尔值');}
function sceneTransition(value:unknown){
 record(value);const kind=value.kind;check(directorTransitions.some(([candidate])=>candidate===kind),'导播转场类型无效');finite(value.durationMs,0);
}
function itemPresentation(item:Record<string,unknown>){
 if(item.blendMode!==undefined)check(directorBlendModes.some(([mode])=>mode===item.blendMode),'导播图层混合模式无效');
 for(const key of ['showTransition','hideTransition'])if(item[key]!==undefined){const transition=item[key];record(transition);check(typeof transition.kind==='string'&&['none','fade','slide'].includes(transition.kind),'导播图层显隐动画无效');finite(transition.durationMs,0,10000);check(typeof transition.direction==='string'&&['left','right','up','down'].includes(transition.direction),'导播图层滑动方向无效');}
}
export function validateDirectorConfig(input:unknown):string|null {
 try {
  record(input);check(input.version===1,'不支持的导播配置版本');list(input.sources);list(input.scenes);list(input.hotkeys);check(input.scenes.length>0,'至少需要一个导播场景');
  if(input.lyricActions!==undefined)check(validLyricActions(input.lyricActions),'歌词动作设置无效');
  const ids=new Set<string>(),sourceKinds=new Map<string,DirectorSourceKind>(),sceneIds=new Set<string>(),itemIds=new Set<string>();
  const id=(value:unknown)=>{text(value);check(!ids.has(value),`导播对象 ID 重复：${value}`);ids.add(value);};
  for(const source of input.sources){record(source);id(source.id);text(source.name);check(typeof source.kind==='string'&&Object.hasOwn(sourceNames,source.kind),'导播来源类型无效');sourceKinds.set(String(source.id),source.kind as DirectorSourceKind);record(source.settings);for(const value of Object.values(source.settings)){check(typeof value==='string'||typeof value==='boolean'||typeof value==='number','导播来源属性类型无效');if(typeof value==='number')finite(value);}finite(source.volumeDb);bool(source.muted);bool(source.enabled);bool(source.global);
   if(source.filters!==undefined){check(Array.isArray(source.filters),'来源滤镜列表无效');const filterIds=new Set<string>();for(const filter of source.filters as unknown[]){record(filter);text(filter.id);check(!filterIds.has(filter.id as string),'来源滤镜标识重复');filterIds.add(filter.id as string);text(filter.typeId);text(filter.name);bool(filter.enabled);record(filter.settings);for(const value of Object.values(filter.settings)){check(typeof value==='string'||typeof value==='boolean'||typeof value==='number','滤镜属性类型无效');if(typeof value==='number')finite(value);}}}
  }
  check(input.sources.filter(source=>{const entry=source as {kind:unknown;settings:Record<string,unknown>};return entry.kind==='composition'&&!entry.settings.filePath&&!entry.settings.embeddedFilterId;}).length<=1,'未绑定文件的实时合成来源只能存在一个');
  for(const scene of input.scenes){record(scene);id(scene.id);sceneIds.add(String(scene.id));text(scene.name);if(scene.transition!==undefined)sceneTransition(scene.transition);list(scene.items);for(const item of scene.items){record(item);id(item.id);itemIds.add(String(item.id));text(item.sourceId);check(sourceKinds.has(item.sourceId),'导播图层引用不存在的来源');bool(item.visible);bool(item.locked);for(const key of ['x','y','scaleX','scaleY','rotation'])finite(item[key]);finite(item.opacity,0,1);itemPresentation(item);record(item.crop);for(const key of ['left','right','top','bottom'])finite(item.crop[key],0);}}
  for(const scene of input.scenes as DirectorScene[])if(scene.groups!==undefined){list(scene.groups);const members=new Set<string>();for(const group of scene.groups){record(group);id(group.id);text(group.name);if(group.beforeId!==undefined)text(group.beforeId);bool(group.visible);bool(group.locked);bool(group.collapsed);list(group.itemIds);for(const member of group.itemIds){text(member);check(scene.items.some(item=>item.id===member),'群组引用不存在的场景来源');check(!members.has(member),'场景来源不能同时属于多个群组');members.add(member);}}}
  text(input.activeSceneId);check(sceneIds.has(input.activeSceneId),'当前导播场景不存在');sceneTransition(input.transition);record(input.master);finite(input.master.volumeDb);bool(input.master.muted);check(input.hotkeyFocus==='always'||input.hotkeyFocus==='in-focus'||input.hotkeyFocus==='out-of-focus','导播快捷键焦点策略无效');
  for(const binding of input.hotkeys){record(binding);id(binding.id);check(commands.includes(binding.command as DirectorHotkeyCommand),'导播快捷键命令无效');text(binding.targetId);list(binding.keys);for(const keys of binding.keys)check(typeof keys==='string'&&validHotkey(keys),'导播快捷键组合无效');
   const command=binding.command,target=binding.targetId,kind=sourceKinds.get(target);
   if(command==='scene')check(sceneIds.has(target),'快捷键引用不存在的场景');
   else if(['show','hide','toggle-visible'].includes(String(command)))check(itemIds.has(target),'快捷键引用不存在的图层');
   else if(['mute','unmute','toggle-mute'].includes(String(command)))check(target==='master'||sourceKinds.has(target),'快捷键引用不存在的声音来源');
   else if(['push-to-talk','push-to-mute'].includes(String(command)))check(sourceKinds.has(target),'按住快捷键引用不存在的来源');
   else if(['play-pause','restart'].includes(String(command)))check(kind==='media','播放快捷键只能引用媒体来源');
   else if(command==='spout-start'||command==='spout-stop')check(target==='spout','Spout 快捷键目标无效');
   else if(command==='camera-start'||command==='camera-stop')check(target==='camera','虚拟摄像头快捷键目标无效');
  }
  return null;
 }catch(error){return error instanceof Error?error.message:'导播配置无法解析';}
}

// OBS_FADER_LOG 数学曲线，对照 obs-audio-controls.c (OBS 1ad6110186)。
// 0 端点仅供运行时显示 -∞，工程持久化仍保留有限 volumeDb 并使用 muted。
export function directorFaderToDb(value:number):number {return value>=1?0:value<=0?-Infinity:-102*Math.pow(17,-value)+6;}
export function directorDbToFader(value:number):number {return value>=0?1:value<=-96?0:Math.log((6-value)/102)/-Math.log(17);}
