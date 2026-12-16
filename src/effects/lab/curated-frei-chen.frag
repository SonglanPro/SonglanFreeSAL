// Algorithm reference: Three.js examples/jsm/shaders/FreiChenShader.js; SAL sRGB luma, zero-energy guard and preserved alpha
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
vec4 salEffect(vec2 uv){vec4 s=cvSample(uv);if(s.a<=0.||p_amount==0.)return s;mat3 I;
 for(int x=0;x<3;x++){for(int y=0;y<3;y++){I[x][y]=cvLuma(cvSdr(cvSample(uv+vec2(float(x-1),float(y-1))*p_radius/uResolution)));}}
 mat3 G[9];
 G[0]=mat3(.3535533905932738,0.,-.3535533905932738,.5,0.,-.5,.3535533905932738,0.,-.3535533905932738);
 G[1]=mat3(.3535533905932738,.5,.3535533905932738,0.,0.,0.,-.3535533905932738,-.5,-.3535533905932738);
 G[2]=mat3(0.,.3535533905932738,-.5,-.3535533905932738,0.,.3535533905932738,.5,-.3535533905932738,0.);
 G[3]=mat3(.5,-.3535533905932738,0.,-.3535533905932738,0.,.3535533905932738,0.,.3535533905932738,-.5);
 G[4]=mat3(0.,-.5,0.,.5,0.,.5,0.,-.5,0.);
 G[5]=mat3(-.5,0.,.5,0.,0.,0.,.5,0.,-.5);
 G[6]=mat3(1.,-2.,1.,-2.,4.,-2.,1.,-2.,1.)/6.;
 G[7]=mat3(-2.,1.,-2.,1.,4.,1.,-2.,1.,-2.)/6.;G[8]=mat3(1.,1.,1.,1.,1.,1.,1.,1.,1.)/3.;
 float M=0.,S=0.;for(int i=0;i<9;i++){float value=dot(G[i][0],I[0])+dot(G[i][1],I[1])+dot(G[i][2],I[2]);float energy=value*value;S+=energy;if(i<4)M+=energy;}
 float edge=S<=1e-8?0.:sqrt(clamp(M/S,0.,1.));edge=clamp((edge-p_threshold)*p_gain,0.,1.);if(p_invert>=.5)edge=1.-edge;
 return cvFinish(mix(cvStraight(s),cvStyle(s,vec3(edge)),p_amount),s.a);
}
