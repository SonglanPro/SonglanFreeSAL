float blurOutsideRegion(vec2 uv, vec2 size, vec2 center, vec2 region, float curvature, float feather) {
    if (min(region.x, region.y) <= 0.0) return 1.0;
    vec2 halfSize = max(region * 0.5, vec2(0.00001));
    vec2 q = abs(uv - center) / halfSize - vec2(1.0 - curvature);
    float distance = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - curvature;
    float antialias = 1.0 / max(1.0, min(halfSize.x * size.x, halfSize.y * size.y));
    return smoothstep(0.0, max(feather, antialias), distance);
}

float radialMask(float coordinate, float first, float second, float pixels, float transition) {
    if (first + second == 1.0) return 1.0;
    bool overlap = first + second > 1.0;
    float left = first - coordinate, right = second - (1.0 - coordinate);
    if (overlap && first >= 1.0) left = 1.0;
    if (overlap && second >= 1.0) right = 1.0;
    if (first >= 1.0 && second >= 1.0) return 1.0;
    float distancePx = (overlap ? min(left, right) : max(left, right)) * pixels;
    return transition > 0.0 ? smoothstep(0.0, transition, distancePx) : step(0.0, distancePx);
}
float blurRadiusAt(vec2 uv, vec2 size, float radius, vec4 sides, float centered, float width, float centerX, float transition) {
    if (centered >= 0.5) {
        float distancePx = (abs(uv.x - centerX / 100.0) - width / 200.0) * size.x;
        if (width >= 100.0 || (width > 0.0 && distancePx <= 0.0)) return 0.0;
        return width > 0.0 ? radius * smoothstep(0.0, max(1.0, radius) + transition, distancePx) : radius;
    }
    return radius * min(radialMask(uv.x, sides.x, sides.y, size.x, transition),
                        radialMask(1.0 - uv.y, sides.z, sides.w, size.y, transition));
}
