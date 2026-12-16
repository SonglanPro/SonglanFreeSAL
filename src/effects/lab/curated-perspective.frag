// Algorithm reference: glfx.js src/filters/warp/perspective.js and matrixwarp.js; SAL independently derived guarded homography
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
float cvCross(vec2 a,vec2 b){return a.x*b.y-a.y*b.x;}
vec4 salEffect(vec2 uv){vec4 s=cvSample(uv);if(p_amount==0.)return s;
 vec2 a=vec2(p_blx,p_bly),b=vec2(p_brx,p_bry),c=vec2(p_trx,p_try),d=vec2(p_tlx,p_tly),ab=b-a,bc=c-b,cd=d-c,da=a-d;
 if(cvCross(ab,bc)<=1e-6||cvCross(bc,cd)<=1e-6||cvCross(cd,da)<=1e-6||cvCross(da,ab)<=1e-6)return s;
 float area=.5*(cvCross(a,b)+cvCross(b,c)+cvCross(c,d)+cvCross(d,a));if(area<=1e-5)return s;
 vec2 dx1=b-c,dx2=d-c,dx3=a-b+c-d;float denominator=cvCross(dx1,dx2);if(abs(denominator)<1e-6)return s;
 float g=cvCross(dx3,dx2)/denominator,h=cvCross(dx1,dx3)/denominator;
 mat3 H=mat3(vec3(b-a+g*b,g),vec3(d-a+h*d,h),vec3(a,1.));if(abs(determinant(H))<1e-6)return s;
 vec3 projected=inverse(H)*vec3(uv,1.);vec4 warped=abs(projected.z)<1e-6?vec4(0.):cvGeo(projected.xy/projected.z);
 return cvClean(mix(s,warped,p_amount));
}
