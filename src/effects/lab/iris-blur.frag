vec4 irisSource(vec2 uv){
    if(PASSINDEX==0)return IMG_NORM_PIXEL(inputImage,uv);
    if(PASSINDEX==1)return IMG_NORM_PIXEL(halfDown,uv);
    if(PASSINDEX==2)return IMG_NORM_PIXEL(quarterDown,uv);
    return IMG_NORM_PIXEL(halfUp,uv);
}
vec2 irisSourceSize(){
    if(PASSINDEX==0)return IMG_SIZE(inputImage);
    if(PASSINDEX==1)return IMG_SIZE(halfDown);
    if(PASSINDEX==2)return IMG_SIZE(quarterDown);
    return IMG_SIZE(halfUp);
}
void main(){
    vec2 uv=isf_FragNormCoord, size=IMG_SIZE(inputImage);
    float radius=prior_radius*.01;
    vec2 delta=1.0/irisSourceSize()+vec2(size.y/size.x,1.0)*(radius*.05);
    if(PASSINDEX<3){
        vec4 c=irisSource(uv);
        vec3 neighbors=irisSource(uv-delta).rgb+irisSource(uv+delta).rgb
            +irisSource(uv+vec2(-delta.x,delta.y)).rgb+irisSource(uv+vec2(delta.x,-delta.y)).rgb;
        gl_FragColor=vec4((c.rgb+neighbors)*.2,c.a);
    }else if(PASSINDEX==3){
        vec3 crossed=irisSource(uv+vec2(delta.x,0.0)).rgb+irisSource(uv-vec2(delta.x,0.0)).rgb
            +irisSource(uv+vec2(0.0,delta.y)).rgb+irisSource(uv-vec2(0.0,delta.y)).rgb;
        vec4 original=IMG_NORM_PIXEL(inputImage,uv);
        gl_FragColor=vec4(mix(original.rgb,crossed*.25,clamp(radius*200.0,0.0,1.0)),irisSource(uv).a);
    }else{
        vec2 center=priorValid?vec2(prior_centerX,prior_centerY)*.5+.5:vec2(0.0);
        float clearRadius=priorValid?1.0-prior_centerRadius:0.0;
        float distance=length(uv-center);
        float weight=prior_softness>0.0?smoothstep(clearRadius,clearRadius+prior_softness,distance):step(clearRadius,distance);
        vec4 c=mix(IMG_NORM_PIXEL(inputImage,uv),IMG_NORM_PIXEL(softened,uv),weight);
        gl_FragColor=vec4(c.rgb*c.a,c.a);
    }
}
