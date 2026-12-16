vec3 wheelOffset(vec2 position,float lightness){
    float strength=min(length(position),1.0);
    if(strength==0.0)return vec3(lightness*.4);
    float hue=atan(position.y,position.x)/6.28318530718;
    vec3 tint=clamp(abs(fract(hue+vec3(0.,2./3.,1./3.))*6.-3.)-1.,0.,1.);
    return (tint-dot(tint,vec3(.2126,.7152,.0722)))*(.5*strength)+lightness*.4;
}
vec3 sectorBias(int sector){
    if(sector==0)return vec3(p_hueRed,p_satRed,p_lightRed);
    if(sector==1)return vec3(p_hueYellow,p_satYellow,p_lightYellow);
    if(sector==2)return vec3(p_hueGreen,p_satGreen,p_lightGreen);
    if(sector==3)return vec3(p_hueCyan,p_satCyan,p_lightCyan);
    if(sector==4)return vec3(p_hueBlue,p_satBlue,p_lightBlue);
    return vec3(p_hueMagenta,p_satMagenta,p_lightMagenta);
}
vec3 applySectorBias(vec3 bias,float hue,float lightness,float chroma){
    float saturation=chroma/max(1e-6,1.-abs(2.*lightness-1.));
    float strength=smoothstep(0.,.04,chroma);
    hue=fract(hue+bias.x*strength/360.);
    saturation=clamp(saturation*(1.+bias.y*strength*.01),0.,1.);
    float target=bias.z>0.?1.:0.;
    lightness=mix(lightness,target,abs(bias.z)*strength*.01);
    vec3 triangle=clamp(abs(fract(hue+vec3(0.,2./3.,1./3.))*6.-3.)-1.,0.,1.);
    return lightness+(triangle-.5)*(1.-abs(2.*lightness-1.))*saturation;
}
vec4 salEffect(vec2 uv){
    vec4 source=salSampleInput(uv);
    vec3 shadows=wheelOffset(vec2(p_shadowX,p_shadowY),p_shadowLuma);
    vec3 mids=wheelOffset(vec2(p_midtoneX,p_midtoneY),p_midtoneLuma);
    vec3 highs=wheelOffset(vec2(p_highlightX,p_highlightY),p_highlightLuma);
    if(source.a<=0.)return source;
    bool wheels=any(notEqual(abs(shadows)+abs(mids)+abs(highs),vec3(0.)));
    vec3 total=abs(sectorBias(0))+abs(sectorBias(1))+abs(sectorBias(2))+abs(sectorBias(3))+abs(sectorBias(4))+abs(sectorBias(5));
    bool selective=any(notEqual(total,vec3(0.)));
    if(!wheels&&!selective)return source;
    vec3 linear=max(source.rgb/source.a,vec3(0.));
    vec3 rgb=mix(12.92*linear,1.055*pow(linear,vec3(1./2.4))-.055,step(vec3(.0031308),linear));
    if(wheels){
        float luma=dot(rgb,vec3(.2126,.7152,.0722));
        float dark=1.-smoothstep(.12,.52,luma),bright=smoothstep(.48,.88,luma);
        rgb=clamp(rgb+dark*shadows+(1.-dark-bright)*mids+bright*highs,0.,1.);
    }
    if(selective){
        float peak=max(1.,max(rgb.r,max(rgb.g,rgb.b)));
        vec3 base=rgb/peak;
        float hi=max(base.r,max(base.g,base.b)),lo=min(base.r,min(base.g,base.b)),chroma=hi-lo;
        if(chroma>1e-6){
            float sector=hi==base.r?(base.g-base.b)/chroma:hi==base.g?2.+(base.b-base.r)/chroma:4.+(base.r-base.g)/chroma;
            sector=mod(sector,6.);
            int index=int(floor(sector));
            vec3 bias=mix(sectorBias(index),sectorBias((index+1)%6),smoothstep(0.,1.,fract(sector)));
            if(any(notEqual(bias,vec3(0.))))rgb=peak*applySectorBias(bias,sector/6.,(hi+lo)*.5,chroma);
            else if(!wheels)return source;
        }else if(!wheels)return source;
    }
    linear=mix(rgb/12.92,pow((rgb+.055)/1.055,vec3(2.4)),step(vec3(.04045),rgb));
    return vec4(linear*source.a,source.a);
}
