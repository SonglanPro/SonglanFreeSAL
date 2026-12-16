/*{"ISFVSN":"2","CREDIT":"SAL Filter Lab; algorithm sources in SELECTED-SOURCES.md","INPUTS":[{"NAME":"inputImage","TYPE":"image"},{"NAME":"autoStrength","LABEL":"自动校正强度","TYPE":"float","MIN":0,"MAX":1,"DEFAULT":0.8},{"NAME":"whiteBalance","LABEL":"自动白平衡","TYPE":"float","MIN":0,"MAX":1,"DEFAULT":0.35},{"NAME":"target","LABEL":"目标线性灰度","TYPE":"float","MIN":0.04,"MAX":0.5,"DEFAULT":0.18},{"NAME":"limitEV","LABEL":"曝光增益限制 EV","TYPE":"float","MIN":0,"MAX":6,"DEFAULT":2},{"NAME":"adaptation","LABEL":"明暗适应速度","TYPE":"float","MIN":0.1,"MAX":10,"DEFAULT":2}],"PASSES":[{"TARGET":"statLog0","WIDTH":"max(1,ceil($WIDTH/2))","HEIGHT":"max(1,ceil($HEIGHT/2))","FLOAT":true},{"TARGET":"statLog1","WIDTH":"max(1,ceil($WIDTH/4))","HEIGHT":"max(1,ceil($HEIGHT/4))","FLOAT":true},{"TARGET":"statLog2","WIDTH":"max(1,ceil($WIDTH/8))","HEIGHT":"max(1,ceil($HEIGHT/8))","FLOAT":true},{"TARGET":"statLog3","WIDTH":"max(1,ceil($WIDTH/16))","HEIGHT":"max(1,ceil($HEIGHT/16))","FLOAT":true},{"TARGET":"statLog4","WIDTH":"max(1,ceil($WIDTH/32))","HEIGHT":"max(1,ceil($HEIGHT/32))","FLOAT":true},{"TARGET":"statLog5","WIDTH":"max(1,ceil($WIDTH/64))","HEIGHT":"max(1,ceil($HEIGHT/64))","FLOAT":true},{"TARGET":"statLog6","WIDTH":"max(1,ceil($WIDTH/128))","HEIGHT":"max(1,ceil($HEIGHT/128))","FLOAT":true},{"TARGET":"statLog7","WIDTH":"max(1,ceil($WIDTH/256))","HEIGHT":"max(1,ceil($HEIGHT/256))","FLOAT":true},{"TARGET":"statLog8","WIDTH":"max(1,ceil($WIDTH/512))","HEIGHT":"max(1,ceil($HEIGHT/512))","FLOAT":true},{"TARGET":"statLog9","WIDTH":"max(1,ceil($WIDTH/1024))","HEIGHT":"max(1,ceil($HEIGHT/1024))","FLOAT":true},{"TARGET":"statLog10","WIDTH":"max(1,ceil($WIDTH/2048))","HEIGHT":"max(1,ceil($HEIGHT/2048))","FLOAT":true},{"TARGET":"statLog11","WIDTH":"max(1,ceil($WIDTH/4096))","HEIGHT":"max(1,ceil($HEIGHT/4096))","FLOAT":true},{"TARGET":"statLog12","WIDTH":"max(1,ceil($WIDTH/8192))","HEIGHT":"max(1,ceil($HEIGHT/8192))","FLOAT":true},{"TARGET":"statRGB0","WIDTH":"max(1,ceil($WIDTH/2))","HEIGHT":"max(1,ceil($HEIGHT/2))","FLOAT":true},{"TARGET":"statRGB1","WIDTH":"max(1,ceil($WIDTH/4))","HEIGHT":"max(1,ceil($HEIGHT/4))","FLOAT":true},{"TARGET":"statRGB2","WIDTH":"max(1,ceil($WIDTH/8))","HEIGHT":"max(1,ceil($HEIGHT/8))","FLOAT":true},{"TARGET":"statRGB3","WIDTH":"max(1,ceil($WIDTH/16))","HEIGHT":"max(1,ceil($HEIGHT/16))","FLOAT":true},{"TARGET":"statRGB4","WIDTH":"max(1,ceil($WIDTH/32))","HEIGHT":"max(1,ceil($HEIGHT/32))","FLOAT":true},{"TARGET":"statRGB5","WIDTH":"max(1,ceil($WIDTH/64))","HEIGHT":"max(1,ceil($HEIGHT/64))","FLOAT":true},{"TARGET":"statRGB6","WIDTH":"max(1,ceil($WIDTH/128))","HEIGHT":"max(1,ceil($HEIGHT/128))","FLOAT":true},{"TARGET":"statRGB7","WIDTH":"max(1,ceil($WIDTH/256))","HEIGHT":"max(1,ceil($HEIGHT/256))","FLOAT":true},{"TARGET":"statRGB8","WIDTH":"max(1,ceil($WIDTH/512))","HEIGHT":"max(1,ceil($HEIGHT/512))","FLOAT":true},{"TARGET":"statRGB9","WIDTH":"max(1,ceil($WIDTH/1024))","HEIGHT":"max(1,ceil($HEIGHT/1024))","FLOAT":true},{"TARGET":"statRGB10","WIDTH":"max(1,ceil($WIDTH/2048))","HEIGHT":"max(1,ceil($HEIGHT/2048))","FLOAT":true},{"TARGET":"statRGB11","WIDTH":"max(1,ceil($WIDTH/4096))","HEIGHT":"max(1,ceil($HEIGHT/4096))","FLOAT":true},{"TARGET":"statRGB12","WIDTH":"max(1,ceil($WIDTH/8192))","HEIGHT":"max(1,ceil($HEIGHT/8192))","FLOAT":true},{"TARGET":"adaptedGains","WIDTH":"1","HEIGHT":"1","FLOAT":true,"PERSISTENT":true},{}]}*/

vec3 linearize(vec3 c){return mix(c/12.92,pow(max((c+.055)/1.055,vec3(0)),vec3(2.4)),step(vec3(.04045),c));}
vec3 displayEncode(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(0)),vec3(1./2.4))-.055,step(vec3(.0031308),c));}
vec4 atPixel(sampler2D image,ivec2 point){ivec2 size=textureSize(image,0);return any(greaterThanEqual(point,size))?vec4(0):texelFetch(image,point,0);}
vec4 reduceLog(sampler2D image,bool first){
 ivec2 base=ivec2(gl_FragCoord.xy)*2;vec4 sum=vec4(0);ivec2 size=textureSize(image,0);
 for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec4 c=atPixel(image,base+ivec2(x,y));if(first){float luminance=dot(linearize(c.rgb),vec3(.2126,.7152,.0722));c=vec4(log(max(luminance,1e-5))*c.a,c.a,0,0);}sum+=c;}
 return sum/float(min(size.x,2)*min(size.y,2));
}
vec4 reduceRGB(sampler2D image,bool first){
 ivec2 base=ivec2(gl_FragCoord.xy)*2;vec4 sum=vec4(0);ivec2 size=textureSize(image,0);
 for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec4 c=atPixel(image,base+ivec2(x,y));if(first)c=vec4(linearize(c.rgb)*c.a,c.a);sum+=c;}
 return sum/float(min(size.x,2)*min(size.y,2));
}
void main(){
 if(PASSINDEX==0){gl_FragColor=reduceLog(inputImage,true);return;}
if(PASSINDEX==1){gl_FragColor=reduceLog(statLog0,false);return;}
if(PASSINDEX==2){gl_FragColor=reduceLog(statLog1,false);return;}
if(PASSINDEX==3){gl_FragColor=reduceLog(statLog2,false);return;}
if(PASSINDEX==4){gl_FragColor=reduceLog(statLog3,false);return;}
if(PASSINDEX==5){gl_FragColor=reduceLog(statLog4,false);return;}
if(PASSINDEX==6){gl_FragColor=reduceLog(statLog5,false);return;}
if(PASSINDEX==7){gl_FragColor=reduceLog(statLog6,false);return;}
if(PASSINDEX==8){gl_FragColor=reduceLog(statLog7,false);return;}
if(PASSINDEX==9){gl_FragColor=reduceLog(statLog8,false);return;}
if(PASSINDEX==10){gl_FragColor=reduceLog(statLog9,false);return;}
if(PASSINDEX==11){gl_FragColor=reduceLog(statLog10,false);return;}
if(PASSINDEX==12){gl_FragColor=reduceLog(statLog11,false);return;}
if(PASSINDEX==13){gl_FragColor=reduceRGB(inputImage,true);return;}
if(PASSINDEX==14){gl_FragColor=reduceRGB(statRGB0,false);return;}
if(PASSINDEX==15){gl_FragColor=reduceRGB(statRGB1,false);return;}
if(PASSINDEX==16){gl_FragColor=reduceRGB(statRGB2,false);return;}
if(PASSINDEX==17){gl_FragColor=reduceRGB(statRGB3,false);return;}
if(PASSINDEX==18){gl_FragColor=reduceRGB(statRGB4,false);return;}
if(PASSINDEX==19){gl_FragColor=reduceRGB(statRGB5,false);return;}
if(PASSINDEX==20){gl_FragColor=reduceRGB(statRGB6,false);return;}
if(PASSINDEX==21){gl_FragColor=reduceRGB(statRGB7,false);return;}
if(PASSINDEX==22){gl_FragColor=reduceRGB(statRGB8,false);return;}
if(PASSINDEX==23){gl_FragColor=reduceRGB(statRGB9,false);return;}
if(PASSINDEX==24){gl_FragColor=reduceRGB(statRGB10,false);return;}
if(PASSINDEX==25){gl_FragColor=reduceRGB(statRGB11,false);return;}
 if(PASSINDEX==26){
  vec4 l=IMG_NORM_PIXEL(statLog12,vec2(.5)),m=IMG_NORM_PIXEL(statRGB12,vec2(.5));
  float mean=l.y>0.?exp(l.x/l.y):0.;vec3 average=m.a>0.?m.rgb/m.a:vec3(0);
  float ev=clamp(log2(target/max(mean,1e-5)),-limitEV,limitEV);
  float gray=dot(average,vec3(.2126,.7152,.0722));
  vec3 wb=vec3(1);
  if(gray>1e-5){wb=clamp(vec3(gray)/max(average,vec3(1e-5)),vec3(.5),vec3(2.));wb/=max(dot(average*wb,vec3(.2126,.7152,.0722))/gray,1e-5);}
  vec3 desired=exp2(ev)*mix(vec3(1),wb,whiteBalance);
  vec3 previous=IMG_NORM_PIXEL(adaptedGains,vec2(.5)).rgb;
  if(FRAMEINDEX>0)desired=mix(previous,desired,1.-exp(-adaptation*max(TIMEDELTA,0.)));
  gl_FragColor=vec4(desired,1);return;
 }
 vec4 c=IMG_THIS_NORM_PIXEL(inputImage);vec3 gains=IMG_NORM_PIXEL(adaptedGains,vec2(.5)).rgb;
 vec3 rgb=mix(linearize(c.rgb),linearize(c.rgb)*gains,autoStrength);
 gl_FragColor=vec4(displayEncode(rgb),c.a);
}