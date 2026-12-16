// Independent radial RGB separation; no Shadertoy spectrum/distortion code copied.
vec3 aberrationColor(vec2 uv) {
    if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return vec3(0.0);
    vec4 c = salSampleInput(uv);
    return c.a > 0.0 ? c.rgb / c.a : vec3(0.0);
}
vec4 salEffect(vec2 uv) {
    vec4 source = salSampleInput(uv);
    if (source.a <= 0.0) return vec4(0.0);
    vec2 delta = (uv - vec2(p_center_x, 1.0 - p_center_y)) * 2.0 * p_amount * uTexel;
    vec3 color = vec3(aberrationColor(uv - delta).r, source.g / source.a, aberrationColor(uv + delta).b);
    return vec4(color * source.a, source.a);
}
