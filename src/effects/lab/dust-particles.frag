// Fine illuminated motes, varying focus and slow independent eddies.
vec3 dustRandom(float n){vec3 p=fract(vec3(n+p_seed)*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
vec3 dustColor(){vec3 c=vec3(p_red,p_green,p_blue);return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));}
vec4 salEffect(vec2 uv){
 vec4 result=salSampleInput(uv);if(p_count<1.||p_opacity<=0.)return result;
 float t=uTime*p_speed;vec3 color=dustColor();
 for(int i=0;i<128;i++){
  if(float(i)>=floor(p_count))break;
  vec3 r=dustRandom(float(i)+1.);float depth=r.z,phase=r.x*6.2831853;
  vec2 center=fract(r.xy+vec2(t*p_drift*(.012+.02*depth)+sin(t*(.22+.3*r.y)+phase)*.018,-t*(.005+.014*depth)*p_directionY+cos(t*.31+phase)*.014));
  vec2 q=(fract(uv-center+.5)-.5)*uResolution;float radius=max(.35,p_size*(.25+1.45*depth*depth));float focusedRadius=radius;radius=sqrt(radius*radius+p_blur*p_blur);
  if(any(greaterThan(abs(q),vec2(radius*2.8+1.))))continue;
  float angle=phase+t*.12,c=cos(angle),s=sin(angle);q=mat2(c,-s,s,c)*q;
  vec2 shape=q/vec2(radius,max(.35,radius*(.65+.35*r.y)));
  float d=length(shape),focus=mix(3.8,.65,smoothstep(.4,1.,depth));
  float core=exp(-d*d*focus),halo=exp(-d*d*.55)*.12;
  float shimmer=.82+.18*sin(t*(.4+r.y*.6)+phase);
  float alpha=(core*.82+halo)*(1.-smoothstep(1.8,2.8,d))*p_opacity*(.28+.65*depth)*shimmer*min(1.,focusedRadius*focusedRadius/.4225)*focusedRadius*focusedRadius/(radius*radius);
  result=vec4(color*alpha,alpha)+result*(1.-alpha);
 }
 return result;
}
