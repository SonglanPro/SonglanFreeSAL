vec4 salEffect(vec2 uv) {
    vec2 pixel = ((uv - 0.5) * uResolution - vec2(p_offset_x, -p_offset_y)) / (p_scale / 100.0) + uResolution * 0.5;
    if (any(lessThan(pixel, vec2(0.0))) || any(greaterThanEqual(pixel, uResolution))) return vec4(0.0);
    vec2 cell = pixel / p_pitch;
    vec2 center = clamp((floor(cell) + 0.5) * p_pitch, vec2(0.5), uResolution - 0.5);
    vec4 color = salSampleInput(center * uTexel);
#ifdef SAL_LED_FOREGROUND
    if (p_foreground >= 0.5) {
        vec2 at = center * uTexel;
        vec4 front = textureLod(sampler2D(ledForeground, inputSampler), vec2(at.x, 1.0 - at.y), 0.0);
        color.rgb = color.rgb * (1.0 - front.a) + front.rgb * color.a;
    }
#endif
    float distanceToCenter = length(fract(cell) - 0.5);
    float edge = min(0.15, 0.5 / (p_pitch * p_scale / 100.0));
    float lamp = 1.0 - smoothstep(0.43 - edge, 0.43 + edge, distanceToCenter);
    return vec4(color.rgb * lamp * p_brightness / 100.0, color.a);
}
