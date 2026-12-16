// Independently written bilateral filter. Concept reference: Michele Morrone's
// glslSmartDeNoise (BSD-2-Clause), OBS conversion by Euiko; no source copied.
vec4 denoiseSample(vec2 uv) {
    if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return vec4(0.0);
    return salSampleInput(uv);
}
vec4 salEffect(vec2 uv) {
    vec4 source = salSampleInput(uv);
    if (source.a <= 0.0 || p_amount <= 0.0) return source;
    vec3 center = source.rgb / source.a;
    int radius = min(6, int(floor(p_sigma * p_ksigma + 0.5)));
    vec3 sum = vec3(0.0);
    float weights = 0.0;
    for (int y = -6; y <= 6; y++) {
        for (int x = -6; x <= 6; x++) {
            int distanceSquared = x * x + y * y;
            if (distanceSquared > radius * radius) continue;
            vec4 neighbour = denoiseSample(uv + vec2(float(x), float(y)) * uTexel);
            if (neighbour.a <= 0.0) continue;
            vec3 color = neighbour.rgb / neighbour.a;
            vec3 difference = color - center;
            float spatial = float(distanceSquared) / (2.0 * p_sigma * p_sigma);
            float range = dot(difference, difference) / (2.0 * p_threshold * p_threshold);
            float weight = exp(-spatial - range) * neighbour.a;
            sum += color * weight;
            weights += weight;
        }
    }
    vec3 color = mix(center, sum / weights, p_amount);
    return vec4(color * source.a, source.a);
}
