// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SAL Studio contributors
float pencilLight(vec2 uv){
    vec4 ink=salSampleInput(uv);
    return sqrt(max(0.,dot(ink.rgb,vec3(.2126,.7152,.0722))+1.-ink.a));
}
vec4 salEffect(vec2 uv){
    vec4 base=salSampleInput(uv);
    if(p_strength<=0.||base.a<=0.)return base;
    vec2 dx=vec2(uTexel.x,0.),dy=vec2(0.,uTexel.y);
    vec2 slope=vec2(pencilLight(uv+dx)-pencilLight(uv-dx),pencilLight(uv+dy)-pencilLight(uv-dy));
    vec2 page=uv*uResolution*(6.2831853/p_spacing);
    float shade=clamp(1.-pencilLight(uv),0.,1.);
    float strokes=smoothstep(.06,.96,sin(page.x+page.y*.74));
    strokes+=shade*smoothstep(.18,.98,cos(page.y-page.x*.63));
    float paper=exp2(-3.*p_edge*length(slope)-2.*p_hatch*strokes*shade);
    return vec4(mix(base.rgb,vec3(paper*base.a),p_strength),base.a);
}
