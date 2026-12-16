// Image-space radial scattering inspired by Three GodRaysShader; independently combined with alpha-aware bright extraction. Not 3D relighting.
vec4 salEffect(vec2 uv){
 vec4 src=salSampleInput(uv);vec2 delta=(vec2(p_originX,p_originY)-uv)*p_density;vec3 sum=vec3(0);float weights=0.;
 float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 for(int i=0;i<96;i++){float t=(float(i)+jitter)/96.;float weight=exp(-p_decay*t);vec2 q=uv+delta*t;vec4 c=vec4(0);if(all(greaterThanEqual(q,vec2(0)))&&all(lessThanEqual(q,vec2(1))))c=salSampleInput(q);vec3 straight=c.a>0.?c.rgb/c.a:vec3(0);float brightness=dot(straight,vec3(.2126,.7152,.0722));float mask=smoothstep(p_threshold,p_threshold+.12,brightness);sum+=c.rgb*mask*weight;weights+=weight;}
 vec3 rays=sum/max(weights,1e-6)*p_amount*vec3(p_red,p_green,p_blue);float coverage=1.-exp(-max(max(rays.r,rays.g),rays.b));float alpha=src.a+coverage*(1.-src.a);
 return vec4(src.rgb+rays,alpha);
}