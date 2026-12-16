// SAL curated color tools, 2026-10-24. Linear-sRGB, premultiplied RGBA.
// Sources/adaptations: licenses/third-party/curated-shaders/color/README.md.
// Neutral returns the original sample; the host owns exact mix=0 bypass.
vec4 ccFinish(vec3 c,float alpha){return vec4(clamp(c,vec3(-65000.),vec3(65000.))*alpha,alpha);}
// Independent monotone Hermite; not OCIO's B-spline implementation.
float ccHarmonic(float a,float b){return 2.*a*b/(a+b);}
float ccSegment(float t,float a,float b,float ma,float mb,float width){
  float d=(b-a)/width,norm=length(vec2(ma,mb)/d);
  if(norm>3.){ma*=3./norm;mb*=3./norm;}
  float t2=t*t,t3=t2*t;
  return (2.*t3-3.*t2+1.)*a+(t3-2.*t2+t)*width*ma+(-2.*t3+3.*t2)*b+(t3-t2)*width*mb;
}
float ccSpline5(float x,vec4 y,float last){
  vec4 d=4.*vec4(y.y-y.x,y.z-y.y,y.w-y.z,last-y.w);
  vec3 m=vec3(ccHarmonic(d.x,d.y),ccHarmonic(d.y,d.z),ccHarmonic(d.z,d.w));
  if(x<=0.)return y.x+x*d.x;if(x>=1.)return last+(x-1.)*d.w;
  if(x<.25)return ccSegment(x*4.,y.x,y.y,d.x,m.x,.25);
  if(x<.5)return ccSegment((x-.25)*4.,y.y,y.z,m.x,m.y,.25);
  if(x<.75)return ccSegment((x-.5)*4.,y.z,y.w,m.y,m.z,.25);
  return ccSegment((x-.75)*4.,y.w,last,m.z,d.w,.25);
}
float ccChannel(float x,float middle){
  if(middle==.5)return x;float a=2.*middle,b=2.*(1.-middle),m=ccHarmonic(a,b);
  if(x<=0.)return x*a;if(x>=1.)return 1.+(x-1.)*b;
  return x<.5?ccSegment(x*2.,0.,middle,a,m,.5):ccSegment((x-.5)*2.,middle,1.,m,b,.5);
}
float ccMaster(float x){
  if(p_shadow==.25&&p_mid==.5&&p_high==.75)return x;
  float a=clamp(p_shadow,.001,.997),b=clamp(p_mid,a+.001,.998),c=clamp(p_high,b+.001,.999);
  return ccSpline5(x,vec4(0.,a,b,c),1.);
}
vec4 salEffect(vec2 uv){
  vec4 source=salSampleInput(uv);if(source.a<=0.)return vec4(0.);
  if(p_shadow==.25&&p_mid==.5&&p_high==.75&&p_redMid==.5&&p_greenMid==.5&&p_blueMid==.5)return source;
  vec3 c=source.rgb/source.a;c=vec3(ccMaster(ccChannel(c.r,p_redMid)),ccMaster(ccChannel(c.g,p_greenMid)),ccMaster(ccChannel(c.b,p_blueMid)));
  return ccFinish(c,source.a);
}
