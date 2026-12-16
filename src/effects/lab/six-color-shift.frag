#include "reference-keying.glsl"

vec3 shiftRgb(vec3 hsv){
    vec3 wave=abs(fract(hsv.x+vec3(0.0,2.0/3.0,1.0/3.0))*6.0-3.0);
    return hsv.z*mix(vec3(1.0),clamp(wave-1.0,0.0,1.0),hsv.y);
}
vec4 salEffect(vec2 uv){
    vec4 source=salSampleInput(uv);
    if(source.a<=0.0)return vec4(0.0);
    vec3 color=source.rgb/source.a,hsv=referenceHsv(color);
    vec3 shifts[6]=vec3[6](vec3(p_hue0,p_saturation0,p_lightness0),vec3(p_hue1,p_saturation1,p_lightness1),
        vec3(p_hue2,p_saturation2,p_lightness2),vec3(p_hue3,p_saturation3,p_lightness3),
        vec3(p_hue4,p_saturation4,p_lightness4),vec3(p_hue5,p_saturation5,p_lightness5));
    float tones[6]=float[6](p_luminance0,p_luminance1,p_luminance2,p_luminance3,p_luminance4,p_luminance5);
    float hue=hsv.x*6.0,luma=clamp(dot(color,vec3(.2126,.7152,.0722)),0.0,1.0)*5.0;
    int first=int(floor(hue))%6,band=int(floor(luma));
    vec3 shift=mix(shifts[first],shifts[(first+1)%6],fract(hue));
    float saturation=mix(tones[band],tones[min(band+1,5)],fract(luma));
    hsv.x=fract(hsv.x+shift.x/360.0);
    hsv.y=clamp(hsv.y*(1.0+shift.y+saturation),0.0,1.0);
    hsv.z=max(0.0,hsv.z*(1.0+shift.z));
    return vec4(shiftRgb(hsv)*source.a,source.a);
}
