// Positions are evaluated at the playhead so seeking and rendering use the same drops.
vec3 rainRandom(float n){
    vec3 p=fract(vec3(n+p_seed)*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yxz+33.33);
    return fract((p.xxy+p.yxx)*p.zyx);
}
struct RainDrop {
    vec2 center;
    vec2 direction;
    float depth;
    float radius;
    float trail;
    float softness;
    float reachY;
};
RainDrop rainDrop(float index,float time){
    vec3 spawn=rainRandom(index+1.);
    vec3 shape=rainRandom(index+731.);
    RainDrop drop;
    // Project the same rain field at each output resolution.
    float scale=uResolution.y/720.;
    drop.depth=spawn.z*spawn.z;
    drop.radius=p_size*scale*mix(.32,.92,drop.depth)*mix(.75,1.25,shape.x);
    drop.trail=max(1.,p_length*scale*mix(2.85,3.65,drop.depth)*mix(.75,1.25,shape.y));
    drop.softness=.5+(p_blur+mix(1.6,.3,drop.depth))*scale;
    vec2 velocity=vec2(p_drift*mix(.95,1.65,shape.z),-p_directionY);
    drop.direction=dot(velocity,velocity)>0.?normalize(velocity):vec2(0.,-1.);
    drop.reachY=abs(drop.direction.y)*drop.trail*.5+abs(drop.direction.x)*2.*(drop.radius+drop.softness);
    float margin=drop.reachY/uResolution.y;
    float travel=time*mix(3.0,6.6,drop.depth)*mix(.88,1.12,shape.y);
    float fall=spawn.y+travel*velocity.y/(1.+2.*margin);
    float lane=spawn.x+floor(fall)*mix(.37,.81,shape.x);
    drop.center=vec2(fract(lane+travel*velocity.x*uResolution.y/uResolution.x),
                     fract(fall)*(1.+2.*margin)-margin);
    return drop;
}
vec3 rainColor(){
    vec3 c=vec3(p_red,p_green,p_blue);
    return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));
}
vec4 salEffect(vec2 uv){
    vec4 result=salSampleInput(uv);
    if(p_count<1.||p_opacity<=0.)return result;
    float time=uTime*p_speed;
    vec3 tint=rainColor();
    for(int i=0;i<512;i++){
        if(float(i)>=floor(p_count))break;
        RainDrop drop=rainDrop(float(i),time);
        vec2 q=vec2(fract(uv.x-drop.center.x+.5)-.5,uv.y-drop.center.y)*uResolution;
        if(abs(q.y)>drop.reachY)continue;
        float width=drop.radius+drop.softness;
        float across=dot(q,vec2(-drop.direction.y,drop.direction.x))/width;
        float progress=.5+dot(q,drop.direction)/drop.trail;
        if(abs(across)>2.||progress<=0.||progress>=1.)continue;
        float streak=smoothstep(0.,.38,progress)*(1.-smoothstep(.56,1.,progress));
        streak*=.88+.12*cos(14.*progress+6.28*drop.depth);
        float alpha=p_opacity*mix(.11,.24,drop.depth)*(drop.radius/width)*exp(-2.*across*across)*streak;
        result=vec4(tint*alpha,alpha)+result*(1.-alpha);
    }
    return result;
}
