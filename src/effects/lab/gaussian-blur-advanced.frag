#include "blur-region.glsl"
vec4 boxSample(vec2 uv) {
    return salSampleInput(clamp(uv, 0.5 * uTexel, vec2(1.0) - 0.5 * uTexel));
}
vec4 salEffect(vec2 uv) {
    vec4 base = salSampleInput(uv);
    float coverage = p_region_enabled < 0.5 ? 1.0 : blurOutsideRegion(vec2(uv.x, 1.0 - uv.y), uResolution,
        vec2(p_region_center_x, p_region_center_y) / 100.0, vec2(p_region_width, p_region_height) / 100.0,
        p_region_curvature / 100.0, p_region_feather / 100.0);
    float radius = p_radius;
    if (radius <= 0.0 || coverage <= 0.0) return base;
    // Bilinear reads combine adjacent texels of the uniform square kernel.
    vec4 sum = vec4(0.0);
    float total = 0.0;
    int extent = int(ceil(radius));
    for (int y = -extent; y <= extent; y += 2) {
        float a = clamp(radius + 1.0 - abs(float(y)), 0.0, 1.0);
        float b = y < extent ? clamp(radius + 1.0 - abs(float(y+1)), 0.0, 1.0) : 0.0;
        float wy = a+b;
        for (int x = -extent; x <= extent; x += 2) {
            float c = clamp(radius + 1.0 - abs(float(x)), 0.0, 1.0);
            float d = x < extent ? clamp(radius + 1.0 - abs(float(x+1)), 0.0, 1.0) : 0.0;
            float wx = c+d;
            vec2 offset = vec2(float(x)+d/wx, float(y)+b/wy);
            sum += boxSample(uv + offset*uTexel) * (wx*wy);
            total += wx*wy;
        }
    }
    return mix(base, sum / total, coverage);
}
