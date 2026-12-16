// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SAL Studio contributors
vec4 salEffect(vec2 uv){
    vec2 radial=(uv-vec2(p_centerx,p_centery))*uResolution;
    float radius=length(radial);
    float period=radius/p_wavelength;
    float height=sin(6.2831853*period-uTime*p_speed)*smoothstep(0.,.25,period);
    vec2 wave=radial*(p_amplitude*height/max(radius,.001));
    return salSampleInput(uv+wave*uTexel);
}
