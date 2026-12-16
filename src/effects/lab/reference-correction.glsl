vec3 referenceWhiteBalance(vec3 color, float temperature, float tint, bool preserve) {
    float x = 0.31271 - temperature * 1.66666675 * (temperature < 0.0 ? 0.1 : 0.05);
    float y = -3.0 * x * x + 2.87 * x - 0.275095075 + tint / 12.0;
    vec3 xyz = vec3(x / y, 1.0, (1.0 - x - y) / y);
    vec3 white = vec3(dot(vec3(.7328,.4296,-.1624),xyz),
        dot(vec3(-.7036,1.6975,.0061),xyz),dot(vec3(.003,.0136,.9834),xyz));
    vec3 lms = vec3(dot(vec3(.390405,.549941,.00892632),color),
        dot(vec3(.070841603,.963172,.00135775),color),dot(vec3(.0231082,.128021,.936245),color));
    lms *= vec3(.949237,1.03542,1.08728) / white;
    vec3 result = vec3(dot(vec3(2.85847,-1.62879,-.024891),lms),
        dot(vec3(-.210182,1.15820,.000324281),lms),dot(vec3(-.041812,-.118169,1.06867),lms));
    vec3 luminance = vec3(.2126,.7152,.0722);
    float target = dot(result,luminance);
    float gain = preserve ? (abs(target) > 1e-7 ? dot(color,luminance) / target : 1.0)
        : (1.0 + abs(temperature) * .7071) * (1.0 + abs(tint) * .4472);
    return clamp(result * gain, 0.0, 1.0);
}

vec3 referenceColorCorrection(vec3 color,float brightness,float contrast,float saturation) {
    float b = 1.0 + brightness;
    float bb = b * b;
    vec3 direct = clamp(color * bb, 0.0, 1.0);
    vec3 compressed = min(color * (1.0 + (bb - 1.0) * (1.0 - color)), 1.0);
    color = clamp(mix(direct,compressed,clamp(b,0.0,1.0)), 0.0, 1.0);
    vec3 doubled = mix(1.0 - 2.0 * (1.0 - color) * (1.0 - color), 2.0 * color * color, lessThanEqual(color,vec3(.5)));
    vec3 contrasted = mix(color,doubled + color * contrast / 3.0,contrast);
    float c = contrast + 1.0;
    vec3 soft = clamp((doubled - .5) * c + .5, 0.0, 1.0);
    vec3 curve = soft * soft + contrasted * .5;
    color = clamp(mix(mix(curve,soft*.5,c),contrasted,clamp(c,0.0,1.0)), 0.0, 1.0);
    float luma = dot(color,vec3(.212672904,.715152204,.0721750036));
    return mix(vec3(luma),color,1.0+saturation);
}

// The original layer controls store 0..3 with 1 as neutral.
float groupGradeOffset(float value){return value<=1.0?value-1.0:(value-1.0)*.5;}

vec3 hqDaylightXYZ(float kelvin,float tint){
  float inv=1./kelvin;
  float x=kelvin<=7000.?-4.607e9*inv*inv*inv+2.9678e6*inv*inv+99.11*inv+.244063:
    -2.0064e9*inv*inv*inv+1.9018e6*inv*inv+247.48*inv+.237040;
  float y=-3.*x*x+2.87*x-.275+tint;
  return vec3(x/y,1.,(1.-x-y)/y);
}
vec3 hqBradford(vec3 xyz){return vec3(dot(vec3(.8951,.2664,-.1614),xyz),dot(vec3(-.7502,1.7135,.0367),xyz),dot(vec3(.0389,-.0685,1.0296),xyz));}
vec3 hqBradfordInverse(vec3 lms){return vec3(dot(vec3(.9869929,-.1470543,.1599627),lms),dot(vec3(.4323053,.5183603,.0492912),lms),dot(vec3(-.0085287,.0400428,.9684867),lms));}
vec3 hqWhiteBalance(vec3 c,float temperature,float tint){
  vec3 xyz=vec3(dot(vec3(.4124564,.3575761,.1804375),c),dot(vec3(.2126729,.7151522,.0721750),c),dot(vec3(.0193339,.1191920,.9503041),c));
  vec3 balance=hqBradford(hqDaylightXYZ(6504.,0.))/hqBradford(hqDaylightXYZ(temperature,tint));
  xyz=hqBradfordInverse(hqBradford(xyz)*balance);
  return vec3(dot(vec3(3.2404542,-1.5371385,-.4985314),xyz),dot(vec3(-.9692660,1.8760108,.0415560),xyz),dot(vec3(.0556434,-.2040259,1.0572252),xyz));
}

vec3 referenceLayerGrade(vec3 rgb,vec3 correction,float hue,float exposure,
                         float temperature,float greenMagenta){
    if(hue!=0.0||exposure!=0.0){
        float angle=radians(hue);
        vec3 axis=normalize(vec3(1.0));
        rgb=(rgb*cos(angle)+cross(axis,rgb)*sin(angle)+axis*dot(axis,rgb)*(1.0-cos(angle)))*exp2(exposure);
    }
    if(any(notEqual(correction,vec3(0.0))))
        rgb=clamp(referenceColorCorrection(rgb,correction.x,correction.y,correction.z),0.0,1.0);
    if(temperature!=6504.0||greenMagenta!=0.0)rgb=hqWhiteBalance(rgb,temperature,greenMagenta);
    return rgb;
}

vec3 referenceLayerGrade(vec3 rgb,vec3 correction,float hue,float exposure,
                         float temperature,float greenMagenta,vec3 overlay,float overlayStrength){
    rgb=referenceLayerGrade(rgb,correction,hue,exposure,temperature,greenMagenta);
    if(overlayStrength>0.0){
        float peak=max(overlay.r,max(overlay.g,overlay.b));
        vec3 filterColor=peak>0.0?overlay/peak:vec3(1.0);
        rgb=mix(rgb,rgb*clamp(rgb+filterColor+.25,0.0,1.0),overlayStrength);
    }
    return rgb;
}
