// Directional silhouette lighting. Source and notices for the original
// directional alpha effect: licenses/third-party/directional-rim-light/README.md.
#include "directional-rim-distance.glsl"

vec3 rimNormal(vec2 edge,vec2 texel){
 vec2 dx=vec2(texel.x,0.),dy=vec2(0.,texel.y);
 float bl=rimAlpha(edge-dx-dy),br=rimAlpha(edge+dx-dy);
 float tl=rimAlpha(edge-dx+dy),tr=rimAlpha(edge+dx+dy);
 float left=rimAlpha(edge-dx),right=rimAlpha(edge+dx),bottom=rimAlpha(edge-dy),top=rimAlpha(edge+dy);
 vec2 normal=vec2(bl+tl-br-tr,bl+br-tl-tr);
 normal+=2.*vec2(left-right,bottom-top);
 return vec3(normal,max(max(max(left,right),max(bottom,top)),max(max(bl,br),max(tl,tr))));
}

vec3 rimBlend(vec3 base,vec3 light,float amount){
 vec3 room=max(1.-base,0.);
 float luminance=dot(clamp(base,0.,1.),vec3(.2126,.7152,.0722));
 if(p_blendMode<.5)return base+amount*light*(.36+.64*sqrt(luminance))*(1.-.55*luminance);
 if(p_blendMode<1.5)return base+amount*light;
 if(p_blendMode<2.5)return base+amount*light*room;
 if(p_blendMode<3.5){
  float peak=max(light.r,max(light.g,light.b));
  vec3 tint=light/max(peak,.0001)*max(.48,luminance+.18);
  return mix(base,tint,.8*amount*peak);
 }
 if(p_blendMode<4.5)return base+.55*amount*light*sqrt(room);
 if(p_blendMode<5.5)return base+amount*light*(.42+1.3*smoothstep(.05,.55,luminance));
 return mix(base,light,amount);
}

vec4 salEffect(vec2 uv){
 vec4 source=salSampleInput(uv);
 if(p_mix<=0.||p_opacity<=0.||p_brightness<=0.)return source;
 float angle=radians(mod(p_angle,360.));
 vec2 direction=vec2(cos(angle),sin(angle));
 float scale=max(.5,uResolution.y/1080.);
 vec3 srgb=vec3(p_color_r,p_color_g,p_color_b);
 vec3 light=mix(srgb/12.92,pow((srgb+.055)/1.055,vec3(2.4)),step(vec3(.04045),srgb));
 float opacity=p_opacity*p_mix;
 vec4 result=source;
 bool outside=p_side>.5,inside=rimContains(source.a);
 if(p_width>0.&&(outside?source.a<1.:inside)){
  float width=p_width*scale;
  vec4 edge=salReadRimField(uv);
  float distance=length(edge.xy);
  if(edge.z>.5&&distance<width){
   float soft=min(width,max(.7,p_feather*scale));
   float proximity=1.-distance/width;
   float band=proximity*smoothstep(0.,soft,width-distance);
   vec2 edgeUv=uv+edge.xy/uResolution;
   vec3 surface=rimNormal(edgeUv,1./uResolution);
   vec2 outward=inside?edge.xy:-edge.xy;
   vec2 normal=length(surface.xy)>.001?surface.xy:outward;
   float facing=length(normal)>.001?dot(normal,direction)/length(normal):1.;
   float energy=band*p_brightness*(1.+p_contrast)*smoothstep(0.,1.,facing);
   float amount=(1.-exp(-energy))*opacity;
   vec3 base=source.a>0.?source.rgb/max(source.a,.00001):vec3(0.);
   if(outside){
    float coverage=max(surface.z,rimAlpha(edgeUv));
    // Keep the outer band continuous as fractional coverage moves across pixels.
    float interior=smoothstep(0.,.5*max(coverage,rimAlphaCutoff),source.a)*smoothstep(.5,1.,distance);
    float glow=(1.-source.a)*(1.-interior)*amount*coverage;
    result=vec4(rimBlend(base,light,glow)*source.a+light*glow,source.a+glow);
   }else result.rgb=rimBlend(base,light,amount)*source.a;
  }
 }
 float glow=0.;
 if(result.a<1.&&p_halo_opacity>0.&&p_halo_radius>0.){
  vec2 offset=direction*(p_halo_radius*scale*.32)/uResolution;
  float coverage=max(salSampleHalo(uv-offset)-salSampleHalo(uv+offset),0.);
  float energy=1.5*p_brightness*coverage;
  glow=(1.-exp(-energy))*p_halo_opacity*opacity*max(srgb.r,max(srgb.g,srgb.b));
 }
 // Put the halo behind the subject in premultiplied space.
 float glowAlpha=(1.-result.a)*glow;
 return result+vec4(light*glowAlpha,glowAlpha);
}
