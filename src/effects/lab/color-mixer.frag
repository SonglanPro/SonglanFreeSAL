// SAL curated color tools, 2026-10-24. Linear-sRGB, premultiplied RGBA.
// Sources/adaptations: licenses/third-party/curated-shaders/color/README.md.
// Neutral returns the original sample; the host owns exact mix=0 bypass.
vec4 ccFinish(vec3 c,float alpha){return vec4(clamp(c,vec3(-65000.),vec3(65000.))*alpha,alpha);}
vec4 salEffect(vec2 uv){
  vec4 source=salSampleInput(uv);if(source.a<=0.)return vec4(0.);
  vec3 r=vec3(p_rr,p_rg,p_rb),g=vec3(p_gr,p_gg,p_gb),b=vec3(p_br,p_bg,p_bb);
  if(all(equal(r,vec3(1.,0.,0.)))&&all(equal(g,vec3(0.,1.,0.)))&&all(equal(b,vec3(0.,0.,1.))))return source;
  r+=vec3((1.-dot(r,vec3(1.)))*p_preserveGray/3.);g+=vec3((1.-dot(g,vec3(1.)))*p_preserveGray/3.);b+=vec3((1.-dot(b,vec3(1.)))*p_preserveGray/3.);
  vec3 c=source.rgb/source.a;return ccFinish(vec3(dot(r,c),dot(g,c),dot(b,c)),source.a);
}
