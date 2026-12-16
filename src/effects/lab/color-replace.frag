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
vec3 ccDecode(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));}
vec4 salEffect(vec2 uv){
  vec4 source=salSampleInput(uv);if(source.a<=0.)return vec4(0.);if(p_keepAmount==0.&&p_replaceAmount==0.)return source;
  vec3 lab=ccToLab(source.rgb/source.a),target=ccToLab(ccDecode(vec3(p_targetR,p_targetG,p_targetB))),replacement=ccToLab(ccDecode(vec3(p_replacementR,p_replacementG,p_replacementB))),delta=lab-target;
  float distance=sqrt(dot(delta.yz,delta.yz)+p_lightnessWeight*delta.x*delta.x),weight=1.-smoothstep(p_tolerance,p_tolerance+p_feather,distance);
  replacement.x=mix(replacement.x,lab.x,p_preserveLightness);lab.yz*=mix(1.,weight,p_keepAmount);lab=mix(lab,replacement,p_replaceAmount*weight);
  return ccFinish(ccFromLab(lab),source.a);
}
