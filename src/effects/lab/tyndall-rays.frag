// Original uneven moving shafts and drifting haze; this is a 2D light approximation.
vec3 tyndallColor(){vec3 c=vec3(p_red,p_green,p_blue);return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));}
float tyndallHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float tyndallNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(tyndallHash(i),tyndallHash(i+vec2(1,0)),f.x),mix(tyndallHash(i+vec2(0,1)),tyndallHash(i+vec2(1,1)),f.x),f.y);}
vec4 salEffect(vec2 uv){
 vec4 source=salSampleInput(uv);if(p_intensity<=0.||p_opacity<=0.)return source;
 vec2 dimensions=uResolution/min(uResolution.x,uResolution.y),origin=(vec2(p_source_x,1.-p_source_y)-.5)*dimensions,point=(uv-.5)*dimensions;
 vec2 direction=length(origin)>0.?normalize(-origin):vec2(0.,-1.),q=point-origin;
 float along=dot(q,direction);if(along<=0.)return source;
 float angle=atan(dot(q,vec2(-direction.y,direction.x)),along),halfAngle=radians(p_spread)*.5,t=uTime*p_speed;
 float cone=1.-smoothstep(halfAngle*.75,halfAngle,abs(angle));if(cone<=0.)return source;
 float energy=0.,range=length(q);
 if(p_broad>.5){
  float across=abs(angle)/halfAngle;
  float softEdge=1.-smoothstep(.35,1.,across);
  float falloff=(1.-smoothstep(.55*p_length,p_length,range))/(1.+.8*range);
  float variation=.88+.08*cos(6.*across)+.04*tyndallNoise(q*3.+t*.1);
  energy=softEdge*falloff*variation*smoothstep(.01,.08,along);
 }else for(int i=0;i<12;i++){
  float n=float(i),r0=tyndallHash(vec2(n+7.,19.)),r1=tyndallHash(vec2(n+31.,7.)),r2=tyndallHash(vec2(n+13.,43.)),phase=r2*6.2831853;
  float center=((n+.5+(r0-.5)*.8)/12.-.5)*halfAngle*1.95;
  center+=sin(t*(.35+r1*.8)+phase)*halfAngle*(.025+.045*r2);
  float breathing=.75+.25*sin(t*(.9+r2)+phase*1.7);
  float width=max(halfAngle*(.012+.085*r1*r1)*breathing,.75/(min(uResolution.x,uResolution.y)*max(range,.05))),d=(angle-center)/width;
  float rayLength=p_length*(.28+.7*r0),falloff=(1.-smoothstep(rayLength*.15,rayLength,range))/pow(1.+range*.45,1.3);
  float drift=tyndallNoise(vec2(along*3.-t*(.22+r2*.18),angle*18.+n*2.3+t*.07));
  float mist=mix(1.,.2+.8*drift,p_haze);
  float brightness=(.15+.85*r2)*(.79+.21*sin(t*(.7+r0)+phase));
  float shaft=exp(-d*d*1.6)+.12*exp(-d*d*.2);
  energy+=shaft*brightness*falloff*mist;
 }
 energy*=cone;float alpha=(1.-exp(-energy*1.5))*p_opacity*.7;vec3 color=tyndallColor();
 vec3 illumination=source.rgb*color*energy*p_opacity*1.1;
 return vec4(clamp(source.rgb+(illumination+color*alpha)*p_intensity,vec3(-65000.),vec3(65000.)),source.a+alpha*(1.-source.a));
}
