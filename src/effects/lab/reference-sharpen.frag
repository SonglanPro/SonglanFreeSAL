vec3 sharpenRead(vec2 uv){vec4 c=salSampleInput(uv);return c.a>0.0?c.rgb/c.a:vec3(0.0);}
vec4 salEffect(vec2 uv){
    vec4 source=salSampleInput(uv);
    if(source.a<=0.0)return vec4(0.0);
    vec3 base=source.rgb/source.a;
    vec2 delta=uTexel*.5;
    vec3 sum=sharpenRead(uv+delta)+sharpenRead(uv-delta)
        +sharpenRead(uv+vec2(delta.x,-delta.y))+sharpenRead(uv+vec2(-delta.x,delta.y));
    float detail=dot(base-sum*.25,vec3(.35,.55,.1));
    return vec4(clamp(base+detail*(p_strength+.3),0.0,1.0)*source.a,source.a);
}
