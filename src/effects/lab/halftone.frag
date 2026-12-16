// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SAL Studio contributors
vec4 salEffect(vec2 uv){
    vec4 src=salSampleInput(uv);
    if(src.a<=0.||p_strength<=0.)return src;
    float a=radians(p_angle);
    mat2 axes=mat2(cos(a),sin(a),-sin(a),cos(a));
    vec2 unit=axes*((uv-.5)*uResolution)/p_size;
    vec2 spot=floor(unit)+.5;
    vec4 sampleColor=salSampleInput(.5+(transpose(axes)*spot)*p_size*uTexel);
    float density=clamp(1.-dot(sampleColor.rgb,vec3(.2126,.7152,.0722))/max(.0001,sampleColor.a),0.,1.);
    float radius=.565*sqrt(density)+.15*pow(density,6.);
    float blur=.55/p_size;
    float white=density<=0.?1.:smoothstep(radius-blur,radius+blur,length(unit-spot));
    return vec4(mix(src.rgb,vec3(white*src.a),p_strength),src.a);
}
