// Algorithm reference: glfx.js src/filters/fun/hexagonalpixelate.js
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
vec4 salEffect(vec2 uv){vec4 s=cvSample(uv);if(p_size<=1.||p_amount==0.)return s;vec2 center=vec2(p_centerx,p_centery),t=(uv-center)*uResolution/p_size;t.y/=.866025404;t.x-=t.y*.5;
 vec2 a=fract(t.x)+fract(t.y)<1.?floor(t):ceil(t),b=vec2(ceil(t.x),floor(t.y)),c=vec2(floor(t.x),ceil(t.y));
 vec3 v=vec3(t,1.-t.x-t.y),va=vec3(a,1.-a.x-a.y),vb=vec3(b,1.-b.x-b.y),vc=vec3(c,1.-c.x-c.y);float da=length(v-va),db=length(v-vb),dc=length(v-vc);vec2 chosen=da<db?(da<dc?a:c):(db<dc?b:c);
 chosen.x+=chosen.y*.5;chosen.y*=.866025404;return cvClean(mix(s,cvGeo(center+chosen*p_size/uResolution),p_amount));
}
