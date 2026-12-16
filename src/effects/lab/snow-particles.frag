vec3 particleRandom(float n){
    vec3 p=fract(vec3(n+p_seed)*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yxz+33.33);
    return fract((p.xxy+p.yxx)*p.zyx);
}

float crystalSegment(vec2 q,vec2 a,vec2 b,float width){
    vec2 v=b-a;
    float h=clamp(dot(q-a,v)/dot(v,v),0.,1.);
    return length(q-a-v*h)-width*(1.-.65*h);
}

float crystalDistance(vec2 q,float variety){
    // Fold the six arms into one half-sector, then branch from the central spine.
    vec2 f=abs(q);
    if(f.x>f.y*.57735027)f=vec2(f.x*.5-f.y*.8660254,f.x*.8660254+f.y*.5);
    f.x=abs(f.x);
    float width=mix(.028,.046,variety),span=mix(.18,.34,variety);
    float d=crystalSegment(f,vec2(0.),vec2(0.,1.),width);
    for(int j=0;j<3;j++){
        float level=float(j),root=.28+.205*level,reach=span*(1.-level*.19);
        vec2 base=vec2(0.,root),tip=base+reach*vec2(1.,.79);
        d=min(d,crystalSegment(f,base,tip,width*.82));
        vec2 bud=mix(base,tip,.53);
        d=min(d,crystalSegment(f,bud,bud+vec2(.025,reach*.45),width*.54));
    }
    float hex=f.y*.8660254+f.x*.5;
    d=min(d,hex-.13);
    return min(d,abs(hex-mix(.20,.31,variety))-width*.6);
}

vec4 salEffect(vec2 uv){
    vec4 result=salSampleInput(uv);
    if(p_count<1.||p_opacity<=0.)return result;
    float time=uTime*p_speed;
    vec3 tint=vec3(p_red,p_green,p_blue);
    tint=mix(tint/12.92,pow((tint+.055)/1.055,vec3(2.4)),step(vec3(.04045),tint));

    for(int i=0;i<128;i++){
        if(float(i)>=floor(p_count))break;
        vec3 r=particleRandom(float(i)+1.);
        float depth=r.z,phase=r.x*6.2831853;
        float radius=p_size*mix(.064,.84,depth*depth);
        float focus=smoothstep(.32,.62,depth);
        float blur=p_blur+radius*.095*smoothstep(.92,1.,depth);
        float detailWeight=focus*(1.-smoothstep(.18,.65,blur/radius));
        float bound=radius*1.60+blur*2.5+2.;
        float margin=bound/uResolution.y;
        float cy=fract(r.y-time*(.023+.075*depth)*p_directionY)*(1.+2.*margin)-margin;
        float dy=(uv.y-cy)*uResolution.y;
        if(abs(dy)>bound)continue;
        float flutter=phase+time*(.80+.63*r.y);
        float cx=r.x+time*p_drift*(.022+.055*depth)+sin(flutter)*(.006+.021*depth);
        vec2 offset=vec2((fract(uv.x-cx+.5)-.5)*uResolution.x,dy);
        float dist2=dot(offset,offset);
        if(dist2>=bound*bound)continue;

        // Far snow resolves as soft motes; a wider, fainter halo surrounds the focused crystals.
        float hazeRadius=mix(radius*.58,radius*.68,focus);
        float hazeWidth2=hazeRadius*hazeRadius+blur*blur+.5;
        float haze=exp(-dist2/hazeWidth2)*hazeRadius*hazeRadius/hazeWidth2;
        float alpha=haze*mix(.54,.16,detailWeight);
        vec3 light=tint*vec3(.54,.75,1.);
        if(detailWeight>0.){
            vec3 detail=particleRandom(float(i)+173.);
            // Orthographic projection of a spinning plate turning about a tilted axis.
            float tilt=flutter+detail.z*6.2831853;
            float face=cos(tilt);
            float axis=phase+time*(detail.y-.5)*.65+.34*sin(flutter*.73);
            float c=cos(axis),s=sin(axis);
            vec2 plane=vec2(dot(offset,vec2(c,s)),dot(offset,vec2(-s,c)));
            float projected=max(.035,abs(face));
            vec2 local=plane/radius;
            local.y*=(face<0.?-1.:1.)/max(projected,.60/radius);
            float spin=detail.x*6.2831853+time*(.40+detail.z*.79);
            c=cos(spin);s=sin(spin);
            vec2 crystal=vec2(c*local.x+s*local.y,-s*local.x+c*local.y);
            float distance=crystalDistance(crystal,detail.y);
            float filterWidth=(.62+blur)/(radius*sqrt(max(.12,projected)));
            float ice=(1.-smoothstep(-filterWidth,filterWidth,distance))*min(1.,.10/filterWidth);
            float rim=exp(-abs(distance)/max(.055,filterWidth))*min(.25,.025/filterWidth);
            float normalLight=abs(.82*face+.49*sin(tilt)*cos(axis-.6));
            float glint=smoothstep(.73,.96,normalLight);
            // When individual branches overlap in projection, retain a soft, lit ice edge.
            float edgeWidth=.65+radius*.016+blur;
            float edge=exp(-plane.y*plane.y/(edgeWidth*edgeWidth))*(1.-smoothstep(.48,1.,abs(local.x)));
            float surface=mix(.76*edge,ice+rim,smoothstep(.025,.17,abs(face)));
            alpha*=mix(.28,1.,abs(face));
            float coverage=clamp(surface*detailWeight*(.82+.18*glint),0.,1.);
            light=mix(light,tint*(.86+.14*glint),coverage/max(.0001,coverage+alpha*(1.-coverage)));
            alpha+=coverage*(1.-alpha);
        }
        alpha*=p_opacity*(1.-smoothstep(.75,1.,dist2/(bound*bound)));
        result=vec4(light*alpha,alpha)+result*(1.-alpha);
    }
    return result;
}
