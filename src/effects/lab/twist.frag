// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SAL Studio contributors
vec4 salEffect(vec2 uv){
    vec2 center=vec2(p_centerx,p_centery);
    vec2 d=(uv-center)*uResolution;
    float reach=min(uResolution.x,uResolution.y)*p_radius;
    if(reach<=0.||dot(d,d)>=reach*reach||p_angle==0.)return salSampleInput(uv);
    float a=-radians(p_angle)*(1.-smoothstep(.12,1.,length(d)/reach));
    vec2 turn=cos(a)*d+sin(a)*vec2(-d.y,d.x);
    vec2 point=center+turn*uTexel;
    return any(greaterThan(abs(point-.5),vec2(.5)))?vec4(0.):salSampleInput(point);
}
