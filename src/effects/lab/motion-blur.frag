// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SAL Studio contributors
vec4 salEffect(vec2 uv){
    vec4 now=salSampleInput(uv);
    if(!uHistoryValid||p_strength<=0.)return now;
    vec4 past=salSamplePrevious(uv);
    // 以帧为单位设置指数衰减的半衰期。强度为 1 时仍持续吸收新帧。
    float halfLife=p_strength*(.4+3.2*p_strength*p_strength);
    return mix(now,past,exp2(-1./halfLife));
}
