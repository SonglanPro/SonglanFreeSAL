#include "reference-lut.glsl"

void main(){
    vec4 c=IMG_THIS_NORM_PIXEL(inputImage);
    if(mode<.5||contribution<=0.0||c.a<=0.0){gl_FragColor=vec4(c.rgb*c.a,c.a);return;}
    vec3 linear=clamp(c.rgb,0.0,1.0);
    gl_FragColor=vec4(mix(linear,sampleColorTable(linear,mode),contribution)*c.a,c.a);
}
