// Positions use the short side of the canvas as one world unit.
float incomingShaft(vec2 offset,vec2 target,vec2 frame,vec2 bearing,float radius){
    vec2 toEdge=.5*frame-sign(bearing)*target;
    vec2 exits=toEdge/max(abs(bearing),vec2(.00001));
    float sourceDistance=max(radius,min(exits.x,exits.y))+2.*radius;
    float along=dot(offset,bearing);
    float width=radius*max(.02,1.-along/sourceDistance);
    float across=abs(dot(offset,vec2(-bearing.y,bearing.x)));
    return smoothstep(.05*radius,.88*radius,along)*(1.-smoothstep(.10*width,width,across));
}
void spotFields(vec2 uv,out vec4 light,out vec3 spill){
    vec2 frame=uResolution/min(uResolution.x,uResolution.y);
    vec2 target=vec2(p_center_x,p_center_y)*max(vec2(1.06,1.42),.60*frame);
    vec2 angle=radians(vec2(p_rotation_x,p_rotation_y));
    // Orbit the emitter around the target. X moves it horizontally, Y vertically.
    vec3 toLamp=normalize(vec3(sin(angle.x)*cos(angle.y),sin(angle.y),max(.055,cos(angle.x)*cos(angle.y))));
    float distanceToTarget=2.07*exp2(-2.0*p_distance);
    vec2 center=target+.35*distanceToTarget*(1.-toLamp.z)*toLamp.xy;
    vec2 offset=(uv-.5)*frame-center;
    vec3 surface=vec3(offset/distanceToTarget,0.);
    vec3 fromSurface=toLamp-surface;
    float distanceSquared=dot(fromSurface,fromSurface);
    float alignment=dot(fromSurface,toLamp)*inversesqrt(distanceSquared);
    float spread=radians(.5*p_angle);
    float footprint=smoothstep(cos(1.02*spread),cos(.70*spread),alignment);
    float tilt=length(toLamp.xy);
    vec3 falloffRay=toLamp-(1.+smoothstep(0.,.5,tilt))*surface;
    float falloffSquared=dot(falloffRay,falloffRay);
    float diffuse=footprint*min(1.,toLamp.z*inversesqrt(falloffSquared)/falloffSquared);

    vec3 color=vec3(p_red,p_green,p_blue);
    vec3 tint=mix(color/12.92,pow((color+.055)/1.055,vec3(2.4)),step(vec3(.04045),color));
    float amount=p_opacity*p_lamp_opacity*(1.-exp(-3.8*p_intensity));
    light=vec4(tint*diffuse,1.)*amount;

    // At normal incidence the footprint is circular and has no projected bearing.
    // Blend from a camera-right entry so crossing zero never flips the faint shaft.
    vec2 bearing=toLamp.xy/max(tilt,.0001);
    float radius=distanceToTarget*tan(spread);
    float shaft=mix(incomingShaft(offset,center,frame,normalize(vec2(1.,-.38)),radius),
                    incomingShaft(offset,center,frame,bearing,radius),smoothstep(0.,.13,tilt));
    spill=.034*tint*amount*shaft*(1.-.9*footprint);
}
vec3 spotComposite(vec3 base,vec4 light,vec3 spill,float coverage){
    vec3 lit=base*(1.-light.a+light.rgb);
    return lit+max(vec3(coverage)-lit,vec3(0.))*spill;
}
vec4 salEffect(vec2 uv){
    vec4 base=salSampleInput(uv),light;vec3 spill;
    spotFields(uv,light,spill);
    return vec4(spotComposite(base.rgb,light,spill,base.a),base.a);
}
