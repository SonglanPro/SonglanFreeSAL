// Reuse the Bradford/CIE daylight equations from selected-hq-grade.frag.
vec3 temperatureDaylight(float kelvin){
  float inv=1./kelvin;
  float x=kelvin<=7000.?-4.607e9*inv*inv*inv+2.9678e6*inv*inv+99.11*inv+.244063:
    -2.0064e9*inv*inv*inv+1.9018e6*inv*inv+247.48*inv+.237040;
  float y=-3.*x*x+2.87*x-.275;
  return vec3(x/y,1.,(1.-x-y)/y);
}
vec3 temperatureBradford(vec3 xyz){return vec3(dot(vec3(.8951,.2664,-.1614),xyz),dot(vec3(-.7502,1.7135,.0367),xyz),dot(vec3(.0389,-.0685,1.0296),xyz));}
vec3 temperatureInverse(vec3 lms){return vec3(dot(vec3(.9869929,-.1470543,.1599627),lms),dot(vec3(.4323053,.5183603,.0492912),lms),dot(vec3(-.0085287,.0400428,.9684867),lms));}
vec4 salEffect(vec2 uv){
  vec4 source=salSampleInput(uv);
  if(p_temperature==0.)return source;
  if(source.a<=0.)return vec4(0.);
  float kelvin=p_temperature<0.?mix(6504.,4000.,-p_temperature*.01):mix(6504.,12000.,p_temperature*.01);
  vec3 c=source.rgb/source.a;
  vec3 xyz=vec3(dot(vec3(.4124564,.3575761,.1804375),c),dot(vec3(.2126729,.7151522,.0721750),c),dot(vec3(.0193339,.1191920,.9503041),c));
  vec3 balance=temperatureBradford(temperatureDaylight(6504.))/temperatureBradford(temperatureDaylight(kelvin));
  xyz=temperatureInverse(temperatureBradford(xyz)*balance);
  c=vec3(dot(vec3(3.2404542,-1.5371385,-.4985314),xyz),dot(vec3(-.9692660,1.8760108,.0415560),xyz),dot(vec3(.0556434,-.2040259,1.0572252),xyz));
  return vec4(clamp(c*source.a,vec3(-65504.),vec3(65504.)),source.a);
}
