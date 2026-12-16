import template from '../effects/lab/cone-spotlight.json';

export const spotlightParameters=['lab.cone-spotlight.opacity',...template.parameters.filter(p=>p.key!=='lamp_opacity').map(p=>'lab.cone-spotlight.'+p.key)];
export const coneSpotlight={
 ...template,
 parameters:[
  {key:'opacity',label:'整体不透明度',min:0,max:1,step:.01,default:1},
  ...template.parameters,
  ...template.legacyParameters,
 ],
};
