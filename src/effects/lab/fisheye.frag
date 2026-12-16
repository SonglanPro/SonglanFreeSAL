// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SAL Studio contributors
vec4 salEffect(vec2 uv){
    vec2 center=vec2(p_centerx,p_centery);
    vec2 delta=uv-center;
    vec2 d=delta*uResolution/min(uResolution.x,uResolution.y);
    float radial=dot(d,d);
    float zoom=exp2(-p_power*.65/(1.+6.*radial));
    vec2 point=center+delta*zoom;
    if(any(greaterThan(abs(point-.5),vec2(.5))))return vec4(0.);
    return salSampleInput(point);
}
