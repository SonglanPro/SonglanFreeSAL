// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SAL Studio contributors
vec4 salEffect(vec2 uv){
    float t=uTime*p_speed;
    vec2 pixel=floor(uv*uResolution);
    float band=abs(fract(uv.y-.16*t)-.5)*uResolution.y;
    float pull=(1.-smoothstep(0.,p_band,band))*(.72+.28*sin(1.6*pixel.y+19.*t));
    vec2 shift=vec2(p_tracking*pull,p_roll*sin(t*7.1))*uTexel;
    vec4 video=salSampleInput(fract(uv+shift));
    vec2 seed=fract((pixel+floor(t*30.))*vec2(.1337,.0879));
    float grain=fract((seed.x+.4)*(seed.y+.7)*93.7)-.5;
    video.rgb=max(vec3(0.),video.rgb*(1.-p_lines*mod(pixel.y,2.))+p_noise*grain*video.a);
    return video;
}
