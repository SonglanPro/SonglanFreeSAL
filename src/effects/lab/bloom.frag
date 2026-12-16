// Independent single-pass bright-neighbour diffusion; linear premultiplied RGBA.
vec4 bloomSample(vec2 uv) {
    if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return vec4(0.0);
    vec4 c = salSampleInput(uv);
    vec3 straight = c.a > 0.0 ? c.rgb / c.a : vec3(0.0);
    float brightness = dot(straight, vec3(0.2126, 0.7152, 0.0722));
    float knee = min(p_threshold, 0.15);
    float soft = clamp(brightness - p_threshold + knee, 0.0, 2.0 * knee);
    soft = soft * soft / max(4.0 * knee, 0.00001);
    float contribution = max(brightness - p_threshold, soft) / max(brightness, 0.00001);
    vec3 energy = c.rgb * contribution;
    return vec4(energy, max(max(energy.r, energy.g), energy.b));
}
vec4 salEffect(vec2 uv) {
    vec4 source = salSampleInput(uv);
    if (p_radius <= 0.0 || p_intensity <= 0.0) return source;
    vec4 light = vec4(0.0);
    float weight = 0.0;
    for (int ring = 1; ring <= 4; ring++) {
        float distance = float(ring) / 4.0;
        float w = 1.0 - 0.75 * distance;
        for (int direction = 0; direction < 12; direction++) {
            float angle = float(direction) * 6.28318530718 / 12.0;
            light += bloomSample(uv + vec2(cos(angle), sin(angle)) * p_radius * distance * uTexel) * w;
            weight += w;
        }
    }
    light /= weight;
    // A small extra blur softens the ring layering of the main diffusion.
    vec4 small = vec4(0.0);
    for (int i = 0; i < 4; i++) {
        float a = float(i) * 1.57079632679;
        small += bloomSample(uv + vec2(cos(a), sin(a)) * p_radius * 0.18 * uTexel);
    }
    light = mix(light, max(light, small * 0.25), 0.35);
    vec4 glow = 1.0 - exp(-max(light, vec4(0.0)) * p_intensity);
    float alpha = source.a + (1.0 - source.a) * glow.a;
    return vec4(source.rgb + (1.0 - clamp(source.rgb, 0.0, 1.0)) * glow.rgb, alpha);
}
