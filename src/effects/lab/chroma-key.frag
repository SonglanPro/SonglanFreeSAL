vec2 keyChroma(vec3 srgb) {
    return vec2(dot(srgb, vec3(-0.100644, -0.338572, 0.439216)),
                dot(srgb, vec3(0.439216, -0.398942, -0.040274)));
}

vec4 salEffect(vec2 uv) {
    vec4 source = salSampleInput(uv);
    if (source.a <= 0.0) return vec4(0.0);

    // Match in display-space chroma and preserve scene-linear, premultiplied output.
    vec3 color = source.rgb / source.a;
    vec3 ldr = clamp(color, 0.0, 1.0);
    vec3 srgb = mix(12.92 * ldr, 1.055 * pow(ldr, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), ldr));
    if (p_mode >= 0.5) {
        float luma = dot(srgb, vec3(0.2126, 0.7152, 0.0722));
        float distanceToCutoff = p_luma_remove >= 0.5 ? p_luma_threshold - luma : luma - p_luma_threshold;
        float coverage = p_luma_smoothness > 0.0
            ? smoothstep(0.0, p_luma_smoothness, distanceToCutoff)
            : float(distanceToCutoff > 0.0);
        return source * coverage;
    }
    float difference = distance(keyChroma(srgb), keyChroma(vec3(p_color_r, p_color_g, p_color_b)));
    float coverage = p_smoothness > 0.0
        ? smoothstep(p_similarity, p_similarity + p_smoothness, difference)
        : float(difference > p_similarity);
    float alpha = source.a * coverage;
    if (alpha <= 0.0) return vec4(0.0);

    float keepColor = p_spill > 0.0 ? smoothstep(p_similarity, p_similarity + p_spill, difference) : 1.0;
    vec3 neutral = vec3(dot(color, vec3(0.2126, 0.7152, 0.0722)));
    return vec4(mix(neutral, color, keepColor) * alpha, alpha);
}
