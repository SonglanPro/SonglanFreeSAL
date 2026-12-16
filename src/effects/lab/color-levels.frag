vec3 levelsEncode(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),c));}
vec3 levelsDecode(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));}
vec4 salEffect(vec2 uv){
 vec4 source=salSampleInput(uv);if(source.a<=0.)return vec4(0.);
 vec3 inputBlack=mix(vec3(p_inputBlack/255.),vec3(1.),vec3(p_redInputBlack,p_greenInputBlack,p_blueInputBlack));
 vec3 inputWhite=(p_inputWhite/255.)*vec3(p_redInputWhite,p_greenInputWhite,p_blueInputWhite);
 vec3 gamma=p_gamma*vec3(p_redGamma,p_greenGamma,p_blueGamma);
 vec3 outputBlack=mix(vec3(p_outputBlack/255.),vec3(1.),vec3(p_redOutputBlack,p_greenOutputBlack,p_blueOutputBlack));
 vec3 outputWhite=(p_outputWhite/255.)*vec3(p_redOutputWhite,p_greenOutputWhite,p_blueOutputWhite);
 if(all(equal(inputBlack,vec3(0.)))&&all(equal(inputWhite,vec3(1.)))&&all(equal(gamma,vec3(1.)))&&
    all(equal(outputBlack,vec3(0.)))&&all(equal(outputWhite,vec3(1.))))return source;
 vec3 color=source.rgb/source.a;
 if(p_curve>0.5){
    vec3 normalized=clamp((levelsEncode(color)-inputBlack)/max(inputWhite-inputBlack,vec3(1./255.)),0.,1.);
    color=levelsDecode(mix(outputBlack,outputWhite,pow(normalized,1./max(gamma,vec3(.001)))));
 }else{
    vec3 black=inputBlack*inputBlack, white=inputWhite*inputWhite;
    vec3 span=white-black;
    vec3 normalized=(color-black)/mix(vec3(1.),span,notEqual(span,vec3(0.)));
    normalized=mix(step(black,color),clamp(normalized,0.,1.),notEqual(span,vec3(0.)));
    color=mix(outputBlack*outputBlack,outputWhite*outputWhite,pow(normalized,max(gamma,vec3(.0001))));
 }
 return vec4(color*source.a,source.a);
}
