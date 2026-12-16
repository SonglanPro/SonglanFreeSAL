// Algorithm reference: PixiJS Filters src/ascii/ascii.frag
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
float cvCharacter(float n,vec2 p){vec2 q=floor(p*4.+2.5);if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(4.))))return 0.;return floor(mod(n/exp2(q.x+5.*q.y),2.));}
vec4 salEffect(vec2 uv){
 vec4 s=cvSample(uv);if(s.a<=0.||p_amount==0.)return s;
 vec2 pixel=uv*uResolution,cell=(floor(pixel/p_size)+.5)*p_size;
 vec4 sampleColor=cvSample(cell/uResolution);float y=cvLuma(cvSdr(sampleColor));float n=65536.;
 if(y>.2)n=65600.;if(y>.3)n=332772.;if(y>.4)n=15255086.;if(y>.5)n=23385164.;if(y>.6)n=15252014.;if(y>.7)n=13199452.;if(y>.8)n=11512810.;
 float glyph=cvCharacter(n,mod(pixel,p_size)/p_size*2.-1.);
 vec3 encoded=mix(vec3(p_red,p_green,p_blue),cvSdr(sampleColor),p_colorize)*glyph;
 return cvFinish(mix(cvStraight(s),cvStyle(s,encoded),p_amount),s.a);
}
