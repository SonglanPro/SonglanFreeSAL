// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SAL Studio contributors
vec4 salEffect(vec2 uv){
    vec2 origin=vec2(p_centerx,p_centery);
    vec2 q=(uv-origin)*uResolution;
    float radius=p_radius*min(uResolution.x,uResolution.y);
    float distance2=dot(q,q);
    if(radius<=0.||distance2>=radius*radius||p_angle==0.)return salSampleInput(uv);
    float falloff=1.-distance2/(radius*radius);
    float phase=radians(p_angle)*falloff*falloff*falloff;
    vec2 point=origin+uTexel*vec2(dot(q,vec2(cos(phase),sin(phase))),dot(q,vec2(-sin(phase),cos(phase))));
    if(any(greaterThan(abs(point-.5),vec2(.5))))return vec4(0.);
    return salSampleInput(point);
}
