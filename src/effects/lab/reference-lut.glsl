vec3 sampleColorTable(vec3 linear,float index){
    vec3 encoded=mix(linear*12.92,1.055*pow(linear,vec3(1.0/2.4))-.055,step(vec3(.0031308),linear));
    float blue=encoded.b*31.0;
    vec2 point=vec2((32.0*floor(blue)+31.0*encoded.r+.5)/1024.0,(32.0*floor(index)+31.0*encoded.g+.5)/IMG_SIZE(colorTables).y);
    vec3 low=IMG_NORM_PIXEL(colorTables,point).rgb;
    vec3 high=IMG_NORM_PIXEL(colorTables,point+vec2(1.0/32.0,0.0)).rgb;
    vec3 sampled=mix(low,high,fract(blue));
    return mix(sampled/12.92,pow((sampled+.055)/1.055,vec3(2.4)),step(vec3(.04045),sampled));
}
