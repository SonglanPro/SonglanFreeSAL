#include "reference-correction.glsl"

float centerNoise(vec2 p){return fract(sin(dot(p,vec2(12.9898005,78.2330017)))*43758.5469);}
vec4 salEffect(vec2 uv){
    vec4 source=salSampleInput(uv);
    if(source.a<=0.0)return vec4(0.0);
    vec2 distanceFromCenter=uv-(vec2(p_center_x,p_center_y)*.5+.5);
    distanceFromCenter.x*=uResolution.x/uResolution.y;
    float noise=(centerNoise(uv)+.5*centerNoise(2.3*uv+17.0)+.25*centerNoise(.7*uv+31.0))*.571428597-.5;
    float softness=p_softness*(1.0+.1*noise);
    float distance=max(0.0,length(distanceFromCenter)-p_radius+.5*softness);
    float fade=distance/(.25*softness+.001),weight=exp(-fade*fade);
    float opacity=weight*weight*(3.0-2.0*weight);
    if(p_invert>.5)opacity=1.0-opacity;
    vec3 adjusted=referenceColorCorrection(source.rgb/source.a,p_brightness,p_contrast,p_saturation);
    return vec4(mix(source.rgb,adjusted*source.a,opacity*p_opacity),source.a);
}
