// Feather alpha inward; scale premultiplied color by the same coverage.
vec4 salEffect(vec2 uv) {
    vec4 source = salSampleInput(uv);
    if (p_radius <= 0.0 || source.a <= 0.0) return source;
    float coverage = 0.0, total = 0.0;
    for (int y = -4; y <= 4; y++) {
        for (int x = -4; x <= 4; x++) {
            vec2 offset = vec2(float(x), float(y));
            vec2 at = uv + offset * (p_radius * 0.25) * uTexel;
            float alpha = 0.0;
            if (all(greaterThanEqual(at, vec2(0.0))) && all(lessThanEqual(at, vec2(1.0)))) alpha = salSampleInput(at).a;
            float weight = exp(-dot(offset, offset) * 0.125);
            coverage += min(alpha / source.a, 1.0) * weight;
            total += weight;
        }
    }
    return source * smoothstep(0.5, 1.0, coverage / total);
}
