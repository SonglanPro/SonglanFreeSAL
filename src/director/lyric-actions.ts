export type LyricActionSettings={enabled:boolean;lines:number;steps:{id:string;actionId:string}[]};
export type LyricActionFrame={connected:boolean;paused:boolean;song:string;index:number|null;text:string};

export function validLyricActions(value:unknown):value is LyricActionSettings{
 if(!value||typeof value!=='object')return false;
 const settings=value as Record<string,unknown>;
 if(typeof settings.enabled!=='boolean'||typeof settings.lines!=='number'||!Number.isSafeInteger(settings.lines)||settings.lines<1||!Array.isArray(settings.steps))return false;
 const ids=new Set<string>();
 return settings.steps.every(value=>{if(!value||typeof value!=='object')return false;const step=value as Record<string,unknown>;if(typeof step.id!=='string'||!step.id||ids.has(step.id)||typeof step.actionId!=='string'||!step.actionId)return false;ids.add(step.id);return true;});
}

export class LyricActionRunner{
 private song='';private index:number|null=null;private step=0;private lines=0;private current:string|null=null;
 constructor(private trigger:(id:string)=>void,private stop:(id:string)=>void){}
 reset(){if(this.current)this.stop(this.current);this.song='';this.index=null;this.step=0;this.lines=0;this.current=null;}
 accept(settings:LyricActionSettings,frame:LyricActionFrame){
  if(!settings.enabled||!settings.steps.length||!frame.connected){this.reset();return;}
  if(frame.song!==this.song){this.reset();this.song=frame.song;}
  if(frame.paused||frame.index===null||frame.index<0||!frame.text.trim()||frame.index===this.index)return;
  this.index=frame.index;
  if(!this.current||this.lines>=settings.lines){
   if(this.current){this.stop(this.current);this.step=(this.step+1)%settings.steps.length;}
   this.current=settings.steps[this.step].actionId;this.lines=0;this.trigger(this.current);
  }
  this.lines++;
 }
}
