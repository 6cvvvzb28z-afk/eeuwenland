'use strict';
/* WebGL2 layer: shaders, textures and the sprite batch. Knows nothing about people or villages. */

const ART = 32;                         // art pixels per tile
const GL = { ok: false, gl: null, atlas: null, detail: null };

const VS_FULL = `#version 300 es
precision highp float; layout(location=0) in vec2 aPos; void main(){ gl_Position=vec4(aPos,0.999,1.); }`;

/* The shape of mountains: a sheet of 64 x 64 tiles, 8 samples per tile, that repeats without a seam. Overlapping pyramids with a few flat faces each, large, middle
   and small on top of each other, so there are real summits, ridges and valleys. On high land it is added to the height of the tiles (G.elev). */
const PK = { n: 512, r: 8, px: null };
function buildPeaks() {
  const n = PK.n, r = PK.r, P = n / r, N2 = n * n, H = new Float32Array(N2), wx = new Float32Array(N2), wy = new Float32Array(N2); let sd = 77003; const rn = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  // a gentle seamless warp, so ridges are never ruler-straight
  for (const w of [wx, wy]) for (const [c, amp] of [[16, 0.62], [40, 0.26], [96, 0.09]]) { const g = new Float32Array(c * c).map(() => (rn() - 0.5) * 2 * amp); for (let y = 0, i = 0; y < n; y++) { const fy = y / n * c, y0 = fy | 0, y1 = (y0 + 1) % c, v0 = fy - y0, v = v0 * v0 * (3 - 2 * v0); for (let x = 0; x < n; x++, i++) { const fx = x / n * c, x0 = fx | 0, x1 = (x0 + 1) % c, u0 = fx - x0, u = u0 * u0 * (3 - 2 * u0); w[i] += (g[y0 * c + x0] * (1 - u) + g[y0 * c + x1] * u) * (1 - v) + (g[y1 * c + x0] * (1 - u) + g[y1 * c + x1] * u) * v; } } }
  const layer = (cells, rad0, rad1, share) => {
    const L = new Float32Array(N2), st = P / cells; for (let cy = 0; cy < cells; cy++) for (let cx = 0; cx < cells; cx++) {
      const h = 0.42 + 0.58 * rn(), px = (cx + 0.5 + (rn() - 0.5) * 0.9) * st, py = (cy + 0.5 + (rn() - 0.5) * 0.9) * st, R = rad0 + (rad1 - rad0) * h, k = 5 + (rn() * 3 | 0), a0 = rn() * 6.283, F = []; for (let q = 0; q < k; q++) { const a = a0 + (q + (rn() - 0.5) * 0.6) / k * 6.283, rq = R * (0.72 + rn() * 0.5); F.push(Math.cos(a) / rq, Math.sin(a) / rq); }
      const m = Math.ceil((R * 1.35 + 0.9) * r), X = Math.round(px * r), Y = Math.round(py * r); for (let dy = -m; dy <= m; dy++) for (let dx = -m; dx <= m; dx++) { const i = (((Y + dy) % n + n) % n) * n + ((X + dx) % n + n) % n, ex = dx / r + wx[i], ey = dy / r + wy[i]; let d = -9; for (let q = 0; q < F.length; q += 2) { const z = ex * F[q] + ey * F[q + 1]; if (z > d) d = z; } const v = h * (1 - d); if (v > L[i]) L[i] = v; }
    }
    for (let i = 0; i < N2; i++) H[i] += L[i] * share;
  };
  layer(11, 1.6, 5.4, 0.70); layer(24, 0.7, 2.3, 0.22); layer(52, 0.35, 1.0, 0.08); const px = PK.px = new Uint8Array(N2); for (let i = 0; i < N2; i++) px[i] = Math.min(255, H[i] * 255); return px;
}
/* real height of any spot, summits included (the same sum as HGT in the shaders) */
function reliefAt(x, y) {
  const e = landHeight(x, y); if (e <= Rel.e0) return e; if (!PK.px) buildPeaks(); const n = PK.n, a = clamp((e - Rel.e0) / Rel.ramp, 0, 1), am = a * a * (3 - 2 * a) * Rel.amp, fx = x * PK.r - 0.5, fy = y * PK.r - 0.5, x0 = Math.floor(fx), y0 = Math.floor(fy), u = fx - x0, v = fy - y0, X0 = (x0 % n + n) % n, X1 = (X0 + 1) % n, Y0 = ((y0 % n + n) % n) * n, Y1 = ((y0 + 1) % n + n) % n * n, q = PK.px;
  return e + am * (((q[Y0 + X0] * (1 - u) + q[Y0 + X1] * u) * (1 - v) + (q[Y1 + X0] * (1 - u) + q[Y1 + X1] * u) * v) / 255 - 0.12);
}
/* uRel = height where the land starts to stand up, tiles of lift per height unit, highest lift; uPk2 = how much the summits add, over how much height that grows */
const HGT = `
uniform sampler2D uE,uPk; uniform vec3 uRel; uniform vec2 uPk2;
float hgt(vec2 q){ float e=textureLod(uE,q/uWorld,0.).r*255.; if(e>uRel.x) e+=smoothstep(0.,1.,(e-uRel.x)/uPk2.y)*uPk2.x*(textureLod(uPk,q/64.,0.).r-.12); return e; }
float lift(vec2 q){ return max(0.,hgt(q)-uRel.x)*uRel.y; }`;

/* The ground. Every art pixel looks at the four nearest tiles and lets them vote, so borders are round and ragged instead of square. */
const FS_GROUND = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision mediump sampler2DArray;
uniform vec2 uCam,uRes,uWorld; uniform float uS,uTime,uWinter,uQ,uRain,uCloud,uThin,uSun,uFog,uSnowing; uniform vec3 uAmb,uGrass; uniform int uMode; uniform float uLines,uBar; uniform vec4 uWv; uniform vec2 uWs; // the wind: xy = how far it has blown, zw = direction of the swell; height and phase of the swell (69_wind.js)
uniform sampler2D uA,uB,uC,uRv,uPal,uL,uEm; uniform sampler2DArray uDet; uniform float uY0,uY1,uSx,uAur;
out vec4 o;${HGT}
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
vec4 A(ivec2 c){ return texelFetch(uA,clamp(c,ivec2(0),ivec2(uWorld)-1),0)*255.; }
vec4 B(ivec2 c){ return texelFetch(uB,clamp(c,ivec2(0),ivec2(uWorld)-1),0)*255.; }
vec4 C(ivec2 c){ return texelFetch(uC,clamp(c,ivec2(0),ivec2(uWorld)-1),0)*255.; }
bool wat(float t){ return t<4.5&&!(t>2.5&&t<3.5); }
uniform float uDetS; vec3 det(vec2 p,float t){ return texture(uDet,vec3(p*uDetS,t)).rgb; }
/* ground made by people (G.kad, 43_works.js): 1 brick quay, 2 timber quay, 3 breakwater of rubble, 4 dyke or earth wall, 5 quay of great blocks, 6 building pit, 7 the deep of the pit
   d = distance to the water (or to the edge of the thing itself), in tiles */
float wt5(float v){ return wat(mod(v,32.))?1.:0.; }
vec3 madeTop(float k,vec2 p,float d,float n1,float n3){
  float gr=h21(floor(p*32.)+11.), nr=smoothstep(9.,18.,uS); vec3 c;
  if(k<1.5){ vec2 cp=p*vec2(5.,8.); cp.x+=step(1.,mod(floor(cp.y),2.))*.5; vec2 cf=fract(cp); float h=h21(floor(cp)), wn2=vn(p*.9+5.); c=mix(vec3(.545,.455,.395),vec3(.675,.585,.505),h)*(.90+.10*n3+.14*wn2); c=mix(c,vec3(.52,.51,.49)*(.9+.2*h),step(.62,wn2)*.35); c*=mix(1.,(cf.x<.13||cf.y<.2)?.78:1.,nr);
    vec2 bd=abs(fract(p*vec2(.25,.5)+vec2(.02,.04))-.5); if(bd.x>.485||bd.y>.468) c=vec3(.62,.615,.60)*(.93+.12*h21(floor(p*vec2(3.,3.))))*(gr<.1?.85:1.); if(vn(p*2.7)>.80&&gr>.45) c=mix(c,vec3(.36,.42,.25),.45);
    if(d<.21){ float s=h21(floor(vec2((p.x+p.y)*2.,7.))); c=mix(vec3(.66,.66,.65),vec3(.78,.77,.74),s)*(.96+.08*gr); if(d>.175) c*=.60; else if(d<.045) c*=1.15; else if(fract((p.x+p.y)*2.)<.09) c*=.78; } }
  else if(k<2.5){ float a=floor(p.y*32.), s=floor(a/5.); float h=h21(vec2(s,floor(p.x*.7+h21(vec2(s,3.))*5.))); c=mix(vec3(.50,.36,.24),vec3(.66,.50,.34),h)*(.93+.13*h21(vec2(floor(p.x*10.),a))); if(mod(a,5.)<1.) c*=mix(1.,.66,nr); if(fract(p.x*.7+h21(vec2(s,3.))*5.)<.035) c*=.7;
    if(d<.13){ c=mix(vec3(.40,.27,.17),vec3(.52,.36,.23),h21(floor(p*vec2(9.,9.)))); if(d>.10) c*=.62; else if(d<.04) c*=1.22; } }
  else if(k<3.5){ vec2 q=p*4.2, i=floor(q), f=fract(q); float b1=9.,b2=9.,id=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y), o1=vec2(h21(i+g),h21(i+g+31.7)); vec2 r=g+o1*.8+.1-f; float e=dot(r,r); if(e<b1){ b2=b1; b1=e; id=h21(i+g+7.3); } else if(e<b2) b2=e; }
    float ed=sqrt(b2)-sqrt(b1); c=mix(vec3(.46,.46,.47),vec3(.70,.69,.66),id); c*=.72+.42*smoothstep(.02,.38,ed); if(ed<.07) c*=.62; if(d<.2) c*=.86; c*=.96+.08*gr; }
  else { vec2 cp=p*vec2(1.6,2.4); cp.x+=step(1.,mod(floor(cp.y),2.))*.5; vec2 cf=fract(cp); float h=h21(floor(cp)); c=mix(vec3(.50,.52,.56),vec3(.63,.645,.67),h)*(.95+.09*gr); float e=min(min(cf.x,1.-cf.x)*1.5,min(cf.y,1.-cf.y)); if(e<.05) c*=mix(1.,.66,nr); else if(e<.11) c*=1.09;
    if(d<.30){ float s=h21(floor(vec2((p.x+p.y)*1.2,9.))); c=mix(vec3(.60,.62,.65),vec3(.72,.73,.74),s); if(d>.26) c*=.58; else if(d<.05) c*=1.16; else if(fract((p.x+p.y)*1.2)<.06) c*=.72; } }
  return c;
}
/* how far is p from the line through the middle of all marked tiles around tile T? For things that run on in curves: a breakwater, a dyke */
float netD(vec2 p,ivec2 T,float m[9]){ float b=9.; for(int j=0;j<9;j++){ if(m[j]<.5) continue; vec2 c=vec2(T+ivec2(j%3-1,j/3-1))+.5; b=min(b,length(p-c)); int x=j%3, y=j/3; for(int z=0;z<4;z++){ int n=-1; if(z==0&&x<2) n=j+1; else if(z==1&&y<2) n=j+3; else if(z==2&&x<2&&y<2) n=j+4; else if(z==3&&x>0&&y<2) n=j+2; if(n<0||m[n]<.5) continue; vec2 e=vec2(T+ivec2(n%3-1,n/3-1))+.5-c; float u=clamp(dot(p-c,e)/dot(e,e),0.,1.); b=min(b,length(p-c-e*u)); } } return b; }
/* the front of a quay that looks to the south, seen above the water: v = depth below the edge, h = height of the wall, both in tiles */
vec3 madeFront(float k,vec2 p,float v,float h,float n3){
  float gr=h21(floor(p*32.)+5.); vec3 c;
  if(k<1.5){ vec2 cp=vec2(p.x*5.,v*17.); cp.x+=step(1.,mod(floor(cp.y),2.))*.5; vec2 cf=fract(cp); float s=h21(floor(cp)); c=mix(vec3(.47,.25,.19),vec3(.62,.36,.27),s); if(cf.x<.13||cf.y<.24) c*=.72; if(v<.075) c=vec3(.74,.735,.72)*(.94+.1*gr); else if(v<.11) c*=.62; }
  else if(k<2.5){ float a=floor(p.x*32.); float s=h21(vec2(floor(a/6.),2.)); c=mix(vec3(.36,.24,.15),vec3(.49,.34,.21),s); float m=mod(a,6.); c*=m<1.?.52:m<2.?1.16:m>4.?.80:1.; if(v<.07) c=vec3(.55,.39,.25)*(.94+.1*gr); else if(v<.10) c*=.55; }
  else if(k<3.5){ vec2 q=vec2(p.x*4.,v*5.); float s=h21(floor(q+vec2(step(1.,mod(floor(q.y),2.))*.5,0.))); vec2 f=fract(q+vec2(step(1.,mod(floor(q.y),2.))*.5,0.)); c=mix(vec3(.38,.38,.40),vec3(.58,.57,.55),s); if(f.x<.12||f.y<.16) c*=.6; }
  else { vec2 cp=vec2(p.x*1.6,v*7.); cp.x+=step(1.,mod(floor(cp.y),2.))*.5; vec2 cf=fract(cp); float s=h21(floor(cp)); c=mix(vec3(.38,.40,.44),vec3(.52,.54,.57),s); if(cf.x<.05||cf.y<.12) c*=.62; if(v<.09) c=vec3(.68,.69,.71)*(.95+.1*gr); else if(v<.12) c*=.6; }
  float g=smoothstep(h*.50,h,v+(n3-.5)*.10); c=mix(c,vec3(.17,.25,.15),g*.72); c*=1.-.30*smoothstep(h-.07,h,v); return c;
}
/* the sea: its floor shines through. Red light is lost first, then green; from about 70 deep nothing is left but blue. d = depth in the units of G.elev, W = share of water here */
vec3 seaCol(vec2 p,float d,float temp,float n1,float n3,float lake,out float lt){
  // the shape of the floor in the light from the west, as on land
  vec2 o=vec2(.8,0.), q=p+(vec2(n1,n3)-.5)*.5; vec2 sg=vec2(texture(uE,(q+o.xy)/uWorld).r-texture(uE,(q-o.xy)/uWorld).r,texture(uE,(q+o.yx)/uWorld).r-texture(uE,(q-o.yx)/uWorld).r)*(255./1.6*.115)*smoothstep(1.,9.,d);
  float li=clamp(dot(normalize(vec3(-sg,1.)),vec3(-.60,.26,.756))/.756-1.,-.55,.40), gr=h21(floor(p*32.)+5.); li=floor(li*8.+.5+(gr-.5)*.7)/8.; li*=mix(smoothstep(.6,3.2,uS),1.,smoothstep(44.,12.,d))*smoothstep(-2.,4.,min(min(p.x,p.y),min(uWorld.x-p.x,uWorld.y-p.y))); lt=li;      /* from very far away, and beyond the edge of the map, the deep floor is smooth */
  // what lies there: sand, fields of sea grass, rocks, and coral where the water is warm
  vec2 w=p+vec2(sin(p.y*3.1+uTime*1.1),sin(p.x*2.7-uTime*.9))*.03*smoothstep(8.,18.,uS); float nr=smoothstep(3.5,10.,uS); vec3 fl=mix(det(w,5.),vec3(.84,.92,.90),.50)*mix(vec3(1.),vec3(.80,.86,.84),lake)*mix(vec3(1.),vec3(.66,.74,.82),smoothstep(12.,46.,d));
  float a=vn(p*.42+17.)*.66+vn(p*1.7+5.)*.34, ga=smoothstep(.60,.66,a+(gr-.5)*.07)*smoothstep(3.5,6.,d)*smoothstep(40.,24.,d); fl=mix(fl,vec3(.20,.46,.33)*(.74+.5*h21(floor(w*vec2(16.,9.)))),ga*mix(.36,.72,nr)*(1.-lake*.55));
  float b=vn(p*.9+51.)*.6+vn(p*3.1+9.)*.4, ra=smoothstep(.735,.77,b)*smoothstep(1.5,3.5,d)*mix(.3,1.,nr); fl=mix(fl,det(w,16.)*vec3(1.02,1.06,1.10)+.05,ra*.62);
  float c=vn(p*1.05+80.)*.55+vn(p*3.7+3.)*.45, ca=smoothstep(.62,.66,c)*smoothstep(.60,.70,temp)*smoothstep(3.,5.,d)*smoothstep(30.,18.,d)*(1.-ra)*(1.-lake)*mix(.4,1.,nr); if(ca>.01){ float h=vn(w*1.9+4.); fl=mix(fl,(h<.42?vec3(.97,.50,.50):h<.60?vec3(.98,.70,.38):vec3(.96,.90,.66))*(.80+.30*h21(floor(w*32.)+3.)),ca*step(.55,vn(w*6.3+11.))); }
  float d2=max(0.,floor(d/3.+(gr-.5)*.8+.5)*3.); vec3 tr=exp(-d2*vec3(.150,.042,.023)), wc=mix(mix(vec3(.12,.65,.82),vec3(.17,.51,.83),lake),vec3(.060,.215,.455),smoothstep(4.,70.,d2));
  return fl*(1.+li*.95)*tr+wc*(1.-tr)*(1.+li*.62*exp(-d2*.011));
}
void main(){
  vec2 px=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y), wp=uCam+(px-uRes*.5)/uS, p=(floor(wp/uQ)+.5)*uQ;
  // High land stands up. We look at the world from the south at a slant, so a mountain rises on the screen and hides what lies behind it:
  // walk from the south towards this spot and take the first piece of land that is seen here. Only where high land is near (uEm).
  float zd=.9995; { float mx=texture(uEm,p/uWorld).r*uRel.z; if(mx>.04){ float yy=p.y+mx, dy=mx/22., gy=p.y; for(int i=0;i<22;i++){ float y2=yy-dy; if(y2-p.y-lift(vec2(p.x,y2))<=0.){ float lo=y2,hi=yy; for(int j=0;j<4;j++){ float m=(lo+hi)*.5; if(m-p.y-lift(vec2(p.x,m))<=0.) lo=m; else hi=m; } gy=(lo+hi)*.5; break; } yy=y2; } if(gy>p.y+.002) p.y=(floor(gy/uQ)+.5)*uQ; zd=clamp(.92-1.84*(gy-.7-uY0)/(uY1-uY0),-.98,.98)*.5+.5; } }
  vec2 f=p-.5; ivec2 b=ivec2(floor(f)); vec2 r=fract(f);
  float n1=vn(p*2.3), n2=vn(p*2.3+41.7), n3=vn(p*6.1+9.3); r=clamp(r+(vec2(n1,n2)-.5)*.62+(n3-.5)*.16,0.,1.);
  vec4 a0=A(b),a1=A(b+ivec2(1,0)),a2=A(b+ivec2(0,1)),a3=A(b+ivec2(1,1));
  vec4 w=vec4((1.-r.x)*(1.-r.y),r.x*(1.-r.y),(1.-r.x)*r.y,r.x*r.y), t=floor(vec4(a0.r,a1.r,a2.r,a3.r)+.5);
  // ground made by people keeps the exact edges of its tiles: kq = what this tile is, kn = what lies north of it, dw = how far the water is. Breakwaters and dykes run on in smooth curves: mD, mK, mG
  vec4 k4=floor(t/32.); t-=k4*32.; float kq=0.,kn=0.,kw=0.,dw=9.,mD=9.,mK=0.; vec2 tq=fract(p),mG=vec2(0.); vec4 kz=vec4(0.);
  if(dot(k4,vec4(1.))>.5){ vec4 k34=step(2.5,k4)*step(k4,vec4(4.5)); if(dot(k34,vec4(1.))>.5){ mK=max(max(k4.x*k34.x,k4.y*k34.y),max(k4.z*k34.z,k4.w*k34.w)); ivec2 T0=ivec2(floor(p)); float m[9]; for(int j=0;j<9;j++){ float v=floor(floor(A(T0+ivec2(j%3-1,j/3-1)).r+.5)/32.); m[j]=abs(v-mK)<.5||mK<3.5&&(v>.5&&v<2.5||abs(v-5.)<.5)?1.:0.; } mD=netD(p,T0,m); if(mD<1.) mG=vec2(netD(p+vec2(.14,0.),T0,m)-netD(p-vec2(.14,0.),T0,m),netD(p+vec2(0.,.14),T0,m)-netD(p-vec2(0.,.14),T0,m))/.28; vec4 dm=step(2.5,k4)*step(k4,vec4(3.5)); t=mix(t,vec4(2.),dm); k4*=1.-k34; }
    if(dot(k4,vec4(1.))>.5){ vec2 st=step(.5,fract(f)); vec4 hot=vec4((1.-st.x)*(1.-st.y),st.x*(1.-st.y),(1.-st.x)*st.y,st.x*st.y); kq=dot(hot,k4); if(st.y>.5) kn=st.x>.5?k4.y:k4.x; if(st.x>.5) kw=st.y>.5?k4.z:k4.x;
      if(kq>.5){ w=hot; ivec2 T0=ivec2(floor(p)); vec4 nb=floor(vec4(A(T0+ivec2(0,-1)).r,A(T0+ivec2(1,0)).r,A(T0+ivec2(0,1)).r,A(T0+ivec2(-1,0)).r)+.5); kz=floor(nb/32.); vec4 ds=vec4(tq.y,1.-tq.x,1.-tq.y,tq.x), wa=vec4(wt5(nb.x),wt5(nb.y),wt5(nb.z),wt5(nb.w)); ds+=(1.-wa)*9.; dw=min(min(ds.x,ds.y),min(ds.z,ds.w));
        if(dw>1.){ vec4 dg=vec4(wt5(floor(A(T0+ivec2(1,-1)).r+.5)),wt5(floor(A(T0+ivec2(1,1)).r+.5)),wt5(floor(A(T0+ivec2(-1,1)).r+.5)),wt5(floor(A(T0+ivec2(-1,-1)).r+.5))); vec4 dc=vec4(max(1.-tq.x,tq.y),max(1.-tq.x,1.-tq.y),max(tq.x,1.-tq.y),max(tq.x,tq.y))+(1.-dg)*9.; dw=min(min(dc.x,dc.y),min(dc.z,dc.w)); } }
      else { w*=1.-step(.5,k4); float ws=dot(w,vec4(1.)); w=ws>.01?w/ws:hot; } } }
  vec4 iw=vec4(wat(t.x),wat(t.y),wat(t.z),wat(t.w)), rv=vec4(equal(t,vec4(3.)));
  float W=dot(w,iw); bool water=W>.5;
  // best land (or water) kind by summed weight; river tiles borrow the look of their banks
  vec4 k=water?iw:(1.-iw)*(1.-rv); if(dot(k,vec4(1))<.5){ k=1.-iw; } vec4 q=w*k; float bt=6.,bw=-1.;
  float s0=q.x+(t.y==t.x?q.y:0.)+(t.z==t.x?q.z:0.)+(t.w==t.x?q.w:0.), s1=q.y+(t.x==t.y?q.x:0.)+(t.z==t.y?q.z:0.)+(t.w==t.y?q.w:0.), s2=q.z+(t.x==t.z?q.x:0.)+(t.y==t.z?q.y:0.)+(t.w==t.z?q.w:0.), s3=q.w+(t.x==t.w?q.x:0.)+(t.y==t.w?q.y:0.)+(t.z==t.w?q.z:0.);
  if(s0>bw&&k.x>0.){bw=s0;bt=t.x;} if(s1>bw&&k.y>0.){bw=s1;bt=t.y;} if(s2>bw&&k.z>0.){bw=s2;bt=t.z;} if(s3>bw&&k.w>0.){bw=s3;bt=t.w;}
  if(bt>2.5&&bt<3.5) bt=6.;
  float temp=dot(w,vec4(a0.g,a1.g,a2.g,a3.g))/255., moist=dot(w,vec4(a0.b,a1.b,a2.b,a3.b))/255.;
  // warm and cold spots (45_heat.js): lw = how deep the winter is right here
  float ht=(dot(w,vec4(a0.a,a1.a,a2.a,a3.a))-128.)/127., lw=ht<0.?uWinter*(1.+ht)+ht*.55:max(uWinter,ht*1.5); if(bt>13.5&&bt<14.5&&ht+(n3-.5)*.25<-.35) bt=13.;
  vec2 uv=p/uWorld; float e=texture(uE,uv).r*255.;
  // rivers come from their own fine mask
  float rm=texture(uRv,uv).r + (n3-.5)*.10 + (n1-.5)*.07; bool river=!water&&rm>.5-uThin&&dot(rv,vec4(1.))>.5;
  vec3 col; float glow=0., snw=0.; bool wet=water||river; float shade=1.;
  if(wet){
    float deep; vec3 sh=vec3(.33,.68,.78), md=vec3(.175,.45,.68), dp=vec3(.115,.31,.555);
    if(river){ deep=clamp((rm-.5)*1.3,0.,1.)*.55; sh=vec3(.36,.66,.80); md=vec3(.24,.54,.76); }
    else { float land=1.-W; float edge=min(min(p.x,p.y),min(uWorld.x-p.x,uWorld.y-p.y)); deep=clamp((96.-e)/62.,0.,1.); deep=max(deep,smoothstep(16.,-3.,edge+(vn(p*.13)-.5)*14.)*.64); deep=min(deep,.62+(vn(p*.04)-.5)*.06); deep=max(deep,.06)*(1.-smoothstep(.12,.5,land)*.75); if(kn+kw>.5&&max(kn,kw)<5.5) deep=max(deep,.30); if(bt>3.5) { sh=vec3(.34,.62,.80); md=vec3(.22,.50,.74); deep*=.6; } }
    float dz=(h21(floor(p*32.))-.5)*.10+(vn(p*.7+uTime*.02)-.5)*.10*smoothstep(4.,30.,uS); float dd=clamp(deep+dz,0.,1.); dd=floor(dd*9.+.5)/9.; col=dd<.45?mix(sh,md,dd/.45):mix(md,dp,(dd-.45)/.55);
    float dm=0.,lt=0.,lake=step(3.5,bt); bool sea=false; if(!river){ ivec2 m0=ivec2(0),m1=ivec2(uWorld)-1; vec4 e4=vec4(texelFetch(uE,clamp(b,m0,m1),0).r,texelFetch(uE,clamp(b+ivec2(1,0),m0,m1),0).r,texelFetch(uE,clamp(b+ivec2(0,1),m0,m1),0).r,texelFetch(uE,clamp(b+ivec2(1,1),m0,m1),0).r)*255., wi=w*iw; dm=96.-dot(e4,wi)/max(.001,dot(wi,vec4(1.))); sea=lake<.5||dm>.5; }   /* the depth of the water tiles alone; a pond high up in the land keeps the simple look */
    if(sea){ float edge=min(min(p.x,p.y),min(uWorld.x-p.x,uWorld.y-p.y)); dm=max(max(0.,dm)+(vn(p*1.3)-.5)*2.6,smoothstep(9.,-3.,edge+(vn(p*.13)-.5)*10.)*76.); dm*=1.-smoothstep(.10,.5,1.-W-dot(w,rv))*.8; dm=mix(dm,dm*1.55+8.,lake); if(kn+kw>.5&&max(kn,kw)<5.5) dm=max(dm,22.); col=seaCol(p,max(dm,1.2),temp,n1,n3,lake,lt); dd=clamp(dm/66.,0.,1.); }
    // moving glints
    vec2 g=p*vec2(1.6,3.2); float wv=vn(g+vec2(uTime*.35,sin(uTime*.4)*.3))*vn(g*1.7-vec2(uTime*.27,0.)+7.); col+=(wv-.25)*.05;
    // drawn waves: two copies of a sheet slide past each other, their light and dark lie over the colour of the depth
    if(uS>5.){ float wl=river?3.:bt>3.5?4.:dd<.34?2.:dd<.66?1.:0., mn=wl>3.5?.481:wl>2.5?.540:wl>1.5?.567:wl>.5?.385:.292; vec3 lw=vec3(.30,.59,.11); float sp=river?1.6:1., l1=dot(det(p-(river?vec2(-.13,-.03)*uTime*sp:uWv.xy*.36),wl),lw)/mn, l2=dot(det(p+vec2(4.3,2.7)-(river?vec2(.09,-.05)*uTime*sp:uWv.xy*.15+vec2(uWv.y,-uWv.x)*.05),wl),lw)/mn; float wk=max(l1,l2)*.62+min(l1,l2)*.38, st=smoothstep(5.,11.,uS)*(wl==2.?.62:.95); if(sea) st*=mix(.45,.9,max(lake*.8,smoothstep(8.,40.,dm))); col*=mix(1.,wk,st); col+=vec3(.16,.17,.15)*step(1.34,max(l1,l2))*st*(wl==2.?.3:1.); }
    if(sea){
      // the swell of the open sea: long bands of light that wander with the wind
      vec2 w1=uWv.zw, w2=normalize(w1+vec2(-w1.y,w1.x)*.16); float sw=vn(vec2(dot(p,w1)*.62-uWs.y*.24,dot(p,vec2(-w1.y,w1.x))*.15))*.65+vn(vec2(dot(p,w2)*1.5-uWs.y*.42,dot(p,vec2(-w2.y,w2.x))*.4)+9.)*.35; col*=1.+(floor(sw*7.+.5)/7.-.5)*.17*uWs.x*smoothstep(9.,34.,dm)*smoothstep(1.4,4.,uS);
      // crests: here and there a wave lifts its head, runs on for a while and sinks away again
      if(uS>5.5&&dm>9.){ vec2 cs=vec2(3.3,2.05), q=p/cs+vec2(step(1.,mod(floor(p.y/2.05),2.))*.5,0.), ci=floor(q); float t=uTime*.15+h21(ci+3.7)*9., n=floor(t), ph=fract(t); vec2 rd=vec2(h21(ci+n*1.7),h21(ci+n*2.3+8.)); if(h21(ci+n*3.1+5.)<mix(.62,.34,lake)*(.3+.7*uWs.x)*smoothstep(9.,22.,dm+lake*8.)){ vec2 c=vec2(.31+.38*rd.y+(ph-.5)*.16*uWv.z,.20+.56*fract(rd.x*7.3+rd.y*3.1)+(ph-.5)*.20*uWv.w), e2=(fract(q)-c)*cs; float wd=(.42+.52*rd.x)*mix(1.,.7,lake), u=e2.x/wd, y=e2.y-(.09+.17*rd.y)*(u+rd.x*.5-.25)*(u+rd.x*.5-.25), up=sin(ph*3.1416), fw=1.-u*u/max(.01,up*up); if(abs(u)<up){ float k=smoothstep(5.5,9.,uS); if(y>0.&&y<.065) col=mix(col,vec3(.88,.96,.98),.78*k*step(h21(floor(p*32.)+n),.25+fw)); else if(y>=.065&&y<.065+.15*fw) col*=1.-.20*k; else if(y<=0.&&y>-.14*fw) col=mix(col,col*1.22+.02,k); } } }
      // rollers: lines of foam that come in over the flat shelf, break up and run out on the beach
      if(uS>4.&&kn+kw<.5&&lake<.5){ float dc=texture(uE,uv).g*15.94, ph=dc*.46+uTime*.17+vn(p*.33)*1.1, id=floor(ph), cr=fract(ph), near1=smoothstep(6.5,.8,dc), br=vn(p*1.15+id*7.3)*.7+vn(p*4.3+id*3.1)*.3, on=step(.60-near1*.20,br); float tl=.10+.10*near1, ln=step(cr,tl)*step(dc,6.5)*step(h21(floor(p*32.)+id),1.25-cr/tl*1.15); col=mix(col,vec3(.93,.985,.985),ln*on*mix(.55,1.,step(cr,tl*.28))*(.34+.50*near1)*smoothstep(4.,9.,uS)); col*=1.-.09*on*step(.82,cr)*near1; }
    }
    // surf along the coast
    if(!river){ float l=max(0.,1.-W-dot(w,rv)); /* a river mouth is no coast */ float sw=sin(uTime*1.1+vn(p*.6)*9.)*.045; float fo=step(.40+sw,l)*step(l,.46+sw)+step(.475,l); if(bt<3.5) col=mix(col,vec3(.86,.95,.96),clamp(fo,0.,1.)*.75); else col=mix(col,vec3(.70,.84,.90),step(.45,l)*.5); }
    else col=mix(col,vec3(.62,.82,.90),step(rm,.565)*.45*step(9.,uS));
    // ice in hard winters
    float ice=smoothstep(.10,.0,temp-lw*.24-max(0.,lw-1.)*2.6+(river?0.02:0.05)+(n1-.5)*.08); if((river||bt>1.5)&&ice>.004){ float crk=uS>7.?dot(det(p*vec2(1.,1.)+11.3,2.),vec3(.30,.59,.11))/.567:1.; vec3 ic=vec3(.80,.89,.94)+(n3-.5)*.05; ic*=mix(1.,crk,.42*smoothstep(7.,13.,uS)); float ia=uS>9.?floor(ice*5.+h21(floor(p*16.)+3.)*.98)/5.:ice; col=mix(col,min(ic,vec3(.97,.99,1.)),clamp(ia,0.,1.)*.93); }
    // quay walls: the front that looks to the south stands above the water, the west side throws a shadow on it
    if(kn>.5&&kn<5.5){ float fh=kn<1.5?.54:kn<2.5?.42:.58; if(tq.y<fh) col=madeFront(kn,p,tq.y,fh,n3); else col*=mix(.62,1.,smoothstep(fh,fh+.34,tq.y)); }
    if(kw>.5&&kw<5.5) col*=mix(.70,1.,smoothstep(0.,.26,tq.x));
  } else {
    col=det(p,bt); if(bt>17.5&&bt<18.5){ float q=vn(p*2.6+vec2(uTime*.12,uTime*.2))*.6+vn(p*6.-uTime*.25)*.4; col=mix(col,mix(vec3(1.,.36,.08),vec3(1.,.80,.30),smoothstep(.55,.8,q)),smoothstep(.36,.62,q)); glow=.85; }
    float tone=(vn(p*.21+3.)-.5)*.16+(vn(p*.67)-.5)*.10; col*=1.+tone;
    if(bt>7.5&&bt<9.5) col=mix(col,mix(vec3(.235,.365,.145),vec3(.165,.335,.150),bt-8.)*(.93+.14*n1),smoothstep(7.,3.,uS)*.82);      /* from far away the floor of a forest is one dark green mass, not a pattern of dots */
    if(bt>5.5&&bt<9.5) col*=mix(vec3(1.),uGrass,.85); else if(bt>9.5&&bt<10.5) col*=mix(vec3(1.),uGrass,.4);
    col*=mix(vec3(1.05,1.02,.92),vec3(.96,1.,.98),clamp(moist,0.,1.));
    // light on slopes
    // every spot has its own height. On high land the summits, faces and ridges come from the mountain sheet; light falls in from the west
    float hh0=e, steep=0., rg=smoothstep(uRel.x-1.,uRel.x+10.,e); vec2 sg;
    if(e>uRel.x-6.){ float dd=max(.10,uQ*.75); hh0=hgt(p); sg=vec2(hgt(p+vec2(dd,0.))-hgt(p-vec2(dd,0.)),hgt(p+vec2(0.,dd))-hgt(p-vec2(0.,dd)))*uRel.y/(2.*dd); steep=length(sg); sg*=1.25; }
    else sg=vec2(texture(uE,(p+vec2(.6,0.))/uWorld).r-texture(uE,(p-vec2(.6,0.))/uWorld).r,texture(uE,(p+vec2(0.,.6))/uWorld).r-texture(uE,(p-vec2(0.,.6))/uWorld).r)*(255./1.2*.075);
    if(bt>15.5&&bt<17.5){ // bare rock: grey-brown, red in hot dry land, in layers on the steep faces
      vec3 rk=det(p,16.); float lu=dot(rk,vec3(.30,.59,.11)); float dry=smoothstep(.66,.76,temp)*smoothstep(.56,.44,moist); rk=mix(vec3(lu)*vec3(1.04,1.,.95),vec3(lu)*vec3(1.52,.98,.66),dry); rk=mix(rk,vec3(.60,.585,.57)*mix(vec3(1.),vec3(1.36,.92,.66),dry),.45);
      float pk=textureLod(uPk,p/64.,0.).r; rk*=mix(.80,1.12,smoothstep(.02,.62,pk)); if(uS>7.){ float ly=fract(hh0*.062+vn(p*.9)*.8), lw=smoothstep(.42,.75,vn(p*vec2(.55,1.1)+5.))*smoothstep(.35,.8,steep); rk*=1.-.15*lw*step(ly,.42)+.05*lw*step(.86,ly); if(uS>14.) rk*=.96+.08*step(.5,h21(floor(p*16.)+2.)); } col=rk*(1.+tone);
      float gl=smoothstep(26.,4.,hh0-uRel.x-9.)*smoothstep(.62,.30,steep)*(1.-dry); if(gl>.45+(n3-.5)*.5) col=det(p,15.)*mix(vec3(1.),uGrass,.6); }
    if(rg>.4&&bt<15.6&&steep>.75){ float lu=dot(det(p,16.),vec3(.30,.59,.11)); col=mix(col,vec3(lu)*vec3(1.04,1.,.93),smoothstep(.75,1.15,steep+(n3-.5)*.5)); }
    float ndl=dot(normalize(vec3(-sg,1.)),vec3(-.60,.26,.756))/.756-1.;
    // long shadows of the mountains, on the side away from the sun
    float shd=0.; { float tl=.55+abs(uSx)*.35; for(int i=1;i<=5;i++){ float d=float(i)*float(i)*(.24+.22*n1); float hb=textureLod(uE,(p-vec2(sign(uSx+.001)*d,0.))/uWorld,0.).r*255.; if(hb>uRel.x) hb=hgt(p-vec2(sign(uSx+.001)*d,-d*.22)); shd=max(shd,smoothstep(1.,9.,hb-hh0-d*tl/uRel.y)); } shd*=uSun; }
    float sl=clamp(ndl,-.52,.36); sl=floor(sl*(rg>.5?7.:12.)+.5+(h21(floor(p*32.)+5.)-.5)*(rg>.5?.16:.6))/(rg>.5?7.:12.); shade+=sl; shade*=1.-.30*shd;
    // the bank just above water is dark, sand just beside it is wet
    if(W>.33) col*=mix(1.,.86,smoothstep(.33,.5,W)); if(rm>.30&&dot(rv,vec4(1.))>.5) col=mix(col,col*vec3(.74,.72,.70),smoothstep(.34,.48,rm));
    vec4 b0=B(b),b1=B(b+ivec2(1,0)),b2=B(b+ivec2(0,1)),b3=B(b+ivec2(1,1));
    // trodden grass where many feet pass
    vec2 r2=clamp(fract(p-.5)+(vec2(n2,n1)-.5)*.34,0.,1.); vec4 w2=vec4((1.-r2.x)*(1.-r2.y),r2.x*(1.-r2.y),(1.-r2.x)*r2.y,r2.x*r2.y); float gr=h21(floor(p*32.)+11.);
    vec4 we=vec4(b0.r,b1.r,b2.r,b3.r)/255.; float pa=(dot(w2,we)+min(w2.x*we.x,w2.w*we.w)+min(w2.y*we.y,w2.z*we.z))*.62, inr=0.;
    vec3 dirt=mix(vec3(.60,.47,.33),vec3(.74,.61,.42),n3)*(bt==11.||bt==5.?1.12:1.); if(bt==14.) dirt=vec3(.70,.70,.68);
    if(pa>.24+gr*.36) col=mix(col,dirt,.5);
    // roads: soft lines through the middle of the tiles, joined to a network; every road has its own surface and width
    ivec2 tc=ivec2(floor(p)); vec4 bc=B(tc);
    if(bc.b>.5){
      float kk[9]; float hh[9]; vec2 cc[9]; vec2 q2=p+(vec2(n1,n2)-.5)*.16;
      for(int j=0;j<9;j++){ ivec2 c=tc+ivec2(j%3-1,j/3-1); vec4 v=B(c); kk[j]=v.g; float wc=floor(v.b*.5+.01); hh[j]=max(wc<.5?.13:wc<1.5?.27:wc<2.5?.36:wc<3.5?.44:.60,(wc<.5?.34:wc<1.5?.66:wc<3.5?.85:1.35)/uS)+uThin*1.2*step(.5,wc); bool br=(v.g>2.5&&v.g<3.5)||v.g>5.5; cc[j]=vec2(c)+.5+(br?vec2(0.):(vec2(h21(vec2(c)),h21(vec2(c)+17.))-.5)*(wc>2.5&&wc<3.5?.1:.30)); }
      float best=9.,bk=0.,bl=0.,bw3=.1;
      for(int j=0;j<9;j++){ if(kk[j]<.5) continue; float d=length(q2-cc[j]); if(d-hh[j]<best){ best=d-hh[j]; bk=kk[j]; bl=d; bw3=hh[j]; } int cx=j%3, cy=j/3;
        for(int z=0;z<4;z++){ int n=-1; if(z==0&&cx<2) n=j+1; else if(z==1&&cy<2) n=j+3; else if(z==2&&cx<2&&cy<2){ if(kk[j+1]<.5&&kk[j+3]<.5) n=j+4; } else if(z==3&&cx>0&&cy<2){ if(kk[j-1]<.5&&kk[j+3]<.5) n=j+2; } if(n<0||kk[n]<.5) continue;
          vec2 e=cc[n]-cc[j]; float u=clamp(dot(q2-cc[j],e)/dot(e,e),0.,1.), d2=length(q2-cc[j]-e*u), h=mix(hh[j],hh[n],u); if(d2-h<best){ best=d2-h; bk=u+(n3-.5)*.5<.5?kk[j]:kk[n]; bl=d2; bw3=h; } } }
      vec4 bb=vec4(b0.b,b1.b,b2.b,b3.b), sq=step(vec4(5.5),bb)*step(bb,vec4(8.5));      // 3 = paved from house to house, 4 = a main road through open country (67_wegen.js)
       float sf=(dot(w2,sq)+min(w2.x*sq.x,w2.w*sq.w)*.6+min(w2.y*sq.y,w2.z*sq.z)*.6); if(sf>.5&&.5-sf<best){ best=.5-sf; bl=9.; float m=max(max(w2.x*sq.x,w2.y*sq.y),max(w2.z*sq.z,w2.w*sq.w)); bk=m==w2.x*sq.x?b0.g:m==w2.y*sq.y?b1.g:m==w2.z*sq.z?b2.g:b3.g; bw3=.5; }
      best+=(n3-.5)*.10+(gr-.5)*.05; if(bk>2.5&&bk<3.5||bk>5.5) bk=1.;
      if(best<0.){ inr=1.; float near2=smoothstep(8.,20.,uS);
        if(bk<1.5){ vec3 md=mix(vec3(.575,.445,.305),vec3(.70,.565,.395),n3*.6+n1*.4)*(.94+gr*.12)*mix(1.,.80,uRain); if(bw3>.2&&bl<3.) md*=1.-.19*near2*smoothstep(.055,.02,abs(bl-bw3*.52)); md*=1.-.10*near2*smoothstep(-.08,0.,best); if(uRain>.05&&vn(p*1.9+3.)>.70-.12*uRain) md=mix(md,vec3(.40,.47,.55),.55); col=md; if(bl<.07&&n2>.56&&bw3<.32&&uS>10.) col=mix(col,det(p,bt),.55); }
        else if(bk>4.5&&bk<5.5){ if(gr<.88-smoothstep(-.10,0.,best)*.55) col=mix(col,dirt*(.93+gr*.1),.80); }
        else if(bk>3.5){ float gs=h21(floor(p*16.)+3.); vec3 g3=mix(vec3(.61,.565,.49),vec3(.74,.70,.62),n3)*(.88+.16*gr); if(uS>12.){ if(gs>.90) g3*=1.16; else if(gs<.10) g3*=.80; } g3*=1.-.12*near2*smoothstep(-.09,0.,best); col=g3; }
        else { vec2 cp=p*6.; cp.x+=step(1.,mod(floor(cp.y),2.))*.5; vec2 cf=fract(cp); float ch=h21(floor(cp)); vec3 st=mix(vec3(.52,.51,.52),vec3(.69,.67,.64),ch); if(uS>16.) st*=(cf.x<.15||cf.y<.17)?.72:1.; if(best>-.075&&uS>10.) st=mix(vec3(.60,.585,.56),vec3(.74,.72,.68),h21(floor(p*5.)))*(gr<.12?.8:1.); col=st; }
      } else if(best<.055&&bk!=5.&&uS>10.) col*=.80;
    }
    // a dyke or a wall of earth: a grassy back that runs on in curves, bare earth as long as it is new, a footpath on top, light from the west
    if(mK>3.5&&mD<.95){ float D=mD-.60+(n3-.5)*.08, we0=dot(w2,we); if(D<0.){ vec3 gs=det(p,6.)*mix(vec3(1.),uGrass,.85)*(.96+.10*n1), er=mix(vec3(.45,.335,.225),vec3(.58,.45,.31),n3)*(.92+.14*gr); col=mix(gs,er,smoothstep(.30,.75,we0+(n3-.5)*.5)); float sl=1.-smoothstep(.22,.50,-D); shade=1.12+.42*sl*dot(mG,vec2(-.82,-.42))-.05*sl; if(mD<.13&&(n1+gr*.4)>.45) col=mix(col,er*1.15,.6); inr=0.; } else if(D<.30) shade*=1.-.30*max(0.,dot(mG,vec2(.8,.55)))*(1.-smoothstep(0.,.30,D)); }
    if(kq>.5){
      if(kq<5.5){ col=madeTop(kq,p,dw,n1,n3); inr=1.; shade=1.; }
      else { // the building pit, dry until the work is done: trodden earth, barrow tracks, planks against the sides
        float dp=kq>6.5?1.:0.; col=mix(vec3(.47,.35,.235),vec3(.60,.465,.32),n3*.6+n1*.4)*(.93+.12*gr)*mix(1.,.80,dp); if(fract(p.y*2.+n1*.35)<.10) col*=.86; if(dp>.5&&vn(p*1.7+3.)>.70) col=mix(col,vec3(.36,.42,.46),.6); shade=1.; inr=.6;
        if(kz.w<5.5) col*=mix(.62,1.,smoothstep(0.,.30,tq.x)); else if(kz.w<kq-.5) col*=mix(.80,1.,smoothstep(0.,.16,tq.x)); if(kz.y<kq-.5&&tq.x>.93) col*=1.18;
        float fh=kz.x<5.5?mix(.26,.46,dp):kz.x<kq-.5?.22:0.; if(tq.y<fh){ float a=floor(p.x*32.); vec3 fr=mix(vec3(.36,.25,.16),vec3(.50,.36,.235),h21(vec2(floor(p.x*3.),floor(tq.y*14.))))*(.92+.14*gr); if(kz.x<5.5&&mod(a,16.)<2.) fr=vec3(.60,.44,.28); if(tq.y<.05) fr*=1.35; col=fr*(1.-.35*tq.y/max(fh,.01)); } else if(fh>0.) col*=mix(.70,1.,smoothstep(fh,fh+.2,tq.y)); } }
    float sc=dot(w,vec4(b0.a,b1.a,b2.a,b3.a))/255.; if(sc>.04) col=mix(col,vec3(.17,.15,.15)+gr*.06,clamp(sc*1.25-gr*.45,0.,.88));
    // snow creeps south in winter
    float cold=lw*.60+max(0.,lw-1.)*.6+uSnowing*.05-temp+(e-150.)*.0011+(vn(p*.45)-.5)*.13; if(bt==14.) cold=1.; if(rg>.01) cold+=max(0.,hh0-uRel.x-48.)*.0125*rg-smoothstep(.55,1.15,steep)*.30*rg; /* high summits keep their snow, steep faces shake it off */ if(cold>-.17&&cold<.13&&bt<15.5){ /* around the snow lies a strip of pale, tired grass with hoarfrost in patches */ float rj=smoothstep(-.17,-.01,cold), lu2=dot(col,vec3(.30,.59,.11)); vec3 du=mix(vec3(lu2)*vec3(1.12,1.03,.84)+.03,vec3(.83,.88,.91),step(.86-rj*.42,gr*.42+vn(p*1.7+4.)*.58)*.55); col=mix(col,du,rj*.80*min(1.,lw*1.4)*(inr>.5?.35:1.)); }
    if(cold>0.){ float sn=smoothstep(0.,.13,cold); vec3 sc2=det(p,14.); float cover=step(gr*.55+n3*.45,sn*1.15); if(inr>.5) cover*=.30; col=mix(col,sc2,cover*.95); snw=cover*sn; }
    // grass seen from high up: calmer, less bright green
    if(bt>5.5&&bt<10.5){ float lu=dot(col,vec3(.30,.59,.11)), fa=smoothstep(16.,5.,uS); shade=mix(shade,min(shade,1.1),fa*.8); col=mix(vec3(lu)*vec3(1.05,1.,.86),col,mix(.94,.85,fa)); }
    if(shade<1.) col*=mix(vec3(1.),vec3(.88,.95,1.16),clamp(1.-shade,0.,.5)*1.5*max(rg,snw)); col*=shade;
  }
  // a breakwater of rubble: big stones, wet and dark at the foot, foam around it
  if(mK>2.5&&mK<3.5&&mD<1.){ float D=mD-.52+(n3-.5)*.17+(n1-.5)*.10; float so=max(0.,mG.y); if(D<0.){ col=madeTop(3.,p,-D+.05,n1,n3); col*=1.+.26*dot(mG,vec2(-.8,-.45))*smoothstep(.34,.0,-D); if(D>-.13-.10*so) col*=mix(.62,.50,so); if(snw>0.) col=mix(col,vec3(.90,.93,.97),snw*.6); } else if(wet&&D<.12){ float fo=vn(p*5.+vec2(uTime*.5,0.)); if(fo>.52) col=mix(col,vec3(.86,.94,.96),.62*(1.-D/.12)); else col*=.80; } else if(wet&&D<.40) col*=mix(1.,.80,(1.-D/.40)*so); }
  // bridges: planks across the walking direction, rails on both sides, a shadow on the water (kind 3 = west to east, 6 = north to south)
  { ivec2 tc=ivec2(floor(p)); float bw2=.27+uThin*.55, bd=9., al=0., kd=0.;
    for(int i=-1;i<=1;i++){ ivec2 c1=tc+ivec2(i,0), c2=tc+ivec2(0,i); float g1=B(c1).g, g2=B(c2).g;
      if(uBar>.5&&g1>2.5&&g1<3.5){ float l=p.x-float(c1.x), d=p.y-float(c1.y)-.5; if(l>-.44&&l<1.44&&abs(d)<abs(bd)){ bd=d; al=p.x; kd=1.; } }
      if(uBar>.5&&g2>5.5&&g2<6.5){ float l=p.y-float(c2.y), d=p.x-float(c2.x)-.5; if(l>-.44&&l<1.44&&abs(d)<abs(bd)){ bd=d; al=p.y; kd=2.; } } }
    if(kd>.5){ float a=floor(al*32.); if(abs(bd)<bw2){ vec3 wd=mix(vec3(.52,.36,.22),vec3(.66,.48,.30),h21(vec2(floor(a/4.),kd*7.)))*(.95+.1*h21(vec2(a,floor(bd*32.)))); if(mod(a,4.)<1.) wd*=.70; if(abs(bd)>bw2-.075){ wd=vec3(.43,.29,.18)*(bd<0.?1.3:1.05); if(mod(a,11.)<3.) wd*=1.3; } col=wd; }
      else if(kd<1.5&&bd>0.&&bd<bw2+.085) col=vec3(.27,.18,.12); else if(wet&&(kd<1.5?bd>0.&&bd<bw2+.24:bd>0.&&bd<bw2+.14)) col*=.66; } }
  // who owns the land
  if(uLines>0.||uMode>0){
    vec4 c0=C(b),c1=C(b+ivec2(1,0)),c2=C(b+ivec2(0,1)),c3=C(b+ivec2(1,1)); vec2 r3=clamp(fract(p-.5)+(vec2(n1,n2)-.5)*.3,0.,1.); vec4 w3=vec4((1.-r3.x)*(1.-r3.y),r3.x*(1.-r3.y),(1.-r3.x)*r3.y,r3.x*r3.y);
    vec4 id=uMode==2?vec4(c0.g,c1.g,c2.g,c3.g):uMode==3?vec4(c0.b,c1.b,c2.b,c3.b):vec4(c0.r,c1.r,c2.r,c3.r); id=floor(id+.5);
    float z0=w3.x+(id.y==id.x?w3.y:0.)+(id.z==id.x?w3.z:0.)+(id.w==id.x?w3.w:0.), z1=w3.y+(id.x==id.y?w3.x:0.)+(id.z==id.y?w3.z:0.)+(id.w==id.y?w3.w:0.), z2=w3.z+(id.x==id.z?w3.x:0.)+(id.y==id.z?w3.y:0.)+(id.w==id.z?w3.w:0.), z3=w3.w+(id.x==id.w?w3.x:0.)+(id.y==id.w?w3.y:0.)+(id.z==id.w?w3.z:0.);
    float m=z0,g=id.x; if(z1>m){m=z1;g=id.y;} if(z2>m){m=z2;g=id.z;} if(z3>m){m=z3;g=id.w;}
    if(g>.5){ vec3 pc=texelFetch(uPal,ivec2(int(g+.5),uMode==2?1:uMode==3?2:0),0).rgb; float ed=1.-m; float th=clamp(2.2/uS,.07,.34); if(uMode>0){ float hatch=.44; col=mix(col,pc,hatch); if(ed>.5-th*1.4) col=mix(col,pc*.55,.85); } else if(ed>.5-th&&!wet) col=mix(col,pc,uLines); }
  }
  // clouds drift over, rain darkens
  float cl=vn((p-uWv.xy*.8)*.055)*.62+vn((p-uWv.xy*.62)*.13+uTime*.004)*.38; float cs=smoothstep(.56-uCloud*.20,.82-uCloud*.18,cl)*uSun*mix(.10,.22,smoothstep(8.,40.,uS)); col*=mix(vec3(1.-cs),vec3(1.-cs*.92,1.-cs*.55,1.-cs*.12),snw); /* a shadow on snow is blue, not grey */ col*=mix(vec3(1.),vec3(.80,.85,.92),uRain*.8);
  vec4 L=texture(uL,gl_FragCoord.xy/uRes); vec3 li=L.rgb*2.; li-=uAmb*(1.-L.a)*.55*uSun; { float mx=max(li.r,max(li.g,li.b)); if(mx>1.12) li*=mix(1.,1.12/mx,.88); } col*=mix(max(li,vec3(.05)),vec3(1.1),glow);
  
  // the Long Night: northern lights move over the snow
  if(uAur>.01){ float ax=wp.x*.045+vn(vec2(wp.x*.03,uTime*.03))*2.2+wp.y*.012, a1=vn(vec2(ax*2.2+uTime*.035,wp.y*.018-uTime*.02)), a2=vn(vec2(ax*5.+uTime*.05,wp.y*.03+9.)); float au=smoothstep(.52,.86,a1)*(.55+.45*a2); col+=mix(vec3(.05,.56,.20),vec3(.32,.12,.44),smoothstep(.35,.75,vn(vec2(ax*1.1-uTime*.02,wp.y*.05+3.))))*au*uAur*(wet?.55:.40); }
  col=mix(col,vec3(.80,.84,.86)*uAmb,uFog*(.42+.25*vn(p*.12+uTime*.05)));
  o=vec4(col,1.); gl_FragDepth=zd;
}`;

/* Sprites. mode 0 = picture, 1 = colour-coded person, 2 = glows by itself, 3 = flat colour; + 16 = stands in the water: clip then hides what is below that part of the picture instead of above it */
const VS_SPRITE = `#version 300 es
precision highp float; precision highp sampler2D;
layout(location=0) in vec2 aC; layout(location=1) in vec4 aP; layout(location=2) in float aR; layout(location=3) in vec4 aRect; layout(location=4) in vec2 aAn; layout(location=5) in vec4 aF; layout(location=6) in vec4 c0; layout(location=7) in vec4 c1; layout(location=8) in vec4 c2; layout(location=9) in vec4 c3; layout(location=10) in vec4 aX;
uniform vec2 uCam,uRes,uAtlas,uWorld; uniform float uS,uTime,uY0,uY1,uWind; uniform vec4 uLean; uniform vec4 uShadow; // xy = direction, z = on; whatever stands on high land is lifted with it${HGT}
out vec2 vUV; flat out vec4 vF; flat out vec4 v0,v1,v2,v3,vX; out float vH;
void main(){
  vec2 wh=aRect.zw, lp=aC*wh-aAn; if(aF.y>.5) lp.x=-lp.x; lp*=aP.w; float up=max(0.,-lp.y);
  if(aR!=0.){ float s=sin(aR),c=cos(aR); lp=vec2(lp.x*c-lp.y*s,lp.x*s+lp.y*c); }
  lp.x+=(sin(uTime*1.7+aP.x*1.3+aP.y*2.1)*uWind+uLean.z*(1.+.45*sin(uTime*2.4-dot(aP.xy,uLean.xy)*.42)*uLean.w))*aF.z*up*.0009; /* they lean with the wind, and gusts run through the woods */
  vec2 w=aP.xy+lp/32.; w.y-=aP.z;
  if(uShadow.z>0.){ float h=max(0.,-lp.y)/32.+aP.z; w=vec2(aP.x+lp.x/32.+h*uShadow.x, aP.y+max(lp.y,0.)/32.-h*uShadow.y); }
  w.y-=lift(aP.xy);
  vec2 sc=(w-uCam)*uS/(uRes*.5); float d=.92-1.84*(aP.y+aX.y*8.-4.-uY0)/(uY1-uY0);
  gl_Position=vec4(sc.x,-sc.y,clamp(d,-.98,.98),1.); vUV=(aRect.xy+aC*wh)/uAtlas; vF=aF; v0=c0; v1=c1; v2=c2; v3=c3; vX=aX; if(aF.x>15.5){ vF.x-=16.; vX.x=-aX.x; } vH=1.-aC.y;
}`;
const FS_SPRITE = `#version 300 es
precision highp float; precision mediump sampler2D;
uniform sampler2D uT,uL; uniform vec2 uRes; uniform vec3 uAmb; uniform vec4 uShadow; uniform float uRain;
in vec2 vUV; flat in vec4 vF; flat in vec4 v0,v1,v2,v3,vX; in float vH; out vec4 o;
/* one spot of a person: the picture holds codes for skin, hair and clothes */
vec4 man(vec2 uv){ vec4 c=textureLod(uT,uv,0.); if(c.a<.5) return vec4(0.); float sh=c.r*2.; int m=int(c.g*255./16.+.5); vec3 k=m==1?v0.rgb:m==2?v1.rgb:m==3?v2.rgb:m==4?v3.rgb:m==5?vec3(.46,.33,.23):m==6?vec3(.78,.82,.86):m==7?vec3(.96,.93,.88):m==8?vec3(.55,.38,.23):vec3(.17,.125,.13); return vec4(clamp(k*sh,0.,1.),1.); }
void main(){
  vec4 c; float al=vF.w/255.;
  if(vF.x>.5&&vF.x<1.5){ vec2 a=dFdx(vUV)*.25, b=dFdy(vUV)*.25, ts=vec2(textureSize(uT,0))*4.; if(max(length(a*ts),length(b*ts))>1.06){ c=(man(vUV+a+b)+man(vUV+a-b)+man(vUV-a+b)+man(vUV-a-b))*.25; if(c.a<.3) discard; } /* seen small: the average colour of four spots, so nothing flickers */ else { c=man(vUV); if(c.a<.5) discard; } }
  else if(vF.x>2.5){ c=vec4(v0.rgb,1.); }
  else { c=texture(uT,vUV); if(c.a<.04) discard; c.rgb*=v0.rgb;
    if(vX.w>0.&&c.a>.985&&c.a<.9985){ float q=vX.w*2.-1.; c.rgb*=vec3(1.+q*.13,1.+q*.015,1.-q*.09)*(1.04-.20*fract(vX.w*7.3)); } /* every roof has its own age: redder or browner, lighter or darker */
    if(vX.z>0.&&c.a>.985&&c.a<.9985){ float r=(1.-c.a)*255., k=clamp(vX.z*3.4-r+.4,0.,1.)*min(r,1.)*.94, l=dot(c.rgb,vec3(.30,.55,.15)); c.rgb=mix(c.rgb,mix(vec3(.60,.70,.88),vec3(.96,.98,1.),smoothstep(.10,.50,l)),k); } } /* snow on roofs: the depth of a roof pixel is in its alpha, 254 near the top, 252 at the eaves */
  if(vX.x>0.&&vH>vX.x||vX.x<0.&&vH<-vX.x) discard;
  if(uShadow.z>0.){ if(c.a<.4) discard; o=vec4(0.,0.,0.,1.-uShadow.w*al); return; }
  if(vF.x<1.5||vF.x>2.5){ vec3 li=texture(uL,gl_FragCoord.xy/uRes).rgb*2.; li=mix(li,uAmb,.25); { float mx=max(li.r,max(li.g,li.b)); if(mx>1.15) li*=mix(1.,1.15/mx,.88); } c.rgb*=max(li,vec3(.06))*mix(vec3(1.),vec3(.84,.88,.94),uRain*.7); }
  o=c*al;
}`;
/* soft round lights, added together in a small picture */
const VS_LIGHT = `#version 300 es
precision highp float; precision highp sampler2D; layout(location=0) in vec2 aC; layout(location=1) in vec4 aP; layout(location=2) in vec4 aK; uniform vec2 uCam,uRes,uWorld; uniform float uS; out vec2 vC; flat out vec4 vK;${HGT}
void main(){ vC=aC*2.-1.; vec2 w=aP.xy+vC*aP.z; w.y-=lift(aP.xy); vec2 s=(w-uCam)*uS/(uRes*.5); gl_Position=vec4(s.x,-s.y,0.,1.); vK=aK; }`;
const FS_LIGHT = `#version 300 es
precision mediump float; in vec2 vC; flat in vec4 vK; out vec4 o; void main(){ float d=dot(vC,vC); if(d>1.) discard; float a=(1.-d); a*=a; o=vec4(vK.rgb*a*vK.a,0.); }`;

function glProg(gl, vs, fs) { const sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('shader: ' + gl.getShaderInfoLog(q)); return q; }; const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('link: ' + gl.getProgramInfoLog(p)); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; }

/* ---- instance buffer: 14 words per sprite ---- */
const SW = 14;
class Batch {
  constructor(n) { this.cap = n; this.f = new Float32Array(n * SW); this.u = new Uint32Array(this.f.buffer); this.n = 0; }
  grow() { this.cap *= 2; const f = new Float32Array(this.cap * SW); f.set(this.f); this.f = f; this.u = new Uint32Array(f.buffer); }
  /* s = sprite [x,y,w,h,ax,ay]; colours are 0xAABBGGRR */
  add(s, x, y, z, sc, rot, mode, flip, sway, alpha, c0, c1, c2, c3, clip, bias) {
    if (this.n >= this.cap) this.grow(); const o = this.n++ * SW, f = this.f, u = this.u;
    f[o] = x; f[o + 1] = y; f[o + 2] = z; f[o + 3] = sc; f[o + 4] = rot; u[o + 5] = s[0] | s[1] << 16; u[o + 6] = s[2] | s[3] << 16; u[o + 7] = (s[4] & 0xffff) | s[5] << 16; u[o + 8] = mode | (flip ? 256 : 0) | sway << 16 | alpha << 24; u[o + 9] = c0; u[o + 10] = c1; u[o + 11] = c2; u[o + 12] = c3; u[o + 13] = clip | bias << 8;
  }
}
const WHITE = 0xffffffff, BIAS0 = 128;   // bias: 128 = none, each step is 1/32 tile nearer; add roofSnow(tile) << 8 for a building with snow on its roof, and 1 .. 255 << 16 for a tint of its own on the roof
function spriteAttribs(gl) {
  const st = SW * 4, a = (l, n, t, nm, o) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, nm, st, o); gl.vertexAttribDivisor(l, 1); };
  a(1, 4, gl.FLOAT, false, 0); a(2, 1, gl.FLOAT, false, 16); a(3, 4, gl.UNSIGNED_SHORT, false, 20); a(4, 2, gl.SHORT, false, 28); a(5, 4, gl.UNSIGNED_BYTE, false, 32); a(6, 4, gl.UNSIGNED_BYTE, true, 36); a(7, 4, gl.UNSIGNED_BYTE, true, 40); a(8, 4, gl.UNSIGNED_BYTE, true, 44); a(9, 4, gl.UNSIGNED_BYTE, true, 48); a(10, 4, gl.UNSIGNED_BYTE, true, 52);
}

function glInit(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: true, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); if (!gl) return false; GL.gl = gl;
  GL.ground = glProg(gl, VS_FULL, FS_GROUND); GL.sprite = glProg(gl, VS_SPRITE, FS_SPRITE); GL.light = glProg(gl, VS_LIGHT, FS_LIGHT);
  const q = GL.quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const tri = GL.tri = gl.createVertexArray(); gl.bindVertexArray(tri); const tb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  GL.dyn = glBatchVAO(gl); GL.dynFlat = glBatchVAO(gl); GL.dynFx = glBatchVAO(gl);
  GL.lvao = gl.createVertexArray(); gl.bindVertexArray(GL.lvao); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); GL.lbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, GL.lbuf); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribDivisor(1, 1); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 16); gl.vertexAttribDivisor(2, 1); gl.bindVertexArray(null);
  if (!GL.atlas) { GL.atlas = buildAtlas(); GL.detail = buildGround(); }
  // art atlas, colours multiplied by alpha for clean edges when shrunk; people are never shrunk so their codes stay exact
  const at = GL.atlas, src = at.px, pm = new Uint8Array(src.length); for (let i = 0; i < src.length; i += 4) { const a = src[i + 3]; if (a === 255) { pm[i] = src[i]; pm[i + 1] = src[i + 1]; pm[i + 2] = src[i + 2]; pm[i + 3] = 255; } else if (a) { pm[i] = src[i] * a / 255; pm[i + 1] = src[i + 1] * a / 255; pm[i + 2] = src[i + 2] * a / 255; pm[i + 3] = a; } }
  GL.tAtlas = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, GL.tAtlas); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, at.W, at.H, 0, gl.RGBA, gl.UNSIGNED_BYTE, pm); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 3); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const d = GL.detail; GL.tDet = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, GL.tDet); gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, d.size, d.size, d.layers, 0, gl.RGBA, gl.UNSIGNED_BYTE, d.px); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT);
  const mk = (flt) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, flt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, flt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  GL.tA = mk(gl.NEAREST); GL.tB = mk(gl.NEAREST); GL.tC = mk(gl.NEAREST); GL.tE = mk(gl.LINEAR); GL.tEm = mk(gl.NEAREST); if (!PK.px) buildPeaks(); GL.tPk = mk(gl.LINEAR); gl.bindTexture(gl.TEXTURE_2D, GL.tPk); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, PK.n, PK.n, 0, gl.RED, gl.UNSIGNED_BYTE, PK.px); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); GL.tRv = mk(gl.LINEAR); GL.tPal = mk(gl.NEAREST); GL.tL = mk(gl.LINEAR); GL.fbo = gl.createFramebuffer(); GL.lw = 0; GL.chunks = null; GL.ok = true; return true;
}
function glBatchVAO(gl) { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, GL.quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, b); spriteAttribs(gl); gl.bindVertexArray(null); return { v, b, n: 0, cap: 0 }; }
function glUploadBatch(o, batch, usage) { const gl = GL.gl; o.n = batch.n; o.nf = batch.nf || 0; if (!batch.n) return; gl.bindBuffer(gl.ARRAY_BUFFER, o.b); const sz = batch.n * SW * 4; if (sz > o.cap) { o.cap = usage === gl.STATIC_DRAW ? sz : Math.ceil(sz * 1.5); gl.bufferData(gl.ARRAY_BUFFER, o.cap, usage); } gl.bufferSubData(gl.ARRAY_BUFFER, 0, batch.f, 0, batch.n * SW); }
