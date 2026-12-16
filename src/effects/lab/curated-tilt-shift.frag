// Algorithm reference: PixiJS Filters src/tilt-shift; SAL independent symmetric 2D Gaussian kernel
// SAL adaptations: linear-sRGB premultiplied RGBA, finite HDR, extended edge pixels.
// Upstream notices: licenses/third-party/curated-shaders/visual/README.md and LICENSE files.
const float CV_PI=3.141592653589793;
vec4 cvClean(vec4 c){float a=clamp(c.a,0.,1.);if(a<=0.)return vec4(0.);return vec4(clamp(c.rgb,vec3(-65000.*a),vec3(65000.*a)),a);}
vec4 cvSample(vec2 uv){vec2 edge=.5/uResolution;return cvClean(salSampleInput(clamp(uv,edge,1.-edge)));}
vec3 cvStraight(vec4 c){return c.a>0.?clamp(c.rgb,vec3(-65000.*c.a),vec3(65000.*c.a))/c.a:vec3(0.);}
vec4 cvFinish(vec3 c,float a){return a>0.?vec4(clamp(c,vec3(-65000.),vec3(65000.))*a,a):vec4(0.);}
float cvEncode1(float c){float a=abs(c);return sign(c)*(a<=.0031308?12.92*a:1.055*pow(a,1./2.4)-.055);}
float cvDecode1(float c){float a=abs(c);return sign(c)*(a<=.04045?a/12.92:pow((a+.055)/1.055,2.4));}
vec3 cvEncode(vec3 c){return vec3(cvEncode1(c.r),cvEncode1(c.g),cvEncode1(c.b));}
vec3 cvDecode(vec3 c){return vec3(cvDecode1(c.r),cvDecode1(c.g),cvDecode1(c.b));}
float cvLuma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 cvSdr(vec4 c){return cvEncode(clamp(cvStraight(c),0.,1.));}
vec3 cvStyle(vec4 source,vec3 encoded){vec3 original=cvStraight(source);return cvDecode(clamp(encoded,0.,1.))+original-clamp(original,0.,1.);}
vec4 salEffect(vec2 uv){vec4 s=cvSample(uv);if(p_radius==0.)return s;float a=radians(p_angle);vec2 delta=(uv-vec2(p_centerx,p_centery))*uResolution;
 float d=dot(delta,vec2(-sin(a),cos(a)))/min(uResolution.x,uResolution.y);
 float radius=p_radius*(1.65+.35*sign(d))*pow(smoothstep(p_focus,p_focus+max(.002,p_transition),abs(d)),1.28);if(radius<.01)return s;
 int q=int(clamp(round(p_quality),2.,8.))*8;float weights=1.;vec4 sum=s;
 for(int i=0;i<64;i++){if(i>=q)break;float n=float(i)+.5,location=sqrt(n/float(q)),angle=n*2.39996323;vec2 offset=vec2(cos(angle),sin(angle))*location*radius;float w=1.-smoothstep(.73,1.,location);sum+=cvSample(uv+offset/uResolution)*w;weights+=w;}
 return cvClean(sum/max(weights,1e-6));
}
