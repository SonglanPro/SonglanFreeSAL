// Original uneven fan beams, each with independent drift, breathing and falloff.
vec2 fanSource(){vec2 h=uResolution/min(uResolution.x,uResolution.y)*.5;float a=radians(p_source_angle);vec2 d=vec2(sin(a),cos(a));float edge=min(h.x/max(abs(d.x),.00001),h.y/max(abs(d.y),.00001));return d*(edge+p_source_distance);}
vec3 fanColor(){vec3 c=vec3(p_red,p_green,p_blue);return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));}
float fanHash(float n){return fract(sin(n*127.1+311.7)*43758.5453);}
vec4 salEffect(vec2 uv){
 vec4 source=salSampleInput(uv);if(p_intensity<=0.||p_opacity<=0.)return source;
 vec2 dimensions=uResolution/min(uResolution.x,uResolution.y),origin=fanSource(),point=(uv-.5)*dimensions;
 vec2 target=(vec2(p_target_x,1.-p_target_y)-.5)*dimensions,direction=normalize(target-origin),q=point-origin;
 float along=dot(q,direction);if(along<=0.)return source;
 float angle=atan(dot(q,vec2(-direction.y,direction.x)),along),halfAngle=radians(p_spread)*.5;
 float cone=1.-smoothstep(halfAngle*.9,halfAngle,abs(angle));if(cone<=0.)return source;
 float spacing=2.*halfAngle/floor(p_count),t=uTime*p_speed,range=length(q),energy=0.;
 for(int i=0;i<24;i++){
  if(float(i)>=floor(p_count))break;
  float n=float(i),r0=fanHash(n+1.),r1=fanHash(n+27.),r2=fanHash(n+61.),phase=r2*6.2831853;
  float center=-halfAngle+(n+.5+(r0-.5)*.7)*spacing;
  center+=sin(t*(.4+r1*.65)+phase)*spacing*(.08+.14*r2);
  float breathing=.7+.3*sin(t*(.7+r2)+phase),width=max(spacing*max(.01,p_width*(.09+.52*r1))*breathing,.75/(min(uResolution.x,uResolution.y)*max(range,.05)));
  float distance=(angle-center)/width,beam=exp(-distance*distance*1.7)+.1*exp(-distance*distance*.25);
  float rayLength=p_length*(.3+.65*r0),falloff=(1.-smoothstep(rayLength*.2,rayLength,range))/pow(1.+range*.35,1.2);
  float brightness=(.2+.8*r2)*(.65+.35*sin(t*(.6+r0)+phase));
  float driftingMist=.75+.25*sin(range*(3.+r1*4.)-t*(.8+r2)+phase);
  energy+=beam*brightness*falloff*driftingMist;
 }
 energy*=cone;float alpha=(1.-exp(-energy*1.6))*p_opacity*.7;vec3 color=fanColor();
 vec3 illumination=source.rgb*color*energy*p_opacity*1.1;
 return vec4(clamp(source.rgb+(illumination+color*alpha)*p_intensity,vec3(-65000.),vec3(65000.)),source.a+alpha*(1.-source.a));
}
