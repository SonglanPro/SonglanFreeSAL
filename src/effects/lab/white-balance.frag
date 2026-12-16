#include "reference-correction.glsl"

vec4 salEffect(vec2 uv){
    vec4 source=salSampleInput(uv);
    if(source.a<=0.0)return vec4(0.0);
    vec3 adjusted=referenceWhiteBalance(source.rgb/source.a,p_temperature,p_tint,p_preserve>.5);
    return vec4(adjusted*source.a,source.a);
}
