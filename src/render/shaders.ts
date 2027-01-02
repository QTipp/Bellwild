// All GLSL. The scene is drawn at one texel per pixel on a 738-line target, then scaled to the display.
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
`;
const CAM = `uniform vec4 uCam; /* centre px, 2/vw, 2/vh */ uniform float uV, uD; /* pixels up the screen per metre of ground; depth at the middle of the picture */
vec4 clip(vec2 p, float d){ return vec4((p.x-uCam.x)*uCam.z, -(p.y-uCam.y)*uCam.w, d>500.0 ? -0.9-(d-1000.0)*0.001 : 1.0-(d-uD+50.0)*0.02, 1.0); } /* anything at 1000 or more lies over the whole scene */
vec2 iso(vec3 w){ return vec2((w.x-w.z)*44.0, (w.x+w.z)*uV-w.y*54.0); }
float dep(vec3 w){ return (w.x+w.z)*0.6124+w.y*0.5; }
`;
export const WORLD_V = HEAD + CAM + `
layout(location=0) in vec3 aPos; layout(location=1) in vec2 aUV; layout(location=2) in vec4 aA; layout(location=3) in vec4 aB;
uniform float uFade[16]; out vec2 vUV; out vec3 vW; flat out vec4 vA; out vec4 vB; flat out float vF;
void main(){ vUV=aUV; vW=aPos; vA=aA; vB=aB; vF=uFade[int(aA.y)]; gl_Position=clip(iso(aPos),dep(aPos)); }`;
/** aA: layer, fade group, blur, emissive. aB: face light, occlusion, normal x, normal z. */
export const WORLD_F = HEAD + `
in vec2 vUV; in vec3 vW; flat in vec4 vA; in vec4 vB; flat in float vF; out vec4 o;
uniform sampler2DArray uTex; uniform sampler2D uLight, uNoise, uShade; uniform vec4 uMap; uniform vec3 uAmb, uSun; uniform vec4 uDapple; uniform float uTime; uniform vec4 uDyn[8]; uniform vec3 uDynC[8]; uniform float uWet;
float bayer(vec2 p){ int x=int(p.x)&3, y=int(p.y)&3; int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[y*4+x])+0.5)/16.0; }
void main(){
  if(vF<0.99 && bayer(gl_FragCoord.xy)>vF) discard;
  vec4 t=texture(uTex,vec3(vUV,vA.x)); if(t.a<0.5) discard;
  vec2 n=vB.zw*2.0-1.0, g=vW.xz+n*0.45; vec4 lm=texture(uLight,(g-uMap.xy)/uMap.zw);
  float sun=lm.a; if(uDapple.x>0.0){ float d=texture(uNoise,g*uDapple.y+vec2(uTime*0.004,sin(uTime*0.35)*0.004)).r; float d2=texture(uNoise,g*uDapple.y*2.6-vec2(uTime*0.006,0.0)).g; float k=smoothstep(uDapple.z-0.015,uDapple.z+0.03,d*0.66+d2*0.34); sun*=mix(1.0,k,uDapple.x); }
  float hi=vW.y>0.05 ? mix(1.0,mix(1.0,0.1,smoothstep(0.3,3.4,vW.y))*0.56,uDapple.w) : 1.0;
  /* ambient occlusion: the floor takes it whole, a wall takes what lies at its foot and loses it with height */
  float flat_=step(abs(vB.z-0.5)+abs(vB.w-0.5),0.01), ao=1.0; if((vW.y>-0.02||flat_>0.5)&&vA.z<0.5){ float q=texture(uShade,(vW.xz+n*0.14-uMap.xy)/uMap.zw).r; ao=flat_>0.5? (vW.y<0.05?q:1.0) : mix(1.0,q,exp(-max(vW.y,0.0)*1.15)); }
  vec3 L=uAmb*vB.y*ao+uSun*sun*vB.x*(0.45+0.55*ao)+lm.rgb*2.4*(0.15+0.85*vB.y)*hi*(0.3+0.7*ao);
  /* what lies at the foot of a high wall gets none of the lamps above it, and stands in the evening haze */ float deep=smoothstep(-2.4,-5.0,vW.y); L=mix(L,uAmb*vB.y*0.62+uSun*0.16*vB.x,deep);
  for(int i=0;i<8;i++){ if(uDyn[i].w<=0.0) break; float d=length(vW-uDyn[i].xyz)/uDyn[i].w; if(d<1.0) L+=uDynC[i]*(1.0-d)*(1.0-d); }
  float mL=max(L.r,max(L.g,L.b)); if(mL>1.3) L*=(1.3+(1.0-exp(-(mL-1.3)*0.9))*0.42)/mL;
  vec3 c=t.rgb*L; float lum=dot(t.rgb,vec3(0.3,0.59,0.11)); /* lit windows shine, pale plaster doesn't */ if(vA.w>0.5){ float y=t.r-t.b; c=mix(c,t.rgb*1.25,max(smoothstep(0.93,0.97,t.r)*smoothstep(0.34,0.42,y), smoothstep(0.55,0.7,y)*smoothstep(0.42,0.62,lum))); }
  if(vA.z<0.5 && vW.y>-0.02 && uWet>0.0 && vB.z>0.49 && vB.z<0.51){ float w=texture(uNoise,vW.xz*0.11).g; float pud=smoothstep(0.55,0.62,w)*uWet; c+=lm.rgb*pud*0.9+vec3(0.03,0.05,0.06)*pud; }
  c=mix(c,uAmb*uAmb*vec3(0.24,0.25,0.3),deep*0.3);
  o=vec4(c, 1.0-vA.z/255.0);
}`;
export const WATER_V = HEAD + CAM + `layout(location=0) in vec2 aP; uniform vec4 uRect; uniform float uY; out vec2 vP; out vec2 vS; void main(){ vec2 s=uCam.xy+aP/uCam.zw; vS=s; /* solve for ground at y */ float a=s.x/44.0, b=(s.y+uY*54.0)/uV; vP=vec2((a+b)*0.5,(b-a)*0.5); vec3 w=vec3(vP.x,uY,vP.y); gl_Position=clip(s,dep(w)); }`;
export const WATER_F = HEAD + `
in vec2 vP; in vec2 vS; out vec4 o; uniform sampler2D uShore, uNoise, uLight; uniform vec4 uMap; uniform float uTime, uBlur; uniform vec3 uDeep, uMid, uLite, uFoam; uniform float uGlow;
void main(){
  vec2 uv=(vP-uMap.xy)/uMap.zw; vec2 near=(uv.x<0.0||uv.y<0.0||uv.x>1.0||uv.y>1.0)?vec2(1.0,0.0):texture(uShore,uv).rg; float sh=near.x*5.0;
  vec2 q=floor(vS*0.5)*2.0; float t=floor(uTime*8.0)/8.0;
  float a=texture(uNoise,vP*0.05+vec2(t*0.006,-t*0.004)).r, b=texture(uNoise,vP*0.13+vec2(-t*0.012,t*0.009)).g;
  float w=texture(uNoise,vec2(q.x*0.0016+b*0.03,q.y*0.011+t*0.014)).b, e=abs(a-b);
  vec3 c=mix(uDeep,uMid,smoothstep(0.25,0.75,a*0.6+b*0.4)); c=mix(c,uMid*1.25,smoothstep(0.35,0.0,sh)*0.0+smoothstep(1.8,0.2,sh)*0.45);
  c=mix(c,uLite,step(e,0.018)*0.42+step(0.74,w)*0.30); c=mix(c,uLite,step(0.82,w)*0.35);
  float foam=0.16+0.07*sin(uTime*1.3+b*18.0); float f=step(sh,foam)+step(abs(sh-foam*2.6),0.045)*step(0.46,b); c=mix(c,uFoam,clamp(f,0.0,1.0)*0.55);
  vec3 l=texture(uLight,clamp(uv,0.0,1.0)).rgb; float r=texture(uNoise,vec2(q.x*0.01,q.y*0.05+t*0.09)).r; c+=l*(0.35+1.7*step(0.55,r))*0.8*uGlow;
  c*=1.0-0.72*near.y; /* the shadow under a pier */
  o=vec4(c,1.0-clamp((sh-3.2)*0.22,0.0,uBlur));
}`;
export const SPRITE_V = HEAD + CAM + `
layout(location=0) in vec2 aC; layout(location=1) in vec4 iPos; /* px,py,offx,offy */ layout(location=2) in vec4 iRect; /* u,v,w,h texels, w<0 mirrors */ layout(location=3) in vec4 iDep; /* depth, slope, lift, sway */ layout(location=4) in vec4 iTint; layout(location=5) in vec4 iFx; /* flash, alpha, outline, blur */
uniform vec2 uTS; uniform float uTime; out vec2 vT; flat out vec4 vR; out vec4 vTint; flat out vec4 vFx;
/* Every drawing meets the floor along its own ground line: level through its ground point for people and small things, tilted for things that run
   along an axis (iDep.y), and folded at the front corner for things with a square base (iBox, half sizes in metres) or with two walls that
   climb at their own slopes (iBox below nothing: the slope to the left and to the right of the corner, which is then the ground point). Above that line a drawing stands up
   and takes depth like a wall; below it, it lies on the floor, so no part of a base can be cut off by the ground it stands on.
   The card is split along the line and at the front corner, because that is where depth bends. */
layout(location=6) in vec2 iBox;
void main(){ vec2 s=vec2(abs(iRect.z),iRect.w); bool walls=iBox.x+iBox.y<0.0; float sum=walls?0.0:iBox.x+iBox.y, fx=walls?0.0:(iBox.x-iBox.y)*44.0;
 float px=aC.x<0.25?-1.0:aC.x>0.75?s.x+1.0:clamp(iPos.z+fx,-1.0,s.x+1.0), r=px-iPos.z, b=walls? (r<0.0? r*-iBox.x : r*iBox.y) : sum>0.0? sum*uV-abs(r-fx)*uV/44.0 : r*iDep.y*uV/0.6124;
 vec2 p=vec2(px, aC.y<0.25?-1.0:aC.y>0.75?s.y+1.0:clamp(iPos.w+b,-1.0,s.y+1.0));
 float u=iRect.z<0.0? s.x-p.x : p.x; vT=vec2(u,p.y); vR=vec4(iRect.xy,s); vTint=iTint*2.0; vFx=iFx; float h=iPos.w-p.y, up=h+b; float fl=iDep.w<0.0?1.0:0.0; float sw=iDep.w>0.0? floor(sin(uTime*0.9+iPos.x*0.013+p.y*0.012)*iDep.w*clamp(h/s.y,0.0,1.0)+0.5):0.0;
 float g=0.6124/uV, dz=fl>0.5? 0.045-h*g : (sum>0.0||walls?0.06:0.35)+b*g+(up>0.0?up*0.00926:-up*g);
 vec2 q=vec2(iPos.x-iPos.z+p.x+sw, iPos.y-iPos.w+p.y-iDep.z); gl_Position=clip(q, iDep.x+dz); }`;
export const SPRITE_F = HEAD + `
in vec2 vT; flat in vec4 vR; in vec4 vTint; flat in vec4 vFx; out vec4 o; uniform sampler2D uTex, uPal; uniform vec2 uTS; uniform vec3 uRim; uniform float uIdx, uHalo;
/* scenery sheets hold colours; character sheets hold one number per pixel and a table of 256 colours, exactly as supplied */
vec4 T(ivec2 p){ vec4 t=texelFetch(uTex,ivec2(vR.xy)+p,0); return uIdx>0.5? texelFetch(uPal,ivec2(int(t.r*255.0+0.5),0),0) : t; }
float bayer(vec2 p){ int x=int(p.x)&3, y=int(p.y)&3; int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[y*4+x])+0.5)/16.0; }
float A(ivec2 p){ if(p.x<0||p.y<0||p.x>=int(vR.z)||p.y>=int(vR.w)) return 0.0; return T(p).a; }
/* the light round somebody's outline: a clear line two pixels wide, and a glow that is gone a dozen pixels out */
void halo(ivec2 p){ if(A(p)>0.5) discard; float s=0.0, line=0.0; for(int i=0;i<12;i++){ float a=float(i)*0.5236; vec2 d=vec2(cos(a),sin(a)); float n=A(p+ivec2(round(d*2.0))); line=max(line,n); s+=n+A(p+ivec2(round(d*4.5)))*0.7+A(p+ivec2(round(d*8.0)))*0.42+A(p+ivec2(round(d*12.0)))*0.22; } s=max(line,min(s/8.5,1.0)*0.85); if(s<0.02) discard; o=vec4(uRim*s*vFx.y,1.0); }
void main(){ ivec2 p=ivec2(floor(vT)); if(uHalo>0.5){ halo(p); return; } if(vFx.y<0.995 && bayer(gl_FragCoord.xy)>vFx.y) discard; if(vFx.y>1.0 && bayer(gl_FragCoord.xy)<vFx.y-1.0) discard; vec4 t=vec4(0.0); if(p.x>=0&&p.y>=0&&p.x<int(vR.z)&&p.y<int(vR.w)) t=T(p);
 if(t.a<0.5){ if(vFx.z>0.01 && (A(p+ivec2(1,0))>0.5||A(p-ivec2(1,0))>0.5||A(p+ivec2(0,1))>0.5||A(p-ivec2(0,1))>0.5)){ o=vec4(uRim*vFx.z,1.0); return; } discard; }
 vec3 c=t.rgb*vTint.rgb; float hi=max(c.r,max(c.g,c.b)); c=hi>0.9? c*(0.9+0.1*(1.0-exp(-(hi-0.9)*3.0)))/hi : c; c=mix(c,vFx.x>0.5?vec3(1.0,0.42,0.34):vec3(1.0,0.95,0.84),vFx.x>0.5?vFx.x-0.5:vFx.x); o=vec4(c,1.0-vFx.w); }`;
/** Flat shapes on the ground: warnings, pools, shadows, glows. Local coordinates arrive in metres. */
export const GROUND_V = HEAD + CAM + `
layout(location=0) in vec2 aC; layout(location=1) in vec4 iP; /* x,z,y,angle */ layout(location=2) in vec4 iS; /* x0,x1,z0,z1 local extents */ layout(location=3) in vec4 iC; layout(location=4) in vec4 iK; /* kind,p1,p2,p3 */ layout(location=5) in vec4 iL; /* p4..p7 */
out vec2 vL; flat out vec4 vC, vK, vX; out vec2 vS; void main(){ vec2 l=mix(iS.xz,iS.yw,aC); float c=cos(iP.w), s=sin(iP.w); vec3 w=vec3(iP.x+l.x*c-l.y*s, iP.z, iP.y+l.x*s+l.y*c); vL=l; vC=iC; vK=iK; vX=iL; vS=iso(w); gl_Position=clip(iso(w),dep(w)+0.06); }`;
export const GROUND_F = HEAD + `
in vec2 vL; flat in vec4 vC, vK, vX; in vec2 vS; out vec4 o; uniform float uTime; uniform sampler2D uNoise, uPic; uniform float uShapes; uniform vec2 uRing;
const float PI=3.14159265, PXM=62.2254; /* pixels across the screen for a metre of ground */
float band(float d,float w){ return step(abs(d),w); }
/* The supplied effects are on one sheet. Here they lie on the ground, and the game's own shape says where each part of a drawing goes. */
vec4 pic(vec2 at, float x, float y){ return texelFetch(uPic, ivec2(int(at.x)+int(floor(x)), int(at.y)+int(floor(y))), 0); }
/* A supplied warning, read along its own centre line, so it fits a blow of any size without its lines growing. e: pixels in from the live edge. m: pixels past the live inner line, less than nothing inside it. s: where plain ground lies on that line. */
vec4 warn(vec2 at, float top, float line, float e, float m, float s){ return pic(at, e<8.0 ? top-floor(max(e,0.0)) : m>=-4.0&&m<0.0 ? line+4.0+floor(m) : s, 0.0); }
void main(){ float k=vK.x, a=0.0, add=0.0; vec3 c=vC.rgb; vec2 p=vL; float d=length(p), an=atan(p.y,p.x); int kind=int(k+0.5);
 if(kind==0){ /* shadow */ a=(vK.w>0.5 ? step(max(abs(p.x)/vK.y,abs(p.y)/vK.z),1.0) : step(length(p/vK.yz),1.0))*vC.a; }
 else if(kind==1){ /* rush lane: len,w,progress,live */ float L=vK.y,w=vK.z*0.5,q=vK.w; float e=w-abs(p.y); float ch=fract((p.x-abs(p.y)*0.9*-1.0-uTime*3.2)/1.35); float on=step(ch,0.42)*step(0.16,e); if(vX.y>0.5){ /* the stripes point the way it will come */ float m=(p.x-L*q)*PXM, b=min(e,min(p.x,L-p.x))*PXM; vec4 t=warn(vX.yz,85.0,vX.w,b,vX.x>0.5?9.0:m,(vX.w>48.0?12.0:52.0)+floor(mod((p.x+abs(p.y)-uTime*1.1)*PXM,20.0))); c=t.rgb; a=t.a; if(b>=8.0&&(m<-4.0||vX.x>0.5)) a=min(1.0,a*1.7); if(uShapes>0.5&&step(fract((p.x+p.y)*1.5),0.22)>0.5){ a=max(a,0.5); } add=0.0; } else { a=on*(0.62+0.3*step(p.x,L*q)); a=max(a,step(e,0.075)*0.95); a=max(a,step(p.x,L*q)*0.20+0.09); a=max(a,step(L-0.09,p.x)*0.9); add=0.45; if(vX.x>0.5) a=max(a,0.5); } }
 else if(kind==2){ /* arc: r,half,progress, and how far out its hollow middle goes. A band all the way round has no sides */ float r=vK.y, r0=vX.w, sd=vK.z>3.14?99.0:(vK.z-abs(an))*d; if(d>r||d<r0||abs(an)>vK.z) discard; if(vX.x>0.5){ float mid=r0>0.0?(r+r0)*0.5:0.0, hw=r0>0.0?(r-r0)*0.5:r; vec4 t=warn(vX.xy,85.0,vX.z,min(min(r-d,sd),r0>0.0?d-r0:99.0)*PXM,(r0>0.0?max(abs(d-mid)-hw*vK.w,vK.z>3.14?-99.0:(abs(an)-vK.z*vK.w)*d):max(d-r*vK.w,vK.z>3.14?-99.0:(abs(an)-vK.z*vK.w)*d))*PXM,1.0); c=t.rgb; a=t.a; if(uShapes>0.5) a=max(a,step(fract((p.x+p.y)*1.5),0.22)*0.5); } else { float ed=min(min(r-d,sd),r0>0.0?d-r0:99.0); a=0.15+0.28*step(d,r*vK.w); a=max(a,step(ed,0.075)*0.95); a=max(a,step(fract((d-uTime*0.8)*2.2),0.16)*0.3); add=0.35; } }
 else if(kind==3){ /* circle: r,progress,style */ float r=vK.y; if(d>r) discard; if(vX.x>0.5){ vec4 t=warn(vX.xy,82.0,vX.z,(r-d)*PXM,(d-r*vK.z)*PXM,1.0); c=t.rgb; a=t.a; if(uShapes>0.5) a=max(a,step(fract((p.x+p.y)*1.5),0.22)*0.5); } else { a=0.14+0.26*step(d,r*vK.z); a=max(a,step(r-d,0.085)*0.95); a=max(a,band(d-r*vK.z,0.04)*0.8); if(uShapes>0.5||vK.w>0.5) a=max(a,step(fract((p.x+p.y)*1.5),0.22)*0.4); add=0.35; } }
 else if(kind==4){ /* broken ring: r,w,gap count,gap half, first gap */ float r=vK.y,w=vK.z*0.5; float n=vK.w, g=PI*2.0/n; float rel=abs(mod(an-vX.y+g*0.5+PI*4.0,g)-g*0.5); bool gap=rel<vX.x; float mx=vX.z; if(gap){ if(d<mx&&d>0.9){ float gd=min(vX.x-rel,1.0)*d; a=step(gd,0.06)*0.55; float m=step(fract((d-uTime*2.0)*0.9),0.3)*step(rel*d,0.16); a=max(a,m*0.8); c=vec3(0.55,0.95,0.82); } } else { float q=abs(d-r); if(uRing.x>0.5&&vX.w>=1.0){ if(q<=w){ /* its pale inner line and hot outer one keep their width, and go round as often as it takes to keep their length */ float i=(d-r+w)*PXM, u=(r+w-d)*PXM, h=an*max(1.0,floor(r*PXM/77.0+0.5)), k=i<5.0?73.0+i:u<4.0?82.0-u:77.5; vec4 t=pic(uRing,cos(h)*k,sin(h)*k*0.5); c=t.a>0.05?t.rgb:vec3(1.0,0.286,0.18); a=max(t.a,0.6); } } else { a=step(q,w)*0.55; a=max(a,step(abs(q-w),0.06)); a=max(a,step(q,0.07)); } if(vX.w<1.0) a=max(a*step(fract(uTime*3.0),0.7),step(d,1.4)*step(fract(an*5.0/PI*2.0+uTime*2.0),0.5)*0.4); } add=uRing.x>0.5&&!gap?0.12:0.5; }
 else if(kind==5){ /* persistent danger: r,life,warn */ float r=vK.y; if(d>r) discard; float e=r-d; float n=texture(uNoise,p*0.2+uTime*0.03).r; float h=step(fract((p.x-p.y)*1.7+uTime*0.12),0.34); a=(h*0.62+0.2)*vK.z; a=max(a,step(e,0.09)*0.95); if(vX.y>0.5){ vec4 t=warn(vX.yz,82.0,vX.w,e*PXM,9.0,1.0); if(e*PXM<8.0){ c=t.rgb; a=t.a*vK.z; } else if(vX.x>0.5){ /* scorched ground with embers in its cracks */ float k=abs(texture(uNoise,p*0.34+0.3).g-0.5), w=0.5+0.5*sin(uTime*2.0+n*30.0); c=k<0.022?mix(vec3(1.0,0.286,0.18),vec3(1.0,0.71,0.28),w):k<0.05?vec3(0.6,0.13,0.13):vec3(0.2,0.07,0.1); a=(k<0.05?0.9:0.7)*vK.z; } else { c=t.rgb; a=max(t.a,h*0.45)*vK.z; } } else if(vX.x>0.5){ c=mix(c,vec3(1.0,0.85,0.4),step(0.6,n)*0.6); add=0.5; } if(vK.w<1.0) a*=0.4+0.4*step(fract(uTime*5.0),0.5); a*=smoothstep(0.0,0.4,vK.z); }
 else if(kind==6){ /* Sera's pool: r,life */ float r=vK.y; if(d>r) discard; float q=d/r; float s=abs(cos(an*4.0+uTime*0.6)); float star=band(q-(0.55+0.3*s),0.03)+band(q-0.93,0.035)+band(q-0.5,0.025)+band(q-(0.78-0.24*abs(sin(an*4.0-uTime*0.4))),0.022); a=clamp(star,0.0,1.0)*0.9+0.2+0.1*sin(uTime*4.0-q*9.0); add=0.75; a*=vK.z; }
 else if(kind==7){ /* snare: r,arm */ float r=vK.y; if(d>r) discard; float q=d/r; vec2 g=abs(fract(mat2(0.707,-0.707,0.707,0.707)*p*1.9)-0.5); a=step(0.42,max(g.x,g.y))*0.65; a=max(a,step(r-d,0.09)); a=max(a,band(q-0.5,0.03)*0.6); add=0.1; }
 else if(kind==8){ /* thorns: r,life */ float r=vK.y; if(d>r) discard; float s=fract(an*2.2+d*1.3); a=step(s,0.3)*step(0.18,d)*0.8*vK.z; a=max(a,step(r-d,0.06)*0.5*vK.z); }
 else if(kind==9){ /* glow */ float q=1.0-d/vK.y; if(q<0.0) discard; a=q*q*vC.a; add=1.0; }
 else if(kind==10){ /* station ring: r,progress,active */ float r=vK.y; if(d>r) discard; float e=r-d; float t=(an+PI)/(2.0*PI); a=step(e,0.075)*0.8; a=max(a,step(e,0.2)*step(t,vK.z)); a=max(a,0.10+0.08*vK.w); a=max(a,band(d-r*0.62,0.03)*step(fract(an*4.0/PI+uTime*0.6),0.5)*0.7); add=0.45; }
 else if(kind==11){ /* selection chevrons underfoot: r */ float r=vK.y; float q=abs(d-r); a=step(q,0.045)*0.9; add=0.4; }
 else if(kind==12){ /* light streak on water */ float q=1.0-abs(p.x)/vK.y; float n=texture(uNoise,vec2(vS.x*0.01,floor(vS.y*0.5)*0.03+uTime*0.12)).r; a=q*q*(1.0-p.y/vK.z)*step(0.44,n)*vC.a; add=1.0; }
 else if(kind==14){ /* soft contact underfoot */ float q=1.0-d/vK.y; if(q<=0.0) discard; a=q*sqrt(q)*vC.a; }
 else if(kind==15){ /* beam: len,w,progress,struck. It strikes along its whole length at once, so it fills from the middle outwards */ float L=vK.y,w=vK.z*0.5,q=vK.w, e=w-abs(p.y), y=abs(p.y); if(vX.x>0.5){ float f=1.0-vX.y; a=(0.55+0.45*step(y,w*0.5*f))*f*f; c=mix(c,vec3(1.0,0.97,0.86),step(y,w*0.34*f)); add=0.8; } else if(vX.y>0.5){ vec4 t=warn(vX.yz,85.0,vX.w,min(e,min(p.x,L-p.x))*PXM,max(y-w*q,abs(p.x-L*0.5)-L*0.5*q)*PXM,(vX.w>48.0?12.0:52.0)+floor(mod((p.x+p.y)*PXM,20.0))); c=t.rgb; a=t.a; if(uShapes>0.5) a=max(a,step(fract((p.x+p.y)*1.5),0.22)*0.5); } else { a=0.13+0.3*step(y,w*q); a=max(a,step(e,0.075)*0.95); a=max(a,band(y-w*q,0.035)*0.85); a=max(a,step(fract(p.x*1.25),0.1)*step(w*0.62,y)*0.75); a=max(a,step(L-0.09,p.x)*0.8); if(uShapes>0.5) a=max(a,step(fract((p.x+p.y)*1.5),0.22)*0.4); add=0.35; } }
 else if(kind==16){ /* brambles: r,life,grown */ float r=vK.y; if(d>r) discard; float n=texture(uNoise,p*0.31).r, tw=an*3.0+d*4.2+n*5.0; float vine=step(abs(fract(tw/PI)-0.5),0.13), barb=step(abs(fract(tw/PI+0.5)-0.5),0.3)*step(fract(d*3.4+an*2.0),0.22); a=max(max(vine*0.95,barb*0.9),0.34)*step(d,r*min(1.0,vX.x+0.15)); c=mix(vec3(0.09,0.12,0.07),vec3(0.36,0.46,0.2),vine); c=mix(c,vec3(0.86,0.3,0.24),barb); a=max(a,step(r-d,0.07)*0.9*step(0.6,fract(an*6.0/PI+uTime*0.5))); a*=vK.z; }
 else if(kind==17){ /* what a blow left: the exact shape it struck, going out. r,age */ float r=vK.y; if(d>r) discard; float f=1.0-vK.z; a=(0.3+0.7*smoothstep(r*0.55,r,d))*f*f; c=mix(c,vec3(1.0,0.96,0.84),f*0.5); add=0.8; }
 else if(kind==18){ /* the same for an arc: r,half,age, hollow middle */ float r=vK.y; if(d>r||d<vX.x||abs(an)>vK.z) discard; float f=1.0-vK.w; a=(0.25+0.75*smoothstep(max(vX.x,r*0.3),r,d))*f*f; c=mix(c,vec3(1.0,0.96,0.84),f*0.5); add=0.8; }
 else if(kind==19){ /* the seal that gathers under her before a new level rings out: r,progress */ float r=vK.y; if(d>r) discard; float q=d/r, g=vK.z, sp=an*12.0/(2.0*PI), tick=abs(fract(sp+uTime*0.15)-0.5)*2.0; a=band(q-0.95,0.03)+band(q-0.78,0.018)+band(q-0.34,0.02); a=max(a,step(0.80,q)*step(q,0.93)*step(0.80,tick)); float pet=abs(cos(an*6.0-uTime*0.9)); a=max(a,band(q-(0.40+0.32*pet),0.022)); a=max(a,band(q-(0.70-0.30*pet),0.018)*0.8); a=clamp(a,0.0,1.0)*(0.35+0.65*g); a=max(a,(1.0-q)*0.5*g); c=mix(c,vec3(1.0,0.97,0.84),g*0.55); add=0.85; }
 else if(kind==20){ /* the wave itself: r reached,thickness,going out */ float r=vK.y,w=vK.z,f=1.0-vK.w; float in_=r-d; if(in_<-0.06||in_>w*3.2) discard; float sp=an*24.0/(2.0*PI), tick=step(0.62,abs(fract(sp)-0.5)*2.0); float n=texture(uNoise,p*0.16+uTime*0.05).r; a=step(in_,0.13); a=max(a,(1.0-in_/w)*step(in_,w)*0.85); a=max(a,tick*step(in_,w*1.9)*step(w*1.15,in_)*0.75); a=max(a,step(abs(in_-w*2.2),0.05)*0.7); a=max(a,step(0.52+in_/(w*6.0),n)*(1.0-in_/(w*3.2))*0.5); a*=f; c=mix(c,vec3(1.0,0.98,0.88),step(in_,0.2)*0.9+(1.0-clamp(in_/w,0.0,1.0))*0.3); add=0.5; }
 else if(kind==21){ /* a supplied drawing flat on the ground, turned with the shape's own angle. size, how much of it glows; where its middle is on the sheet */ vec4 t=pic(vX.xy,p.x*PXM/vK.y,p.y*PXM*0.5/vK.y); c=t.rgb*vC.rgb; a=t.a; add=vK.z; }
 else if(kind==22){ /* a supplied ring opened out to the true reach: as wide as it was drawn at any size, and repeated round it. reach, going out, glow; where its middle is, how wide the drawn one is */ float u=(d-vK.y)*PXM; if(u>11.0||u<-15.0) discard; float h=an*max(1.0,floor(vK.y*PXM/vX.z+0.5)), k=vX.z+u; vec4 t=pic(vX.xy,cos(h)*k,sin(h)*k*0.5); c=t.rgb*vC.rgb; a=t.a*(1.0-vK.z); add=vK.w; }
 else if(kind==23){ /* spilt ink, as wide as the blow: the rim and the specks of the supplied pool keep their size. r,how much is left; where the front pool's middle is */ float u=(vK.y-d)*PXM*mix(2.0,1.0,vK.z)-(1.0-vK.z)*18.0; if(u<0.0) discard; float h=(an+uTime*0.07)*max(1.0,floor(vK.y*PXM/40.0+0.5)), k=u<15.0?40.0-u:24.0*fract(h*0.3); vec4 t=u<15.0?pic(vX.xy,cos(h)*k,sin(h)*k*0.5):vec4(0.078,0.055,0.157,1.0); if(t.a<0.5) t=vec4(0.34,0.22,0.52,1.0); c=t.rgb; a=vK.z>0.0?0.94:0.0; }
 else if(kind==24){ /* the tower's hand: hub and tip as drawn, the blade between them as long as the true reach. len,which way it turns,strength; where the drawn hub is */ float x=p.x*PXM, L=vK.y*PXM, k=x<22.0?x:x>L-22.0?84.0-(L-x):22.0+(x-22.0)/(L-44.0)*40.0; vec4 t=pic(vX.xy,k,p.y*vK.z*PXM*0.5); c=t.rgb; a=t.a; add=0.1; }
 else if(kind==25){ /* the way her plain shots are being sent: chevrons walking out from her feet, paler as they go, with a dark edge so they show on any floor. len,half width */ float L=vK.y,w=vK.z,u=clamp(p.x/L,0.0,1.0),y=abs(p.y); float ch=fract((p.x+y*0.9-uTime*2.2)/0.86)*0.86; float in_=step(y,w)*smoothstep(0.5,0.85,p.x)*(1.0-smoothstep(0.55,1.0,u)*0.9); float body=step(0.05,ch)*step(ch,0.30)*step(y,w-0.05), edge=step(ch,0.35)*(1.0-body); a=max(body*in_,edge*in_*0.55); c=body>0.5?mix(c,vec3(1.0,0.97,0.88),0.55):vec3(0.04,0.08,0.1); add=body>0.5?0.15:0.0; }
 else if(kind==13){ /* brace guard: r,perfect */ float r=vK.y; float q=abs(d-r); a=step(q,0.05)+step(q,0.16)*0.25; a*=0.9; add=0.7; }
 if(kind<5&&kind>0&&vC.b>vC.r) c=vec3(c.b*0.7,c.r*0.9,mix(c.g,c.r,0.72));
 if(a<=0.004) discard; a=min(1.0,min(a,1.0)*(kind==0||kind==9||kind==12||kind==14?1.0:vC.a)); o=vec4(c*a, a*(1.0-add)); }`;
/** Airborne effects and particles, quantised to pixels. */
export const FX_V = HEAD + CAM + `
layout(location=0) in vec2 aC; layout(location=1) in vec4 iP; /* px,py,depth,rot */ layout(location=2) in vec4 iS; /* w,h,kind,t */ layout(location=3) in vec4 iC; layout(location=4) in vec4 iK;
out vec2 vL; flat out vec4 vS, vC, vK; void main(){ vec2 l=(aC-0.5)*iS.xy; float c=cos(iP.w), s=sin(iP.w); vL=l; vS=iS; vC=iC; vK=iK; vec2 q=iP.xy+vec2(l.x*c-l.y*s,l.x*s+l.y*c); float kd=iS.z; float flatk=(kd>0.5&&kd<2.5)||kd>15.5?1.0:0.0; gl_Position=clip(q,iP.z+l.y*0.6124/uV*flatk); }`;
export const FX_F = HEAD + `
in vec2 vL; flat in vec4 vS, vC, vK; out vec4 o; uniform float uTime; uniform sampler2D uNoise, uPic; const float PI=3.14159265;
void main(){ int kind=int(vS.z+0.5); vec2 p=floor(vL)+0.5, h=vS.xy*0.5, u=p/h; float t=vS.w, a=0.0, add=0.0; vec3 c=vC.rgb; float d=length(u);
 if(kind==0){ a=1.0; add=vK.x; }
 else if(kind==1){ /* swing crescent on a 2:1 ellipse. vK: angle, half, thickness, side */ vec2 q=vec2(u.x,u.y); float r=length(q), an=atan(q.y,q.x); float da=mod(an-vK.x+PI*3.0,PI*2.0)-PI; float s=(da*vK.w)/vK.y*0.5+0.5; if(s<0.0||s>1.0) discard; float head=smoothstep(0.0,0.55,t)*1.15; float tail=max(0.0,t*1.5-0.55); if(s>head||s<tail) discard; float k=(s-tail)/max(0.05,head-tail); float th=vK.z*sin(k*PI*0.92+0.12)*(1.0-t*0.35); float o2=0.96-r; if(o2<0.0||o2>th) discard; float g=o2/max(th,0.001); a=1.0-smoothstep(0.55,1.0,g); a*=0.35+0.65*k; c=mix(vec3(1.0,0.99,0.9),c,smoothstep(0.05,0.5,g)); add=0.75; }
 else if(kind==2){ /* expanding ring, 2:1 */ float r=length(u); float w=0.10*(1.0-t); float q=abs(r-0.94); a=step(q,w)+step(abs(r-0.94*0.8),w*0.4)*0.5; a*=1.0-t*t; add=0.7; }
 else if(kind==3){ /* starburst */ float an=atan(u.y,u.x); float s=0.35+0.65*pow(abs(cos(an*vK.x+vK.y)),6.0); float r=d/(s*(0.35+0.75*t)); a=step(r,1.0)*(1.0-t*0.8); c=mix(vec3(1.0,1.0,0.92),c,smoothstep(0.2,0.8,r)); add=0.8; }
 else if(kind==4){ /* soft glow */ float q=max(0.0,1.0-d); a=q*q*vC.a; add=1.0; }
 else if(kind==5){ /* arrow: long axis x */ float hd=step(h.x*0.72,p.x)*step(abs(p.y),(h.x-p.x)*0.75+0.5); float sh=step(abs(p.y),0.9)*step(p.x,h.x*0.75); float fl=step(p.x,-h.x*0.72)*step(abs(p.y),2.4)*step(1.0,mod(p.x,2.0)); a=max(max(hd,sh),fl); c=mix(c,vec3(0.94,0.92,0.84),max(hd,fl)); add=0.15; }
 else if(kind==6){ /* spark bolt */ float q=1.0-d; float tail=step(p.x,0.0)*step(abs(p.y),h.y*0.5*(1.0+u.x)); a=max(step(0.35,q),tail*0.7); c=mix(c,vec3(1.0,0.97,1.0),step(0.62,q)); add=0.8; }
 else if(kind==7){ /* god ray */ float e=1.0-abs(u.x); float v=smoothstep(-1.0,-0.5,u.y)*smoothstep(1.0,0.1,u.y); float n=texture(uNoise,vec2(u.x*0.13+vK.x,uTime*0.006)).r; a=e*v*smoothstep(0.38,0.7,n)*vC.a; add=1.0; }
 else if(kind==8){ /* puff */ float n=texture(uNoise,u*0.18+vK.xy).r; a=step(d+n*0.5,1.0-t*0.6)*(1.0-t); }
 else if(kind==13){ /* a pillar of light. vK: how much of it there is */ float y=(1.0-u.y)*0.5, e=1.0-abs(u.x)*(0.82+0.5*y); if(e<=0.0) discard; float n=texture(uNoise,vec2(u.x*0.22+vK.y,y*0.9+uTime*0.55)).r, k=vK.x; float core=smoothstep(0.55,1.0,e), ray=step(0.62,texture(uNoise,vec2(u.x*0.62+vK.y,uTime*0.05)).r); a=(core*0.85+e*e*(0.30+0.5*n)+ray*e*0.35)*(1.0-y*y*0.92)*smoothstep(0.0,0.05,y+0.02)*k; c=mix(c,vec3(1.0,0.98,0.88),core*0.8); add=0.95; }
 else if(kind==14){ /* the shine over something dropped */ float y=(1.0-u.y)*0.5, e=1.0-abs(u.x); a=e*e*(1.0-y)*(0.5+0.5*texture(uNoise,vec2(u.x*0.3,y*0.6+uTime*0.35)).r); add=1.0; }
 else if(kind==9){ /* page */ a=step(abs(u.x+u.y*0.3),0.85); c*=0.75+0.25*step(0.5,fract(p.y*0.25)); }
 else if(kind==11){ /* a root or thorn breaking the floor. vK: lean, seed */ float yb=(1.0-u.y)*0.5, H=smoothstep(0.0,0.16,t)*(1.0-smoothstep(0.62,1.0,t)); if(yb>H||H<0.02) discard; float cx=vK.x*yb*yb+0.10*sin(yb*9.0+vK.y), wd=(1.0-yb/H)*0.62+0.05, q=(u.x-cx)/wd; if(abs(q)>1.0) discard; a=1.0; c*=q<-0.15?1.35:q<0.45?0.95:0.55; c=mix(c,vec3(0.05,0.045,0.05),step(0.72,abs(q))*0.8); c*=0.72+0.5*yb; }
 else if(kind==12){ /* a tongue of flame. vK: seed */ float yb=(1.0-u.y)*0.5; float n=texture(uNoise,vec2(u.x*0.16+vK.x,u.y*0.13+uTime*0.75+vK.x)).r, k=(1.0-abs(u.x)*(0.7+0.5*yb))*(1.25-yb*1.15)*(0.45+n)*(1.0-t*t); if(k<0.34) discard; a=1.0; c=k>0.78?vec3(1.0,0.95,0.72):k>0.6?vec3(1.0,0.74,0.28):k>0.46?vec3(0.98,0.45,0.12):vec3(0.72,0.17,0.08); add=0.72; }
 else if(kind==15||kind==16){ /* a supplied drawing, standing or lying. vK: where it is on the sheet; t: how much of it glows */ vec2 q=clamp(floor((vL/vS.xy+0.5)*abs(vK.zw)),vec2(0.0),abs(vK.zw)-1.0); if(vK.z<0.0) q.x=-vK.z-1.0-q.x; vec4 s=texelFetch(uPic,ivec2(vK.xy)+ivec2(q),0); c=s.rgb*vC.rgb; a=s.a; add=t; }
 else if(kind==10){ /* bird */ float w=abs(u.x), y=u.y+0.2-w*(0.9*sin(t)+0.15)+w*w*0.5; a=step(abs(y),0.16*(1.15-w))*step(w,1.0); }
 if(a<=0.004) discard; if(kind!=4&&kind!=7) a*=vC.a; o=vec4(c*a,a*(1.0-add)); }`;
export const QUAD_V = HEAD + `layout(location=0) in vec2 aP; out vec2 vU; void main(){ vU=aP*0.5+0.5; gl_Position=vec4(aP,0.0,1.0); }`;
export const DOWN_F = HEAD + `in vec2 vU; out vec4 o; uniform sampler2D uTex; uniform vec2 uStep; uniform float uCut; void main(){ vec4 c=vec4(0.0); for(int y=0;y<2;y++) for(int x=0;x<2;x++) c+=texture(uTex,vU+(vec2(float(x),float(y))*2.0-1.0)*uStep); c*=0.25; if(uCut>0.0){ float l=max(c.r,max(c.g,c.b)); c.rgb*=smoothstep(uCut,uCut+0.35,l); } o=vec4(c.rgb,1.0); }`;
export const BLUR_F = HEAD + `in vec2 vU; out vec4 o; uniform sampler2D uTex; uniform vec2 uStep; void main(){ vec3 c=texture(uTex,vU).rgb*0.227; c+=(texture(uTex,vU+uStep*1.385).rgb+texture(uTex,vU-uStep*1.385).rgb)*0.316; c+=(texture(uTex,vU+uStep*3.231).rgb+texture(uTex,vU-uStep*3.231).rgb)*0.0705; o=vec4(c,1.0); }`;
export const FINAL_F = HEAD + `
in vec2 vU; out vec4 o; uniform sampler2D uTex, uBloom, uBlurred; uniform vec2 uSrc, uDst, uShift; uniform vec4 uGrade; /* bloom, blur, vignette, sat */ uniform vec3 uTintLo, uTintHi; uniform vec4 uFlash; uniform float uHurt;
void main(){ vec2 px=(vU*uDst+uShift)*(uSrc/uDst); vec2 s=uDst/uSrc; vec2 f=fract(px)-0.5, i=floor(px)+0.5; vec2 q=i+sign(f)*0.5*smoothstep(0.5-0.5/max(s,vec2(1.0)),vec2(0.5),abs(f)); q=clamp(q,vec2(0.5),uSrc-0.5); vec2 uv=q/uSrc;
 vec4 t=texture(uTex,uv); vec3 c=t.rgb; float b=clamp(1.0-t.a,0.0,1.0)*uGrade.y; vec2 bu=px/uSrc; if(b>0.003) c=mix(c,texture(uBlurred,bu).rgb,min(1.0,b*1.35)); c+=texture(uBloom,bu).rgb*uGrade.x;
 float l=dot(c,vec3(0.3,0.59,0.11)); c=mix(vec3(l),c,uGrade.w); c*=mix(uTintLo,uTintHi,smoothstep(0.05,0.7,l)); vec2 v=(vU-0.5)*vec2(1.05,1.0); float vg=dot(v,v); c*=1.0-uGrade.z*smoothstep(0.12,0.62,vg); c=mix(c,vec3(0.62,0.05,0.06),uHurt*smoothstep(0.16,0.5,vg)); c=mix(c,uFlash.rgb,uFlash.a); o=vec4(c,1.0); }`;

export const TITLE_F = HEAD + `
in vec2 vU; out vec4 o; uniform sampler2D uTex, uNoise; uniform vec4 uFit; /* scale xy, offset xy */ uniform float uTime, uDim;
float seg(vec2 p, vec2 a, vec2 b, out float t){ vec2 d=b-a; t=clamp(dot(p-a,d)/dot(d,d),0.0,1.0); return length((p-a-d*t)*vec2(1.78,1.0)); }
void main(){ vec2 u=vec2(vU.x,1.0-vU.y)*uFit.xy+uFit.zw; vec2 q=u; float t; float T=uTime;
 float d1=seg(u,vec2(0.812,0.40),vec2(0.772,0.59),t); float a1=t*0.45; float t2; float d2=seg(u,vec2(0.772,0.59),vec2(0.67,0.715),t2); float t3; float d3=seg(u,vec2(0.67,0.715),vec2(0.615,0.83),t3);
 float w=max(max(smoothstep(0.05,0.012,d1)*a1, smoothstep(0.055,0.014,d2)*(0.45+0.3*t2)), smoothstep(0.075,0.02,d3)*(0.75+0.25*t3)); q.x+=w*(sin(T*1.15)*0.0052+sin(T*2.3+u.y*9.0)*0.0016); q.y+=w*cos(T*1.15)*0.0016;
 float sc=smoothstep(0.075,0.02,length((u-vec2(0.925,0.60))*vec2(1.2,1.6))); q.y+=sc*sin(T*3.6-u.x*62.0)*0.0042*smoothstep(0.885,0.96,u.x); q.x+=sc*sin(T*2.7-u.x*40.0)*0.0016;
 float wt=smoothstep(0.62,0.70,u.y)*smoothstep(0.90,0.80,u.y)*smoothstep(0.30,0.42,u.x)*smoothstep(0.80,0.72,u.x); q.x+=wt*(texture(uNoise,vec2(u.y*7.0,T*0.05)).r-0.5)*0.0075;
 float lf=smoothstep(0.34,0.10,u.x)*smoothstep(0.42,0.05,u.y); q+=lf*vec2(sin(T*0.8+u.y*12.0),cos(T*0.7+u.x*10.0))*0.0011;
 vec3 c=texture(uTex,q).rgb; float cr=smoothstep(0.10,0.0,length((u-vec2(0.852,0.36))*vec2(1.0,0.62))); float l=max(0.0,c.r-c.b-0.18); c+=c*l*cr*(0.55+0.45*sin(T*1.7)+0.2*sin(T*5.3))*0.85; float mist=texture(uNoise,vec2(u.x*0.6-T*0.008,u.y*1.1)).r; c+=vec3(0.10,0.13,0.13)*smoothstep(0.52,0.8,mist)*smoothstep(0.35,0.6,u.y)*smoothstep(0.95,0.7,u.y)*smoothstep(0.2,0.5,u.x);
 c*=1.0-uDim*0.72; c*=1.0-0.35*smoothstep(0.36,0.0,vU.x); o=vec4(c,1.0); }`;
