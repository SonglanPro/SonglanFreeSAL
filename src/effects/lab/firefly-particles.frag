// A small warm abdomen within a much fainter halo; wing detail fades below a pixel.
vec3 particleRandom(float n){vec3 p=fract(vec3(n+p_seed)*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
vec4 salEffect(vec2 uv){
 vec4 result=salSampleInput(uv);if(p_count<1.||p_opacity<=0.)return result;
 float t=uTime*p_speed;vec3 tint=vec3(p_red,p_green,p_blue);tint=mix(tint/12.92,pow((tint+.055)/1.055,vec3(2.4)),step(vec3(.04045),tint));
 for(int i=0;i<128;i++){
  if(float(i)>=floor(p_count))break;
  vec3 r=particleRandom(float(i)+1.);float phase=r.z*6.2831853,radius=p_size*(.45+.85*r.z),bound=radius*1.9+p_blur*3.5,margin=bound/uResolution.y;
  float cy=fract(r.y-t*(.025+.04*r.z)*p_directionY)*(1.+2.*margin)-margin;
  float qy=(uv.y-cy)*uResolution.y;if(abs(qy)>bound)continue;
  float cx=fract(r.x+t*p_drift*.04+sin(t*(.45+r.x)+phase)*.035);
  vec2 q=vec2((fract(uv.x-cx+.5)-.5)*uResolution.x,qy);
  if(abs(q.x)>bound)continue;
  float angle=phase+t*(.2+r.x*.4),c=cos(angle),s=sin(angle);q=mat2(c,-s,s,c)*q/radius;
  vec3 color=tint;
  float d=length(q),pulse=.12+.88*pow(.5+.5*sin(t*(1.05+r.x*.8)+phase),3.);
  vec2 abdomen=q+vec2(0.,.055),variance=vec2(.007225,.0196)+vec2((p_blur*p_blur+.4225)/(radius*radius));
  float core=exp(-dot(abdomen,abdomen/variance))*.0119/sqrt(variance.x*variance.y);
  float blur=p_blur*p_blur/(radius*radius);
  float halo=exp(-d*d/(.22+blur))*.18*.22/(.22+blur)+exp(-d*d/(.3333+blur))*.035*.3333/(.3333+blur);
  vec2 wing=vec2(abs(q.x)-.12,q.y-.105);
  float wings=exp(-wing.x*wing.x/.006-wing.y*wing.y/.019)*.045*smoothstep(10.,28.,radius)/(1.+p_blur);
  float alpha=(core*.88+halo)*pulse+wings;
  alpha*=1.-smoothstep(1.2+p_blur*2.8/radius,1.8+p_blur*3.5/radius,d);
  color=mix(tint,sqrt(tint),core*.6);
  alpha=clamp(alpha*p_opacity,0.,1.);result=vec4(color*alpha,alpha)+result*(1.-alpha);
 }
 return result;
}
