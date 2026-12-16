import type { NumberKey } from '../../model/types';
export function shortestAngleDelta(from:number,to:number){return ((to-from+180)%360+360)%360-180;}
export function easeInOut(t:number){const x=Math.max(0,Math.min(1,t));return x*x*(3-2*x);}
function lastAtOrBefore(items:readonly {tick:number}[],tick:number){let lo=0,hi=items.length;while(lo<hi){const mid=(lo+hi)>>>1;if(items[mid].tick<=tick)lo=mid+1;else hi=mid;}return lo-1;}
const cubic=(t:number,a:number,b:number)=>3*(1-t)*(1-t)*t*a+3*(1-t)*t*t*b+t*t*t;
const derivative=(t:number,a:number,b:number)=>3*(1-t)*(1-t)*a+6*(1-t)*t*(b-a)+3*t*t*(1-b);

function sample(keys:readonly NumberKey[],tick:number,angle:boolean,velocity:boolean):number|undefined{
 if(!keys.length)return undefined;
 const i=lastAtOrBefore(keys,tick);
 if(i<0)return velocity?0:keys[0].value;
 if(i===keys.length-1)return velocity?0:keys[i].value;
 const a=keys[i],b=keys[i+1],h=b.tick-a.tick,t=(tick-a.tick)/h;
 const difference=(x:number,y:number)=>angle?shortestAngleDelta(x,y):y-x,delta=difference(a.value,b.value);
 if(a.easeOut==='hold')return velocity?0:a.value;
 if(a.easeOut==='linear')return velocity?delta/h:a.value+delta*t;
 if(a.easeOut==='easeInOut')return velocity?delta/h*6*t*(1-t):a.value+delta*easeInOut(t);
 if(a.easeOut==='bezier'){
  const left=a.outHandle??{x:1/3,y:1/3},right=b.inHandle??{x:2/3,y:2/3};
  let lo=0,hi=1;for(let step=0;step<40;step++){const mid=(lo+hi)/2;if(cubic(mid,left.x,right.x)<t)lo=mid;else hi=mid;}
  const u=(lo+hi)/2;
  if(!velocity)return a.value+delta*cubic(u,left.y,right.y);
  const dx=derivative(u,left.x,right.x),dy=derivative(u,left.y,right.y);
  return Math.abs(dx)<1e-10?0:delta/h*dy/dx;
 }
 // Monotone Hermite keeps automatic handles within the segment endpoints.
 const slope=delta/h,tangent=(previous:number,next:number,hp:number,hn:number)=>previous*next<=0?0:3*(hp+hn)/((2*hn+hp)/previous+(hn+2*hp)/next);
 const m0=i===0?slope:tangent(difference(keys[i-1].value,a.value)/(a.tick-keys[i-1].tick),slope,a.tick-keys[i-1].tick,h);
 const m1=i+2>=keys.length?slope:tangent(slope,difference(b.value,keys[i+2].value)/(keys[i+2].tick-b.tick),h,keys[i+2].tick-b.tick);
 const t2=t*t,t3=t2*t,end=a.value+delta;
 if(velocity)return ((6*t2-6*t)*a.value+(3*t2-4*t+1)*h*m0+(-6*t2+6*t)*end+(3*t2-2*t)*h*m1)/h;
 const value=(2*t3-3*t2+1)*a.value+(t3-2*t2+t)*h*m0+(-2*t3+3*t2)*end+(t3-t2)*h*m1;
 return Math.max(Math.min(a.value,end),Math.min(Math.max(a.value,end),value));
}
export function sampleNumberTrack(keys:readonly NumberKey[],tick:number,angle=false):number|undefined{return sample(keys,tick,angle,false);}
/** Derivative in authored value units per tick; UI converts to units per second. */
export function sampleNumberVelocity(keys:readonly NumberKey[],tick:number,angle=false):number{return sample(keys,tick,angle,true)??0;}
export function sampleEventTrack(events:readonly {tick:number;value:string|boolean;inherit?:boolean}[],tick:number):string|boolean|undefined{const event=events[lastAtOrBefore(events,tick)];return event?.inherit?undefined:event?.value;}
