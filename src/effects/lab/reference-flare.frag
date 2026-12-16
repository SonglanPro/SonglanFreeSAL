float flareNoise(vec2 p){return fract(sin(dot(p,vec2(12.9898005,78.2330017)))*43758.5469);}
float flareFalloff(float radius,float strength){
    float exponent=(radius-.5)*strength*1.44269502;
    float e=exp2(exponent),inverse=exp2(-exponent);
    float curve=clamp(.5+.5*(e-inverse)/(e+inverse),0.0,1.0);
    return 1.0-curve*curve*(3.0-2.0*curve);
}
vec3 flareEncode(vec3 color){return max(vec3(0.0),1.05499995*pow(max(color,vec3(0.0)),vec3(.416666657))-.0549999997);}
vec3 flareDecode(vec3 color){return color*(color*(color*.305306017+.682171106)+.0125228781);}
vec4 salEffect(vec2 uv){
    vec4 inputColor=salSampleInput(uv);
    float angle=p_angle*.0174444448;
    vec2 center=vec2(.5-2.0*cos(angle-11.0),.5+2.0*cos(angle));
    float radius=length(uv-center);
    float scatter=(flareNoise(uv)+.5*flareNoise(2.3*uv+17.0)+.25*flareNoise(.7*uv+31.0))*.571428597-.5;
    float noise=1.0+.1*scatter;
    float edge=flareFalloff(radius/(2.6+p_contrast+.6*p_intensity),(6.0+p_intensity)*(1.0+p_intensity)*noise);
    float penumbra=flareFalloff(radius/5.0,10.0*noise);
    vec3 emission=vec3(p_tint_r,p_tint_g,p_tint_b)*edge*edge*p_opacity;
    vec3 base=flareEncode(inputColor.rgb);
    base=flareEncode(mix(inputColor.rgb,flareDecode(base*flareEncode(vec3(penumbra))),.6*p_opacity));
    vec3 paint=flareEncode(emission),rgb=min(vec3(1.0),base+paint);
    if(p_mode>.5)rgb=1.0-(1.0-base)*(1.0-paint);
    if(p_mode>1.5)rgb=min(vec3(1.0),base/max(1.0-paint,vec3(1e-6)));
    float lightAlpha=clamp(max(emission.r,max(emission.g,emission.b)),0.0,1.0);
    vec4 result=vec4(flareDecode(rgb),inputColor.a+(1.0-inputColor.a)*lightAlpha);
    if(p_raysEnabled>.5){
        vec2 point=(uv-vec2(.5,.66))*vec2(uResolution.x/uResolution.y,1.0);
        float distance=length(point),a=atan(point.y,point.x)+radians(p_angle);
        float count=2.0+floor(p_raysRate*5.0);
        float rays=p_raysMode<.5?pow(max(0.0,cos(a*(10.0+floor(p_raysRate*20.0))+.2*sin(uTime*.2))),20.0)
            :pow(abs(cos(a*count)),55.0)+.5*pow(abs(sin(a*count)),55.0);
        vec3 light=vec3(p_raysTint_r,p_raysTint_g,p_raysTint_b)*rays*exp(-distance/(.18+p_raysScale*.7))
            *smoothstep(0.0,.05,distance)*p_raysOpacity*p_opacity*.5;
        vec3 glow=1.0-exp(-light);
        if(p_mode<.5)result.rgb+=light;
        else if(p_mode>1.5){result.rgb/=max(vec3(.15),1.0-glow);glow=1.0-exp(-light*.15);}
        if(p_mode>.5)result.rgb+=glow*(1.0-min(result.rgb,vec3(1.0)));
        result.a+=(1.0-result.a)*max(glow.r,max(glow.g,glow.b));
    }
    return result.a>0.0?result:vec4(0.0);
}
