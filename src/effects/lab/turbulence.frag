float turbulenceHash(vec2 uv){return fract(sin(dot(uv,vec2(127.1,311.7)))*43758.5453);}
float turbulenceNoise(vec2 uv){
    vec2 i=floor(uv),f=fract(uv);
    f=f*f*(3.0-2.0*f);
    return mix(mix(turbulenceHash(i),turbulenceHash(i+vec2(1.0,0.0)),f.x),
               mix(turbulenceHash(i+vec2(0.0,1.0)),turbulenceHash(i+1.0),f.x),f.y);
}
float turbulenceFbm(vec2 uv){
    float sum=0.0,amplitude=.5;
    for(int i=0;i<4;i++){
        sum+=amplitude*turbulenceNoise(uv);
        uv=mat2(.8,.6,-.6,.8)*uv*2.03;
        amplitude*=.5;
    }
    return sum;
}
vec4 salEffect(vec2 uv){
    vec2 scale=vec2(uResolution.x/uResolution.y,1.0), p=uv*scale*4.0;
    float t=uTime*p_speed*.13;
    vec2 flow=vec2(turbulenceFbm(p+vec2(t,-t)),turbulenceFbm(p+vec2(5.7,t)))*2.0-1.0;
    vec2 distance=min(uv,1.0-uv);
    float edge=smoothstep(0.0,.08,min(distance.x,distance.y));
    vec2 offset=flow*p_intensity*.055*edge/scale;
    return mix(salSampleInput(uv+offset*.1),salSampleInput(uv+offset),p_blend);
}
