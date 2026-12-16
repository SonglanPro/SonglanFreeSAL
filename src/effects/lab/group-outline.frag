vec4 salEffect(vec2 uv){
    vec4 source=salSampleInput(uv);
    float inner=salForegroundCoverage(uv),outer=inner;
    vec2 scale=vec2(uResolution.y/uResolution.x,1.0)*(p_size*.035);
    int samples=8*(1+int(p_quality));
    for(int i=0;i<24;i++){
        if(i>=samples)break;
        float angle=6.28318530718*float(i)/float(samples);
        vec2 delta=vec2(cos(angle),sin(angle))*scale;
        outer=max(outer,salForegroundCoverage(uv+delta));
        outer=max(outer,salForegroundCoverage(uv+delta*.5));
    }
    float alpha=clamp(outer-inner,0.0,1.0)*p_opacity;
    return mix(source,vec4(p_color_r,p_color_g,p_color_b,1.0),alpha);
}
