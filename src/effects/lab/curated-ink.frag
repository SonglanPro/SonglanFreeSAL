// Algorithm reference: glfx.js src/filters/fun/ink.js; SAL controllable signed strength
// SAL adaptations: linear-sRGB premultiplied RGBA, finite HDR, transparent boundaries.
// Upstream notices: licenses/third-party/curated-shaders/visual/README.md and LICENSE files.
const float CV_PI=3.141592653589793;
vec4 cvClean(vec4 c){float a=clamp(c.a,0.,1.);if(a<=0.)return vec4(0.);return vec4(clamp(c.rgb,vec3(-65000.*a),vec3(65000.*a)),a);}
vec4 cvSample(vec2 uv){return cvClean(salSampleInput(clamp(uv,vec2(0.),vec2(1.))));}
vec4 cvGeo(vec2 uv){if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return vec4(0.);return cvSample(uv);}
vec3 cvStraight(vec4 c){return c.a>0.?clamp(c.rgb,vec3(-65000.*c.a),vec3(65000.*c.a))/c.a:vec3(0.);}
vec4 cvFinish(vec3 c,float a){return a>0.?vec4(clamp(c,vec3(-65000.),vec3(65000.))*a,a):vec4(0.);}
float cvEncode1(float c){float a=abs(c);return sign(c)*(a<=.0031308?12.92*a:1.055*pow(a,1./2.4)-.055);}
float cvDecode1(float c){float a=abs(c);return sign(c)*(a<=.04045?a/12.92:pow((a+.055)/1.055,2.4));}
vec3 cvEncode(vec3 c){return vec3(cvEncode1(c.r),cvEncode1(c.g),cvEncode1(c.b));}
vec3 cvDecode(vec3 c){return vec3(cvDecode1(c.r),cvDecode1(c.g),cvDecode1(c.b));}
float cvLuma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 cvSdr(vec4 c){return cvEncode(clamp(cvStraight(c),0.,1.));}
vec3 cvStyle(vec4 source,vec3 encoded){vec3 original=cvStraight(source);return cvDecode(clamp(encoded,0.,1.))+original-clamp(original,0.,1.);}
vec4 salEffect(vec2 uv){vec4 s=cvSample(uv);if(s.a<=0.||p_amount==0.||p_strength==0.)return s;vec3 big=vec3(0.),small=vec3(0.);
 for(int y=-2;y<=2;y++){for(int x=-2;x<=2;x++){vec3 c=cvSdr(cvSample(uv+vec2(float(x),float(y))*p_radius/uResolution));big+=c;if(abs(x)+abs(y)<=1)small+=c;}}
 vec3 edge=max(big/25.-small/5.,vec3(0.));float ink=dot(edge,edge)*p_strength*32.;
 return cvFinish(mix(cvStraight(s),cvStyle(s,cvSdr(s)-ink),p_amount),s.a);
}
