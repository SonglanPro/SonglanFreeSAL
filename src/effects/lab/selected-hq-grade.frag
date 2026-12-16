// SweetFX LGG/Vibrance/exposure math (MIT), with declared linear HDR extensions.
// Bradford chromatic adaptation and CIE daylight-locus polynomials are independent standard-equation implementations.
// No random/time state, no gamma round-trip, no upper RGB clipping. See licenses/hlsl-selected-sources.md.
vec3 hqSignedPower(vec3 v,vec3 exponent){return sign(v)*pow(abs(v),exponent);}
vec3 hqDaylightXYZ(float kelvin,float tint){
  float inv=1./kelvin;
  float x=kelvin<=7000.?-4.607e9*inv*inv*inv+2.9678e6*inv*inv+99.11*inv+.244063:
    -2.0064e9*inv*inv*inv+1.9018e6*inv*inv+247.48*inv+.237040;
  float y=-3.*x*x+2.87*x-.275+tint;
  return vec3(x/y,1.,(1.-x-y)/y);
}
vec3 hqBradford(vec3 xyz){return vec3(dot(vec3(.8951,.2664,-.1614),xyz),dot(vec3(-.7502,1.7135,.0367),xyz),dot(vec3(.0389,-.0685,1.0296),xyz));}
vec3 hqBradfordInverse(vec3 lms){return vec3(dot(vec3(.9869929,-.1470543,.1599627),lms),dot(vec3(.4323053,.5183603,.0492912),lms),dot(vec3(-.0085287,.0400428,.9684867),lms));}
vec3 hqWhiteBalance(vec3 c){
  vec3 xyz=vec3(dot(vec3(.4124564,.3575761,.1804375),c),dot(vec3(.2126729,.7151522,.0721750),c),dot(vec3(.0193339,.1191920,.9503041),c));
  vec3 balance=hqBradford(hqDaylightXYZ(6504.,0.))/hqBradford(hqDaylightXYZ(p_temperature,p_tint));
  xyz=hqBradfordInverse(hqBradford(xyz)*balance);
  return vec3(dot(vec3(3.2404542,-1.5371385,-.4985314),xyz),dot(vec3(-.9692660,1.8760108,.0415560),xyz),dot(vec3(.0556434,-.2040259,1.0572252),xyz));
}
vec4 salEffect(vec2 uv){
  vec4 source=salSampleInput(uv);
  if(source.a<=0.)return vec4(0.);
  vec3 lift=vec3(p_liftRed,p_liftGreen,p_liftBlue);
  vec3 gamma=vec3(p_gammaRed,p_gammaGreen,p_gammaBlue);
  vec3 gain=vec3(p_gainRed,p_gainGreen,p_gainBlue);
  // Exact neutral return also avoids an unnecessary unpremultiply/multiply rounding.
  if(p_exposure==0.&&p_temperature==6504.&&p_tint==0.&&p_contrast==1.&&p_saturation==1.&&p_vibrance==0.&&all(equal(lift,vec3(1.)))&&all(equal(gamma,vec3(1.)))&&all(equal(gain,vec3(1.))))return source;
  vec3 c=source.rgb/source.a;
  c*=exp2(p_exposure);
  if(p_temperature!=6504.||p_tint!=0.)c=hqWhiteBalance(c);
  if(p_contrast!=1.)c=p_pivot*hqSignedPower(c/p_pivot,vec3(p_contrast));
  // Original LiftGammaGain order and formula; upper saturates deliberately omitted for HDR.
  c=c*(vec3(1.5)-.5*lift)+.5*lift-.5;
  c*=gain;
  if(any(notEqual(gamma,vec3(1.))))c=hqSignedPower(c,vec3(1.)/gamma);
  const vec3 lumaCoefficients=vec3(.212656,.715158,.072186);
  float luma=dot(c,lumaCoefficients);
  c=mix(vec3(luma),c,p_saturation);
  if(p_vibrance!=0.){
    luma=dot(c,lumaCoefficients);
    float saturation=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
    // SweetFX Vibrance, equal RGB balance; HDR uses relative chroma to keep the weight bounded.
    saturation/=max(1.,max(abs(c.r),max(abs(c.g),abs(c.b))));
    float weight=1.+p_vibrance*(1.-sign(p_vibrance)*saturation);
    c=mix(vec3(luma),c,weight);
  }
  // RGBA16F can store finite values up to 65504; retain HDR rather than clipping at 1.
  return vec4(clamp(c*source.a,vec3(-65504.),vec3(65504.)),source.a);
}
