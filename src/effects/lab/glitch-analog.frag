// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SAL Studio contributors
float tapeRandom(vec2 index){
    vec2 v=fract(index*vec2(.173,.237)+vec2(.31,.56));
    return fract((v.x+v.y)*(23.+v.x*v.y*63.));
}
vec4 salEffect(vec2 uv){
    float time=uTime*p_speed;
    float frame=floor(time*24.);
    float line=floor(uv.y*uResolution.y);
    float noise=tapeRandom(vec2(line,frame));
    float slip=noise<p_density?p_jitter*(2.*tapeRandom(vec2(line+7.,frame))-1.):0.;
    float hop=p_jump*(2.*tapeRandom(vec2(floor(frame/5.),.75))-1.);
    vec2 source=fract(uv+uTexel*vec2(slip+p_shake*sin(frame*4.5),hop));
    vec4 signal=salSampleInput(source);
    float drift=p_drift*uTexel.x*cos(13.*time+uv.y*7.);
    vec4 ghost=salSampleInput(fract(source+vec2(drift,0.)));
    signal.g=ghost.g*signal.a/max(ghost.a,.0001);
    return signal;
}
