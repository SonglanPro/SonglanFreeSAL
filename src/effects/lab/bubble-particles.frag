// Thin-film color and two softbox reflections, with a transparent interior.
vec3 particleRandom(float n){vec3 p=fract(vec3(n+p_seed)*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
vec4 salEffect(vec2 uv){
 vec4 result=salSampleInput(uv);if(p_count<1.||p_opacity<=0.)return result;
 float t=uTime*p_speed;vec3 tint=vec3(p_red,p_green,p_blue);tint=mix(tint/12.92,pow((tint+.055)/1.055,vec3(2.4)),step(vec3(.04045),tint));
 for(int i=0;i<128;i++){
  if(float(i)>=floor(p_count))break;
  vec3 r=particleRandom(float(i)+1.);float phase=r.z*6.2831853,radius=p_size*(.45+.85*r.z),bound=radius*1.9+p_blur*3.5+1.,margin=bound/uResolution.y;
  float cy=fract(r.y-t*(.025+.04*r.z)*p_directionY)*(1.+2.*margin)-margin;
  float qy=(uv.y-cy)*uResolution.y;if(abs(qy)>bound)continue;
  float cx=fract(r.x+t*p_drift*.04+sin(t*(.45+r.x)+phase)*.035);
  vec2 q=vec2((fract(uv.x-cx+.5)-.5)*uResolution.x,qy)/radius;
  if(abs(q.x)*radius>bound)continue;
  float defocus=smoothstep(radius*.12,radius*.75,p_blur),blurred=0.;if(defocus>0.){
   float variance=radius*radius*.34+p_blur*p_blur+.4225;
   float d=length(q)*radius/sqrt(variance);blurred=radius*radius*.024/variance*exp(-d*d*.5)*(1.-smoothstep(2.8,3.5,d))*p_opacity;
   if(defocus>=1.){result=vec4(tint*blurred,blurred)+result*(1.-blurred);continue;}
  }
  float soft=(.65+p_blur)/radius;vec3 color=tint;
  float d=length(q),edge=d-.82,filmWidth=.012+.013*r.y;
  float rim=exp(-edge*edge/(filmWidth*filmWidth+soft*soft))*filmWidth/sqrt(filmWidth*filmWidth+soft*soft);
  float facing=sqrt(max(0.,1.-dot(q,q)/(.82*.82)));
  float flow=q.y*5.+q.x*q.y*2.+sin(q.x*4.+t*.3)*.6;
  vec3 film=.64+.36*cos(vec3(0.,2.094395,4.18879)+(1.-facing)*10.+flow+phase+t*.17);
  float arc=pow(clamp(dot(q/max(d,.001),normalize(vec2(-.65,.76))),0.,1.),10.);
  float secondary=pow(clamp(dot(q/max(d,.001),normalize(vec2(.55,-.84))),0.,1.),18.);
  float sheen=exp(-pow((d-.72)/max(.028,soft),2.))*(arc*.72+secondary*.28);
  vec2 spot=q-vec2(-.32,.46);float highlight=exp(-spot.x*spot.x/max(.004,soft*soft*2.)-spot.y*spot.y/max(.014,soft*soft*2.));
  float fresnel=pow(1.-facing,3.)*.10*(1.-smoothstep(.80,.83,d));
  float alpha=(rim*(.33+.50*arc+.27*secondary)+sheen+highlight*.55+fresnel)*(1.-smoothstep(.84,.84+soft*3.,d));
  color=mix(tint,vec3(1.),.42)*mix(vec3(1.),film*1.45,.58)*(.8+.2*facing);
  color=mix(color,vec3(.96,.98,1.),clamp((sheen+highlight)*.70,0.,1.));
  alpha=clamp(alpha*p_opacity,0.,1.);vec4 particle=mix(vec4(color*alpha,alpha),vec4(tint*blurred,blurred),defocus);result=particle+result*(1.-particle.a);
 }
 return result;
}
