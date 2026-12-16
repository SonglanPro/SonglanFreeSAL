import {Euler,MathUtils,Matrix3,Matrix4,OrthographicCamera,PerspectiveCamera,Plane,Quaternion,Raycaster,Vector2,Vector3,type Texture} from 'three';
import type {Camera,EvaluatedFrame,Layer,ParameterValue,Vec3} from '../../model/types';
import {parameterKey} from '../../model/parameters';
import {apparentScale} from './math';
/** Production and spatial views share the same camera transform. */
export type SceneCamera=PerspectiveCamera|OrthographicCamera;
/** Orthographic planes use one world unit per decoded source pixel. */
export function planeWorldHeight(projection:Camera['projection'],outputHeight:number):number {return projection==='orthographic'?outputHeight:2*1000*Math.tan(Math.PI/8);}
export function sceneCamera(pose:Camera,aspect:number,previous?:SceneCamera):SceneCamera {
  const orthographic=pose.projection==='orthographic';
  const camera=previous&&(previous instanceof OrthographicCamera)===orthographic?previous:orthographic?new OrthographicCamera():new PerspectiveCamera();
  configureSceneCamera(camera,pose,{},undefined,aspect);return camera;
}
export function configureSceneCamera(camera:SceneCamera,pose:Camera,values:Readonly<Record<string,ParameterValue>>={},ownerId?:string,aspect=camera instanceof PerspectiveCamera?camera.aspect:(camera.right-camera.left)/(camera.top-camera.bottom)):void {
  const value=(key:string,fallback:number)=>{const n=ownerId===undefined?undefined:values[parameterKey(ownerId,key)];return typeof n==='number'?n:fallback;};
  camera.position.set(value('position.x',pose.position.x),value('position.y',pose.position.y),value('position.z',pose.position.z));
  camera.up.set(0,1,0);camera.quaternion.identity();
  const stage=pose.projection==='perspective'?stageView(pose,values,ownerId):undefined;
  if(stage){camera.position.copy(stage.position);camera.quaternion.copy(stage.orientation);}
  else if(pose.cameraType){
    const current=resolvedCamera(pose,values,ownerId),r=Math.PI/180;
    if(pose.cameraType==='two-node')camera.lookAt(current.target.x,current.target.y,current.target.z);
    camera.quaternion.multiply(new Quaternion().setFromEuler(new Euler(current.rotation.x*r,current.rotation.y*r,current.rotation.z*r)));
  }
  if(camera instanceof OrthographicCamera){const size=value('orthographicSize',pose.orthographicSize??648);camera.left=-size*aspect;camera.right=size*aspect;camera.top=size;camera.bottom=-size;camera.zoom=1;}
  else {camera.fov=value('fov',pose.fov);camera.aspect=aspect;}
  camera.near=value('near',pose.near);camera.far=value('far',pose.far);
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
}
function resolvedCamera(pose:Camera,values:Readonly<Record<string,ParameterValue>>,ownerId?:string):Camera {
  const number=(key:string,fallback:number)=>{const value=ownerId===undefined?undefined:values[parameterKey(ownerId,key)];return typeof value==='number'?value:fallback;};
  const vector=(key:'position'|'rotation'|'target')=>Object.fromEntries((['x','y','z']as const).map(axis=>[axis,number(`${key}.${axis}`,pose[key][axis])])) as Vec3;
  return {...pose,position:vector('position'),rotation:vector('rotation'),target:vector('target'),fov:number('fov',pose.fov),orthographicSize:number('orthographicSize',pose.orthographicSize??648),near:number('near',pose.near),far:number('far',pose.far)};
}
function stageView(pose:Camera,values:Readonly<Record<string,ParameterValue>>={},ownerId?:string){
  if(pose.projection!=='perspective'||!pose.parallaxOrigin)return undefined;
  const current=resolvedCamera(pose,values,ownerId),origin=new Vector3(pose.parallaxOrigin.x,pose.parallaxOrigin.y,pose.parallaxOrigin.z),pivot=pose.parallaxPivotZ??0,distance=origin.z-pivot;
  // KAGEE: inverse[Rz(roll) Tz(-dist) Rx(pitch) Ry(-yaw) T(-x,-y)].
  // Authored Y is already converted from OBS's downward-positive coordinate.
  const orbit=new Quaternion().setFromEuler(new Euler(MathUtils.degToRad(-current.rotation.x),MathUtils.degToRad(current.rotation.y),0,'YXZ'));
  // The authored target follows pan relative to home, preserving KAGEE's independent pan.
  const target=cameraSpaceTarget(current),basePosition=new Vector3(current.position.x,current.position.y,current.position.z);
  const aim=new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(basePosition,target,new Vector3(0,1,0)));
  const position=basePosition.clone().sub(target).applyQuaternion(orbit).add(target);
  const anchor=current.orbitAnchor;
  if(anchor&&(current.rotation.x!==anchor.rotation.x||current.rotation.y!==anchor.rotation.y)){
    const reference=new Quaternion().setFromEuler(new Euler(MathUtils.degToRad(-anchor.rotation.x),MathUtils.degToRad(anchor.rotation.y),0,'YXZ'));
    const delta=orbit.clone().multiply(reference.clone().invert()),point=new Vector3(anchor.point.x+current.position.x-anchor.pan.x,anchor.point.y+current.position.y-anchor.pan.y,anchor.point.z);
    position.copy(basePosition).sub(target).applyQuaternion(reference).add(target).sub(point).applyQuaternion(delta).add(point);
  }
  const roll=new Quaternion().setFromAxisAngle(new Vector3(0,0,1),MathUtils.degToRad(-current.rotation.z)),orientation=orbit.clone().multiply(aim).multiply(roll);
  return {current,origin,pivot,distance,orbit,roll,orientation,position};
}
/** Preserve a subtle perspective cue: compensate 95% of the view angle, capped at 1° residual. */
function facingQuaternion(stage:NonNullable<ReturnType<typeof stageView>>):Quaternion {
  const facing=stage.orientation.clone().multiply(stage.roll.clone().invert()),identity=new Quaternion(),angle=facing.angleTo(identity);
  return facing.slerp(identity,angle>0?Math.min(.05,MathUtils.degToRad(1)/angle):0);
}
/** The editable target is anchored to home and follows authored camera pan. */
export function cameraSpaceTarget(pose:Camera):Vector3 {
  const target=new Vector3(pose.target.x,pose.target.y,pose.target.z);
  if(pose.projection==='perspective'&&pose.parallaxOrigin)target.add(new Vector3(pose.position.x-pose.parallaxOrigin.x,pose.position.y-pose.parallaxOrigin.y,0));
  return target;
}
/** Resolve the effective camera position used for depth-dependent motion. */
export function effectiveScenePose(pose:Camera,values:Readonly<Record<string,ParameterValue>>={},ownerId?:string):Camera {
  const stage=stageView(pose,values,ownerId);if(!stage)return resolvedCamera(pose,values,ownerId);
  return {...stage.current,parallaxOrigin:undefined,parallaxPivotZ:undefined,position:{x:stage.position.x,y:stage.position.y,z:stage.position.z}};
}
export function cameraSpaceCamera(pose:Camera,aspect:number,values:Readonly<Record<string,ParameterValue>>={},ownerId?:string):SceneCamera {
  const camera=sceneCamera(pose,aspect);configureSceneCamera(camera,pose,values,ownerId,aspect);return camera;
}
/** The physical aim follows the same orbit pivot as the shooting camera. */
export function cameraSpaceAim(pose:Camera):Vector3 {
  const target=cameraSpaceTarget(pose);if(pose.projection!=='perspective'||!pose.parallaxOrigin)return target;
  const view=cameraSpaceCamera(pose,1),distance=new Vector3(pose.position.x,pose.position.y,pose.position.z).distanceTo(target);
  return view.position.clone().addScaledVector(view.getWorldDirection(new Vector3()),distance);
}
/** Convert spatial-editor coordinates back to authored layer coordinates. */
export function modelPointFromCameraSpace(point:Vector3,pose:Camera):Vector3|null {
  const stage=stageView(pose);if(!stage)return point.clone();const ratio=(stage.origin.z-point.z)/stage.distance;
  if(ratio<=0)return null;
  return new Vector3(stage.origin.x+(point.x-stage.origin.x)/ratio,stage.origin.y+(point.y-stage.origin.y)/ratio,point.z);
}
export function cameraSpaceLayerCenter(layer:Layer,pose:Camera):Vector3 {
  const point=new Vector3(layer.transform.position.x,layer.transform.position.y,layer.depth+layer.transform.position.z),stage=stageView(pose);if(!stage)return point;
  const ratio=(stage.origin.z-point.z)/stage.distance;return new Vector3(stage.origin.x+ratio*(point.x-stage.origin.x),stage.origin.y+ratio*(point.y-stage.origin.y),point.z);
}
export function cameraPositionFromSpace(point:Vector3,pose:Camera):Vec3|null {
  const stage=stageView(pose);if(!stage)return {x:point.x,y:point.y,z:point.z};
  const direction=new Vector3(0,0,1).applyQuaternion(stage.orbit);if(Math.abs(direction.z)<1e-8)return null;
  const zero=stageView({...pose,position:{x:0,y:0,z:0}})!.position,z=(point.z-zero.z)/direction.z;
  return {x:point.x-zero.x-direction.x*z,y:point.y-zero.y-direction.y*z,z};
}
/** DOM layout dimensions must not replace the decoded image/video dimensions. */
export function textureSize(texture:Texture|undefined):{width:number;height:number}|undefined {
  const image=texture?.image as {videoWidth?:number;videoHeight?:number;naturalWidth?:number;naturalHeight?:number;width?:number;height?:number}|undefined;
  const width=image?.videoWidth??image?.naturalWidth??image?.width,height=image?.videoHeight??image?.naturalHeight??image?.height;
  return typeof width==='number'&&typeof height==='number'&&Number.isInteger(width)&&Number.isInteger(height)&&width>0&&height>0?{width,height}:undefined;
}
export function layerProjection(layer:Layer,frame:Pick<EvaluatedFrame,'values'>,aspect:number,pixelScale={x:1,y:1},projection?:Camera['projection'],outputHeight=1080,pose?:Camera,cameraOwnerId?:string):{matrix:Matrix4;visible:boolean;viewDepth?:number} {
  const v=(key:string,fallback:number)=>{const x=frame.values[parameterKey(layer.id,key)];return typeof x==='number'?x:fallback;};
  if(pose?.cameraType&&pose.projection==='perspective'){
    const camera=cameraSpaceCamera(pose,aspect,frame.values,cameraOwnerId),position=new Vector3(v('position.x',layer.transform.position.x),v('position.y',layer.transform.position.y),v('depth',layer.depth)+v('position.z',layer.transform.position.z));
    const roll=cameraOwnerId===undefined?pose.rotation.z:Number(frame.values[parameterKey(cameraOwnerId,'rotation.z')]??pose.rotation.z);
    const rotation=camera.quaternion.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(0,0,1),MathUtils.degToRad(v('rotation.z',layer.transform.rotation.z)-roll))),size=outputHeight*v('scale.x',layer.transform.scale.x);
    const viewDepth=-position.clone().applyMatrix4(camera.matrixWorldInverse).z;
    return {matrix:new Matrix4().compose(position,rotation,new Vector3(size*aspect*pixelScale.x,size*pixelScale.y,1)),visible:viewDepth>camera.near&&viewDepth<camera.far,viewDepth};
  }
  const depth=v('depth',layer.depth),kagee=pose?.projection==='perspective'&&Boolean(pose.parallaxOrigin),height=(kagee?outputHeight:planeWorldHeight(projection,outputHeight)*apparentScale(depth,layer.lockApparentScale,projection)),r=Math.PI/180;
  const position=new Vector3(v('position.x',layer.transform.position.x),v('position.y',layer.transform.position.y),depth+v('position.z',layer.transform.position.z));
  const rotation=new Quaternion().setFromEuler(new Euler(v('rotation.x',layer.transform.rotation.x)*r,v('rotation.y',layer.transform.rotation.y)*r,v('rotation.z',layer.transform.rotation.z)*r));
  const scale=new Vector3(height*aspect*pixelScale.x*v('scale.x',layer.transform.scale.x),height*pixelScale.y*v('scale.y',layer.transform.scale.y),1),stage=pose?stageView(pose,frame.values,cameraOwnerId):undefined;
  if(stage){
    if(stage.current.position.z-stage.pivot<=1e-8)return {matrix:new Matrix4().compose(position,rotation,new Vector3(0,0,1)),visible:false,viewDepth:0};
    const ratio=(stage.origin.z-position.z)/stage.distance;
    position.x=stage.origin.x+ratio*(position.x-stage.origin.x);position.y=stage.origin.y+ratio*(position.y-stage.origin.y);
    if(layer.faceCamera!==false)rotation.premultiply(facingQuaternion(stage));
    const inverse=stage.orientation.clone().invert(),center=position.clone().sub(stage.position).applyQuaternion(inverse),viewDepth=-center.z;
    // Depth controls parallax and focus; all layers share the same screen-space dolly scale.
    const factor=viewDepth/(stage.current.position.z-stage.pivot);scale.x*=factor;scale.y*=factor;
    const matrix=new Matrix4().compose(position,rotation,scale);
    // Keep the slight perspective shape independent of the layer's off-axis position/depth.
    if(viewDepth>stage.current.near)for(let column=0;column<3;column++){
      const basis=new Vector3().setFromMatrixColumn(matrix,column).applyQuaternion(inverse);
      basis.x+=center.x/center.z*basis.z;basis.y+=center.y/center.z*basis.z;basis.applyQuaternion(stage.orientation);
      matrix.elements[column*4]=basis.x;matrix.elements[column*4+1]=basis.y;matrix.elements[column*4+2]=basis.z;
    }
    return {matrix,visible:ratio>0&&viewDepth>stage.current.near&&viewDepth<stage.current.far,viewDepth};
  }
  return {matrix:new Matrix4().compose(position,rotation,scale),visible:true};
}
export function layerMatrix(layer:Layer,frame:Pick<EvaluatedFrame,'values'>,aspect:number,pixelScale={x:1,y:1},projection?:Camera['projection'],outputHeight=1080,pose?:Camera,cameraOwnerId?:string):Matrix4 {
  return layerProjection(layer,frame,aspect,pixelScale,projection,outputHeight,pose,cameraOwnerId).matrix;
}
/** Screen coordinates → authored translation, independently of the material's size compensation. */
export function modelPositionAtNdc(layer:Layer,pose:Camera,values:Readonly<Record<string,ParameterValue>>,ownerId:string,aspect:number,ndc:Vector2):Vector3|null {
  if(pose.cameraType&&pose.projection==='perspective'){
    const depth=values[parameterKey(layer.id,'depth')]??layer.depth,z=Number(depth)+Number(values[parameterKey(layer.id,'position.z')]??layer.transform.position.z),center=new Vector3(Number(values[parameterKey(layer.id,'position.x')]??layer.transform.position.x),Number(values[parameterKey(layer.id,'position.y')]??layer.transform.position.y),z),camera=cameraSpaceCamera(pose,aspect,values,ownerId),ray=new Raycaster();ray.setFromCamera(ndc,camera);
    const point=ray.ray.intersectPlane(new Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new Vector3()),center),new Vector3());if(!point)return null;
    const viewDepth=-point.clone().applyMatrix4(camera.matrixWorldInverse).z;return viewDepth>camera.near&&viewDepth<camera.far?point:null;
  }
  if(pose.projection!=='perspective'||!pose.parallaxOrigin)return modelPointAtNdc(layer,pose,values,ownerId,aspect,ndc);
  const number=(key:string,fallback:number)=>{const value=values[parameterKey(layer.id,key)];return typeof value==='number'?value:fallback;},z=number('depth',layer.depth)+number('position.z',layer.transform.position.z),stage=stageView(pose,values,ownerId)!;
  if(stage.current.position.z-stage.pivot<=1e-8)return null;
  const ray=new Raycaster();ray.setFromCamera(ndc,cameraSpaceCamera(pose,aspect,values,ownerId));
  const point=ray.ray.intersectPlane(new Plane(new Vector3(0,0,1),-z),new Vector3()),ratio=(stage.origin.z-z)/stage.distance;if(!point||ratio<=0)return null;
  const distance=-point.clone().sub(stage.position).applyQuaternion(stage.orientation.clone().invert()).z;if(distance<=stage.current.near||distance>=stage.current.far)return null;
  return new Vector3(stage.origin.x+(point.x-stage.origin.x)/ratio,stage.origin.y+(point.y-stage.origin.y)/ratio,z);
}
/** Screen coordinates → authored XY on the selected layer's rendered plane. */
export function modelPointAtNdc(layer:Layer,pose:Camera,values:Readonly<Record<string,ParameterValue>>,ownerId:string,aspect:number,ndc:Vector2):Vector3|null {
  const number=(key:string,fallback:number)=>{const value=values[parameterKey(layer.id,key)];return typeof value==='number'?value:fallback;},z=number('depth',layer.depth)+number('position.z',layer.transform.position.z),stage=stageView(pose,values,ownerId);
  const camera=cameraSpaceCamera(pose,aspect,values,ownerId),ray=new Raycaster();ray.setFromCamera(ndc,camera);
  if(pose.cameraType&&pose.projection==='perspective'){
    const placement=layerProjection(layer,{values},aspect,{x:1,y:1},pose.projection,1080,pose,ownerId);if(!placement.visible)return null;
    const center=new Vector3().setFromMatrixPosition(placement.matrix),normal=camera.getWorldDirection(new Vector3()),point=ray.ray.intersectPlane(new Plane().setFromNormalAndCoplanarPoint(normal,center),new Vector3());if(!point)return null;
    const local=point.applyMatrix4(placement.matrix.clone().invert()),size=1080*number('scale.x',layer.transform.scale.x),offset=new Vector3(local.x*size*aspect,local.y*size,0).applyAxisAngle(new Vector3(0,0,1),MathUtils.degToRad(number('rotation.z',layer.transform.rotation.z)));
    return new Vector3(number('position.x',layer.transform.position.x)+offset.x,number('position.y',layer.transform.position.y)+offset.y,z);
  }
  if(pose.projection==='perspective'&&stage){
    if(stage.current.position.z-stage.pivot<=1e-8)return null;
    const matrix=layerMatrix(layer,{values},aspect,{x:1,y:1},pose.projection,1080,pose,ownerId),center=new Vector3().setFromMatrixPosition(matrix),normal=new Vector3(0,0,1).applyNormalMatrix(new Matrix3().getNormalMatrix(matrix)),point=ray.ray.intersectPlane(new Plane().setFromNormalAndCoplanarPoint(normal,center),new Vector3());
    const ratio=(stage.origin.z-z)/stage.distance;if(!point||ratio<=0)return null;
    const distance=-point.clone().sub(stage.position).applyQuaternion(stage.orientation.clone().invert()).z;if(distance<=stage.current.near||distance>=stage.current.far)return null;
    const local=point.applyMatrix4(matrix.clone().invert()),r=Math.PI/180;
    const offset=new Vector3(local.x*1080*aspect*number('scale.x',layer.transform.scale.x),local.y*1080*number('scale.y',layer.transform.scale.y),0).applyEuler(new Euler(number('rotation.x',layer.transform.rotation.x)*r,number('rotation.y',layer.transform.rotation.y)*r,number('rotation.z',layer.transform.rotation.z)*r));
    return new Vector3(number('position.x',layer.transform.position.x)+offset.x,number('position.y',layer.transform.position.y)+offset.y,z);
  }
  const point=ray.ray.intersectPlane(new Plane(new Vector3(0,0,1),-z),new Vector3());if(!point)return null;
  return point;
}
/** Corners in the effective camera's spatial view, sharing the output projection. */
export function cameraSpaceLayerCorners(layer:Layer,pose:Camera,sourceSize={width:1920,height:1080},outputSize={width:1920,height:1080}):Vector3[] {
  const aspect=outputSize.width/outputSize.height,matrix=layerMatrix(layer,{values:{}},aspect,{x:sourceSize.width/outputSize.width,y:sourceSize.height/outputSize.height},pose.projection,outputSize.height,pose);
  return [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([x,y])=>new Vector3(x,y,0).applyMatrix4(matrix));
}
/** Plane UV → composition UV, retaining perspective division in the third row. */
export function projectedUv(matrix:Matrix4,camera:SceneCamera):Matrix3 {
  const m=camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).multiply(matrix).multiply(new Matrix4().makeTranslation(-.5,-.5,0)).elements;
  return new Matrix3().set((m[0]+m[3])*.5,(m[4]+m[7])*.5,(m[12]+m[15])*.5,(m[1]+m[3])*.5,(m[5]+m[7])*.5,(m[13]+m[15])*.5,m[3],m[7],m[15]);
}
