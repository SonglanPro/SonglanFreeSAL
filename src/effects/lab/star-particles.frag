// Fine diffraction rays, secondary diagonal spikes and independently timed glints.
vec3 starRandom(float n){vec3 p=fract(vec3(n+p_seed)*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
vec3 starColor(){vec3 c=vec3(p_red,p_green,p_blue);return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));}
vec4 salEffect(vec2 uv){
 vec4 result=salSampleInput(uv);if(p_count<1.||p_opacity<=0.)return result;
 float t=uTime*p_speed;vec3 color=starColor();
 for(int i=0;i<128;i++){
  if(float(i)>=floor(p_count))break;
  vec3 r=starRandom(float(i)+1.);float phase=r.z*6.2831853;
  float radius=p_size*(.35+1.15*r.z*r.z);
  float bound=radius*1.8+1.+p_blur*3.5;
  if(abs((fract(uv.y-(r.y+t*(.009+.022*r.z))+.5)-.5)*uResolution.y)>bound)continue;
  vec2 center=fract(r.xy+vec2(t*p_drift*(.015+.03*r.z)+sin(t*.35+phase)*.012,-t*(.009+.022*r.z)*p_directionY));
  vec2 q=(fract(uv-center+.5)-.5)*uResolution;
  if(any(greaterThan(abs(q),vec2(bound))))continue;
  float pulse=mix(1.,.08+.92*pow(.5+.5*sin(t*(1.4+r.x*2.5)+phase),5.),p_twinkle);
  float defocus=smoothstep(radius*.12,radius*.75,p_blur),blurred=0.;if(defocus>0.){
   float variance=radius*radius*.12+p_blur*p_blur+.4225,d=length(q)/sqrt(variance);
   blurred=radius*radius*.10/variance*exp(-d*d*.5)*(1.-smoothstep(2.8,3.5,d));
  }
  if(defocus>=1.){float alpha=blurred*pulse*p_opacity;result=vec4(color*alpha,alpha)+result*(1.-alpha);continue;}
  float angle=phase*.17+sin(t*.22+phase)*.08,c=cos(angle),s=sin(angle);q=mat2(c,-s,s,c)*q/radius;
  float aa=(.55+p_blur)/radius,thin=max(.018,aa),wide=max(.026,aa);
  float rays=exp(-q.x*q.x/(thin*thin)-abs(q.y)*3.)+exp(-q.y*q.y/(wide*wide)-abs(q.x)*3.8);
  vec2 diagonal=vec2(q.x+q.y,q.x-q.y)*.70710678;
  rays+=.20*(exp(-diagonal.x*diagonal.x/(thin*thin)-abs(diagonal.y)*6.)+exp(-diagonal.y*diagonal.y/(thin*thin)-abs(diagonal.x)*6.));
  float glow=exp(-dot(q,q)*12.)*.24+exp(-dot(q,q)*90.)*.55;
  float alpha=mix(clamp(rays+glow,0.,1.)*(1.-smoothstep(1.15,1.75,length(q)))*min(1.,radius*radius/.4225),blurred,defocus)*pulse*p_opacity;
  result=vec4(color*alpha,alpha)+result*(1.-alpha);
 }
 return result;
}
