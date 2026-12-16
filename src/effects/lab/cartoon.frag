// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SAL Studio contributors
vec4 salEffect(vec2 uv){
    vec4 src=salSampleInput(uv);
    if(src.a<=0.||p_strength<=0.)return src;
    vec3 rgb=max(src.rgb/src.a,vec3(0.));
    float peak=max(rgb.r,max(rgb.g,rgb.b));
    float floorRgb=min(rgb.r,min(rgb.g,rgb.b));
    float span=peak-floorRgb;
    float steps=max(1.,round(p_values));
    float light=round(sqrt(peak)*steps)/steps;
    vec3 ink=vec3(1.);
    if(span>1e-6){
        vec3 n=(rgb-floorRgb)/span;
        float sector=peak==rgb.r?n.g-n.b:(peak==rgb.g?2.+n.b-n.r:4.+n.r-n.g);
        float bins=max(1.,round(p_hues));
        float h=round(sector*bins/6.)*6./bins;
        vec3 wheel=abs(mod(vec3(h,h+4.,h+2.),6.)-3.);
        ink=mix(ink,clamp(wheel-1.,0.,1.),span/peak);
    }
    return vec4(mix(src.rgb,ink*(light*light*src.a),p_strength),src.a);
}
