vec4 salEffect(vec2 uv){
    vec4 source=salSampleInput(uv);
    float center=salForegroundCoverage(uv);
    if(center<=0.0||p_intensity<=0.0)return source;
    float angle=radians(p_angle);
    vec2 dir=vec2(cos(angle),sin(angle))*vec2(uResolution.y/uResolution.x,1.0)*(p_size*.035);
    float front=salForegroundCoverage(uv+dir),back=salForegroundCoverage(uv-dir);
    float border=max(0.0,center-front);
    if(mod(p_mode,2.0)>.5)border=max(border,center-back);
    if(p_mode>1.5)border=smoothstep(.1,.8,border);
    border=mix(border,border*border*(3.0-2.0*border),p_contrast);
    float alpha=clamp(border*p_intensity*p_opacity,0.0,1.0);
    vec3 light=vec3(p_color_r,p_color_g,p_color_b);
    vec3 rgb=source.rgb+light*alpha*(source.a-min(source.rgb,vec3(source.a)));
    return vec4(rgb,source.a);
}
