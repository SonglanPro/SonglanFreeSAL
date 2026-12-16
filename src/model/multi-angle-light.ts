import type {LabDescriptor} from './lab-effects';

export const MULTI_ANGLE_LIGHT_DIRECTIONS=[
 {key:'top',label:'前',x:0,z:1},
 {key:'topRight',label:'右前',x:Math.SQRT1_2,z:Math.SQRT1_2},
 {key:'right',label:'右',x:1,z:0},
 {key:'bottomRight',label:'右后',x:Math.SQRT1_2,z:-Math.SQRT1_2},
 {key:'bottom',label:'后',x:0,z:-1},
 {key:'bottomLeft',label:'左后',x:-Math.SQRT1_2,z:-Math.SQRT1_2},
 {key:'left',label:'左',x:-1,z:0},
 {key:'topLeft',label:'左前',x:-Math.SQRT1_2,z:Math.SQRT1_2},
] as const;
export function multiAngleLightParameters(direction:string){return ['intensity','height','feather','color.r','color.g','color.b'].map(key=>`lab.multi-angle-light.${direction}.${key}`);}
export const MULTI_ANGLE_LIGHT:LabDescriptor={
 apiVersion:1,id:'sal.multi-angle-light',name:'多角度打光',description:'八盏灯环绕人物，独立开关和高度，灯头始终朝向人物。模拟正面补光、侧面受光与背面轮廓光。',fragment:'multi-angle-light.frag',alpha:'preserve',
 parameters:[...MULTI_ANGLE_LIGHT_DIRECTIONS.flatMap(({key,label})=>[
  {key:`${key}.enabled`,label:`${label}方灯开关`,min:0,max:1,step:1,default:0},
  {key:`${key}.intensity`,label:`${label}方强度`,min:0,max:3,step:.01,default:1},
  {key:`${key}.height`,label:`${label}方高度`,min:0,max:4,step:.01,default:2},
  {key:`${key}.feather`,label:`${label}方羽化`,min:0,max:64,step:.1,default:16},
  ...(['r','g','b'] as const).map(channel=>({key:`${key}.color.${channel}`,label:`${label}方光色 ${channel.toUpperCase()}`,min:0,max:1,step:.01,default:1})),
 ]),
  {key:'shadow.enabled',label:'启用投影',min:0,max:1,step:1,default:1,boolean:true},
  {key:'shadow.opacity',label:'投影不透明度',min:0,max:1,step:.01,default:.5},
  {key:'shadow.distance',label:'投影距离 像素',min:0,max:500,step:.01,default:40},
  {key:'shadow.radius',label:'投影模糊程度',min:0,max:128,step:.1,default:10},
  {key:'rim.enabled',label:'启用边缘光',min:0,max:1,step:1,default:1,boolean:true},
  {key:'rim.strength',label:'边缘光强度',min:0,max:2,step:.01,default:.5},
  {key:'rim.width',label:'边缘光宽度（像素）',min:1,max:36,step:.5,default:12},
  {key:'rim.softness',label:'边缘光柔和度',min:0,max:1,step:.01,default:.5},
 ],
};
