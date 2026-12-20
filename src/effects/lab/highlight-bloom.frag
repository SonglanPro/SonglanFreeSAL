// Independent single-pass bright-neighbour diffusion; linear premultiplied RGBA.
vec4 bloomSample(vec2 uv, bool edge) {
    if (edge && (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0))))) return vec4(0.0);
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
#ifdef SAL_BLOOM_TILES
layout(set=0,binding=3) uniform texture2D bloomTiles;

float bloomTile() {
    ivec2 grid = ivec2(ceil(uResolution / 8.0));
    ivec2 tile = ivec2(vUv * vec2(grid));
    if (chain.w != -2.0) {
        // Bilinear interpolation preserves the premultiplied luminance bound.
        float cutoff = p_threshold - min(p_threshold, 0.15) - 0.001;
        for (int y = 0; y < 8; ++y) for (int x = 0; x < 8; ++x) {
            ivec2 at = tile * 8 + ivec2(x, y);
            vec4 c = texelFetch(inputTexture, min(at, ivec2(uResolution) - 1), 0);
            if (chain.w == -3.0 ? c.a > 0.0 : c.a < 0.0 || dot(c.rgb, vec3(0.2126, 0.7152, 0.0722)) > cutoff * c.a) return 1.0;
        }
        return 0.0;
    }
    // Include the bilinear footprint on both sides of the disk.
    int reach = int(ceil((p_radius + 2.0) / 8.0));
    ivec2 lo = max(tile - reach, ivec2(0)), hi = min(tile + reach, grid - 1);
    // The mask is binary. One linear sample between four texels tests all four.
    // Overlap the preceding pair at an odd edge so no tile outside the disk bounds contributes.
    for (int y = lo.y; y <= hi.y; y += 2) for (int x = lo.x; x <= hi.x; x += 2) {
        vec2 at = vec2(min(ivec2(x, y) + 1, hi)) / vec2(grid);
        if (textureLod(sampler2D(inputTexture, inputSampler), at, 0.0).r > 0.0) return 1.0;
    }
    return 0.0;
}
#endif
vec4 bloomDisk(vec2 uv, vec2 scale, bool edge) {
    vec4 light = vec4(0.0);
    // Equal-area spiral pairs cover the disk without repeating the same axes.
    // The taper falls to zero at the radius and matches the previous spread.
    vec2 direction = vec2(1.0, 0.0);
    for (int i = 0; i < 48; ++i) {
        float distanceSquared = (float(i) + 0.5) / 48.0;
        vec2 offset = direction * sqrt(distanceSquared) * scale;
        light += (bloomSample(uv + offset, edge) + bloomSample(uv - offset, edge)) * (1.0 - distanceSquared);
        direction = vec2(-0.737368878 * direction.x - 0.675490294 * direction.y,
                          0.675490294 * direction.x - 0.737368878 * direction.y);
    }
    return light / 48.0;
}
vec4 salEffect(vec2 uv) {
    vec4 source = salSampleInput(uv);
#ifdef SAL_BLOOM_TILES
    if (chain.w > 0.0 && texelFetch(bloomTiles, ivec2(vUv * uResolution) / 8, 0).r == 0.0) return source;
#endif
    if (p_radius <= 0.0 || p_intensity <= 0.0) return source;
    vec2 scale = p_radius * uTexel;
    vec4 light;
#ifdef SAL_BLOOM_TILES
    // The full disk fits inside the image for interior pixels.
    if (all(greaterThanEqual(min(uv, 1.0 - uv), scale))) light = bloomDisk(uv, scale, false);
    else light = bloomDisk(uv, scale, true);
#else
    light = bloomDisk(uv, scale, true);
#endif
    vec4 glow = 1.0 - exp(-max(light, vec4(0.0)) * p_intensity);
    float alpha = source.a + (1.0 - source.a) * glow.a;
    return vec4(source.rgb + (1.0 - clamp(source.rgb, 0.0, 1.0)) * glow.rgb, alpha);
}
