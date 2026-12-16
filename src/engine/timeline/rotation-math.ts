import {Euler,Matrix4,Quaternion} from 'three';
import type {OwnerKind,Vec3} from '../../model/types';

const radians=Math.PI/180,degrees=180/Math.PI;
export function rotationQuaternion(kind:OwnerKind,angles:Vec3):Quaternion{
 return new Quaternion().setFromEuler(kind==='camera'?new Euler(-angles.x*radians,angles.y*radians,-angles.z*radians,'YXZ'):new Euler(angles.x*radians,angles.y*radians,angles.z*radians));
}

/** 相机保留离基础最近的等价欧拉分支，避免大角度机位或俯仰极点跳变。 */
export function rotationFromQuaternion(q:Quaternion,kind:OwnerKind,reference:Vec3):Vec3{
 if(kind!=='camera'){const euler=new Euler().setFromQuaternion(q);return {x:euler.x*degrees,y:euler.y*degrees,z:euler.z*degrees};}
 const e=new Matrix4().makeRotationFromQuaternion(q).elements,cosX=Math.hypot(e[1],e[5]),x=Math.atan2(-e[9],cosX),near=(value:number,base:number)=>value+360*Math.round((base-value)/360);
 if(cosX<1e-12){
  const sign=Math.sign(x),coupled=reference.y+sign*reference.z,difference=near(Math.atan2(-e[2],e[0])*degrees,coupled)-coupled;
  return {x:near(-x*degrees,reference.x),y:reference.y+difference/2,z:reference.z+sign*difference/2};
 }
 const y=Math.atan2(e[8],e[10]),z=Math.atan2(e[1],e[5]);
 const candidates=[{x:-x*degrees,y:y*degrees,z:-z*degrees},{x:-(Math.PI-x)*degrees,y:(y+Math.PI)*degrees,z:-(z+Math.PI)*degrees}].map(value=>({x:near(value.x,reference.x),y:near(value.y,reference.y),z:near(value.z,reference.z)}));
 const distance=(value:Vec3)=>(value.x-reference.x)**2+(value.y-reference.y)**2+(value.z-reference.z)**2;
 return distance(candidates[0])<=distance(candidates[1])?candidates[0]:candidates[1];
}
