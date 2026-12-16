// Thin curled paper: asymmetric silhouettes, shaded folds and filtered edge-on faces.
vec3 particleRandom(float n){vec3 p=fract(vec3(n+p_seed)*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
vec4 salEffect(vec2 uv){
 vec4 result=salSampleInput(uv);if(p_count<1.||p_opacity<=0.)return result;
 float t=uTime*p_speed;vec3 tint=vec3(p_red,p_green,p_blue);tint=mix(tint/12.92,pow((tint+.055)/1.055,vec3(2.4)),step(vec3(.04045),tint));
 for(int i=0;i<128;i++){
  if(float(i)>=floor(p_count))break;
  vec3 r=particleRandom(float(i)+1.);float phase=r.z*6.2831853,radius=p_size*(.45+.85*r.z),bound=radius*1.9+p_blur*3.5+1.,margin=bound/uResolution.y;
  float cy=fract(r.y-t*(.056+.054*r.z)*p_directionY)*(1.+2.*margin)-margin;
  float qy=(uv.y-cy)*uResolution.y;if(abs(qy)>bound)continue;
  float cx=fract(r.x+t*p_drift*.04+sin(t*(.45+r.x)+phase)*.035);
  vec2 q=vec2((fract(uv.x-cx+.5)-.5)*uResolution.x,qy);
  if(abs(q.x)>bound)continue;
  float angle=phase+t*(.35+r.x*.65),c=cos(angle),s=sin(angle);q=mat2(c,-s,s,c)*q/radius;
  float face=cos(t*(2.1+r.y*1.4)+phase),projection=.04+.96*abs(face),filterScale=max(projection,.65/radius);
  vec3 palette=.45+.35*cos(vec3(0.,2.094,4.189)+r.x*6.2831853);
  palette*=mix(vec3(1.),tint,.25);
  float defocus=smoothstep(radius*.12,radius*.75,p_blur),blurred=0.;if(defocus>0.){
   vec2 variance=radius*radius*vec2(projection*projection*.08,.19)+vec2(p_blur*p_blur+.4225);
   float d=length(q*radius/sqrt(variance));blurred=radius*radius*projection*.2/sqrt(variance.x*variance.y)*exp(-d*d*.5)*(1.-smoothstep(2.8,3.5,d))*p_opacity;
   if(defocus>=1.){float alpha=clamp(blurred,0.,1.);result=vec4(tint*palette*.8*alpha,alpha)+result*(1.-alpha);continue;}
  }
  float coverage=min(1.,radius*projection/.65);q.x/=filterScale;
  q.x+=sin(q.y*2.2+phase)*.12*(1.-abs(face));
  float soft=(.65+p_blur)/(radius*filterScale);vec3 color=tint;
  vec2 box=abs(q)-vec2(.42+.14*r.x,.65+.2*r.y);
  float rectangle=length(max(box,0.))+min(max(box.x,box.y),0.)-.025;
  float d=mix(rectangle,length(q/vec2(.58,.74))-.85,step(.78,r.x));
  float alpha=(1.-smoothstep(-soft,soft,d))*coverage;
  float fold=exp(-pow((q.x+q.y*.22)/max(.025,soft),2.));
  float fiber=sin(107.*q.x+37.*q.y)*sin(71.*q.y)*.025;
  float shade=.42+.38*abs(face)+.16*smoothstep(-.4,.4,q.x)+fold*.20+fiber;
  color=palette*shade*(face<0.?.80:1.);
  alpha=clamp(alpha*p_opacity,0.,1.);vec4 particle=mix(vec4(color*alpha,alpha),vec4(tint*palette*.8,1.)*clamp(blurred,0.,1.),defocus);result=particle+result*(1.-particle.a);
 }
 return result;
}
