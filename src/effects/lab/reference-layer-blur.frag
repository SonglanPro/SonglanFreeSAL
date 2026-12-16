vec4 blurFirst(vec2 uv){
    vec2 q=(uv-.5)*1.1+.5;
    if(any(lessThan(q,vec2(0.0)))||any(greaterThan(q,vec2(1.0))))return vec4(0.0);
    if(mode<.5){
        vec2 d=size*.4/IMG_SIZE(blurInput);
        return (4.0*IMG_NORM_PIXEL(blurInput,q)+IMG_NORM_PIXEL(blurInput,q-d)+IMG_NORM_PIXEL(blurInput,q+d)
            +IMG_NORM_PIXEL(blurInput,q+vec2(-d.x,d.y))+IMG_NORM_PIXEL(blurInput,q+vec2(d.x,-d.y)))*.125;
    }
    vec2 extent=IMG_SIZE(blurInput),scale=vec2(extent.y/extent.x,1.0)*(size*1.1*.003);
    vec4 sum=IMG_NORM_PIXEL(blurInput,q);
    for(int ring=0;ring<3;ring++){
        int samples=7*(ring+1);
        float radius=(ring==0?.363636374:ring==1?.681818187:1.0);
        for(int i=0;i<21;i++){
            if(i>=samples)break;
            float angle=float(i)*6.28318530718/float(samples);
            sum+=IMG_NORM_PIXEL(blurInput,q+vec2(cos(angle),sin(angle))*scale*radius);
        }
    }
    return sum/43.0;
}
vec4 readLayerBlur(vec2 uv){
    return PASSINDEX==2?IMG_NORM_PIXEL(firstBlur,uv):IMG_NORM_PIXEL(secondBlur,uv);
}
vec4 finishLayerBlur(vec2 uv){
    vec2 extent=PASSINDEX==2?IMG_SIZE(firstBlur):IMG_SIZE(secondBlur);
    vec2 d=(mode<.5?size*.4:1.0)/extent;
    vec4 axes=readLayerBlur(uv+vec2(d.x,0.0))+readLayerBlur(uv-vec2(d.x,0.0))
        +readLayerBlur(uv+vec2(0.0,d.y))+readLayerBlur(uv-vec2(0.0,d.y));
    if(mode<.5)d*=.5;
    vec4 corners=readLayerBlur(uv+d)+readLayerBlur(uv-d)+readLayerBlur(uv+vec2(d.x,-d.y))+readLayerBlur(uv+vec2(-d.x,d.y));
    return mode<.5?(axes+2.0*corners)/12.0:(4.0*readLayerBlur(uv)+2.0*axes+corners)/16.0;
}
void main(){
    vec2 uv=isf_FragNormCoord;
    if(PASSINDEX==0)gl_FragColor=IMG_NORM_PIXEL(inputImage,uv);
    else if(PASSINDEX==1)gl_FragColor=blurFirst(uv);
    else if(PASSINDEX==2||PASSINDEX==3)gl_FragColor=finishLayerBlur(uv);
    else{
        vec4 c=IMG_NORM_PIXEL(thirdBlur,(uv-.5)/1.1+.5);
        gl_FragColor=vec4(c.rgb*c.a,c.a);
    }
}
