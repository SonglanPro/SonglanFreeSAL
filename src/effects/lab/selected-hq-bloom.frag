/*{
  "ISFVSN": "2",
  "DESCRIPTION": "保留postprocessing十三点降采样／九点tent上采样的八级光晕；内部线性预乘透明正确。",
  "CREDIT": "Modified from pmndrs/postprocessing (Zlib), eight-level bloom with alpha-aware composition",
  "INPUTS": [
    {
      "NAME": "inputImage",
      "TYPE": "image"
    },
    {
      "NAME": "intensity",
      "LABEL": "光晕强度",
      "TYPE": "float",
      "DEFAULT": 1,
      "MIN": 0,
      "MAX": 10
    },
    {
      "NAME": "threshold",
      "LABEL": "线性亮度阈值",
      "TYPE": "float",
      "DEFAULT": 1,
      "MIN": 0,
      "MAX": 2
    },
    {
      "NAME": "smoothing",
      "LABEL": "软膝 softKnee",
      "TYPE": "float",
      "DEFAULT": 0.5,
      "MIN": 0,
      "MAX": 1
    },
    {
      "NAME": "scatter",
      "LABEL": "多尺度扩散",
      "TYPE": "float",
      "DEFAULT": 0.7,
      "MIN": 0,
      "MAX": 1
    },
    {
      "NAME": "glowColorEnabled",
      "LABEL": "自定义发光颜色",
      "TYPE": "bool",
      "DEFAULT": false
    },
    {
      "NAME": "glowColorR",
      "LABEL": "发光颜色 R",
      "TYPE": "float",
      "DEFAULT": 1,
      "MIN": 0,
      "MAX": 1
    },
    {
      "NAME": "glowColorG",
      "LABEL": "发光颜色 G",
      "TYPE": "float",
      "DEFAULT": 1,
      "MIN": 0,
      "MAX": 1
    },
    {
      "NAME": "glowColorB",
      "LABEL": "发光颜色 B",
      "TYPE": "float",
      "DEFAULT": 1,
      "MIN": 0,
      "MAX": 1
    },
    {
      "NAME": "filterColorEnabled",
      "LABEL": "仅指定颜色发光",
      "TYPE": "bool",
      "DEFAULT": false
    },
    {
      "NAME": "filterColorR",
      "LABEL": "指定颜色 R",
      "TYPE": "float",
      "DEFAULT": 1,
      "MIN": 0,
      "MAX": 1
    },
    {
      "NAME": "filterColorG",
      "LABEL": "指定颜色 G",
      "TYPE": "float",
      "DEFAULT": 1,
      "MIN": 0,
      "MAX": 1
    },
    {
      "NAME": "filterColorB",
      "LABEL": "指定颜色 B",
      "TYPE": "float",
      "DEFAULT": 1,
      "MIN": 0,
      "MAX": 1
    },
    {
      "NAME": "saturation",
      "LABEL": "光晕饱和度",
      "TYPE": "float",
      "DEFAULT": 0,
      "MIN": -1,
      "MAX": 1
    },
    {
      "NAME": "opacity",
      "LABEL": "光晕不透明度",
      "TYPE": "float",
      "DEFAULT": 1,
      "MIN": 0,
      "MAX": 1
    },
    {
      "NAME": "filterColorHueRange",
      "LABEL": "色相范围（±°）",
      "TYPE": "float",
      "DEFAULT": 30,
      "MIN": 0,
      "MAX": 180
    }
  ],
  "PASSES": [
    {
      "TARGET": "bright",
      "FLOAT": true
    },
    {
      "TARGET": "down0",
      "WIDTH": "max(1,floor($WIDTH/2+0.5))",
      "HEIGHT": "max(1,floor($HEIGHT/2+0.5))",
      "FLOAT": true
    },
    {
      "TARGET": "down1",
      "WIDTH": "max(1,floor($WIDTH/4+0.5))",
      "HEIGHT": "max(1,floor($HEIGHT/4+0.5))",
      "FLOAT": true
    },
    {
      "TARGET": "down2",
      "WIDTH": "max(1,floor($WIDTH/8+0.5))",
      "HEIGHT": "max(1,floor($HEIGHT/8+0.5))",
      "FLOAT": true
    },
    {
      "TARGET": "down3",
      "WIDTH": "max(1,floor($WIDTH/16+0.5))",
      "HEIGHT": "max(1,floor($HEIGHT/16+0.5))",
      "FLOAT": true
    },
    {
      "TARGET": "down4",
      "WIDTH": "max(1,floor($WIDTH/32+0.5))",
      "HEIGHT": "max(1,floor($HEIGHT/32+0.5))",
      "FLOAT": true
    },
    {
      "TARGET": "down5",
      "WIDTH": "max(1,floor($WIDTH/64+0.5))",
      "HEIGHT": "max(1,floor($HEIGHT/64+0.5))",
      "FLOAT": true
    },
    {
      "TARGET": "down6",
      "WIDTH": "max(1,floor($WIDTH/128+0.5))",
      "HEIGHT": "max(1,floor($HEIGHT/128+0.5))",
      "FLOAT": true
    },
    {
      "TARGET": "down7",
      "WIDTH": "max(1,floor($WIDTH/256+0.5))",
      "HEIGHT": "max(1,floor($HEIGHT/256+0.5))",
      "FLOAT": true
    },
    {
      "TARGET": "up6",
      "WIDTH": "max(1,floor($WIDTH/128+0.5))",
      "HEIGHT": "max(1,floor($HEIGHT/128+0.5))",
      "FLOAT": true
    },
    {
      "TARGET": "up5",
      "WIDTH": "max(1,floor($WIDTH/64+0.5))",
      "HEIGHT": "max(1,floor($HEIGHT/64+0.5))",
      "FLOAT": true
    },
    {
      "TARGET": "up4",
      "WIDTH": "max(1,floor($WIDTH/32+0.5))",
      "HEIGHT": "max(1,floor($HEIGHT/32+0.5))",
      "FLOAT": true
    },
    {
      "TARGET": "up3",
      "WIDTH": "max(1,floor($WIDTH/16+0.5))",
      "HEIGHT": "max(1,floor($HEIGHT/16+0.5))",
      "FLOAT": true
    },
    {
      "TARGET": "up2",
      "WIDTH": "max(1,floor($WIDTH/8+0.5))",
      "HEIGHT": "max(1,floor($HEIGHT/8+0.5))",
      "FLOAT": true
    },
    {
      "TARGET": "up1",
      "WIDTH": "max(1,floor($WIDTH/4+0.5))",
      "HEIGHT": "max(1,floor($HEIGHT/4+0.5))",
      "FLOAT": true
    },
    {
      "TARGET": "up0",
      "WIDTH": "max(1,floor($WIDTH/2+0.5))",
      "HEIGHT": "max(1,floor($HEIGHT/2+0.5))",
      "FLOAT": true
    },
    {}
  ]
}*/
// Derived from pmndrs/postprocessing 9cf03cff26615636a564d8bfddf765edb8917441, Zlib; modified for ISF/linear-premultiplied alpha.
vec3 hqDecode(vec3 c){return mix(c/12.92,pow(max((c+.055)/1.055,vec3(0.)),vec3(2.4)),step(vec3(.04045),c));}
vec3 hqEncode(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),c));}
vec4 hqPremul(vec4 c){return c.a>0.?vec4(hqDecode(c.rgb)*c.a,c.a):vec4(0.);}
vec4 hqStraight(vec4 c){return c.a>0.?vec4(hqEncode(c.rgb/c.a),c.a):vec4(0.);}
float hqPeak(vec3 c){return max(c.r,max(c.g,c.b));}
float hqLuma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}

float hqHue(vec3 c){
 float peak=hqPeak(c),chroma=peak-min(c.r,min(c.g,c.b));
 // Near-neutral colors have no stable hue, including the white picker default.
 if(chroma<=.01*peak)return -1.;
 float sector=peak==c.r?(c.g-c.b)/chroma:peak==c.g?2.+(c.b-c.r)/chroma:4.+(c.r-c.g)/chroma;
 return mod(sector,6.)*60.;
}

float hqBorder(vec2 p){return float(p.x>=0.&&p.x<=1.&&p.y>=0.&&p.y<=1.);}
vec4 hqTap(sampler2D image,vec2 uv){return texture(image,uv)*hqBorder(uv);}
vec4 hqDown(sampler2D image,vec2 uv){
 vec2 t=1./vec2(textureSize(image,0));vec4 c=vec4(0.);
 c+=.125*hqTap(image,uv+t*vec2(-1.,1.));c+=.125*hqTap(image,uv+t*vec2(1.,1.));
 c+=.125*hqTap(image,uv+t*vec2(-1.,-1.));c+=.125*hqTap(image,uv+t*vec2(1.,-1.));
 c+=.05556*hqTap(image,uv+t*vec2(-2.,2.));c+=.05556*hqTap(image,uv+t*vec2(0.,2.));c+=.05556*hqTap(image,uv+t*vec2(2.,2.));
 c+=.05556*hqTap(image,uv+t*vec2(-2.,0.));c+=.05556*hqTap(image,uv+t*vec2(2.,0.));
 c+=.05556*hqTap(image,uv+t*vec2(-2.,-2.));c+=.05556*hqTap(image,uv+t*vec2(0.,-2.));c+=.05556*hqTap(image,uv+t*vec2(2.,-2.));
 return c+.05556*hqTap(image,uv);
}
vec4 hqUp(sampler2D image,sampler2D supportImage,vec2 uv){
 vec2 t=1./vec2(textureSize(image,0));vec4 c=vec4(0.);
 c+=.0625*texture(image,uv+t*vec2(-1.,1.));c+=.125*texture(image,uv+t*vec2(0.,1.));c+=.0625*texture(image,uv+t*vec2(1.,1.));
 c+=.125*texture(image,uv+t*vec2(-1.,0.));c+=.25*texture(image,uv);c+=.125*texture(image,uv+t*vec2(1.,0.));
 c+=.0625*texture(image,uv+t*vec2(-1.,-1.));c+=.125*texture(image,uv+t*vec2(0.,-1.));c+=.0625*texture(image,uv+t*vec2(1.,-1.));
 return mix(texture(supportImage,uv),c,scatter);
}
void main(){vec2 uv=isf_FragNormCoord;
 if(PASSINDEX==0){
  vec4 c=hqPremul(IMG_NORM_PIXEL(inputImage,uv));
  vec3 linearColor=c.a>0.?c.rgb/c.a:vec3(0.);
  float weight=smoothstep(threshold,threshold+smoothing,hqLuma(linearColor)*2.);
  if(filterColorEnabled&&weight>0.){
   float selected=hqHue(vec3(filterColorR,filterColorG,filterColorB));
   float hue=hqHue(clamp(hqEncode(linearColor),0.,1.));
   float distance=abs(hue-selected);
   bool matches=selected<0.?hue<0.:hue>=0.&&min(distance,360.-distance)<=filterColorHueRange;
   if(!matches)weight=0.;
  }
  gl_FragColor=c*weight;
  return;
 }
 if(PASSINDEX==1){gl_FragColor=hqDown(bright,uv);return;}
 if(PASSINDEX==2){gl_FragColor=hqDown(down0,uv);return;}
 if(PASSINDEX==3){gl_FragColor=hqDown(down1,uv);return;}
 if(PASSINDEX==4){gl_FragColor=hqDown(down2,uv);return;}
 if(PASSINDEX==5){gl_FragColor=hqDown(down3,uv);return;}
 if(PASSINDEX==6){gl_FragColor=hqDown(down4,uv);return;}
 if(PASSINDEX==7){gl_FragColor=hqDown(down5,uv);return;}
 if(PASSINDEX==8){gl_FragColor=hqDown(down6,uv);return;}
 if(PASSINDEX==9){gl_FragColor=hqUp(down7,down6,uv);return;}
 if(PASSINDEX==10){gl_FragColor=hqUp(up6,down5,uv);return;}
 if(PASSINDEX==11){gl_FragColor=hqUp(up5,down4,uv);return;}
 if(PASSINDEX==12){gl_FragColor=hqUp(up4,down3,uv);return;}
 if(PASSINDEX==13){gl_FragColor=hqUp(up3,down2,uv);return;}
 if(PASSINDEX==14){gl_FragColor=hqUp(up2,down1,uv);return;}
 if(PASSINDEX==15){gl_FragColor=hqUp(up1,down0,uv);return;}
 vec4 base=hqPremul(IMG_NORM_PIXEL(inputImage,uv));vec4 glow=IMG_NORM_PIXEL(up0,uv);
 if(glowColorEnabled)glow.rgb=hqLuma(glow.rgb)*hqDecode(vec3(glowColorR,glowColorG,glowColorB));
 glow.rgb=max(mix(vec3(hqLuma(glow.rgb)),glow.rgb,saturation+1.),vec3(0.));
 glow*=intensity*opacity;
 if(hqPeak(glow.rgb)==0.)glow.a=0.;
 float alpha=base.a+clamp(glow.a,0.,1.)*(1.-base.a);gl_FragColor=hqStraight(vec4(base.rgb+glow.rgb,alpha));
}
