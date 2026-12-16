import type {DirectorConfig,DirectorItem,DirectorScene,DirectorSourceGroup} from './model';

export const itemSourceGroup=(scene:DirectorScene,itemId:string)=>scene.groups?.find(group=>group.itemIds.includes(itemId));
export const directorItemVisible=(scene:DirectorScene,item:DirectorItem)=>item.visible&&itemSourceGroup(scene,item.id)?.visible!==false;
export const directorItemLocked=(scene:DirectorScene,item:DirectorItem)=>item.locked||itemSourceGroup(scene,item.id)?.locked===true;

export function setSourceGroup(scene:DirectorScene,itemIds:readonly string[],groupId?:string){
 const ids=new Set(itemIds),group=scene.groups?.find(group=>group.id===groupId);
 if(groupId&&!group)throw Error('群组已不存在');
 if(itemIds.some(id=>!scene.items.some(item=>item.id===id)))throw Error('来源已不存在');
 for(const entry of scene.groups??[])entry.itemIds=entry.itemIds.filter(id=>!ids.has(id));
 if(!group)return;
 group.itemIds.push(...scene.items.filter(item=>ids.has(item.id)).map(item=>item.id));
 const members=new Set(group.itemIds),index=scene.items.length-1-[...scene.items].reverse().findIndex(item=>members.has(item.id));
 const above=scene.items.slice(index+1),below=scene.items.slice(0,index+1).filter(item=>!members.has(item.id));
 scene.items=[...below,...scene.items.filter(item=>members.has(item.id)),...above];group.collapsed=false;
}

export function createSourceGroup(scene:DirectorScene,itemIds:readonly string[]=[]):DirectorSourceGroup{
 let number=1;while(scene.groups?.some(group=>group.name===`群组 ${number}`))number++;
 const group:DirectorSourceGroup={id:crypto.randomUUID(),name:`群组 ${number}`,itemIds:[],visible:true,locked:false,collapsed:false};
 (scene.groups??=[]).push(group);setSourceGroup(scene,itemIds,group.id);return group;
}

export function resolveDirectorGroups(config:DirectorConfig):DirectorConfig{
 return {...config,scenes:config.scenes.map(scene=>scene.groups?.length?{...scene,items:scene.items.map(item=>({...item,visible:directorItemVisible(scene,item),locked:directorItemLocked(scene,item)}))}:scene)};
}

export function sourceGroupBlocks(scene:DirectorScene):{id:string;items:DirectorItem[]}[]{
 const seen=new Set<string>(),blocks:{id:string;items:DirectorItem[]}[]=[];
 for(const item of scene.items){const group=itemSourceGroup(scene,item.id);if(!group){blocks.push({id:item.id,items:[item]});continue;}if(!seen.has(group.id)){seen.add(group.id);blocks.push({id:group.id,items:scene.items.filter(item=>group.itemIds.includes(item.id))});}}
 for(const group of scene.groups??[])if(!group.itemIds.length){const index=blocks.findIndex(block=>block.id===group.beforeId);blocks.splice(index<0?blocks.length:index,0,{id:group.id,items:[]});}
 return blocks;
}

export function setSourceGroupBlockOrder(scene:DirectorScene,blocks:ReturnType<typeof sourceGroupBlocks>){
 scene.items=blocks.flatMap(block=>block.items);
 if(scene.groups){const groups=new Map(scene.groups.map(group=>[group.id,group]));scene.groups=blocks.flatMap((block,index)=>{const group=groups.get(block.id);if(!group)return[];if(!block.items.length){const next=blocks.slice(index+1).find(block=>block.items.length);if(next)group.beforeId=next.id;else delete group.beforeId;}return[group];});}
}

export function sourceGroupRows(scene:DirectorScene):(DirectorItem|DirectorSourceGroup)[]{
 return sourceGroupBlocks(scene).reverse().flatMap(block=>{const group=scene.groups?.find(group=>group.id===block.id);return group?[group,...group.collapsed?[]:[...block.items].reverse()]:block.items;});
}

/** Retire legacy source groups without changing the presented scene. */
export function dissolveDirectorGroups(config:DirectorConfig):DirectorConfig{
 const next=resolveDirectorGroups(config);for(const scene of next.scenes)if(scene.groups){const copy={...scene};delete copy.groups;next.scenes[next.scenes.indexOf(scene)]=copy;}return next;
}
