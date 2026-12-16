// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SAL Studio contributors
vec2 cornerJitter(float i){
    float frame=floor(uTime*p_rate)+1.;
    return sin((frame+i*8.)*vec2(17.23,39.61)+i*i);
}
vec4 salEffect(vec2 uv){
    vec2 diagonal=cornerJitter(0.)*(1.-max(uv.x,uv.y))+cornerJitter(3.)*min(uv.x,uv.y);
    vec2 third=uv.x>uv.y?cornerJitter(1.):cornerJitter(2.);
    vec2 point=uv+(diagonal+third*abs(uv.x-uv.y))*p_amount*uTexel;
    if(any(greaterThan(abs(point-.5),vec2(.5))))return vec4(0.);
    return salSampleInput(point);
}
