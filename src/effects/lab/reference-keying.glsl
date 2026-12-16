vec3 referenceHsv(vec3 color){
    vec4 k=vec4(0.0,-.333333343,.666666687,-1.0);
    vec4 p=mix(vec4(color.bg,k.wz),vec4(color.gb,k.xy),step(color.b,color.g));
    vec4 q=mix(vec4(p.xyw,color.r),vec4(color.r,p.yzx),step(p.x,color.r));
    float delta=q.x-min(q.w,q.y);
    return vec3(abs(q.z+(q.w-q.y)/(6.0*delta+1e-10)),delta/(q.x+1e-10),q.x);
}
float referenceKeyDistance(vec3 hsv,vec3 key,float hue,float tolerance){
    vec3 difference=abs(hsv-referenceHsv(key));
    return length(difference/max(vec3(hue,tolerance,tolerance),vec3(1e-6)));
}
