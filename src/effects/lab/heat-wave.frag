// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SAL Studio contributors
vec4 salEffect(vec2 uv){
    vec2 phase=uv*uResolution*(6.2831853/p_wavelength);
    float t=uTime*p_speed;
    float rising=phase.y-t+.58*sin(.37*phase.x+.69*t);
    float displacement=.72*sin(rising)+.28*cos(1.83*rising-.42*phase.x-.6*t);
    return salSampleInput(uv+vec2(p_amplitude*uTexel.x*displacement,0.));
}
