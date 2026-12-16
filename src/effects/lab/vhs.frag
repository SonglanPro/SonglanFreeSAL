// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SAL Studio contributors
vec4 salEffect(vec2 uv){
    float t=uTime*p_speed;
    float row=floor(uv.y*uResolution.y);
    float jitter=.68*sin(row*.097+t*13.)+.32*sin(row*1.57-t*24.);
    vec2 head=uv+vec2(jitter*p_jitter*uTexel.x,0.);
    vec4 center=salSampleInput(head);
    vec2 offset=vec2(p_chroma*uTexel.x,0.);
    vec4 red=salSampleInput(head+offset),blue=salSampleInput(head-offset);
    vec3 signal=vec3(red.r*center.a/max(red.a,.0001),center.g,blue.b*center.a/max(blue.a,.0001));
    float y=dot(signal,vec3(.299,.587,.114));
    return vec4(max(mix(vec3(y),signal,p_saturation),vec3(0.)),center.a);
}
