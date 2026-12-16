// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SAL Studio contributors
vec4 salEffect(vec2 uv){
    // 纵向以 480 行为基准，保持方形像素；裁剪到画幅的末块单独取中心。
    float rows=max(1.,round(p_resolution*480.));
    float pitch=max(1.,uResolution.y/rows);
    if(pitch<=1.)return salSampleInput(uv);
    vec2 start=floor(uv*uResolution/pitch)*pitch;
    vec2 finish=min(start+pitch,uResolution);
    return salSampleInput((start+finish)*(.5*uTexel));
}
