// Smooth elliptical vignette, independently implemented without alpha dimming.
vec4 salEffect(vec2 uv) {
    vec4 source = salSampleInput(uv);
    if (source.a <= 0.0) return vec4(0.0);
    if (p_shape < 0.5) {
        vec2 delta = abs(uv - vec2(p_center_x, 1.0 - p_center_y));
        vec2 extent = pow(clamp(delta * (p_radius * 3.0), 0.0, 1.0), vec2(mix(6.0, 1.0, p_roundness)));
        float coverage = 1.0 - pow(max(1.0 - dot(extent, extent), 0.0), max(p_feather * 5.0, 0.0001));
        vec3 tint = vec3(p_color_r, p_color_g, p_color_b) * coverage;
        return vec4(mix(source.rgb, tint * source.a, coverage * p_opacity), source.a);
    }
    vec2 offset = abs(uv - vec2(p_center_x, 1.0 - p_center_y)) * 2.0;
    float curve = mix(12.0, 2.0, p_roundness);
    float distance = p_roundness >= 1.0 ? length(offset) :
        pow(dot(pow(offset, vec2(curve)), vec2(1.0)), 1.0 / curve);
#ifdef SAL_NATIVE_VIGNETTE
    // The native editor exposes one radius, measured at the middle of the transition.
    float midpoint = p_outer;
    float halfWidth = max(p_softness * 0.75, 1.0 / min(uResolution.x, uResolution.y));
#else
    float midpoint = (p_inner + p_outer) * 0.5;
    // Keep a usable transition when the radii meet; zero softness still permits a crisp edge.
    float halfWidth = max(max(abs(p_outer - p_inner) * 0.5, 0.05) * p_softness * 2.0, 1.0 / min(uResolution.x, uResolution.y));
#endif
    float attenuation = 1.0 - p_amount * smoothstep(midpoint - halfWidth, midpoint + halfWidth, distance);
    return vec4((source.rgb / source.a) * attenuation * source.a, source.a);
}
