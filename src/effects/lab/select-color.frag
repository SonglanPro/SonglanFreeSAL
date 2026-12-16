#include "reference-keying.glsl"

vec4 salEffect(vec2 uv){
    vec4 source=salSampleInput(uv);
    if(source.a<=0.0)return vec4(0.0);
    vec4 choices[10]=vec4[10](vec4(p_color1_r,p_color1_g,p_color1_b,p_color1_enabled),vec4(p_color2_r,p_color2_g,p_color2_b,p_color2_enabled),
        vec4(p_color3_r,p_color3_g,p_color3_b,p_color3_enabled),vec4(p_color4_r,p_color4_g,p_color4_b,p_color4_enabled),
        vec4(p_color5_r,p_color5_g,p_color5_b,p_color5_enabled),vec4(p_color6_r,p_color6_g,p_color6_b,p_color6_enabled),
        vec4(p_color7_r,p_color7_g,p_color7_b,p_color7_enabled),vec4(p_color8_r,p_color8_g,p_color8_b,p_color8_enabled),
        vec4(p_color9_r,p_color9_g,p_color9_b,p_color9_enabled),vec4(p_color10_r,p_color10_g,p_color10_b,p_color10_enabled));
    vec3 inputColor=source.rgb/source.a,hsv=referenceHsv(inputColor);
    float matched=0.0;
    bool enabled=false;
    for(int i=0;i<10;i++)if(choices[i].a>.5){
        enabled=true;
        float distance=referenceKeyDistance(hsv,choices[i].rgb,.03,max(p_tolerance,.001));
        matched=max(matched,1.0-clamp(distance-1.0,0.0,1.0));
    }
    if(!enabled)return source;
    if(p_flip>.5)matched=1.0-matched;
    vec3 tint=vec3(p_tint_r,p_tint_g,p_tint_b);
    if(p_mode>.5)return vec4(mix(source.rgb,source.rgb*tint,matched),source.a);
    return vec4(source.rgb*tint,source.a)*matched;
}
