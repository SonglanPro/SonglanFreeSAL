// SAL curated color tools, 2026-10-24. Linear-sRGB, premultiplied RGBA.
// Sources/adaptations: licenses/third-party/curated-shaders/color/README.md.
// Neutral returns the original sample; the host owns exact mix=0 bypass.
vec4 ccFinish(vec3 c,float alpha){return vec4(clamp(c,vec3(-65000.),vec3(65000.))*alpha,alpha);}
// MIT Copyright (c) 2020 Bjorn Ottosson; 2021 linear-sRGB matrices.
vec3 ccToLab(vec3 c){
  vec3 lms=vec3(dot(c,vec3(.4122214708,.5363325363,.0514459929)),dot(c,vec3(.2119034982,.6806995451,.1073969566)),dot(c,vec3(.0883024619,.2817188376,.6299787005)));
  lms=sign(lms)*pow(abs(lms),vec3(1./3.));
  return vec3(dot(lms,vec3(.2104542553,.7936177850,-.0040720468)),dot(lms,vec3(1.9779984951,-2.4285922050,.4505937099)),dot(lms,vec3(.0259040371,.7827717662,-.8086757660)));
}
vec3 ccFromLab(vec3 lab){
  vec3 lms=vec3(lab.x+.3963377774*lab.y+.2158037573*lab.z,lab.x-.1055613458*lab.y-.0638541728*lab.z,lab.x-.0894841775*lab.y-1.2914855480*lab.z);
  lms=lms*lms*lms;
  return vec3(dot(lms,vec3(4.0767416621,-3.3077115913,.2309699292)),dot(lms,vec3(-1.2684380046,2.6097574011,-.3413193965)),dot(lms,vec3(-.0041960863,-.7034186147,1.7076147010)));
}
bool ccInGamut(vec3 c){return all(greaterThanEqual(c,vec3(0.)))&&all(lessThanEqual(c,vec3(1.)));}
vec4 salEffect(vec2 uv){
  vec4 source=salSampleInput(uv);if(source.a<=0.)return vec4(0.);
  if(p_saturation==1.&&p_vibrance==0.&&p_sdrProtect==0.)return source;
  vec3 c=source.rgb/source.a,lab=ccToLab(c);float chroma=length(lab.yz);
  if(chroma>1e-5*max(1.,abs(lab.x))){
    float multiplier=max(0.,p_saturation+p_vibrance*(1.-clamp(chroma/.4,0.,1.)));
    multiplier=mix(multiplier,1.,p_highlightProtect*smoothstep(.65,1.,lab.x));lab.yz*=multiplier;c=ccFromLab(lab);
  }else if(p_sdrProtect==0.||ccInGamut(c))return source;
  if(p_sdrProtect>0.&&!ccInGamut(c)){
    lab.x=clamp(lab.x,0.,1.);
    float lo=0.,hi=1.;for(int i=0;i<12;i++){float mid=(lo+hi)*.5;if(ccInGamut(ccFromLab(vec3(lab.x,lab.yz*mid))))lo=mid;else hi=mid;}
    vec3 bounded=clamp(ccFromLab(vec3(lab.x,lab.yz*lo)),0.,1.);c=mix(c,bounded,p_sdrProtect);
  }
  return ccFinish(c,source.a);
}
