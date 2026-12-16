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
vec4 salEffect(vec2 uv){
  vec4 source=salSampleInput(uv);if(source.a<=0.)return vec4(0.);
  if(p_blacks==0.&&p_shadows==0.&&p_midtones==0.&&p_highlights==0.&&p_whites==0.)return source;
  vec3 c=source.rgb/source.a;float y=dot(c,vec3(.2126,.7152,.0722));if(abs(y)<=1e-10)return source;
  float x=log2(abs(y)/.18),outStop;
  if(x<=-8.)outStop=x+p_blacks;else if(x>=4.)outStop=x+p_whites;
  else outStop=ccSpline5((x+8.)/12.,vec4(-8.+p_blacks,-5.+p_shadows,-2.+p_midtones,1.+p_highlights),4.+p_whites);
  return ccFinish(c*exp2(outStop-x),source.a);
}
