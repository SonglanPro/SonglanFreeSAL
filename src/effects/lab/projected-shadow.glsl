float projectedShadowCoverage(int casterIndex,vec2 uv,vec2 extent){
    float total=shadowTap(casterIndex,uv),weights=1.;
    for(int k=0;k<28;k++){
        float fraction=(float(k)+.5)/28.;
        float angle=float(k)*2.39996323;
        float weight=exp(-2.8*fraction);
        total+=shadowTap(casterIndex,uv+vec2(cos(angle),sin(angle))*sqrt(fraction)*extent)*weight;
        weights+=weight;
    }
    return total/weights;
}
