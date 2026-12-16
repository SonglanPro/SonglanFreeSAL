vec3 gradeOffset(vec3 color,float strength){return (color-1.0)*abs(strength)+strength;}
vec4 salEffect(vec2 uv){
    vec4 source=salSampleInput(uv);
    if(source.a<=0.0)return vec4(0.0);
    vec3 color=source.rgb/source.a;
    vec3 lift=gradeOffset(vec3(p_lift_r,p_lift_g,p_lift_b),p_lift_intensity);
    vec3 gamma=gradeOffset(vec3(p_gamma_r,p_gamma_g,p_gamma_b),p_gamma_intensity);
    vec3 gain=gradeOffset(vec3(p_gain_r,p_gain_g,p_gain_b),p_gain_intensity);
    color=max(vec3(0.0),color+(1.0-min(color,vec3(1.0)))*lift);
    color=pow(color,exp2(-gamma))*(1.0+gain);
    float y=clamp(dot(color,vec3(.2126,.7152,.0722)),0.0,1.0);
    float shadow=1.0-smoothstep(0.0,.55,y),highlight=smoothstep(.45,1.0,y);
    vec3 curve=gradeOffset(vec3(p_shadows_r,p_shadows_g,p_shadows_b),p_shadows_intensity)*shadow
        +gradeOffset(vec3(p_midtones_r,p_midtones_g,p_midtones_b),p_midtones_intensity)*(1.0-shadow-highlight)
        +gradeOffset(vec3(p_highlights_r,p_highlights_g,p_highlights_b),p_highlights_intensity)*highlight;
    return vec4(max(vec3(0.0),color+curve)*source.a,source.a);
}
