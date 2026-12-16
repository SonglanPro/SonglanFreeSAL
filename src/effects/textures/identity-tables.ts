// 保持 30 个已有索引与 32³ 布局。所有格点均原样返回输入颜色。
export function identityTables(){
 const rgba=new Uint8Array(1024*960*4);
 let offset=0;
 for(let table=0;table<30;table++)for(let g=0;g<32;g++)for(let b=0;b<32;b++)for(let r=0;r<32;r++){
  rgba[offset++]=Math.round(255*r/31);
  rgba[offset++]=Math.round(255*g/31);
  rgba[offset++]=Math.round(255*b/31);
  rgba[offset++]=255;
 }
 return rgba;
}
