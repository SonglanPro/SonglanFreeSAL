// SAL curated color tools, 2026-10-24. Linear-sRGB, premultiplied RGBA.
// Sources/adaptations: licenses/third-party/curated-shaders/color/README.md.
// Neutral returns the original sample; the host owns exact mix=0 bypass.
vec4 ccFinish(vec3 c,float alpha){return vec4(clamp(c,vec3(-65000.),vec3(65000.))*alpha,alpha);}
vec4 salEffect(vec2 uv){
  vec4 source=salSampleInput(uv);if(source.a<=0.)return vec4(0.);if(p_amount==0.)return source;
  vec3 c=source.rgb/source.a;float y=dot(c,vec3(.2126,.7152,.0722));if(y<=p_threshold)return source;
  float d=y-p_threshold,compressed=p_threshold+d/(1.+d/p_shoulder);return ccFinish(c*(mix(y,compressed,p_amount)/y),source.a);
}
