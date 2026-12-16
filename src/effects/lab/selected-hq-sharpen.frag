// AMD FidelityFX CAS, MIT. See licenses/hlsl-amd-cas.txt and hlsl-selected-sources.md.
// CasFilter(noScaling=true): CAS_BETTER_DIAGONALS + CAS_SLOW + CAS_GO_SLOWER.
// Input/output are already linear premultiplied; CAS operates on straight linear RGB.
vec3 hqCasTap(vec2 uv, vec2 offset, vec3 center, float alpha) {
  vec2 pos=clamp(uv+offset*uTexel,.5*uTexel,vec2(1.)-.5*uTexel);
  vec4 s=salSampleInput(pos);
  vec3 color=s.a>0.?s.rgb/s.a:center;
  // Coverage-aware extension: a missing/low-coverage neighbour cannot inject black.
  return mix(center,color,clamp(s.a/alpha,0.,1.));
}
vec4 salEffect(vec2 uv) {
  vec4 source=salSampleInput(uv);
  if(source.a<=0.)return vec4(0.);
  if(p_amount<=0.)return source;
  vec3 e=source.rgb/source.a;
  // Original CAS is normalized SDR. Keep HDR and negative working pixels intact.
  if(any(greaterThan(e,vec3(1.)))||any(lessThan(e,vec3(0.))))return source;
  vec3 a=hqCasTap(uv,vec2(-1,-1),e,source.a),b=hqCasTap(uv,vec2(0,-1),e,source.a);
  vec3 c=hqCasTap(uv,vec2(1,-1),e,source.a),d=hqCasTap(uv,vec2(-1,0),e,source.a);
  vec3 f=hqCasTap(uv,vec2(1,0),e,source.a),g=hqCasTap(uv,vec2(-1,1),e,source.a);
  vec3 h=hqCasTap(uv,vec2(0,1),e,source.a),i=hqCasTap(uv,vec2(1,1),e,source.a);
  vec3 mn=min(min(min(d,e),min(f,b)),h),mx=max(max(max(d,e),max(f,b)),h);
  mn+=min(mn,min(min(a,c),min(g,i)));
  mx+=max(mx,max(max(a,c),max(g,i)));
  // mx=0 is the all-black limit: zero weight, rather than 0/0.
  vec3 amp=sqrt(clamp(min(mn,vec3(2.)-mx)/max(mx,vec3(1e-20)),0.,1.));
  float peak=-1./(8.-3.*p_sharpness);
  vec3 w=amp*peak;
  vec3 filtered=clamp(((b+d+f+h)*w+e)/(vec3(1.)+4.*w),0.,1.);
  return vec4(mix(e,filtered,p_amount)*source.a,source.a);
}
