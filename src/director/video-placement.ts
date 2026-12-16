export const videoRatios=[['16:9',1920,1080],['9:16',1080,1920],['4:3',1440,1080]] as const;
export type VideoPlacement={ratio:'source'|typeof videoRatios[number][0];x:number;y:number;scale:number};
export const defaultVideoPlacement=():VideoPlacement=>({ratio:'16:9',x:0,y:0,scale:1});
export function validVideoPlacement(value:unknown):value is VideoPlacement{
 const p=value as VideoPlacement;return !!p&&(p.ratio==='source'||videoRatios.some(([ratio])=>p.ratio===ratio))&&Number.isFinite(p.x)&&Math.abs(p.x)<=2&&Number.isFinite(p.y)&&Math.abs(p.y)<=2&&Number.isFinite(p.scale)&&p.scale>=.05&&p.scale<=10;
}
const clamp=(value:number)=>Math.max(-2,Math.min(2,value));
export function moveVideo(p:VideoPlacement,dx:number,dy:number):VideoPlacement{return{...p,x:clamp(p.x+dx),y:clamp(p.y+dy)};}
export function zoomVideo(p:VideoPlacement,delta:number,x:number,y:number):VideoPlacement{
 const scale=Math.max(.05,Math.min(10,p.scale*Math.exp(-delta/600))),factor=scale/p.scale;
 return{...p,scale,x:clamp(x-(x-p.x)*factor),y:clamp(y-(y-p.y)*factor)};
}
