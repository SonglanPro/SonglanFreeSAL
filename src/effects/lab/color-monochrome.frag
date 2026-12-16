// SAL curated color tools, 2026-10-24. Linear-sRGB, premultiplied RGBA.
// Sources/adaptations: licenses/third-party/curated-shaders/color/README.md.
// Neutral returns the original sample; the host owns exact mix=0 bypass.
vec4 ccFinish(vec3 c,float alpha){return vec4(clamp(c,vec3(-65000.),vec3(65000.))*alpha,alpha);}
float ccPower(float value,float exponent){return value<=0.?0.:exp2(min(log2(value)*exponent,60.));}
vec4 salEffect(vec2 uv){
  vec4 source=salSampleInput(uv);if(source.a<=0.)return vec4(0.);if(p_amount==0.)return source;
  vec3 c=source.rgb/source.a,weights=vec3(p_red,p_green,p_blue);float total=dot(weights,vec3(1.));weights=total<=1e-8?vec3(.2126,.7152,.0722):weights/total;
  float y=dot(c,weights);if(p_gamma!=1.)y=sign(y)*ccPower(abs(y),1./p_gamma);
  return ccFinish(mix(c,vec3(y),p_amount),source.a);
}
