#include "reference-lut.glsl"

void main(){
    vec4 source=IMG_NORM_PIXEL(inputImage,isf_FragNormCoord);
    if(source.a<=0.0){gl_FragColor=vec4(0.0);return;}
    vec3 linear=clamp(source.rgb,0.0,1.0);
    vec3 color=sampleColorTable(linear,28.0);
    color+=(color-.18)*contrast;
    float luma=dot(color,vec3(.2126,.7152,.0722));
    color+=(color-luma)*saturation;
    color+=fade*.10*(1.0-smoothstep(0.0,.6,luma));
    vec3 tint=vec3(tint_r,tint_g,tint_b);
    vec3 tintLinear=mix(tint/12.92,pow((tint+.055)/1.055,vec3(2.4)),step(vec3(.04045),tint));
    color=max(color*tintLinear,vec3(0.0))+source.rgb-linear;
    gl_FragColor=vec4(clamp(color,vec3(-65000.0),vec3(65000.0))*source.a,source.a);
}
