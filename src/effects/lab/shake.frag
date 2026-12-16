// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SAL Studio contributors
vec4 salEffect(vec2 uv){
    float t=p_speed*uTime;
    vec2 drift=.62*vec2(sin(2.17*t),sin(3.13*t))+.38*vec2(sin(5.2*t),sin(4.7*t));
    vec2 v=(uv-.5)*uResolution-drift*p_amplitude;
    float spin=radians(p_rotation)*(.7*sin(1.72*t)-.3*sin(4.23*t));
    vec2 point=.5+uTexel*(v*cos(spin)+vec2(v.y,-v.x)*sin(spin));
    if(any(greaterThan(abs(point-.5),vec2(.5))))return vec4(0.);
    return salSampleInput(point);
}
