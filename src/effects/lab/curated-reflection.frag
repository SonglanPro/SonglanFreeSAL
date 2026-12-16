// Algorithm reference: PixiJS Filters src/reflection/reflection.frag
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
vec4 salEffect(vec2 uv){vec4 s=cvSample(uv);if(p_boundary<=0.||(p_mirror<.5&&p_amplitude==0.&&p_fade==0.))return s;
 float rad=p_angle*CV_PI/180.;float ca=cos(rad),sa=sin(rad);
 vec2 tangent=vec2(ca,sa),normal=vec2(-sa,ca);
 vec2 res=max(uResolution,vec2(1.));
 float span=abs(normal.x)*res.x+abs(normal.y)*res.y;
 vec2 p=uv*res;
 float signedDist=dot(p-.5*res,normal)-(p_boundary-.5)*span;
 if(signedDist>=0.)return s;
 float d=-signedDist;
 float depth=clamp(d/max(p_boundary*span,1e-4),0.,1.);
 vec2 refl=p;if(p_mirror>=.5)refl+=2.*d*normal;
 refl+=tangent*(cos(d/p_wavelength*2.*CV_PI+mod(uTime,4096.)*p_speed)*p_amplitude*depth);
 return cvClean(cvGeo(refl/res)*(1.-p_fade*depth));
}
