vec4 salEffect(vec2 uv){
    if(uv.x<p_left||uv.x>1.0-p_right||uv.y<p_bottom||uv.y>1.0-p_top)return vec4(0.0);
    return salSampleInput(uv);
}
