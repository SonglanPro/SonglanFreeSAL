vec4 salEffect(vec2 uv){
    vec4 source=salSampleInput(uv);
    if(source.a<=0.0||p_brightness==0.0)return source;
    float distance=.0005;
    float coverage=salForegroundCoverage(uv+vec2(distance,0.0))+salForegroundCoverage(uv-vec2(distance,0.0))
        +salForegroundCoverage(uv+vec2(0.0,distance))+salForegroundCoverage(uv-vec2(0.0,distance))
        +salForegroundCoverage(uv+vec2(distance,distance))+salForegroundCoverage(uv+vec2(-distance,distance))
        +salForegroundCoverage(uv+vec2(distance,-distance))+salForegroundCoverage(uv-vec2(distance,distance));
    coverage*=.125;
    float brightness=p_brightness<0.0?p_brightness*.2:p_brightness;
    vec3 lit=clamp(source.rgb/source.a*(1.0+brightness),0.0,1.0)*source.a;
    return vec4(mix(source.rgb,lit,coverage*coverage),source.a);
}
