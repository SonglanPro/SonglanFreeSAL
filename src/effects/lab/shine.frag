// Procedural light band; intentionally no luma texture or upstream wipe modes.
vec4 salEffect(vec2 uv) {
    vec4 source = salSampleInput(uv);
    if (source.a <= 0.0) return vec4(0.0);
    vec3 color = source.rgb / source.a;
    float angle = radians(p_angle);
    float coordinate = dot(uv - 0.5, vec2(cos(angle), sin(angle))) + 0.5;
    float position = fract(p_position + uTime * p_speed);
    float band = 1.0 - smoothstep(0.0, p_width * 0.5, abs(coordinate - position));
    color += vec3(p_red, p_green, p_blue) * p_intensity * band;
    return vec4(color * source.a, source.a);
}
