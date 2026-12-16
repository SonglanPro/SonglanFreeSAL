// Algorithm reference: glfx.js src/filters/fun/colorhalftone.js; SAL finite CMYK and multiplicative ink reconstruction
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
float cvDotPattern(vec2 pixel,float a){vec2 q=vec2(cos(a)*pixel.x-sin(a)*pixel.y,sin(a)*pixel.x+cos(a)*pixel.y)*CV_PI/p_size;return sin(q.x)*sin(q.y)*4.;}
vec4 salEffect(vec2 uv){vec4 s=cvSample(uv);if(s.a<=0.||p_amount==0.)return s;vec3 cmy=1.-cvSdr(s);float k=min(cmy.x,min(cmy.y,cmy.z)),denominator=1.-k;
 cmy=denominator<=1e-6?vec3(0.):(cmy-k)/denominator;float a=radians(p_angle);vec2 pixel=(uv-.5)*uResolution;
 cmy=clamp(cmy*10.-3.+vec3(cvDotPattern(pixel,a+CV_PI/12.),cvDotPattern(pixel,a+5.*CV_PI/12.),cvDotPattern(pixel,a)),0.,1.);
 k=clamp(k*10.-5.+cvDotPattern(pixel,a+CV_PI/4.),0.,1.);vec3 target=(1.-cmy)*(1.-k);
 return cvFinish(mix(cvStraight(s),cvStyle(s,target),p_amount),s.a);
}
