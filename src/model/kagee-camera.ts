// KAGEE stage-source.c / common.c, MIT © 2026 hakoniwa.
// Source revision: c4aaed5e71ee9701c2ca70ba7fe6502a56589e3d.
import type {Camera,CameraMotion} from './types';

export function createKageeCamera(base?:Camera):Camera {
 const halfHeight=base?.orthographicSize??648,x=base?.position.x??0,y=base?.position.y??0,z=halfHeight/Math.tan(20*Math.PI/180);
 return {projection:'perspective',orthographicSize:halfHeight,position:{x,y,z},parallaxOrigin:{x,y,z},parallaxPivotZ:0,
  rotation:{x:0,y:0,z:0},target:{x,y,z:0},fov:40,near:1,far:10000,...(base?.focusFollow?{focusFollow:{...base.focusFollow}}:{})};
}

function hash(n:number):number {
 let x=Math.imul(n,0x27d4eb2d);x^=x>>>15;x=Math.imul(x,0x85ebca6b);x^=x>>>13;x=Math.imul(x,0xc2b2ae35);x^=x>>>16;
 return (x&0xffffff)/0xffffff*2-1;
}
function noise(x:number):number {
 const i=Math.floor(x),f=x-i,u=f*f*(3-2*f),a=hash(i);
 return a+(hash(i+1)-a)*u;
}
function fbm(x:number):number {
 let sum=0,amp=.5,norm=0;
 for(let i=0;i<3;i++){sum+=noise(x)*amp;norm+=amp;x=x*2.03+17.17;amp*=.5;}
 return sum/norm;
}

export function kageeSmooth(t:number):number{const x=Math.max(0,Math.min(1,t));return x<.5?4*x*x*x:1-(-2*x+2)**3/2;}

/** Upstream preset_camera; Y and dolly are reflected into our upward-positive space. */
export function kageeShotValues(id:string,distance:number,halfHeight:number,width:number,baseFov=40):Record<string,number>{
 let x=0,y=0,dolly=0,pitch=0,yaw=0,roll=0,fov=baseFov;
 switch(id){
  case 'close':dolly=.45*distance;y=.12*halfHeight;break;
  case 'wide':dolly=-.35*distance;break;
  case 'left':yaw=-22;dolly=.1*distance;break;
  case 'right':yaw=22;dolly=.1*distance;break;
  case 'low':pitch=-12;dolly=.15*distance;break;
  case 'high':pitch=16;break;
  case 'dutch':roll=8;dolly=.2*distance;break;
  case 'truck':x=-.12*width;yaw=-8;break;
  case 'tele':fov=18;dolly=distance-halfHeight/Math.tan(18*Math.PI/360);break;
  case 'wide-angle':fov=75;dolly=distance-halfHeight/Math.tan(75*Math.PI/360)+distance*.1;break;
  case 'drama':dolly=.55*distance;yaw=10;roll=-6;break;
 }
 return {'position.x':x,'position.y':y,'position.z':-dolly,'rotation.x':pitch,'rotation.y':yaw,'rotation.z':roll,fov:fov-baseFov};
}

/** Deltas use the unwrapped elapsed time; Y is reflected into the scene's upward axis. */
export function sampleKageeMotion(camera:Camera,motion:CameraMotion,timeSeconds:number):Record<string,number> {
 const t=timeSeconds,a=motion.amount,scale=2*(camera.orthographicSize??648)/1080;
 const distance=(camera.parallaxOrigin?.z??camera.position.z)-(camera.parallaxPivotZ??0),ph=2*Math.PI*t/Math.max(motion.periodSeconds,.1);
 switch(motion.kind){
  case 'handheld':{
   const k=t*motion.speed;
   return {'position.x':fbm(k)*14*a*scale,'position.y':-fbm(k+37.1)*10*a*scale,
    'rotation.y':fbm(k+71.3)*1.2*a,'rotation.x':fbm(k+113.7)*.8*a,'rotation.z':fbm(k+151.9)*.9*a};
  }
  case 'sway':return {'rotation.y':Math.sin(ph)*12*a};
  case 'orbit':return {'rotation.y':Math.sin(ph)*20*a,'rotation.x':Math.sin(ph*2)*5*a};
  case 'breathe':return {'position.z':-(.5-.5*Math.cos(ph))*distance*.25*a};
  case 'drift':return {'position.x':Math.sin(ph)*200*a*scale,'position.y':-Math.sin(ph*.5+1.3)*60*a*scale};
  case 'beat':{
   const beatLength=60/Math.max(1,Math.min(999,motion.bpm));let since=t%beatLength;if(since<0)since+=beatLength;
   return {fov:-camera.fov*a*.12*Math.exp(-since*9)};
  }
  case 'impact':{
   const e=Math.max(0,1-t/motion.periodSeconds)**2,k=t*28;
   return {'position.x':noise(k)*40*a*e*scale,'position.y':-noise(k+50)*40*a*e*scale,'rotation.z':noise(k+100)*2*a*e};
  }
 }
}
