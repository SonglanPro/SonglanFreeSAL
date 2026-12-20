float aaLuma(vec4 c){return dot(c.rgb*c.a,vec3(.2126,.7152,.0722))+.25*c.a;}
vec4 aaInput(vec2 p){vec4 c=IMG_NORM_PIXEL(inputImage,p);return vec4(c.rgb*c.a,c.a);}
void main(){
    vec2 p=isf_FragNormCoord,d=1.0/IMG_SIZE(inputImage);
    vec2 x=vec2(d.x,0.0),y=vec2(0.0,d.y);
    if(PASSINDEX==0){
        float c=aaLuma(IMG_NORM_PIXEL(inputImage,p));
        vec2 delta=abs(c-vec2(aaLuma(IMG_NORM_PIXEL(inputImage,p-x)),aaLuma(IMG_NORM_PIXEL(inputImage,p-y))));
        vec2 forward=abs(c-vec2(aaLuma(IMG_NORM_PIXEL(inputImage,p+x)),aaLuma(IMG_NORM_PIXEL(inputImage,p+y))));
        vec2 edge=step(vec2(.01),delta)*step(vec2(max(max(forward.x,forward.y),max(delta.x,delta.y))),delta*4.0);
        gl_FragColor=vec4(edge,0.0,0.0);
    }else if(PASSINDEX==1){
        vec2 edge=IMG_NORM_PIXEL(edges,p).rg;
        if(edge.x==0.0&&edge.y==0.0){gl_FragColor=vec4(0.0);return;}
        vec2 positive=edge,negative=edge;
        vec2 lengthPositive=vec2(0.0),lengthNegative=vec2(0.0);
        for(int i=1;i<=8;i++){
            float t=float(i);
            positive*=vec2(IMG_NORM_PIXEL(edges,p+t*y).r,IMG_NORM_PIXEL(edges,p+t*x).g);
            negative*=vec2(IMG_NORM_PIXEL(edges,p-t*y).r,IMG_NORM_PIXEL(edges,p-t*x).g);
            lengthPositive+=positive;
            lengthNegative+=negative;
        }
        vec2 extent=1.0+lengthPositive+lengthNegative;
        gl_FragColor=vec4(edge*clamp((1.0+min(lengthPositive,lengthNegative))/extent,.15,.5),0.0,0.0);
    }else if(PASSINDEX==2){
        vec2 back=IMG_NORM_PIXEL(weights,p).rg;
        vec2 forward=vec2(IMG_NORM_PIXEL(weights,p+x).r,IMG_NORM_PIXEL(weights,p+y).g);
        vec4 color=aaInput(p);
        if(back.x+forward.x>back.y+forward.y)gl_FragColor=color*(1.0-back.x-forward.x)+aaInput(p-x)*back.x+aaInput(p+x)*forward.x;
        else gl_FragColor=color*(1.0-back.y-forward.y)+aaInput(p-y)*back.y+aaInput(p+y)*forward.y;
    }else{
        vec4 c=IMG_NORM_PIXEL(reconstructed,p);
        vec4 average=(IMG_NORM_PIXEL(reconstructed,p-x)+IMG_NORM_PIXEL(reconstructed,p+x)
            +IMG_NORM_PIXEL(reconstructed,p-y)+IMG_NORM_PIXEL(reconstructed,p+y))*.25;
        c.rgb=clamp(c.rgb+(c.rgb-average.rgb)*sharpness*.35,0.0,c.a);
        gl_FragColor=c;
    }
}
