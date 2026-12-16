// Independently implemented alpha silhouette blur and source-over composition.
float shadowAlpha(vec2 uv) {
    if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return 0.0;
    return salSampleInput(uv).a;
}
vec4 salEffect(vec2 uv) {
    vec4 source = salSampleInput(uv);
    vec2 origin = uv + vec2(-p_offset_x, p_offset_y) * uTexel;
    int radius = int(floor(p_blur + 0.5));
    float alpha = 0.0;
    float count = 0.0;
    for (int y = -8; y <= 8; y++) {
        if (abs(y) > radius) continue;
        for (int x = -8; x <= 8; x++) {
            if (abs(x) > radius) continue;
            alpha += shadowAlpha(origin + vec2(float(x), float(y)) * uTexel);
            count += 1.0;
        }
    }
    float behind = p_opacity * alpha / count * (1.0 - source.a);
    return vec4(source.rgb + vec3(p_red, p_green, p_blue) * behind, source.a + behind);
}
