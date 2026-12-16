// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SAL Studio contributors
vec4 salEffect(vec2 uv){
    vec4 base=salSampleInput(uv);
    if(p_distance<=0.||p_glow<=0.)return base;
    float clockPhase=uTime*p_speed;
    float radius=p_distance*(.75+.25*cos(2.4*clockPhase));
    float angle=.785398+.28*sin(clockPhase);
    vec2 arm=vec2(cos(angle),sin(angle))*radius;
    vec4 light=vec4(0.);
    for(int i=0;i<4;i++){
        vec4 sampleColor=salSampleInput(uv+arm*uTexel);
        float luminance=dot(sampleColor.rgb,vec3(.2126,.7152,.0722))/max(sampleColor.a,.0001);
        light+=sampleColor*smoothstep(p_threshold-.08,p_threshold+.08,luminance);
        arm=vec2(-arm.y,arm.x);
    }
    light*=.125*p_glow;
    return vec4(base.rgb*(1.-.45*light.a)+light.rgb,base.a+(1.-base.a)*light.a);
}
