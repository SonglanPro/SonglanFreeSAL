#include "reference-correction.glsl"

vec4 salEffect(vec2 uv){
    vec4 source=salSampleInput(uv);
    if(source.a<=0.0)return vec4(0.0);
    vec3 rgb=referenceLayerGrade(source.rgb/source.a,vec3(p_brightness,groupGradeOffset(p_contrast),groupGradeOffset(p_saturation)),
        p_hue,p_exposure,p_temperature,p_tint);
    rgb+=vec3(p_overlay_r,p_overlay_g,p_overlay_b)*p_overlay_strength;
    float alpha=source.a;
    return vec4(clamp(rgb*alpha,vec3(-65504.0),vec3(65504.0)),alpha);
}
