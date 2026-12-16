vec4 salEffect(vec2 uv){
 vec4 base=salSampleInput(uv);
 float aspect=uResolution.x/uResolution.y;
 vec2 size=min(vec2(p_ratio/aspect,aspect/p_ratio),vec2(1.));
 if(any(greaterThan(abs(uv-.5)*2.,size))){
  vec3 color=vec3(p_red,p_green,p_blue);
  color=mix(color/12.92,pow((color+.055)/1.055,vec3(2.4)),step(vec3(.04045),color));
  return vec4(color,1.);
 }
 return base;
}
