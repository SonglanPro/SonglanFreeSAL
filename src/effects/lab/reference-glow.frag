vec4 glowTexel(ivec2 at){
    ivec2 size=ivec2(IMG_SIZE(inputImage));
    vec4 c=texelFetch(inputImage,clamp(at,ivec2(0),size-1),0);
    return vec4(c.rgb*c.a,c.a);
}
vec4 glowSource(vec2 uv){
    vec2 at=uv*IMG_SIZE(inputImage)-.5, f=fract(at);
    ivec2 q=ivec2(floor(at));
    return mix(mix(glowTexel(q),glowTexel(q+ivec2(1,0)),f.x),
               mix(glowTexel(q+ivec2(0,1)),glowTexel(q+ivec2(1,1)),f.x),f.y);
}
float glowLight(vec4 c){return max(max(c.r,c.g),c.b)/max(c.a,1e-5);}
float glowWeight(vec4 c,float threshold,float knee){return clamp(max(glowLight(c)-threshold,knee)/max(glowLight(c),1e-5),0.0,1.0);}
vec4 glowExtract(vec2 uv){
    vec2 delta=1.0/IMG_SIZE(downsampled);
    vec4 c=IMG_NORM_PIXEL(downsampled,uv),nw=IMG_NORM_PIXEL(downsampled,uv-delta),se=IMG_NORM_PIXEL(downsampled,uv+delta);
    vec4 sw=IMG_NORM_PIXEL(downsampled,uv+delta*vec2(-1.0,1.0)),ne=IMG_NORM_PIXEL(downsampled,uv+delta*vec2(1.0,-1.0));
    float cut=threshold<=.04045?threshold/12.92:pow((threshold+.055)/1.055,2.4);
    float knee=cut*softness+1e-5, bend=clamp(glowLight(c)-cut+knee,0.0,2.0*knee);
    bend=bend*bend*.25/knee;
    float last=glowWeight(ne,cut,bend);
    return clamp((c*glowWeight(c,cut,bend)+nw*glowWeight(nw,cut,bend)+sw*glowWeight(sw,cut,bend)
        +(ne+se)*last)*.2,0.0,1.0);
}
vec4 glowLevel(int index,vec2 uv){
    if(index<0)return IMG_NORM_PIXEL(bright,uv);
    if(index==0)return IMG_NORM_PIXEL(level0,uv);
    if(index==1)return IMG_NORM_PIXEL(level1,uv);
    if(index==2)return IMG_NORM_PIXEL(level2,uv);
    if(index==3)return IMG_NORM_PIXEL(level3,uv);
    if(index==4)return IMG_NORM_PIXEL(level4,uv);
    return IMG_NORM_PIXEL(level5,uv);
}
vec2 glowLevelSize(int index){
    if(index<0)return IMG_SIZE(bright);
    if(index==0)return IMG_SIZE(level0);
    if(index==1)return IMG_SIZE(level1);
    if(index==2)return IMG_SIZE(level2);
    if(index==3)return IMG_SIZE(level3);
    if(index==4)return IMG_SIZE(level4);
    return IMG_SIZE(level5);
}
vec4 glowFilter(int index,vec2 uv){
    vec2 t=1.0/glowLevelSize(index);
    vec4 center=glowLevel(index,uv);
    vec4 horizontal=glowLevel(index,uv+vec2(t.x,0.0))+glowLevel(index,uv-vec2(t.x,0.0));
    vec4 diagonals=glowLevel(index,uv+t*.5)+glowLevel(index,uv-t*.5)
        +glowLevel(index,uv+t*vec2(-.5,.5))+glowLevel(index,uv+t*vec2(.5,-.5));
    return (center+horizontal+glowLevel(index,uv+vec2(0.0,t.y))+glowLevel(index,uv-vec2(0.0,t.y))+2.0*diagonals)*.125;
}
vec4 glowOverlay(vec2 uv){
#ifdef SAL_GLOW_FILTER_OVERLAY
    // The two passes share a texel grid. Preserve the former RGBA16F store.
    vec4 filtered=glowFilter(0,uv);
    vec3 light=vec3(unpackHalf2x16(packHalf2x16(filtered.rg)),unpackHalf2x16(packHalf2x16(filtered.ba)).x);
    vec2 boundary=.5/IMG_SIZE(level0);
    uv=clamp(uv,boundary,1.0-boundary);
    if(radius>1.0)
#else
    vec2 boundary=.5/IMG_SIZE(glow0);
    uv=clamp(uv,boundary,1.0-boundary);
    vec3 light=IMG_NORM_PIXEL(glow0,uv).rgb;
#endif
    light+=IMG_NORM_PIXEL(glow1,uv).rgb*clamp(radius-1.0,0.0,1.0)+IMG_NORM_PIXEL(glow2,uv).rgb*clamp(radius-2.0,0.0,1.0)
        +IMG_NORM_PIXEL(glow3,uv).rgb*clamp(radius-3.0,0.0,1.0)+IMG_NORM_PIXEL(glow4,uv).rgb*clamp(radius-4.0,0.0,1.0)
        +IMG_NORM_PIXEL(glow5,uv).rgb*clamp(radius-5.0,0.0,1.0);
    light/=radius+1.0;
    vec3 luminance=vec3(.299,.587,.114);
    light+=dot(IMG_NORM_PIXEL(bright,uv).rgb,luminance);
    light=clamp(mix(vec3(dot(light,luminance)),light,1.0+saturation)*vec3(tint_r,tint_g,tint_b)*(1.0+intensity)*opacity,0.0,1.0);
    return vec4(light,max(max(light.r,light.g),light.b));
}
#ifdef SAL_GLOW_OVERLAY
vec4 glowResult(vec4 color,vec2 uv){
    // Keep the former FP16 output boundary before blending in linear premultiplied space.
    color=vec4(unpackHalf2x16(packHalf2x16(color.rg)),unpackHalf2x16(packHalf2x16(color.ba)));
    if(isfData[0].w<1.0){
        vec4 original=IMG_NORM_PIXEL(inputImage,uv);
        original.rgb*=original.a;
        color=mix(original,color,isfData[0].w);
    }
    return color.a>0.0?vec4(color.rgb/color.a,color.a):vec4(0.0);
}
#endif
void main(){
    vec2 uv=isf_FragNormCoord;
    if(PASSINDEX==0){gl_FragColor=glowSource(uv);return;}
    if(PASSINDEX==1){gl_FragColor=glowExtract(uv);return;}
    if(PASSINDEX<14){
        int index=(PASSINDEX-2)/2;
        if(PASSINDEX%2==0){
            int previous=index-1;
            vec2 t=1.0/glowLevelSize(previous);
            gl_FragColor=(glowLevel(previous,uv)+glowLevel(previous,uv-t)+glowLevel(previous,uv+t)
                +glowLevel(previous,uv+t*vec2(-1.0,1.0))+glowLevel(previous,uv+t*vec2(1.0,-1.0)))*.25;
        }else gl_FragColor=glowFilter(index,uv);
        return;
    }
#ifdef SAL_GLOW_OVERLAY
    // Evaluate the nonlinear overlay at glow0 texel centers, before interpolation.
    if(PASSINDEX==14){gl_FragColor=glowOverlay(uv);return;}
    vec4 base=glowSource(uv);
    ivec2 extent=ivec2(IMG_SIZE(glowOverlayImage));
    vec2 location=uv*vec2(extent)-.5;
    ivec2 q=ivec2(floor(location)),lo=clamp(q,ivec2(0),extent-1),hi=clamp(q+1,ivec2(0),extent-1);
    vec2 f=fract(location);
    vec4 light=mix(mix(texelFetch(glowOverlayImage,lo,0),texelFetch(glowOverlayImage,ivec2(hi.x,lo.y),0),f.x),
                   mix(texelFetch(glowOverlayImage,ivec2(lo.x,hi.y),0),texelFetch(glowOverlayImage,hi,0),f.x),f.y);
    gl_FragColor=glowResult(vec4(base.rgb+light.rgb,base.a+(1.0-base.a)*light.a),uv);
#else
    vec4 base=glowSource(uv);
    if(opacity<=0.0){gl_FragColor=base;return;}
    vec2 glowSize=IMG_SIZE(glow0), location=uv*glowSize-.5;
    vec2 p=(floor(location)+.5)/glowSize, f=fract(location), t=1.0/glowSize;
    vec4 light=mix(mix(glowOverlay(p),glowOverlay(p+vec2(t.x,0.0)),f.x),
                   mix(glowOverlay(p+vec2(0.0,t.y)),glowOverlay(p+t),f.x),f.y);
    gl_FragColor=vec4(base.rgb+light.rgb,base.a+(1.0-base.a)*light.a);
#endif
}
