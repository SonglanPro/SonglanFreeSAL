// Independent equal-weight box kernel. Sum premultiplied RGBA only once.
bool boxAxis(float coordinate, float first, float second) {
    if (first + second > 1.0) return coordinate <= first && 1.0 - coordinate <= second;
    return coordinate <= first || 1.0 - coordinate <= second;
}
float boxFeather(float coordinate,float first,float second){
    float width=max(.00001,p_feather);
    if(first+second>=2.)return 1.;
    float a=first-coordinate,b=coordinate-(1.-second);
    return smoothstep(0.,width,first+second>1.?min(a,b):max(a,b));
}
vec4 boxSample(vec2 uv) {
    if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return vec4(0.0);
    return salSampleInput(uv);
}
vec4 salEffect(vec2 uv) {
    vec4 base=salSampleInput(uv);
    vec2 p=2.*uv-1.;
    float mask=1.;
    if (p_shape>=.5) {
        float distance=p_shape<1.5?length(p):p_shape<2.5?abs(p.y):abs(p.x)+abs(p.y);
        mask=1.-smoothstep(.67-max(p_feather,.00001),.67,distance);
    } else {
        if (!boxAxis(uv.x, p_mask_left, p_mask_right) || !boxAxis(1.0 - uv.y, p_mask_top, p_mask_bottom)) return base;
        mask=boxFeather(uv.x,p_mask_left,p_mask_right)*boxFeather(1.-uv.y,p_mask_top,p_mask_bottom);
    }
    if(mask<=0.)return base;
    int radius = int(floor(p_radius + 0.5));
    vec4 sum = vec4(0.0);
    float count = 0.0;
    for (int y = -8; y <= 8; y++) {
        if (abs(y) > radius) continue;
        for (int x = -8; x <= 8; x++) {
            if (abs(x) > radius) continue;
            sum += boxSample(uv + vec2(float(x), float(y)) * uTexel);
            count += 1.0;
        }
    }
    return mix(base,sum/count,mask);
}
