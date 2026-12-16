void stageLamp(vec2 point,vec4 placement,vec4 shape,vec3 color,inout vec3 field,inout vec3 beam){
    if(placement.w<=0.0)return;
    float aspect=uResolution.x/uResolution.y;
    vec2 delta=point-placement.xy*vec2(aspect,1.0)*.5;
    vec2 axis=vec2(sin(shape.x),-cos(shape.x));
    float along=dot(delta,axis),across=dot(delta,vec2(-axis.y,axis.x));
    float distance=1.0+placement.z*.45;
    float tangent=tan(shape.z*.5),spread=max(.025,tangent*.42*distance),reach=.35+.5*distance;
    float spot=exp(-2.0*(across*across/(spread*spread)+along*along/(reach*reach)))*(.65+.35*cos(shape.y));
    field+=color*spot*shape.w*placement.w;
    float width=.015+max(0.0,along+.45)*tan(max(.04,shape.z*.5));
    float cone=exp(-pow(across/width,2.0)*2.5)*smoothstep(-.5,-.3,along)*(1.0-smoothstep(.3,1.1,along));
    beam+=color*cone*shape.w*placement.w*.045;
}
vec4 salEffect(vec2 uv){
    vec4 source=salSampleInput(uv);
    vec2 point=(uv-.5)*vec2(uResolution.x/uResolution.y,1.0);
    vec3 field=vec3(0.0),beam=vec3(0.0);
    stageLamp(point,vec4(p_lamp1_centerX,p_lamp1_centerY,p_lamp1_distance,p_lamp1_opacity*p_lamp1_enabled),
        vec4(radians(vec3(p_lamp1_rotationX,p_lamp1_rotationY,p_lamp1_spotAngle)),.25+2.0*p_lamp1_intensity),
        vec3(p_lamp1_color_r,p_lamp1_color_g,p_lamp1_color_b),field,beam);
    stageLamp(point,vec4(p_lamp2_centerX,p_lamp2_centerY,p_lamp2_distance,p_lamp2_opacity*p_lamp2_enabled),
        vec4(radians(vec3(p_lamp2_rotationX,p_lamp2_rotationY,p_lamp2_spotAngle)),.25+2.0*p_lamp2_intensity),
        vec3(p_lamp2_color_r,p_lamp2_color_g,p_lamp2_color_b),field,beam);
    stageLamp(point,vec4(p_lamp3_centerX,p_lamp3_centerY,p_lamp3_distance,p_lamp3_opacity*p_lamp3_enabled),
        vec4(radians(vec3(p_lamp3_rotationX,p_lamp3_rotationY,p_lamp3_spotAngle)),.25+2.0*p_lamp3_intensity),
        vec3(p_lamp3_color_r,p_lamp3_color_g,p_lamp3_color_b),field,beam);
    stageLamp(point,vec4(p_lamp4_centerX,p_lamp4_centerY,p_lamp4_distance,p_lamp4_opacity*p_lamp4_enabled),
        vec4(radians(vec3(p_lamp4_rotationX,p_lamp4_rotationY,p_lamp4_spotAngle)),.25+2.0*p_lamp4_intensity),
        vec3(p_lamp4_color_r,p_lamp4_color_g,p_lamp4_color_b),field,beam);
    stageLamp(point,vec4(p_lamp5_centerX,p_lamp5_centerY,p_lamp5_distance,p_lamp5_opacity*p_lamp5_enabled),
        vec4(radians(vec3(p_lamp5_rotationX,p_lamp5_rotationY,p_lamp5_spotAngle)),.25+2.0*p_lamp5_intensity),
        vec3(p_lamp5_color_r,p_lamp5_color_g,p_lamp5_color_b),field,beam);
    stageLamp(point,vec4(p_lamp6_centerX,p_lamp6_centerY,p_lamp6_distance,p_lamp6_opacity*p_lamp6_enabled),
        vec4(radians(vec3(p_lamp6_rotationX,p_lamp6_rotationY,p_lamp6_spotAngle)),.25+2.0*p_lamp6_intensity),
        vec3(p_lamp6_color_r,p_lamp6_color_g,p_lamp6_color_b),field,beam);
    stageLamp(point,vec4(p_lamp7_centerX,p_lamp7_centerY,p_lamp7_distance,p_lamp7_opacity*p_lamp7_enabled),
        vec4(radians(vec3(p_lamp7_rotationX,p_lamp7_rotationY,p_lamp7_spotAngle)),.25+2.0*p_lamp7_intensity),
        vec3(p_lamp7_color_r,p_lamp7_color_g,p_lamp7_color_b),field,beam);
    stageLamp(point,vec4(p_lamp8_centerX,p_lamp8_centerY,p_lamp8_distance,p_lamp8_opacity*p_lamp8_enabled),
        vec4(radians(vec3(p_lamp8_rotationX,p_lamp8_rotationY,p_lamp8_spotAngle)),.25+2.0*p_lamp8_intensity),
        vec3(p_lamp8_color_r,p_lamp8_color_g,p_lamp8_color_b),field,beam);
    stageLamp(point,vec4(p_lamp9_centerX,p_lamp9_centerY,p_lamp9_distance,p_lamp9_opacity*p_lamp9_enabled),
        vec4(radians(vec3(p_lamp9_rotationX,p_lamp9_rotationY,p_lamp9_spotAngle)),.25+2.0*p_lamp9_intensity),
        vec3(p_lamp9_color_r,p_lamp9_color_g,p_lamp9_color_b),field,beam);
    float foreground=salForegroundCoverage(uv);
    source.rgb*=1.0-p_darkness*(1.0-foreground)*p_opacity;
    float amount=p_opacity*(p_excludeBackground>.5?foreground:1.0);
    vec3 lit=p_mode>.5?source.rgb+field*source.a*.6:source.rgb*(1.0+field);
    source.rgb=mix(source.rgb,lit,amount);
    if(p_hideBeam<.5){
        vec3 light=1.0-exp(-max(beam*amount,vec3(0.0)));
        float alpha=max(max(light.r,light.g),light.b);
        source.rgb+=light*(1.0-min(source.rgb,vec3(1.0)));
        source.a+=(1.0-source.a)*alpha;
    }
    return source;
}
