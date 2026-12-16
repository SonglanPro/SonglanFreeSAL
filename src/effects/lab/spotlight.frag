// Independently implemented soft circular spotlight in short-edge image units.
vec4 salEffect(vec2 uv) {
    vec4 source = salSampleInput(uv);
    if (source.a <= 0.0) return vec4(0.0);
    vec2 center = vec2(p_center_x, 1.0 - p_center_y);
    if (p_speed > 0.0) {
        float phase = uTime * p_speed * 6.28318530718;
        center += 0.15 * vec2(sin(phase), cos(phase) - 1.0);
    }
    float distance = length((uv - center) * uResolution / min(uResolution.x, uResolution.y));
    float spot = 1.0 - smoothstep(max(0.0, p_radius - p_softness * 0.5), p_radius + p_softness * 0.5, distance);
    vec3 lighting = vec3(p_ambient) + (1.0 - p_ambient) * spot * p_intensity * vec3(p_red, p_green, p_blue);
    return vec4((source.rgb / source.a) * lighting * source.a, source.a);
}
