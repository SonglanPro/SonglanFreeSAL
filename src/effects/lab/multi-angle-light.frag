// Surface fill and silhouette lighting use the same position for each emitter.
float lampAlpha(vec2 uv){
 if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return 0.;
 return salSampleInput(uv).a;
}
float angleRim(vec2 uv,float alpha,vec3 light){
 if(p_rim_enabled<.5||p_rim_strength<=0.)return 0.;
 float projected=length(light.xy);
 vec2 direction=light.xy/max(projected,.0001);
 float width=p_rim_width*min(uResolution.x,uResolution.y)/1080.;
 float edge=0.;
 for(int i=1;i<=4;i++){
  vec2 offset=float(i)*.25*width/uResolution;
  float neighbor;
  if(projected>.0001)neighbor=lampAlpha(uv+direction*offset);
  else neighbor=min(min(lampAlpha(uv+vec2(offset.x,0.)),lampAlpha(uv-vec2(offset.x,0.))),
                    min(lampAlpha(uv+vec2(0.,offset.y)),lampAlpha(uv-vec2(0.,offset.y))));
  edge+=max(alpha-neighbor-alpha/1024.,0.);
 }
 return p_rim_strength*smoothstep(0.,.05+.4*p_rim_softness,edge/(4.*max(alpha,1.e-5)));
}
void angleLight(vec2 uv,float alpha,vec3 normal,vec2 ring,float height,float enabled,float intensity,float feather,vec3 color,inout vec3 illumination){
 if(enabled<.5||intensity<=0.)return;
 vec3 light=normalize(vec3(ring.x*2.4,height-1.,ring.y*2.4));
 float wrap=mix(.15,.65,feather/64.);
 float fill=smoothstep(-wrap,1.,dot(normal,light));
 if(light.z<0.)fill*=1.+light.z;
 illumination+=intensity*color*(fill+angleRim(uv,alpha,light));
}
void sideLight(vec2 uv,float alpha,vec3 normal,float side,float height,float enabled,float intensity,float feather,vec3 color,inout vec3 illumination,inout vec3 exposure,inout float shade){
 if(enabled<.5||intensity<=0.)return;
 vec3 light=normalize(vec3(side*2.4,height-1.,0.));
 float width=mix(.11,.47,feather/64.);
 // Height tips the penumbra, while a side lamp still falls across the face.
 float facing=smoothstep(-.55*width,1.35*width,normal.x*light.x+.28*normal.y*light.y);
 float strength=intensity/(1.+.28*intensity);
 exposure+=2.8*strength*facing*color;
 illumination+=intensity*color*angleRim(uv,alpha,light);
 // Opposing lights fill the same shadow instead of darkening it twice.
 shade=max(shade,.78*strength*max(max(color.r,color.g),color.b));
}
vec4 salEffect(vec2 uv){
 vec4 source=salSampleInput(uv);
 if(source.a<=0.)return source;
 vec3 normal=normalize(vec3((uv-.5)*2.,.7));
 const float diagonal=.70710678118;
 vec3 illumination=vec3(0.);
 vec3 sideExposure=vec3(0.);
 float shade=0.;
 angleLight(uv,source.a,normal,vec2(0.,1.),p_top_height,p_top_enabled,p_top_intensity,p_top_feather,vec3(p_top_color_r,p_top_color_g,p_top_color_b),illumination);
 angleLight(uv,source.a,normal,vec2(diagonal,diagonal),p_topRight_height,p_topRight_enabled,p_topRight_intensity,p_topRight_feather,vec3(p_topRight_color_r,p_topRight_color_g,p_topRight_color_b),illumination);
 sideLight(uv,source.a,normal,1.,p_right_height,p_right_enabled,p_right_intensity,p_right_feather,vec3(p_right_color_r,p_right_color_g,p_right_color_b),illumination,sideExposure,shade);
 angleLight(uv,source.a,normal,vec2(diagonal,-diagonal),p_bottomRight_height,p_bottomRight_enabled,p_bottomRight_intensity,p_bottomRight_feather,vec3(p_bottomRight_color_r,p_bottomRight_color_g,p_bottomRight_color_b),illumination);
 angleLight(uv,source.a,normal,vec2(0.,-1.),p_bottom_height,p_bottom_enabled,p_bottom_intensity,p_bottom_feather,vec3(p_bottom_color_r,p_bottom_color_g,p_bottom_color_b),illumination);
 angleLight(uv,source.a,normal,vec2(-diagonal,-diagonal),p_bottomLeft_height,p_bottomLeft_enabled,p_bottomLeft_intensity,p_bottomLeft_feather,vec3(p_bottomLeft_color_r,p_bottomLeft_color_g,p_bottomLeft_color_b),illumination);
 sideLight(uv,source.a,normal,-1.,p_left_height,p_left_enabled,p_left_intensity,p_left_feather,vec3(p_left_color_r,p_left_color_g,p_left_color_b),illumination,sideExposure,shade);
 angleLight(uv,source.a,normal,vec2(-diagonal,diagonal),p_topLeft_height,p_topLeft_enabled,p_topLeft_intensity,p_topLeft_feather,vec3(p_topLeft_color_r,p_topLeft_color_g,p_topLeft_color_b),illumination);
 // Use a shared highlight limit so white light preserves the original hue.
 float headroom=clamp(1.-max(max(source.r,source.g),source.b)/source.a,0.,1.);
 vec3 gain=1.+headroom*smoothstep(.02,.65,headroom)*(1.-exp(-illumination));
 vec3 lit=source.rgb*gain;
 if(shade>0.){
  float peak=clamp(max(max(lit.r,lit.g),lit.b)/source.a,0.,1.);
  vec3 sideGain=exp2(sideExposure-shade);
  // Roll off only positive exposure near white. Keep the penumbra visible on pale artwork.
  lit*=sideGain/(1.+peak*max(sideGain-1.,vec3(0.)));
 }
 return vec4(lit,source.a);
}
