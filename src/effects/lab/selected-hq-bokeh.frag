/*{
  "ISFVSN": "2",
  "DESCRIPTION": "无深度二维光圈卷积：2至12环、圆形／多边形叶片、旋转、边界羽化、高光增益与Alpha归一；不是景深。",
  "CREDIT": "New 2D aperture convolution informed by Three BokehShader2 (MIT) and postprocessing BokehMaterial (Zlib); not original depth-of-field",
  "INPUTS": [
    {
      "NAME": "inputImage",
      "TYPE": "image"
    },
    {
      "NAME": "radius",
      "LABEL": "二维光圈半径（像素）",
      "TYPE": "float",
      "DEFAULT": 12,
      "MIN": 0,
      "MAX": 64
    },
    {
      "NAME": "rings",
      "LABEL": "采样环数",
      "TYPE": "long",
      "DEFAULT": 8,
      "MIN": 2,
      "MAX": 12
    },
    {
      "NAME": "blades",
      "LABEL": "叶片数（0圆形／3至12）",
      "TYPE": "long",
      "DEFAULT": 6,
      "MIN": 0,
      "MAX": 12
    },
    {
      "NAME": "rotation",
      "LABEL": "光圈旋转（度）",
      "TYPE": "float",
      "DEFAULT": 0,
      "MIN": -180,
      "MAX": 180
    },
    {
      "NAME": "highlights",
      "LABEL": "高光增益",
      "TYPE": "float",
      "DEFAULT": 1,
      "MIN": 0,
      "MAX": 6
    },
    {
      "NAME": "threshold",
      "LABEL": "线性高光阈值",
      "TYPE": "float",
      "DEFAULT": 0.7,
      "MIN": 0,
      "MAX": 1
    },
    {
      "NAME": "bias",
      "LABEL": "外环权重",
      "TYPE": "float",
      "DEFAULT": 0.5,
      "MIN": 0,
      "MAX": 1
    }
  ],
  "PASSES": [
    {
      "TARGET": "apertureInput",
      "FLOAT": true
    },
    {}
  ]
}*/
// New two-dimensional aperture convolution; NOT depth of field.
// Ring gather/highlight weighting informed by Three BokehShader2 (c8f537f860c8dc60cdb7f7b4e0ec68ebc3bdd594, MIT),
// and linear color disc convolution informed by postprocessing BokehMaterial (9cf03cff26615636a564d8bfddf765edb8917441, Zlib).
// Polygon/rotation, analytic feathering and alpha-aware normalization are explicitly new modifications.
vec3 hqDecode(vec3 c){return mix(c/12.92,pow(max((c+.055)/1.055,vec3(0.)),vec3(2.4)),step(vec3(.04045),c));}
vec3 hqEncode(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),c));}
vec4 hqPremul(vec4 c){return c.a>0.?vec4(hqDecode(c.rgb)*c.a,c.a):vec4(0.);}
vec4 hqStraight(vec4 c){return c.a>0.?vec4(hqEncode(c.rgb/c.a),c.a):vec4(0.);}

#include "blur-region.glsl"
const float HQ_PI=3.141592653589793;
vec4 hqBokehRead(vec2 uv){vec2 edge=.5/IMG_SIZE(apertureInput);return IMG_NORM_PIXEL(apertureInput,clamp(uv,edge,1.-edge));}
vec4 hqHighlight(vec4 c){float l=c.a>0.?dot(c.rgb/c.a,vec3(.299,.587,.114)):0.;c.rgb*=1.+max((l-threshold)*highlights,0.);return c;}
void main(){vec2 uv=isf_FragNormCoord;
 if(PASSINDEX==0){gl_FragColor=hqPremul(IMG_NORM_PIXEL(inputImage,uv));return;}
 float localRadius=blurRadiusAt(uv,IMG_SIZE(inputImage),radius,vec4(mask_left,mask_right,mask_top,mask_bottom),clear_center,clear_width,center_x,feather);
 if(localRadius<=0.){gl_FragColor=IMG_NORM_PIXEL(inputImage,uv);return;}
 vec2 texel=1./IMG_SIZE(apertureInput);float turn=rotation*HQ_PI/180.;
 vec4 acc=hqHighlight(hqBokehRead(uv));float total=1.;int countRings=clamp(rings,2,12);int countBlades=blades==0?0:clamp(blades,3,12);
 for(int i=1;i<=12;i++){if(i>countRings)break;float r=(float(i)-.5)/float(countRings);int samples=i*8;
  for(int j=0;j<96;j++){if(j>=samples)break;float angle=2.*HQ_PI*(float(j)+.5*float(i%2))/float(samples)+turn;
   float edge=1.;if(countBlades>0){float sector=2.*HQ_PI/float(countBlades);float a=mod(angle-turn+sector*.5,sector)-sector*.5;edge=cos(HQ_PI/float(countBlades))/cos(a);}
   float feather=.5/float(countRings);float weight=(1.-smoothstep(edge-feather,edge+feather,r))*mix(1.,r,bias);
   vec2 offset=vec2(cos(angle),sin(angle))*r*localRadius*texel;acc+=hqHighlight(hqBokehRead(uv+offset))*weight;total+=weight;
  }
 }
 gl_FragColor=hqStraight(acc/max(total,1.));
}
