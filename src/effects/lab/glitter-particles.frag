// Beveled foil flakes with face-dependent glints and varied polygon silhouettes.
vec3 glitterRandom(float n){vec3 p=fract(vec3(n+p_seed)*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
vec3 glitterColor(){vec3 c=vec3(p_red,p_green,p_blue);return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));}
vec4 salEffect(vec2 uv){
 vec4 result=salSampleInput(uv);if(p_count<1.||p_opacity<=0.)return result;
 float t=uTime*p_speed;vec3 tint=glitterColor();
 for(int i=0;i<128;i++){
  if(float(i)>=floor(p_count))break;
  vec3 r=glitterRandom(float(i)+1.);float phase=r.z*6.2831853;
  float radius=p_size*(.3+1.25*r.z*r.z),bound=radius*1.8+2.+p_blur*3.5,margin=bound/uResolution.y;
  float cy=fract(r.y-t*(.025+.04*r.z))*(1.+2.*margin)-margin;
  if(abs((uv.y-cy)*uResolution.y)>bound)continue;
  vec2 center=vec2(fract(r.x+t*p_drift*(.02+.04*r.z)+sin(t*(.6+r.y)+phase)*.022),fract(r.y-t*(.025+.04*r.z)*p_directionY)*(1.+2.*margin)-margin);
  vec2 q=vec2(fract(uv.x-center.x+.5)-.5,uv.y-center.y)*uResolution;
  if(any(greaterThan(abs(q),vec2(bound))))continue;
  vec3 color=tint;
  if(p_multicolor>.5){vec3 rainbow=.5+.5*cos(vec3(0.,2.0943951,4.1887902)+r.x*6.2831853);color=mix(rainbow/12.92,pow((rainbow+.055)/1.055,vec3(2.4)),step(vec3(.04045),rainbow));}
  float angle=phase+t*(.45+r.x),c=cos(angle),s=sin(angle);q=mat2(c,-s,s,c)*q/radius;
  float face=cos(t*(1.2+r.y)+phase),projection=.12+.88*abs(face);
  float defocus=smoothstep(radius*.12,radius*.75,p_blur);
  float blurred=0.;if(defocus>0.){
   vec2 variance=radius*radius*vec2(projection*projection,1.)*.2+vec2(p_blur*p_blur+.4225);
   blurred=radius*radius*projection*.3/sqrt(variance.x*variance.y)*exp(-.5*dot(q*radius,q*radius/variance));
   blurred*=1.-smoothstep(2.8,3.5,length(q*radius/sqrt(variance)));
   if(defocus>=1.){float alpha=clamp(blurred*p_opacity,0.,1.);result=vec4(color*.78*alpha,alpha)+result*(1.-alpha);continue;}
  }
  vec2 pixelRadius=radius*vec2(projection,1.);
  float coverage=min(1.,pixelRadius.x/.65)*min(1.,pixelRadius.y/.65);
  vec2 filterScale=max(vec2(projection,1.),vec2(.65/radius));q/=filterScale;
  // Normalize each projected edge normal so blur has the same pixel width on every face.
  float diamond=(abs(q.x)+abs(q.y)-.85)/length(1./filterScale);
  float hexagon=max((abs(q.y)-.85)*filterScale.y,(abs(q.x)*.8660254+abs(q.y)*.5-.85)/length(vec2(.8660254,.5)/filterScale));
  float distance=mix(diamond,hexagon,step(.5,r.x));
  float aa=(.6+p_blur)/radius,alpha=(1.-smoothstep(-aa,aa,distance))*p_opacity*coverage;
  alpha*=pixelRadius.x*pixelRadius.y/((pixelRadius.x+p_blur)*(pixelRadius.y+p_blur));
  float bevel=exp(-abs(distance)/max(.025,aa)),facet=.52+.20*smoothstep(-aa,aa,q.x)*face+.16*smoothstep(-aa,aa,q.y)*sin(angle);
  // A narrow reflection sweeps across the face, rather than whitening the whole flake.
  float reflection=exp(-pow((q.x*.65+q.y*.35-sin(t*(1.2+r.y)+phase)*1.1)/max(.045,aa),2.));
  float glint=pow(max(0.,cos(t*(1.2+r.y)+phase-.45)),16.);
  float light=clamp(facet+bevel*.35,.18,1.1);
  vec3 foil=mix(color*light,vec3(max(max(color.r,color.g),color.b)),clamp((reflection*.75+bevel*.25)*glint*p_twinkle,0.,1.));
  vec4 sharp=vec4(foil*alpha,alpha),soft=vec4(color*.78,1.)*clamp(blurred*p_opacity,0.,1.);
  vec4 particle=mix(sharp,soft,defocus);result=particle+result*(1.-particle.a);
 }
 return result;
}
