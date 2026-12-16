float aaMetric(vec4 c){return dot(c.rgb,vec3(.299,.587,.114))+.25*c.a;}
vec3 aaStraight(vec4 c){return c.a>1e-6?c.rgb/c.a:vec3(0.0);}
vec4 salEffect(vec2 uv){
    vec4 center=salSampleInput(uv);
    float m=aaMetric(center),a=aaMetric(salSampleInput(uv-uTexel)),b=aaMetric(salSampleInput(uv+uTexel*vec2(1.0,-1.0)));
    float c=aaMetric(salSampleInput(uv+uTexel*vec2(-1.0,1.0))),d=aaMetric(salSampleInput(uv+uTexel));
    float low=min(m,min(min(a,b),min(c,d))),high=max(m,max(max(a,b),max(c,d)));
    vec4 filtered=center;
    if(high-low>max(.0312,high*.125)){
        vec2 direction=vec2(-((a+b)-(c+d)),(a+c)-(b+d));
        direction=clamp(direction/(min(abs(direction.x),abs(direction.y))+max((a+b+c+d)*.03125,.0078125)),-8.0,8.0)*uTexel;
        vec4 inner=.5*(salSampleInput(uv-direction/6.0)+salSampleInput(uv+direction/6.0));
        vec4 outer=inner*.5+.25*(salSampleInput(uv-direction*.5)+salSampleInput(uv+direction*.5));
        float value=aaMetric(outer);
        filtered=value<low||value>high?inner:outer;
    }
    if(p_sharpness>0.0&&filtered.a>0.0){
        vec3 rgb=aaStraight(filtered),n=aaStraight(salSampleInput(uv+vec2(0.0,uTexel.y))),s=aaStraight(salSampleInput(uv-vec2(0.0,uTexel.y)));
        vec3 e=aaStraight(salSampleInput(uv+vec2(uTexel.x,0.0))),w=aaStraight(salSampleInput(uv-vec2(uTexel.x,0.0)));
        vec3 lower=min(rgb,min(min(n,s),min(e,w))),upper=max(rgb,max(max(n,s),max(e,w)));
        filtered.rgb=clamp(rgb+(rgb-(n+s+e+w)*.25)*p_sharpness*.35,lower,upper)*filtered.a;
    }
    return filtered;
}
