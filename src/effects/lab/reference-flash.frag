vec4 salEffect(vec2 uv){
    vec4 source=salSampleInput(uv);
    float period=mix(7.0,.45,p_speed),phase=mod(uTime,period);
    float pulse=exp(-phase*40.0)*.8+exp(-abs(phase-.095)*70.0)*.28;
    float light=1.0-exp(-pulse*(.35+.65*salForegroundCoverage(uv)));
    return vec4(source.rgb+light*(1.0-min(source.rgb,vec3(1.0))),source.a+(1.0-source.a)*light);
}
