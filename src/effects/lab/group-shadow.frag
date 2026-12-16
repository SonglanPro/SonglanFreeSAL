vec4 salEffect(vec2 uv){
    vec4 source=salSampleInput(uv);
    vec2 aspect=vec2(uResolution.y/uResolution.x,1.0);
    float angle=radians(p_angle),foreground=salForegroundCoverage(uv);
    vec2 center=uv-vec2(cos(angle),sin(angle))*aspect*p_distance*.2;
    float radius=p_size*.065;
    float coverage=salForegroundCoverage(center);
    if(radius>0.0){
        for(int i=0;i<8;i++){
            float bearing=float(i)*.78539816339;
            coverage+=salForegroundCoverage(center+vec2(cos(bearing),sin(bearing))*aspect*radius);
        }
        coverage/=9.0;
    }
    float alpha=coverage*(1.0-foreground)*p_opacity;
    return mix(source,vec4(p_color_r,p_color_g,p_color_b,1.0),alpha);
}
