vec3 screenSource(int stage,vec2 uv){
    if(stage<0)return IMG_NORM_PIXEL(prefilter,uv).rgb;
    if(stage==0)return IMG_NORM_PIXEL(down0,uv).rgb;
    if(stage==1)return IMG_NORM_PIXEL(down1,uv).rgb;
    if(stage==2)return IMG_NORM_PIXEL(down2,uv).rgb;
    if(stage==3)return IMG_NORM_PIXEL(down3,uv).rgb;
    if(stage==4)return IMG_NORM_PIXEL(down4,uv).rgb;
    return IMG_NORM_PIXEL(down5,uv).rgb;
}
vec2 screenExtent(int stage){
    if(stage<0)return IMG_SIZE(prefilter);
    if(stage==0)return IMG_SIZE(down0);
    if(stage==1)return IMG_SIZE(down1);
    if(stage==2)return IMG_SIZE(down2);
    if(stage==3)return IMG_SIZE(down3);
    if(stage==4)return IMG_SIZE(down4);
    return IMG_SIZE(down5);
}
vec3 screenSample(vec2 uv){
    vec4 source=IMG_NORM_PIXEL(inputImage,uv);
    return source.a>0.0?source.rgb:vec3(0.0);
}
vec3 screenMedian(vec3 a,vec3 b,vec3 c){
    return max(min(a,b),min(max(a,b),c));
}
float screenPeak(vec3 color){
    return max(max(color.r,color.g),color.b);
}
vec3 screenDisplay(vec3 linear){
    return max(1.055*pow(max(linear,vec3(0.0)),vec3(1.0/2.4))-.055,0.0);
}
vec3 screenLinear(vec3 display){
    return display*(display*(display*.305306011+.682171111)+.012522878);
}
vec3 screenSoftLight(vec3 base,vec3 blend){
    vec3 dark=base-(1.0-2.0*blend)*base*(1.0-base);
    vec3 curve=mix(sqrt(base),((16.0*base-12.0)*base+4.0)*base,lessThan(base,vec3(.25)));
    vec3 bright=base+(2.0*blend-1.0)*(curve-base);
    return mix(bright,dark,lessThan(blend,vec3(.5)));
}
void main(){
    vec2 uv=isf_FragNormCoord;
    bool diffusion=mode>1.5;
    float radius=diffusion?diffusionRadius+1.0:3.0;
    if(PASSINDEX==0){
        vec2 t=.5/IMG_SIZE(inputImage);
        // Reject isolated bright samples before downsampling.
        vec2 center=uv-t;
        vec2 x=vec2(2.0*t.x,0.0),y=vec2(0.0,2.0*t.y);
        vec3 horizontal=screenMedian(screenSample(center-x),screenSample(center),screenSample(center+x));
        vec3 filtered=screenMedian(screenSample(center-y),horizontal,screenSample(center+y));
        float threshold=diffusion?0.0:.1;
        float cutoff=threshold<=.04045?threshold/12.92:pow((threshold+.055)/1.055,2.4);
        float peak=screenPeak(filtered);
        gl_FragColor=vec4(filtered*max(0.0,peak-cutoff)/max(peak,1e-5),0.0);
    }else if(PASSINDEX<=6){
        int index=PASSINDEX-2;
        vec2 t=1.0/screenExtent(index);
        vec3 a=screenSource(index,uv-t),b=screenSource(index,uv+t);
        vec3 c=screenSource(index,uv+vec2(-t.x,t.y)),d=screenSource(index,uv+vec2(t.x,-t.y));
        if(PASSINDEX==1){
            vec4 weights=1.0/(1.0+vec4(screenPeak(a),screenPeak(b),screenPeak(c),screenPeak(d)));
            gl_FragColor=vec4((a*weights.x+b*weights.y+c*weights.z+d*weights.w)/dot(weights,vec4(1.0)),0.0);
        }else gl_FragColor=vec4((a+b+c+d)*.25,0.0);
    }else if(PASSINDEX<=12){
        int index=PASSINDEX-7;
        vec2 t=clamp((radius+1.0)*.2,1.0,2.5)/screenExtent(index);
        vec3 result=(screenSource(index,uv-t)+screenSource(index,uv+t)
            +screenSource(index,uv+vec2(-t.x,t.y))+screenSource(index,uv+vec2(t.x,-t.y)));
        result+=screenSource(index,uv);
        gl_FragColor=vec4(result,0.0);
    }else{
        vec4 original=IMG_NORM_PIXEL(inputImage,uv);
        float opacity=diffusion?diffusionOpacity*(.1+.9*diffusionIntensity):normalOpacity*(.2+.2*normalIntensity);
        if(mode<.5||mode>2.5||opacity<=0.0){gl_FragColor=vec4(original.rgb*original.a,original.a);return;}
        vec3 light=IMG_NORM_PIXEL(up0,uv).rgb;
        if(radius>1.0)light+=IMG_NORM_PIXEL(up1,uv).rgb*clamp(radius-1.0,0.0,1.0);
        if(radius>2.0)light+=IMG_NORM_PIXEL(up2,uv).rgb*clamp(radius-2.0,0.0,1.0);
        if(radius>3.0)light+=IMG_NORM_PIXEL(up3,uv).rgb*clamp(radius-3.0,0.0,1.0);
        if(radius>4.0)light+=IMG_NORM_PIXEL(up4,uv).rgb*clamp(radius-4.0,0.0,1.0);
        if(radius>5.0)light+=IMG_NORM_PIXEL(up5,uv).rgb*clamp(radius-5.0,0.0,1.0);
        light/=max(1.0,radius);
        vec3 color=original.rgb;
        vec3 halo=clamp(light*(diffusion?.2:.18+.02*normalIntensity),0.0,1.0);
        vec3 baseDisplay=screenDisplay(color),haloDisplay=screenDisplay(halo);
        vec3 primary=diffusion?max(baseDisplay,haloDisplay):1.0-(1.0-baseDisplay)*(1.0-haloDisplay);
        vec3 primaryResult=clamp(mix(color,screenLinear(primary),opacity),0.0,1.0);
        // The reference soft-light pass uses the halo as the backdrop and mixes in linear RGB.
        vec3 softResult=clamp(mix(color,screenSoftLight(halo,color),opacity),0.0,1.0);
        color=mix(primaryResult,softResult,diffusion?mix(.2,1.0,diffusionContrast):.7);
        gl_FragColor=vec4(clamp(color,0.0,1.0)*original.a,original.a);
    }
}
