type Rgb=[number,number,number];
export type Grade={
 exposure:number;temp:number;tint:number;contrast:number;pivot:number;sat:number;vib:number;hue:number;lift:number;gamma:number;gain:number;
 sh_col:Rgb;sh_amt:number;mid_col:Rgb;mid_amt:number;hi_col:Rgb;hi_amt:number;fade:number;bleach:number;mono:number;mono_col:Rgb;
};

// Native projects store the index. Append new presets to preserve saved values.
export const KAGEE_GRADE_PRESETS:readonly {id:string;label:string;grade:Partial<Grade>|null;retired?:boolean;detail?:number}[]=[
 {id:'none',label:'原始画面',grade:null},
 {id:'tealOrange',label:'青橙色调',grade:{sh_col:[0,.55,.65],sh_amt:.45,hi_col:[1,.62,.3],hi_amt:.35,contrast:1.15,sat:1.1}},
 {id:'warm',label:'柔暖色调',grade:{temp:.35,contrast:1.1,fade:.03,hi_col:[1,.8,.5],hi_amt:.2,sat:1.05}},
 {id:'cool',label:'清冷色调',grade:{temp:-.35,sh_col:[.1,.25,.6],sh_amt:.3,contrast:1.12,sat:.9}},
 {id:'vivid',label:'鲜亮色彩',grade:{sat:1.3,vib:.35,contrast:1.15,exposure:.1}},
 {id:'vintage',retired:true,label:'复古',grade:{fade:.12,sat:.78,sh_col:[.2,.35,.45],sh_amt:.3,hi_col:[1,.85,.6],hi_amt:.35,contrast:.92,temp:.1}},
 {id:'matte',retired:true,label:'哑光',grade:{fade:.2,contrast:.85,sat:.88,gain:.96}},
 {id:'bleach',label:'淡彩漂白',grade:{bleach:.7,sat:.55,contrast:1.2}},
 {id:'mono',retired:true,label:'黑白',grade:{mono:1,contrast:1.2}},
 {id:'sepia',retired:true,label:'棕褐',grade:{mono:1,mono_col:[1,.82,.62],fade:.05,contrast:1.05}},
 {id:'neon',retired:true,label:'霓虹',grade:{temp:-.2,tint:.25,sh_col:[.15,0,.7],sh_amt:.4,hi_col:[1,.25,.8],hi_amt:.3,sat:1.25,contrast:1.2}},
 {id:'cinemaAmber',label:'琥珀暖调',grade:{temp:.22,tint:.12,contrast:1.10,gain:.94,gamma:1.04,sat:.88,sh_col:[.26,.34,.5],sh_amt:.30,hi_col:[1,.68,.38],hi_amt:.42}},
 {id:'cinemaThriller',label:'冷青暗调',grade:{temp:-.28,contrast:1.18,pivot:.47,gain:.90,sat:.76,sh_col:[.05,.49,.63],sh_amt:.55,mid_col:[.46,.63,.63],mid_amt:.23}},
 {id:'cinemaWestern',label:'棕金暖调',grade:{temp:.31,contrast:1.14,gain:.95,gamma:.94,sat:.75,sh_col:[.57,.38,.22],sh_amt:.24,hi_col:[1,.78,.39],hi_amt:.50}},
 {id:'cinemaWar',label:'灰绿低饱',grade:{temp:-.14,tint:-.22,sat:.56,bleach:.28,contrast:1.09,gain:.92,mid_col:[.44,.57,.38],mid_amt:.48,hi_col:[.87,.85,.64],hi_amt:.24}},
 {id:'cinemaNoir',retired:true,label:'电影 · 银幕黑白',grade:{mono:1,mono_col:[.95,.98,1],contrast:1.33,pivot:.43,gain:.96,gamma:.93}},
 {id:'cinemaDaylight',label:'暖彩日光',grade:{temp:.12,tint:.16,contrast:1.10,gain:.93,vib:.25,sat:1.07,sh_col:[.19,.33,.53],sh_amt:.29,mid_col:[.88,.45,.37],mid_amt:.24,hi_col:[1,.88,.57],hi_amt:.35}},
 {id:'photoPortrait',retired:true,label:'摄影 · 柔光人像',grade:{temp:.12,tint:.18,exposure:.12,contrast:.91,gain:.96,sat:.91,hi_col:[1,.86,.76],hi_amt:.24}},
 {id:'photoAiry',retired:true,label:'摄影 · 清透日系',grade:{temp:-.09,exposure:.18,contrast:.91,gamma:1.11,gain:.94,sat:.82,fade:.04,hi_col:[.77,.95,1],hi_amt:.27}},
 {id:'photoSlide',label:'清亮风景',grade:{temp:-.11,contrast:1.18,gain:.96,sat:1.22,vib:.30,sh_col:[.12,.25,.48],sh_amt:.37,hi_col:[1,.93,.74],hi_amt:.22}},
 {id:'photoNegative',retired:true,label:'摄影 · 暖色负片',grade:{temp:.25,tint:.13,contrast:1.04,gain:.91,gamma:1.08,sat:.98,fade:.04,sh_col:[.23,.46,.53],sh_amt:.31,hi_col:[1,.77,.49],hi_amt:.34}},
 {id:'photoStreet',label:'清冷街景',grade:{temp:-.13,contrast:1.21,gain:.94,sat:.68,fade:.025,sh_col:[.25,.36,.50],sh_amt:.21}},
 {id:'photoFood',label:'暖光美食',grade:{temp:.19,tint:.08,exposure:.09,contrast:1.03,gain:.97,sat:1.11,vib:.22,mid_col:[.91,.54,.33],mid_amt:.21}},
 {id:'naturalDetail',label:'自然锐化',grade:{},detail:.32},
 {id:'naturalContrast',label:'自然反差',grade:{contrast:1.17,pivot:.46,gamma:1.02}},
 {id:'clearContrast',label:'清透高反',grade:{contrast:1.25,pivot:.47,vib:.08}},
 {id:'fineDetail',label:'细节清晰',grade:{contrast:1.08},detail:.22},
];
