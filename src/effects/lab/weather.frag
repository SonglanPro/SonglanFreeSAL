float weatherHash(vec2 p){return fract(sin(dot(p,vec2(91.7,283.3)))*43758.5453);}
float weatherNoise(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.0-2.0*f);
    return mix(mix(weatherHash(i),weatherHash(i+vec2(1.0,0.0)),f.x),
               mix(weatherHash(i+vec2(0.0,1.0)),weatherHash(i+1.0),f.x),f.y);
}
float weatherSmoke(vec2 p){
    float n=0.0,weight=.5;
    for(int i=0;i<5;i++){
        n+=weight*weatherNoise(p);
        p=mat2(.8,.6,-.6,.8)*p*2.02+13.7;
        weight*=.5;
    }
    return n;
}
vec4 salEffect(vec2 uv){
    vec4 source=salSampleInput(uv);
    float aspect=uResolution.x/uResolution.y;
    vec3 color;
    float coverage;
    if(p_mode<.5){
        vec2 grid=vec2((uv.x+uv.y*.14)*aspect*130.0,(uv.y+uTime*1.2)*33.0);
        vec2 q=fract(grid)-.5;
        float x=abs(q.x+(weatherHash(floor(grid))-.5)*.6), density=.08+.65*p_rain_rate;
        coverage=(1.0-smoothstep(.012,.06,x))*smoothstep(-.5,-.2,q.y)*(1.0-smoothstep(.1,.5,q.y))
            *step(1.0-density,weatherHash(floor(grid)+5.0))*.7*p_rain_opacity;
        color=vec3(p_rain_color_r,p_rain_color_g,p_rain_color_b)*vec3(.7,.82,1.0);
    }else if(p_mode<1.5){
        vec2 grid=vec2((uv.x+.035*sin(uv.y*3.0+uTime*.8))*aspect*33.0,(uv.y+uTime*.075)*33.0);
        vec2 cell=floor(grid),offset=vec2(weatherHash(cell),weatherHash(cell+3.1))*.55+.22;
        float d=length(fract(grid)-offset),density=.10+.75*p_snow_rate;
        coverage=exp(-d*d*115.0)*step(1.0-density,weatherHash(cell+5.0))*p_snow_opacity;
        color=vec3(p_snow_color_r,p_snow_color_g,p_snow_color_b);
    }else{
        vec2 p=uv*vec2(aspect,1.0)*4.0+vec2(uTime*.04,-uTime*.065);
        float cloud=weatherSmoke(p),billow=weatherSmoke(p+cloud*1.5);
        coverage=smoothstep(.48-.23*p_smoke_rate,.85,billow)*.45*p_smoke_opacity;
        color=vec3(p_smoke_color_r,p_smoke_color_g,p_smoke_color_b)*(.72+.28*cloud);
    }
    return vec4(color*coverage,coverage)+source*(1.0-coverage);
}
