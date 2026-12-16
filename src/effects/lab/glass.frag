// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SAL Studio contributors
vec4 salEffect(vec2 uv){
    vec4 base=salSampleInput(uv);
    if(uv.x>=p_split)return base;
    vec2 tile=vec2(p_width,p_height);
    vec2 local=fract(uv*uResolution/tile)*2.-1.;
    vec2 bevel=local*(.3+.7*abs(local));
    vec2 offset=bevel*p_amplitude*uTexel;
    vec4 front=salSampleInput(uv-offset);
    vec4 bounce=salSampleInput(uv+offset+p_reflection*uTexel*vec2(1.,-1.));
    float rim=max(abs(local.x),abs(local.y));
    vec4 result=mix(front,bounce,.34*smoothstep(.5,1.,rim)*p_reflection/(1.+p_reflection));
    result.rgb=mix(result.rgb,vec3(.60,.87,1.)*result.a,p_tint*(.25+.75*rim));
    return result;
}
