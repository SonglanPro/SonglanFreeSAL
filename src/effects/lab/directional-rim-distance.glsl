// Ignore near-transparent matte noise before it can move the contour across pixels.
const float rimAlphaCutoff=.02;
bool rimContains(float alpha){return alpha>rimAlphaCutoff;}

float rimAlpha(vec2 uv){
 // A crop through an opaque subject is not a silhouette.
 vec2 halfTexel=.5/uResolution;
 float alpha=salSampleInput(clamp(uv,halfTexel,1.-halfTexel)).a;
 return rimContains(alpha)?alpha:0.;
}

vec4 rimSeed(vec2 uv){
 float center=rimAlpha(uv);
 if(!rimContains(center))return vec4(0.);
 vec2 dx=vec2(1./uResolution.x,0.),dy=vec2(0.,1./uResolution.y);
 vec4 neighbors=vec4(rimAlpha(uv-dx),rimAlpha(uv+dx),rimAlpha(uv-dy),rimAlpha(uv+dy));
 // Measure half coverage relative to the local opacity, including translucent silhouettes.
 float contour=.5*max(center,max(max(neighbors.x,neighbors.y),max(neighbors.z,neighbors.w)));
 if(center<contour)return vec4(0.);
 vec4 crossed=vec4(lessThan(neighbors,vec4(contour)));
 if(dot(crossed,vec4(1.))==0.)return vec4(0.);
 // Interpolate the alpha crossing so changing the seed pixel does not shift the edge a full pixel.
 vec4 offset=crossed*(center-contour)/max(vec4(center)-neighbors,vec4(.00001));
 vec2 outward=vec2(crossed.y-crossed.x,crossed.w-crossed.z);
 return vec4(vec2(offset.y-offset.x,offset.w-offset.z)/max(1.,length(outward)),1.,0.);
}

// Offsets are in pixels relative to the current texel, so FP16 retains subpixel detail.
vec4 rimJump(vec2 uv,float stride){
 vec4 best=salReadRimField(uv);
 float nearest=best.z>.5?dot(best.xy,best.xy):1.e9;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
  if(x==0&&y==0)continue;
  vec2 offset=vec2(float(x),float(y))*stride;
  vec2 at=uv+offset/uResolution;
  if(any(lessThanEqual(at,vec2(0.)))||any(greaterThanEqual(at,vec2(1.))))continue;
  vec4 sampleField=salReadRimField(at);
  vec2 delta=sampleField.xy+offset;
  float distanceSquared=dot(delta,delta);
  if(sampleField.z>.5&&distanceSquared<nearest){best=vec4(delta,1.,0.);nearest=distanceSquared;}
 }
 return best;
}
