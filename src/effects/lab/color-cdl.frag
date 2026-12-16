// SAL curated color tools, 2026-10-24. Linear-sRGB, premultiplied RGBA.
// Sources/adaptations: licenses/third-party/curated-shaders/color/README.md.
// Neutral returns the original sample; the host owns exact mix=0 bypass.
vec4 ccFinish(vec3 c,float alpha){return vec4(clamp(c,vec3(-65000.),vec3(65000.))*alpha,alpha);}
float ccPower(float value,float exponent){return value<=0.?0.:exp2(min(log2(value)*exponent,60.));}
// SOP order and negative power branch reference OCIO v2.4.2 CDLOpCPU.cpp (BSD-3-Clause).
vec4 salEffect(vec2 uv){
  vec4 source=salSampleInput(uv);if(source.a<=0.)return vec4(0.);
  vec3 slope=vec3(p_slopeR,p_slopeG,p_slopeB),offset=vec3(p_offsetR,p_offsetG,p_offsetB),power=vec3(p_powerR,p_powerG,p_powerB);
  if(all(equal(slope,vec3(1.)))&&all(equal(offset,vec3(0.)))&&all(equal(power,vec3(1.)))&&p_saturation==1.)return source;
  vec3 c=source.rgb/source.a*slope+offset;
  c=vec3(c.r<0.?c.r:ccPower(c.r,power.r),c.g<0.?c.g:ccPower(c.g,power.g),c.b<0.?c.b:ccPower(c.b,power.b));
  c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,p_saturation);
  return ccFinish(c,source.a);
}
