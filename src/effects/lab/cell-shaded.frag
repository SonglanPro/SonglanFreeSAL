// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SAL Studio contributors
vec4 salEffect(vec2 uv){
    vec4 src=salSampleInput(uv);
    if(src.a<=0.||p_strength<=0.)return src;
    vec3 center=src.rgb/src.a;
    float energy=0.;
    float weight=0.;
    for(int i=0;i<6;i++){
        if(float(i)>=p_rings)break;
        float scale=(float(i)+1.)/p_rings;
        for(int j=0;j<12;j++){
            if(float(j)>=p_angles)break;
            float a=6.2831853*(float(j)+.37*float(i))/p_angles;
            vec4 nearColor=salSampleInput(uv+vec2(cos(a),sin(a))*uTexel*(p_radius*scale));
            vec3 diff=nearColor.rgb-center*nearColor.a;
            energy+=dot(diff,diff)/(1.+scale);
            weight+=nearColor.a/(1.+scale);
        }
    }
    float line=sqrt(energy/max(weight,.001));
    return vec4(src.rgb*exp2(-2.6*p_strength*line),src.a);
}
