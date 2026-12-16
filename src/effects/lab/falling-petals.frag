// Cupped rose petals with independent depth, curl and tumbling; optional user sprite.
uniform sampler2D uParticleImage;
uniform vec2 uParticleImageSize;
uniform bool uHasParticleImage;
uniform bool uUseParticleImage;
uniform sampler2D uPetalTexture;
uniform bool uHasPetalTexture;
vec3 petalRandom(float n){vec3 p=fract(vec3(n+p_seed)*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
vec3 petalColor(){vec3 c=vec3(p_red,p_green,p_blue);return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));}
vec4 salEffect(vec2 uv){
 vec4 result=salSampleInput(uv);if(p_count<1.||p_opacity<=0.||uUseParticleImage&&!uHasParticleImage)return result;
 float t=uTime*p_speed;vec3 color=petalColor();
 for(int i=0;i<128;i++){
  if(float(i)>=floor(p_count))break;
  vec3 r=petalRandom(float(i)+1.),detail=petalRandom(float(i)+173.);
  float depth=detail.x,phase=r.z*6.2831853,flutter=t*(1.35+detail.y)+phase;
  float radius=p_size*(uUseParticleImage?.55+.65*r.z:mix(.32,2.1,depth*depth)),margin=(radius*1.7+2.)/uResolution.y;
  float travel=t*(.065+.10*depth),cy=fract(r.y-travel*p_directionY)*(1.+2.*margin)-margin;
  float qy=(uv.y-cy)*uResolution.y;if(abs(qy)>radius*1.7+2.)continue;
  float wind=sin(t*(.65+.4*r.x)+phase)*p_sway;
  vec2 center=vec2(fract(r.x+t*p_drift*(.025+.04*depth)+wind*.045),cy);
  vec2 q=vec2(fract(uv.x-center.x+.5)-.5,uv.y-center.y)*uResolution;
  if((uHasParticleImage||uHasPetalTexture)&&any(greaterThan(abs(q),vec2(radius*1.7+2.))))continue;
  float angle=phase+(t*(.35+.5*r.x)+wind*.25)*p_spin,c=cos(angle),s=sin(angle);
  q=mat2(c,-s,s,c)*q/radius;
  float face=cos(flutter*p_spin),pitch=(flutter*.73+detail.z*6.2831853)*p_spin;
  vec2 projection=vec2(.08+.92*abs(face),.62+.38*abs(cos(pitch)));
  if(!uUseParticleImage)projection*=vec2(.64,1.18);
  pitch=sin(pitch);
  vec2 pixelRadius=radius*projection;
  float coverage=min(1.,pixelRadius.x/.65)*min(1.,pixelRadius.y/.65);
  projection=max(projection,vec2(.65/radius));
  q/=projection;
  if(uHasParticleImage){
   vec2 aspect=uParticleImageSize/max(uParticleImageSize.x,uParticleImageSize.y),imageUv=q/aspect*.5+.5;
   if(any(lessThan(imageUv,vec2(0.)))||any(greaterThan(imageUv,vec2(1.))))continue;
   float lod=log2(max(1.,max(uParticleImageSize.x,uParticleImageSize.y)/(radius*2.*min(projection.x,projection.y)))*(1.+p_blur*.5));
   vec4 image=textureLod(uParticleImage,imageUv,lod);float alpha=image.a*p_opacity*coverage;
   result=vec4(image.rgb*color*p_opacity*coverage,alpha)+result*(1.-alpha);continue;
  }
  // Unroll a curled surface before evaluating its asymmetric, scalloped edge.
  float curl=(.13+.13*detail.y)*sin(flutter)*p_spin;
  q.x-=curl*(q.y*q.y-.3);q.y+=.16*(q.x*q.x-.2)*pitch*p_spin;
  float width=.73*(1.+.32*q.y),skew=.10*q.y*q.y*(detail.z-.5);
  float distance=length(vec2((q.x+skew)/max(.25,width),q.y))-.94;
  distance+=.09*exp(-q.x*q.x*38.)*smoothstep(.35,.95,q.y);
  distance+=.012*sin(atan(q.x,q.y)*11.+detail.y*6.)*smoothstep(.1,.85,q.y);
  float defocus=p_blur+radius*(.11*smoothstep(.78,1.,depth)+.045*(1.-smoothstep(.05,.3,depth)));
  float aa=(.65+defocus)/(radius*min(projection.x,projection.y));
  vec4 petal=vec4(vec3(1.),1.-smoothstep(-aa,aa,distance));
  if(uHasPetalTexture){
   vec2 petalUv=q/vec2(.85+.25*detail.z,.9+.1*detail.y)*.5+.5;
   if(r.x>.5)petalUv.x=1.-petalUv.x;
   if(any(lessThan(petalUv,vec2(0.)))||any(greaterThan(petalUv,vec2(1.))))continue;
   float lod=log2(max(1.,float(textureSize(uPetalTexture,0).x)/max(1.,radius*2.*min(projection.x,projection.y))*(1.+defocus*.45)));
   vec2 blur=vec2(defocus*.65)/(radius*2.*projection);
   petal=textureLod(uPetalTexture,petalUv,lod)*.25;
   petal+=(textureLod(uPetalTexture,petalUv+vec2(blur.x,0.),lod)+textureLod(uPetalTexture,petalUv-vec2(blur.x,0.),lod)+textureLod(uPetalTexture,petalUv+vec2(0.,blur.y),lod)+textureLod(uPetalTexture,petalUv-vec2(0.,blur.y),lod))*.125;
   petal+=(textureLod(uPetalTexture,petalUv+blur,lod)+textureLod(uPetalTexture,petalUv-blur,lod)+textureLod(uPetalTexture,petalUv+vec2(blur.x,-blur.y),lod)+textureLod(uPetalTexture,petalUv+vec2(-blur.x,blur.y),lod))*.0625;
   vec2 edgeWidth=min(vec2(.5),blur+vec2(exp2(lod)/float(textureSize(uPetalTexture,0).x)));
   vec2 edge=smoothstep(vec2(0.),edgeWidth,min(petalUv,1.-petalUv));
   petal*=edge.x*edge.y;
  }
  float alpha=petal.a*p_opacity*coverage;
  if(alpha<=0.)continue;
  float fold=q.x+.13*sin(q.y*2.4+detail.z*3.);
  vec3 normal=normalize(vec3(-fold*.95+sin(flutter)*p_spin*.7,-.26-.38*q.y+pitch*p_spin*.35,1.));
  float diffuse=max(0.,dot(normal,normalize(vec3(-.45,.65,1.))));
  float ridge=exp(-fold*fold*90.),rim=exp(-abs(distance)*24.);
  float veins=sin(atan(q.x,q.y+1.35)*54.+q.y*9.+detail.z*5.);
  float veinVisibility=smoothstep(8.,28.,radius*min(projection.x,projection.y))/(1.+defocus);
  float shade=(.40+.48*diffuse+.17*pow(diffuse,14.)+.10*ridge+.08*rim)*mix(.68,1.,smoothstep(-.25,.4,face));
  shade*=uHasPetalTexture?1.8:1.+veins*.035*veinVisibility;
  vec3 surface=uHasPetalTexture?petal.rgb:vec3(petal.a);
  result=vec4(color*surface*shade*p_opacity*coverage,alpha)+result*(1.-alpha);
 }
 return result;
}
