// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SAL Studio contributors
vec4 salEffect(vec2 uv){
    vec2 aspect=uResolution/min(uResolution.x,uResolution.y);
    if(p_mode>.5){
        vec2 center=vec2(p_centerx,p_centery);
        vec2 delta=uv-center;
        vec2 d=delta*aspect;
        vec2 stretch=exp2(vec2(p_powerx,p_powery)*(-.65/(1.+6.*dot(d,d))));
        vec2 point=center+delta*stretch;
        if(any(greaterThan(abs(point-.5),vec2(.5))))return vec4(0.);
        return salSampleInput(point);
    }
    vec4 source=salSampleInput(uv);
    vec4 outside=p_edge_fill>.5?source:vec4(0.,0.,0.,source.a);
    if(p_scale<=0.)return outside;
    if(p_intensity<=0.&&p_scale==1.)return source;
    vec2 plane=(uv-.5)/p_scale;
    float r2=dot(plane*aspect,plane*aspect);
    vec2 offset=plane*exp2(p_intensity*(2.*min(r2,2.)-.56));
    float edge=.5-max(abs(offset.x),abs(offset.y));
    if(edge<=0.)return outside;
    float feather=max(.5*max(uTexel.x,uTexel.y),.18*p_softness*max(p_intensity,abs(p_scale-1.)));
    return mix(outside,salSampleInput(.5+offset),smoothstep(0.,feather,edge));
}
