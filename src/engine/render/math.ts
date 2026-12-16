import type {Camera} from '../../model/types';
/** 36 mm sensor width, vertical field of view, scene units in millimetres. */
export function focalLengthMm(verticalFov:number,aspect:number){return 36/(2*aspect*Math.tan(verticalFov*Math.PI/360));}
export function lensDistortionStrength(focalMm:number){const x=Math.max(0,Math.min(1,(50-focalMm)/50));return x*x*(3-2*x);}
export function depthOfFieldLens(verticalFov:number,aspect:number,focusDistance:number,fStop:number,width:number){
  const focal=focalLengthMm(verticalFov,aspect);
  const focus=Math.max(focal+.001,focusDistance);
  return {focalLengthMm:focal,focusDistance:focus,cocScale:focal*focal/(Math.max(.7,Math.min(32,fStop))*(focus-focal))*width/72};
}
export function apparentScale(depth:number,locked:boolean,projection?:Camera['projection']){return locked&&projection!=='orthographic'?Math.max(.001,(1000-depth)/1000):1;}
