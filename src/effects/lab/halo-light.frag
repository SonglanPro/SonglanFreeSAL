vec4 salEffect(vec2 uv){
    vec4 base=salSampleInput(uv);
    if(base.a<=0. || p_size<=0. || p_intensity<=0.)return base;

    // Zero points up. At a quarter turn the light enters from the right.
    float angle=radians(p_angle);
    vec2 direction=vec2(sin(angle),cos(angle));
    vec2 stepUv=direction/uResolution;
    vec2 center=.5+(.46+.5*p_distance)*stepUv/max(abs(stepUv.x),abs(stepUv.y));
    vec2 offset=(uv-center)*uResolution/(p_size*min(uResolution.x,uResolution.y));
    float falloff=exp(-2.*dot(offset,offset));
    float energy=1.-exp(-4.*p_intensity*falloff);
    vec3 srgb=vec3(p_red,p_green,p_blue);
    vec3 color=mix(srgb/12.92,pow((srgb+.055)/1.055,vec3(2.4)),step(vec3(.04045),srgb));
    vec3 room=max(vec3(base.a)-base.rgb,vec3(0.));
    if(p_mode<.5)return vec4(base.rgb+min(color*base.a*energy,room),base.a);
    if(p_mode<1.5)return vec4(base.rgb+room*color*energy,base.a);
    return vec4(mix(base.rgb,color*base.a,energy),base.a);
}
