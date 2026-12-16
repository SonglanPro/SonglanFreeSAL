// Directional alpha rim. See licenses/third-party/directional-rim-light/README.md.
float directionalRimBand(vec2 uv,vec2 delta,vec2 texel,float alpha,bool sharpen){
    float band=1.;
    float flatBand=1.;
    // Integrate coverage within each weighted interval so an opaque edge
    // crossing the ray does not switch a whole interval at once.
    vec2 quarter=delta*.25;
    for(int i=18;i>=1;--i){
        vec2 start=uv+delta*(float(i)-.375);
        float coverage=.25*(rimReadAlpha(start,texel)+rimReadAlpha(start+quarter,texel)+
            rimReadAlpha(start+2.*quarter,texel)+rimReadAlpha(start+3.*quarter,texel));
        float inverseWeight=float(i)/18.;
        band*=1.-coverage*inverseWeight;
        if(band<=0.)return 0.;
        flatBand*=1.-alpha*inverseWeight;
    }
    band=clamp((band-flatBand)/max(1.-flatBand,.00001),0.,1.);
    if(sharpen){
        float nearest=rimReadAlpha(uv+delta,texel);
        band*=clamp((alpha-nearest)/max(alpha,.00001),0.,1.);
    }
    return band;
}

vec3 directionalRimColor(vec3 base,vec3 shaded,vec3 color,float intensity){
    float luminance=clamp(dot(base,vec3(.2126,.7152,.0722)),0.,1.);
    vec3 light=color*(intensity*mix(.35,.55,luminance));
    vec3 room=max(1.-shaded,vec3(0.));
    vec3 knee=.2*room;
    vec3 shoulder=clamp((light-room+knee)/max(2.*knee,vec3(.00001)),0.,1.);
    return shaded+min(room,light-knee*shoulder*shoulder);
}
