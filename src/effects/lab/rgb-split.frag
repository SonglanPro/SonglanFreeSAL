// Independent constant per-channel translation in actual input pixels.
vec3 splitColor(vec2 uv) {
    if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return vec3(0.0);
    vec4 c = salSampleInput(uv);
    return c.a > 0.0 ? c.rgb / c.a : vec3(0.0);
}
vec4 salEffect(vec2 uv) {
    vec4 source = salSampleInput(uv);
    if (source.a <= 0.0) return vec4(0.0);
    if (p_mode < 1.5) {
        float aspect = uResolution.x / uResolution.y;
        float strength = p_intensity * 0.01;
        vec2 redOffset, blueOffset;
        if (p_mode < 0.5) {
            float angle = radians(p_angle + 180.0);
            float opposite = angle + 3.14159012;
            redOffset = vec2(cos(angle) / aspect, sin(angle)) * strength;
            blueOffset = vec2(cos(opposite) / aspect, sin(opposite)) * strength;
        } else {
            blueOffset = (uv - 0.5) * vec2(1.0 / aspect, 1.0) * (2.0 * strength);
            redOffset = -blueOffset;
        }
        vec4 red = salSampleInput(clamp(uv + redOffset, 0.0, 1.0));
        vec4 blue = salSampleInput(clamp(uv + blueOffset, 0.0, 1.0));
        float redValue = red.a > 0.0 ? red.r * source.a / red.a : 0.0;
        float blueValue = blue.a > 0.0 ? blue.b * source.a / blue.a : 0.0;
        return vec4(redValue, source.g, blueValue, source.a);
    }
    vec3 color = vec3(
        splitColor(uv + vec2(-p_red_x, p_red_y) * uTexel).r,
        splitColor(uv + vec2(-p_green_x, p_green_y) * uTexel).g,
        splitColor(uv + vec2(-p_blue_x, p_blue_y) * uTexel).b);
    return vec4(color * source.a, source.a);
}
