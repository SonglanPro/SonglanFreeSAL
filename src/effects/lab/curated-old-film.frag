// Algorithm reference: PixiJS Filters src/old-film/old-film.frag; deterministic SAL texture timing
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
float cvHash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
vec4 salEffect(vec2 uv){vec4 s=cvSample(uv);if(s.a<=0.||(p_sepia==0.&&p_noise==0.&&p_scratch==0.&&p_vignette==0.))return s;
 vec3 c=cvSdr(s),sepia=vec3(dot(c,vec3(.393,.769,.189)),dot(c,vec3(.349,.686,.168)),dot(c,vec3(.272,.534,.131)));c=mix(c,sepia,p_sepia);
 float frame=floor(mod(uTime,4096.)*p_rate),seed=p_seed+frame;vec2 pixel=floor(uv*uResolution);
 c+=(cvHash(pixel+vec2(seed,seed*.731))-.5)*2.*p_noise;
 float band=floor(pixel.x/(p_width*8.)),scratchActive=step(1.-p_density,cvHash(vec2(band,seed))),lineCenter=(band+cvHash(vec2(seed,band+7.)))*p_width*8.;
 float line=1.-smoothstep(p_width*.25,p_width*.75,abs(pixel.x-lineCenter));c+=p_scratch*scratchActive*line*(.5+.5*cvHash(vec2(floor(pixel.y/16.),seed)));
 float v=smoothstep(.2,.75,length(uv-.5));c*=1.-p_vignette*v;
 return cvFinish(cvStyle(s,c),s.a);
}
