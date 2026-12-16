// Filtered luminous motes with sparse fine rays and smoothly fading lifetimes.
float particleHash(float n){return fract(sin(n*127.1+p_seed*31.7)*43758.5453123);}
vec4 salEffect(vec2 uv){
 vec4 src=salSampleInput(uv);if(p_count<1.||p_amount<=0.)return src;
 vec3 tint=vec3(p_red,p_green,p_blue);tint=mix(tint/12.92,pow((tint+.055)/1.055,vec3(2.4)),step(vec3(.04045),tint));
 vec3 energy=vec3(0.);
 for(int i=0;i<96;i++){
  if(float(i)>=floor(p_count))break;
  float n=float(i)+1.,r1=particleHash(n+19.),r2=particleHash(n+71.);
  float z=mix(1.,.35+1.1*r2,p_depth),travel=uTime*p_speed*(.25+.75*z),age=fract(r1+travel);
  float radius=max(.3,p_size*z),extent=radius*9.+p_blur*3.;
  float cy=fract(r1-travel*p_directionY),qy=(uv.y-cy)*uResolution.y;if(abs(qy)>extent)continue;
  float r0=particleHash(n),cx=fract(r0+sin(age*6.2831853+r2*6.2831853)*p_drift*.12+travel*p_directionX*.12);
  vec2 q=vec2((fract(uv.x-cx+.5)-.5)*uResolution.x,qy);if(abs(q.x)>extent)continue;
  float sigma=radius*(.22+.22*r2),filtered=max(.2025,sigma*sigma)+p_blur*p_blur;
  float core=exp(-dot(q,q)/filtered)*sigma*sigma/filtered;
  float haloVariance=radius*radius*2.,haloFilter=max(.4225,haloVariance)+p_blur*p_blur;
  float halo=exp(-dot(q,q)/haloFilter)*.12*haloVariance/haloFilter;
  float rayWidth=max(.35,radius*.055),thin=sqrt(rayWidth*rayWidth+p_blur*p_blur);
  float rays=(exp(-abs(q.x)/thin-abs(q.y)/max(.7,radius*1.65))+exp(-abs(q.y)/thin-abs(q.x)/max(.7,radius*1.65)))*rayWidth/thin;
  float life=sin(age*3.14159265);life*=life;
  float spark=mix(1.,.65+.35*sin(uTime*p_speed*(1.+r2)+r0*6.2831853),p_twinkle);
  float edge=1.-smoothstep(extent*.8,extent,max(abs(q.x),abs(q.y)));
  energy+=tint*(core+halo+rays*p_star*.22*step(.55,r0))*life*spark*p_amount*edge;
 }
 float alpha=src.a+(1.-exp(-max(max(energy.r,energy.g),energy.b)))*(1.-src.a);
 return vec4(src.rgb+energy,alpha);
}
