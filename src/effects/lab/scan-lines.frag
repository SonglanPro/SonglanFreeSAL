// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SAL Studio contributors
vec4 salEffect(vec2 uv){
    vec4 pixel=salSampleInput(uv);
    float angle=radians(p_angle);
    float row=dot(uv*uResolution,vec2(sin(angle),cos(angle)));
    float phase=6.2831853*((row-.5)/p_period-uTime*p_speed);
    float mask=.5+.5*cos(phase);
    pixel.rgb*=1.-.72*p_strength*mask*mask;
    return pixel;
}
