// Original 2D point illumination. Layer-aware shadows are composed by point-light.ts.
const float pointLightHeight=.6;
vec2 pointSource(){return vec2(p_source_x,1.-p_source_y);}
vec3 pointColor(){vec3 c=vec3(p_red,p_green,p_blue);return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));}
float pointAttenuation(vec2 uv,float depth){
 vec2 delta=(uv-pointSource())*uResolution/min(uResolution.x,uResolution.y);
 float distanceSquared=dot(delta,delta)+pow(pointLightHeight+depth,2.);
 return pow(p_range*p_range/(p_range*p_range+distanceSquared),1.5);
}
vec3 pointGlow(vec2 uv){
 vec2 delta=(uv-pointSource())*uResolution/min(uResolution.x,uResolution.y);float d=dot(delta,delta);
 return pointColor()*p_intensity*p_glow*(2.*exp(-d/.00016)+.2*exp(-d/.006));
}
vec2 pointEdgeStep(vec2 uv){
 vec2 delta=(pointSource()-uv)*uResolution;
 return delta/max(length(delta),1.)/uResolution*(p_rim_width*min(uResolution.x,uResolution.y)/4320.);
}
float pointEdgeWeight(float alpha,float difference){return smoothstep(0.,.05+.4*p_rim_softness,difference/(4.*max(alpha,1.e-5)));}
vec4 salEffect(vec2 uv){
 vec4 source=salSampleInput(uv);float weight=min(p_intensity,1.)*p_opacity;
 float rim=0.;
 if(p_rim_enabled>=.5&&p_rim>0.&&p_intensity>0.&&source.a>0.){
  vec2 stepUv=pointEdgeStep(uv);
  for(int i=1;i<=4;i++){
   vec2 p=uv+stepUv*float(i);
   float coverage=any(lessThan(p,vec2(0.)))||any(greaterThan(p,vec2(1.)))?0.:salSampleInput(p).a;
   rim+=max(source.a-coverage-source.a/1024.,0.);
  }
  rim=pointEdgeWeight(source.a,rim)*2.*p_rim;
 }
 vec3 factor=vec3(1.-(1.-p_ambient)*weight)+pointColor()*p_intensity*p_opacity*pointAttenuation(uv,0.)*(1.+rim);
 return vec4(source.rgb*factor+source.a*pointGlow(uv)*p_opacity,source.a);
}
