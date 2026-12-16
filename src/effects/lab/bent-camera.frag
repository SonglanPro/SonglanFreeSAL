// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SAL Studio contributors
vec4 salEffect(vec2 uv){
    float margin=uv.x<.5?p_left:p_right;
    float x=min(uv.x,1.-uv.x);
    if(x>=margin||p_bend<=0.)return salSampleInput(uv);
    float t=1.-x/margin;
    float depth=p_bend*t*t;
    vec2 sampleAt=vec2(uv.x+(uv.x<.5?-1.:1.)*margin*depth*.48,.5+(uv.y-.5)*(1.+depth));
    if(any(greaterThan(abs(sampleAt-.5),vec2(.5))))return vec4(0.);
    vec4 folded=salSampleInput(sampleAt);
    folded.rgb*=1.-p_shade*smoothstep(0.,1.,t)*sqrt(p_bend);
    return folded;
}
