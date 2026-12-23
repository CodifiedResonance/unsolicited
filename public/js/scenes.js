/* The three places. The rock was rendered once for each light that falls on it and is lit here, live.
   The lava is a skin that was simulated: stirred from below, torn, cooling, carried downstream.
   Each part is only worked out where it can be seen: sky where there is sky, lava where there is lava. */
window.SCENES = {

  /* 1. The ring. Three pictures of one wall: empty, named, and with somebody standing in front of it. */
  portal: `
uniform sampler2D A,B,C,N,M;                 // empty ring, ring with the name lifted off, the wall and floor behind him, the name, the man
uniform float hw,cy,zoom,lightup,word,man,go,fade,solid;uniform vec4 mr;uniform vec3 gc,cs; // mr: where he stands on screen. gc, cs: where the ring is in the picture of the wall, and how big that picture is
const vec3 GA=vec3(512.5,478.8,248.2),GB=vec3(511.,495.9,278.5);
vec2 gz;                                      // how much of the picture one pixel covers
vec3 rd(sampler2D S,vec2 q,vec2 z,float k){return textureGrad(S,q/z,vec2(gz.x*k/z.x,0.),vec2(0.,gz.x*k/z.y)).rgb;}
vec3 pa(vec2 p){return rd(A,GA.xy+p*GA.z+.5,vec2(1024.),GA.z);}
vec3 pb(vec2 p){return rd(B,GB.xy+p*GB.z+.5,vec2(1024.),GB.z);}
vec3 pc(vec2 p){return rd(C,gc.xy+p*gc.z+.5,cs.xy,gc.z);}
float inside(vec2 p,vec4 b,float f){return smoothstep(0.,f,p.x-b.x)*smoothstep(0.,f,b.y-p.x)*smoothstep(0.,f,p.y-b.z)*smoothstep(0.,f,b.w-p.y);}
vec3 wall(vec2 p){
  vec3 c=pc(p);if(man>=1.)return c;
  c*=mix(mix(.42,mix(.92,.46,word),cs.z),1.,man)*mix(smoothstep(2.35,1.75,p.y),1.,man);vec3 b=c;
  float ia=inside(p,vec4(-2.02,2.02,-1.90,2.14),mix(.42,.80,cs.z))*(1.-man),ib=inside(p,vec4(-1.80,1.80,-1.75,1.86),mix(.38,.74,cs.z))*(1.-man);
  if(ia>0.&&(word<1.||ib<1.))c=mix(c,pa(p),ia);b=c;if(word>0.&&ib>0.)b=mix(c,pb(p),ib);return mix(c,b,word);}
void main(){
  vec2 s=vec2((v.x-.5)*2.*hw,(v.y-cy)*2.*hw/asp),p=s/zoom;gz=vec2(max(abs(dFdx(p.x)),1e-6),0.);float r=length(p),an=atan(p.y,p.x)/6.2831853;
  // the fire is the fire in the pictures, set moving: carried round the ring in two overlapping passes, licking outward as it goes
  float win=smoothstep(.55,.86,r)*smoothstep(1.62,1.10,r);
  vec3 c0=wall(p),cf=c0;float hot=0.;
  if(win>0.){
    vec2 tw=(vec2(textureLod(L,p*.17+vec2(t*.011,-t*.017),1.).b,textureLod(L,p*.17+vec2(.37-t*.013,.61-t*.015),1.).b)-.5);
    vec2 tf=(vec2(textureLod(L,p*.62+vec2(-t*.02,-t*.05),1.).g,textureLod(L,p*.62+vec2(.41+t*.02,.13-t*.045),1.).g)-.5);
    const float TT=3.4;float f1=fract(t/TT),f2=fract(t/TT+.5);vec2 tn=vec2(-p.y,p.x);vec2 fl=tn*.115+p/max(r,.2)*(-.045)*smoothstep(.90,1.15,r)+vec2(0.,.035)*smoothstep(.8,1.2,r);
    vec2 wob=win*(tw*.085+tf*.050);
    vec3 c1=wall(p+win*fl*(f1-.5)*TT+wob),c2=wall(p+win*fl*(f2-.5)*TT+wob*1.15);
    float w2=abs(1.-2.*f1),q1=(1.-w2)*(.06+dot(c1,vec3(.6,.4,0.))),q2=w2*(.06+dot(c2,vec3(.6,.4,0.)));q1*=q1;q2*=q2;cf=(c1*q1+c2*q2)/(q1+q2+1e-5);
    hot=smoothstep(.10,.34,max(c0.r-c0.b*.6,cf.r-cf.b*.6))*win;}
  vec3 c=mix(c0,cf,hot);float warm=smoothstep(.05,.40,c.r-c.b);
  float fk=.90+.20*(textureLod(L,vec2(an*3.,t*.060),2.).b)+.07*sin(t*2.3+an*19.)*sin(t*3.1)+.24*(bh-.5)+.14*(br-.5);
  c*=mix(1.,fk*1.06,warm);c.g=mix(c.g,min(c.g,c.r*.76+.012),warm);c.b=mix(c.b,min(c.b,c.r*.36+.03),warm);
  c*=mix(smoothstep(2.75,1.30,abs(p.x)),smoothstep(5.3,3.6,abs(p.x)),cs.z)*smoothstep(3.75,3.05,p.y)*mix(1.,smoothstep(2.05,1.35,p.y),smoothstep(.0,.20,go));  // the floor goes from under him first
  // first there is nothing. It catches at the foot of the ring and runs round
  float q=smoothstep(0.,1.,clamp(lightup*1.75-abs(fract(an-.25+.5)-.5)*1.45,0.,1.)),near=exp(-pow((r-1.)*2.2,2.));
  c*=mix(smoothstep(.25,1.,lightup),q,near);c+=vec3(1.,.62,.22)*near*.5*q*(1.-smoothstep(.0,.35,abs(q-.5)))*smoothstep(1.,.6,lightup);
  // thrown sparks: few, slow
  float sp=0.;for(int i=0;i<2;i++){float k=float(i);vec2 g=vec2(an*(46.+k*31.),r*(7.+k*4.)-t*(.26+k*.17));vec2 id=floor(g),w=fract(g)-.5;float e=h1(id+k*13.);w.x+=.3*sin(t*1.4+e*40.);
    sp+=step(.945,e)*smoothstep(.11,.0,length(w*vec2(.6,1.)))*smoothstep(.85,1.05,r)*smoothstep(1.75,1.1,r)*(.5+.5*sin(t*6.+e*60.));}
  c+=vec3(1.,.55,.16)*sp*smoothstep(.8,1.,lightup);
  // the name: poured metal in the lettering of the picture. It comes up white hot and sets to gold
  float sd=-1.;vec2 nu=vec2((p.x+.0)/1.6373+.5,(p.y-.0546)/(1.6373/4.)+.5),gr=vec2(0.);
  if(word>0.&&man<1.&&nu.x>0.&&nu.x<1.&&nu.y>0.&&nu.y<1.){sd=textureLod(N,nu,0.).r*2.-1.;vec2 e=vec2(1.7/2048.,1.7/512.);gr=vec2(textureLod(N,nu+vec2(e.x,0.),0.).r-textureLod(N,nu-vec2(e.x,0.),0.).r,textureLod(N,nu+vec2(0.,e.y),0.).r-textureLod(N,nu-vec2(0.,e.y),0.).r);}
  float aa=clamp(fwidth(p.x)*30.,.02,.25);
  float un=textureLod(L,p*vec2(.42,.6)+.13,1.).g*.62+textureLod(L,p*1.15+.3,0.).g*.45,born=smoothstep(un-.10,un+.10,word*1.25),out0=smoothstep(un-.08,un+.04,max(man*1.35,go*3.));
  float cov=smoothstep(-aa,aa,sd)*born*(1.-out0);
  if(sd>-.98){
    vec2 g=gr/(length(gr)+.012);float bev=smoothstep(.96,.05,sd);vec2 toR=normalize(p+vec2(0.,.0001));
    float side=max(dot(g,-toR),0.),tp=max(g.y,0.),bt=max(-g.y,0.);
    vec3 m=textureLod(L,p*vec2(.9,1.6)+vec2(.2,.7),1.).rgb;float brush=.84+.32*m.g;
    vec3 gold=vec3(.62,.255,.062)*brush*(.62+.55*smoothstep(.10,-.10,p.y-.055+.0*t));
    gold+=vec3(1.05,.66,.27)*bev*(side*.70+bt*.95+tp*.30)*fk;gold+=vec3(1.,.70,.34)*.30*pow(1.-abs(sd-.30),8.)*fk;gold*=.55+.45*smoothstep(-.05,.35,sd);
    float young=(1.-smoothstep(.55,1.,word))+.9*smoothstep(.0,.25,out0)*step(.001,man+go);vec3 mol=mix(vec3(.86,.17,.012),vec3(1.,.60,.17),smoothstep(.20,.72,m.g))*(.86+.28*(1.-m.r));gold=mix(gold,mol,clamp(young,0.,1.));
    vec3 gd=l2s(clamp(gold,0.,1.));
    float sh=smoothstep(-1.,-.1,sd)*(1.-cov)*born*(1.-out0);c*=1.-.55*sh;                      // it stands off the dark a little
    c+=vec3(1.,.45,.10)*pow(max(0.,1.+sd),3.)*(1.-smoothstep(-.02,.02,sd))*born*(1.-out0)*(.10+.55*(1.-smoothstep(.5,1.,word)));
    c=mix(c,gd,cov);}
  // through it: the dark in the middle clears first, then the wall goes by
  float al=1.-smoothstep(.02,.55,go)*smoothstep(1.03,.90,r+.03*(textureLod(L,vec2(an*6.,.3),0.).g-.5));al*=1.-smoothstep(solid,.95,go);al*=1.-fade;
  vec3 glow=max(c-vec3(.10,.07,.06),vec3(0.))*(1.-smoothstep(.55,1.,go))*(1.-fade);
  vec4 o=vec4(max(c*al,glow*(1.-al)),al);
  // him
  vec2 mu=(v-mr.xy)/(mr.zw-mr.xy),mg=vec2(dFdx(mu.x),dFdy(mu.y));if(man>0.&&mu.x>0.&&mu.x<1.&&mu.y>0.&&mu.y<1.){vec4 m=textureGrad(M,mu,vec2(mg.x,0.),vec2(0.,mg.y));float ma=m.a*smoothstep(0.,.50,man)*(1.-fade);vec3 mc=m.rgb*smoothstep(.22,1.,man)*mix(1.,.90+.35*(fk-.95),smoothstep(.10,.35,m.r-m.b));o=vec4(mc*ma,ma)+o*(1.-ma);}
  o.rgb+=grain()*o.a;O=clamp(o,0.,1.);
}`,

  /* 2. The valley. One river, a quiet mountain, somebody on a rock. */
  valley: `
uniform sampler2D R1,R2,R3,Q,S,E,M,K,X4,G1,G2;uniform sampler2D W,F;uniform sampler2DArray T,Y;
uniform vec4 fb;uniform vec2 fc;               // The Footballer: where, how far off, how wide, how much of it is out. fc: how cold it has gone, and how hard it has just been touched
uniform vec4 box,mp;uniform vec3 cam;uniform float ex,rise,cool,film,hush,peak;uniform vec4 U[4];uniform vec4 stir;uniform vec4 touch[3];
const float CZ=9.,D0=18.,SD=34.,SW=18.258,SH=15.65,SB=.275,DT=.9333,VM=.29844;
const vec4 PIC=vec4(.05910,.10486,.94090,.88020);const float STY=.45050;

/* the river's own coordinates: metres downstream, metres across, half its width */
vec4 riv(vec2 P){vec4 q=textureLod(W,(P-vec2(-16.5,-11.))/vec2(33.,19.46),0.);return vec4(q.x*4.+q.y,q.z,q.w,0.);}
vec2 gx,gy;                                    // how the river's coordinates change from pixel to pixel, so it stays sharp at a glancing angle
float fr(vec2 q,float k,vec2 s){float l=floor(k/3.+.01),c=k-3.*l;vec3 x=textureGrad(T,vec3(q,l),gx*s,gy*s).rgb;return c<.5?x.r:c<1.5?x.g:x.b;}
vec2 st(vec2 q,float k){return (textureLod(Y,vec3(q,k),0.).rg-.5)*2.*VM*DT/16.;}
/* the skin at any moment: the frame before carried forward to meet the frame after carried back, so nothing ghosts */
float skin(vec2 q,float tm,vec2 s){float k=mod(tm,15.),i=floor(k),f=k-i,j=mod(i+1.,15.);return mix(fr(q-st(q,i)*f,i,s),fr(q+st(q,j)*(1.-f),j,s),f);}
float soft(vec2 q,float k,float l){float n=floor(k/3.+.01),c=k-3.*n;vec3 s=textureLod(T,vec3(q,n),l).rgb;return c<.5?s.r:c<1.5?s.g:s.b;}

vec3 crust(vec4 r,vec2 u,float d,float extra,out float h){
  float a=r.y,hw=r.z,e=hw-abs(a),tm=t/DT;
  const vec2 S1=vec2(.46),S2=vec2(1.4935,1.45),S3=vec2(3.939,3.9),S4=vec2(9.7);
  float a1=skin(u*S1,tm*.60,S1),b1=skin(u*S2+vec2(.21,.44),tm*.86+5.,S2),c1=skin(u*S3+vec2(.63,.17),tm*1.1+9.,S3),f1=fr(u*S4+vec2(.08,.26),3.,S4);
  float r1=soft(u*.105+vec2(.56,.12),9.,1.),nb=soft(u*S1,floor(mod(tm*.60,15.)),4.6);              // big slow rafts; how bright it is round about
  float far=smoothstep(48.,110.,d),k=a/max(hw,.5);
  // where it runs hot and where it has slowed: hot far upstream and round the bend behind him, dull close by
  float m=.01+.20*far+.13*smoothstep(23.,18.5,d)*smoothstep(14.,16.5,d)-.17*smoothstep(17.5,12.5,d)+(r1-.38)*.62*(1.-.75*far)+.12*smoothstep(.1,.95,-k)*(1.-far)-.09*smoothstep(.1,1.,k);
  m+=.075*(br-.5)+.085*(bh-.5)*(.6+.8*r1)+extra;
  float s=a1*.60+b1*.36+c1*.16-.07+m;
  h=.225+.055*(b1-.38)+.10*(c1-.38)+.07*(f1-.40)+.60*pow(smoothstep(.19,.93,s),1.30);
  // flecks: folds of the cooled skin that catch what is glowing beside them
  float by=smoothstep(.26,.62,nb+m*.9);h+=by*(.25*smoothstep(.40,.74,c1)+.21*smoothstep(.44,.74,f1)*smoothstep(64.,26.,d))-.035*smoothstep(.36,.16,c1);
  // torn along the banks
  h+=smoothstep(.62,.04,e)*(1.-.4*far)*(.03+.36*(b1-.34)+.34*(c1-.36)+.12*(f1-.36));
  h=h>.74?.74+.105*tanh((h-.74)/.105):h;h=clamp(h,0.,.995);
  return textureLod(Q,vec2(h,.5),0.).rgb;}

vec2 pic(vec2 uv){return (uv-PIC.xy)/(PIC.zw-PIC.xy);}
vec3 grade(vec3 s){vec3 e=dec3(s);return e*(.42+.50*e/(e+.12));}
vec3 blur(vec2 f,float l){return grade(textureLod(E,vec2(f.x,STY+(1.-STY)*f.y),l).rgb);}
vec2 gu1,gv1;                                 // how much of the slab one pixel covers
vec3 onslab(sampler2D S0,vec2 q,vec2 k){return textureGrad(S0,q,gu1*k,gv1*k).rgb;}

void main(){
  vec2 P0=vec2(cam.x+(v.x-.5)*2.*cam.z,cam.y+(.5-v.y)*2.*cam.z/asp),P=P0;float pu=max(abs(dFdx(P0.x)),1e-6); // pu: how much of the view one pixel covers
  float air=smoothstep(10.,5.,P.y)*smoothstep(-3.,3.,P.y);if(air>0.)P+=air*.030*(textureLod(L,P*.10+vec2(0.,-t*.035),1.).gb-.5)*vec2(1.,.5);   // the air over it, just
  float sink=(1.-rise)*(SH+SB+.6),beat=.83+.14*br+.20*bh;
  vec2 cu=vec2((P.x-box.x)/(box.y-box.x),(box.w-P.y)/(box.w-box.z)),cc=clamp(cu,.001,.999);float ins=step(0.,cu.y),pl=max(0.,log2(pu/(box.y-box.x)*float(textureSize(R3,0).x)));
  vec3 m3=textureLod(R3,cc,pl).rgb;float rock=smoothstep(.22,.78,m3.r)*ins,wet=step(P.y,8.44);
  vec3 c=vec3(0.),hot=vec3(0.);
  float sm=textureLod(L,vec2(P.x*.016+t*.0011,P.y*.022-t*.0021),1.).b*.65+textureLod(L,vec2(P.x*.043-t*.0013,P.y*.052-t*.0052),1.).g*.35;

  // the night, and the mountain in it
  if(wet<.5&&rock<.998){
    float nk=clamp((25.-P.y)/16.,0.,1.);vec3 night=mix(vec3(.0002,.0062,.0148),vec3(.0008,.0105,.0270),nk*nk)*(.90+.25*sm);
    vec2 kp=vec2((P.x+2.1)/20.+.498,(368.+(12.75-peak-P.y)*51.2)/720.);vec3 kv=vec3(0.);float veil=1.,kl=max(0.,log2(pu*51.2));
    if(kp.x>0.&&kp.x<1.&&kp.y>0.&&kp.y<1.){
      float sk0=smoothstep(.0,.35,textureLod(K,clamp(kp,.002,.998),kl).b);
      if(sk0>0.){const float KT=11.;float k1=fract(t/KT),k2=fract(t/KT+.5);vec2 dr=vec2(.045,-.105)*(.4+.9*clamp((.55-kp.y)*1.8,0.,1.));vec2 cv=(vec2(textureLod(L,kp*.9+vec2(0.,t*.006),2.).b,textureLod(L,kp*.9+vec2(.4,.3+t*.005),2.).b)-.5)*.045;
        kv=mix(textureLod(K,clamp(kp-sk0*(dr*(k1-.5)+cv),.002,.998),kl).rgb,textureLod(K,clamp(kp-sk0*(dr*(k2-.5)+cv),.002,.998),kl).rgb,abs(1.-2.*k1));}
      else kv=textureLod(K,clamp(kp,.002,.998),kl).rgb;
      veil=min(kv.g*1.25,1.12);}
    c=night;
    if(P.y>10.&&veil>.75){vec2 sg=P0*4.2;vec2 si=floor(sg);float se=h1(si+3.);if(se>.962)c+=vec3(.8,.9,1.)*smoothstep(.13,.0,length(fract(sg)-.5-.5*(vec2(h1(si+1.),h1(si+2.))-.5)))*(.03+.34*pow(h1(si+7.),6.))*(.6+.4*sin(t*(.6+se*2.)+se*90.))*smoothstep(10.,17.,P.y)*smoothstep(.75,.98,veil);}
    c=c*veil+vec3(1.,.21,.035)*dec(kv.r)*(.10+.10*br+.05*bh);}

  // the river
  float d=D0*CZ/max(CZ-P.y,.02),moving=smoothstep(0.,.5,rise)*(1.-.75*cool),land=wet*(1.-rock);vec2 w=vec2(P.x*d/D0,d);
  vec4 rv=riv(min(P,vec2(99.,8.44)));vec2 ru=vec2(rv.x-t*.34,rv.y*pow(3.2/max(rv.z,.5),.15))/16.;gx=dFdx(ru);gy=dFdy(ru);
  if(land>.002){
    {float gl=max(length(gx),length(gy));float cap=min(1.,.06/max(gl,1e-6));gx*=cap*.72;gy*=cap*.72;}               // where the coordinates tear, far from the river, do not let it matter
    float extra=0.,wake=0.,h=0.;
    for(int i=0;i<4;i++){vec2 q=(w-U[i].xy)/U[i].z;float s=i==0?stir.x:i==1?stir.y:i==2?stir.z:stir.w;extra+=exp(-dot(q,q)*1.3)*(.05+.05*sin(t*.31+float(i)*2.)+.42*s);float ny=U[i].y-w.y;extra+=step(.015,U[i].w)*.24*smoothstep(1.2,.7,abs(q.x)*2.)*exp(-max(ny,0.)*1.1)*smoothstep(-1.2,-.2,ny);} // its skin breaks against whatever stands in it
    for(int i=0;i<3;i++){vec4 z=touch[i];if(z.w>0.){float l=length((w-z.xy)*vec2(1.,.55)),rr=z.z*1.9;extra+=z.w*.42*exp(-l*l*1.1);wake+=z.w*exp(-pow((l-rr)*2.2,2.));}}
    if(fb.w>.004){float fx=max(abs(w.x-fb.x)-fb.z*.34,0.),fy=fb.y-w.y;extra+=(.05+.36*(1.-fc.x)*smoothstep(.02,.3,fb.w)+.35*fc.y)*exp(-length(vec2(fx,fy*.8))*.62);}
    float foot=length(vec2(max(abs(w.x)-8.6,0.),(w.y-SD)*.8));extra+=(.03+.40*moving)*step(.004,rise)*exp(-foot*.55)+.10*wake;extra+=.20*step(.004,rise)*smoothstep(9.8,9.,abs(w.x))*exp(-max(SD-w.y,0.)*.62)*smoothstep(SD+1.6,SD+.4,w.y);
    vec3 lv=crust(rv,ru,w.y,extra,h);
    float haze=1.-exp(-max(d-26.,0.)/210.);
    lv=lv*(.86+.20*bh)*(1.-.55*haze);
    // the only cold light here lies on the skin of the river
    if(d<SD&&cool>0.){vec2 R=vec2(P.x*SD/D0,CZ*(SD-d)/d+sink);vec2 f=pic(vec2(R.x/SW+.5,1.-(R.y-SB)/SH));float in1=smoothstep(-.05,.06,f.x)*smoothstep(1.05,.94,f.x)*smoothstep(-.05,.06,f.y)*smoothstep(1.05,.94,f.y);
      float wob=textureLod(L,w*vec2(.21,.07),2.5).g,dull=smoothstep(.50,.22,h);if(in1>0.)lv+=blur(clamp(f+vec2((wob-.5)*.05,0.),0.,1.),5.5)*in1*cool*film*dull*(.03+.34*wob*wob)*exp(-(SD-d)*.17);lv+=ICE*.006*cool*film*dull*exp(-foot*.16)*wob;}
    c=lv;hot=lv*(1.-rock);}

  // the ground
  float dep=exp2(2.3+6.*clamp(m3.g/max(m3.r,.2),0.,1.));
  if(rock>.002){
    vec3 r1=textureLod(R1,cc,pl).rgb,r2=textureLod(R2,cc,pl).rgb;float fog=1.-exp(-max(dep-22.,0.)/150.);
    vec3 near3=vec3(dec(r1.r)*.12*(.90+.20*textureLod(L,vec2(t*.013,.2),3.).b),dec(r1.g)*.06,dec(r1.b)*.03);
    vec3 rk=lit(dot(near3,vec3(.80,.85+.55*moving,1.))*beat*.92)+NIGHT*(dec(r2.r)*.008*.70+dec(r2.g)*.5*.165)+ICE*dec(r2.b)*.6*.17*cool*film;
    rk=mix(rk,vec3(.0006,.0076,.0190)*.85,fog);c=mix(c,rk,rock);}

  // titles that are still coming up: the broken top of a slab, no more than that yet
  float front=0.,px=log2(pu*81.6/D0);                 // front: the ones that stand nearer than the film does
  if(P.y>-1.&&P.y<9.5)for(int i=0;i<4;i++){vec4 q=U[i];if(q.w<.015)continue;float fi=float(i),s=i==0?stir.x:i==1?stir.y:i==2?stir.z:stir.w,W0=i==0?3.6:i==1?4.3:i==2?3.0:4.4,kk=i==0?.09:i==1?-.07:i==2?.18:-.03,sc=q.z/W0;
    vec2 o=vec2(P.x*q.y/D0-q.x,CZ+(P.y-CZ)*q.y/D0)/sc;if(abs(o.x)>2.9||o.y<-1.1||o.y>4.4)continue;float lod=max(0.,px+log2(q.y/sc)),down=(1.-q.w)*2.7-.16*s-.05*sin(t*.19+fi*1.7);
    float lap=.42*(textureLod(L,vec2(o.x*.21+fi*.37,.21+t*.0012),2.).b-.5)+.10*(textureLod(L,vec2(o.x*.55+fi*.13,.57-t*.0021),2.).b-.5),wl=o.y-kk*o.x-lap; // where the lava laps against it
    vec2 uv=vec2((fi+.5+o.x/6.)/4.,(318.5-(o.y+down)*81.6)/384.);float cell=step(.01,uv.y)*step(uv.y,.99);vec3 g=textureLod(X4,clamp(uv,.002,.998),lod).rgb;
    float m=smoothstep(.3,.7,g.b)*cell*smoothstep(-.02,.03,wl)*(1.-rock*smoothstep(q.y+1.,q.y-1.,dep));vec3 n=textureLod(L,o*.12+fi*.31,lod+.6).rgb;
    float base0=textureLod(X4,vec2(clamp(uv.x,.002,.998),clamp((318.5-(kk*o.x+lap+.05+down)*81.6)/384.,.002,.998)),4.2).b*cell;
    vec3 b=vec3(.0010,.0012,.0018)+lit(dec(g.r)*.2*beat*(.20+.8*s)*(.22+1.25*exp(-max(wl,0.)*2.6)))+NIGHT*dec(g.g)*.3*.30+ICE*dec(g.g)*.3*.05*cool*film;b+=fire(pow(1.-n.r,7.)*(1.0*s+.10*exp(-max(wl,0.)*2.)));
    c=mix(c,b,m);hot*=1.-m;if(q.y<SD)front=max(front,m);
    float n5=textureLod(L,vec2(o.x*.33+fi*.31,wl*1.3+t*.0015),1.).g,ft=exp(-abs(wl)*(wl>0.?24.:15.))*smoothstep(.18,.95,base0)*(1.-rock);vec3 fg=textureLod(Q,vec2(.36+.26*smoothstep(.30,.62,n5)+.20*s,.5),0.).rgb*ft*(.12+.75*smoothstep(.28,.60,n5));c+=fg;hot+=fg*(1.-m);}

  // the film
  vec2 X=vec2(P.x*SD/D0,CZ+(P.y-CZ)*SD/D0),u=vec2(X.x/SW+.5,1.-(X.y+sink-SB)/SH),f=pic(u);gu1=vec2(pu*SD/D0/SW,0.);gv1=vec2(0.,pu*SD/D0/SH);
  if(rise>.004){
    float hid=(1.-rock*smoothstep(37.,35.4,dep))*(1.-front);                      // what stands in front of it
    // where the comet's tail can be: in the picture, and out of the top of it
    vec2 ct=vec2(f.x*1.3269-.4530,.1963-f.y);float ca=dot(ct,vec2(.9270,.3751)),cb=abs(dot(ct,vec2(-.3751,.9270)));vec3 cm=vec3(0.);
    float in3=smoothstep(-.002,.003,f.x)*smoothstep(1.002,.997,f.x)*smoothstep(-.002,.003,f.y)*smoothstep(1.002,.997,f.y);
    if(cool>.2&&(in3>0.||(f.y<.02&&(dot(ct,ct)<3.6||(ca>0.&&ca<7.&&cb<.95+.20*ca)))))cm=comet(vec2(f.x*1.3269,1.-f.y),vec2(.4530,.8037),vec2(.9270,.3751));
    float m=0.;
    if(abs(X.x)<9.95&&X.y>-3.4&&u.y>-.02){
      float dy=X.y-.70*(textureLod(L,vec2(X.x*.063+.3,.17+t*.0010),2.).b-.5)-.26*(textureLod(L,vec2(X.x*.19+.1,.63-t*.0022),2.).b-.5);   // the lava heaps against it unevenly
      vec3 n1=onslab(L,u*vec2(1.4,1.2),vec2(1.4,1.2));
      if(u.x>=0.&&u.x<=1.&&u.y>=0.&&u.y<=1.&&dy>-.03){vec3 q=onslab(S,u,vec2(1.));vec2 s=vec2(dec(q.r)*.5,dec(q.g));m=smoothstep(.3,.7,q.b)*smoothstep(-.03,.05,dy);
        if(m*hid>.002){
          float above=X.y,shed=1.-cool;vec3 b=vec3(0.);float n2=onslab(L,u*vec2(4.3,1.1)+vec2(0.,-t*.030),vec2(4.3,1.1)).g;
          if(in3<1.){b=lit(s.x*mix(1.7,.62,cool)*beat*exp(-above*mix(.10,.16,cool)))+ICE*s.y*.085*(.3+cool)+vec3(.0026,.0016,.0014);b+=fire(pow(1.-n1.r,5.)*(1.35*shed+.45*exp(-above*.8))*(.10+1.7*n2*n2));}
          if(in3>0.){
            // the picture comes up burning, goes dark, then turns cold
            float th=clamp(cool*1.55-n1.g*.35-(1.-f.y)*.20,0.,1.);vec2 fc=clamp(f,0.,1.);vec3 stl=grade(textureGrad(E,vec2(fc.x,STY+(1.-STY)*fc.y),gu1/(PIC.zw-PIC.xy),gv1/(PIC.zw-PIC.xy)*(1.-STY)).rgb);float lum=dot(stl,vec3(.3,.5,.2));
            stl+=vec3(.86,.95,1.)*(cm.x*.45+cm.y*.50+cm.z*.42)*film;
            if(th>.5)for(int i=0;i<2;i++){float k=float(i);vec2 g=vec2(f.x*1.3269,f.y)*(15.-k*5.)+vec2(sin(f.y*7.+t*.5+k)*.35+t*.5,-t*(1.1+k*.4));vec2 id=floor(g);float e2=h1(id+k*11.);vec2 o=fract(g)-.5+.33*vec2(sin(e2*60.),cos(e2*91.));stl+=vec3(.7,.8,.9)*step(.55,e2)*smoothstep(.055,.0,length(o))*.16;}
            float well=smoothstep(0.,.045,min(min(f.x,1.-f.x)*1.3,min(f.y,1.-f.y)));stl*=.45+.55*well;
            vec3 face=stl*(1.02+.10*br)*smoothstep(.50,.98,th);
            // while it is hot the skin of the river is still sliding down its face, and the picture is only a difference in heat
            if(th<.57){float fk=t*.55,f0=mod(floor(fk),15.),ff=fract(fk);vec2 qa=vec2(u.y*.95-t*.030,u.x*.70+.31),qb=vec2(u.y*2.3-t*.055,u.x*2.1+.77);float sf=mix(soft(qa,f0,.7),soft(qa,mod(f0+1.,15.),.7),ff)*.62+soft(qb,mod(f0+4.,15.),.6)*.42;
              face+=textureLod(Q,vec2(clamp(.13+.40*sf+1.05*lum*(.62+.8*sf),0.,.83),.5),0.).rgb*1.05*smoothstep(.52,.12,th)+fire(.70*smoothstep(.10,.34,th)*smoothstep(.56,.36,th)*(.25+1.1*n1.g));}
            b=mix(b,face*film+b*(1.-film),in3);}
          if(in3*cool<1.){float st0=onslab(L,vec2(u.x*6.3,u.y*.55-t*.022),vec2(6.3,.55)).g*.62+onslab(L,vec2(u.x*2.1+.3,u.y*.25-t*.012),vec2(2.1,.25)).b*.50,drip=smoothstep(.62,.80,st0+shed*.085-.22*cool-.016*above*(1.-shed*.6));
            b=mix(b,fire(.10+2.5*pow(st0,4.)+.6*n2*n2*n2),drip*(1.-in3*cool)*mix(1.,smoothstep(.496,.506,abs(f.x-.5)),cool)*smoothstep(0.,.05,shed+exp(-above*.9)));}
          float vis=m*hid;c=mix(c,b,vis);hot=mix(hot,b*.8,vis);}}
      // the bright seam where it stands in the river
      if(X.y<4.&&hid>0.){float n3=textureLod(L,vec2(X.x*.17+.7,dy*.55+t*.0016),1.).g,seam=exp(-abs(dy)*(dy>0.?13.:8.))*(.08+.80*smoothstep(.28,.60,n3)),bloom=exp(-abs(dy)*1.5)*(.05+.60*moving);
        vec3 sk=(textureLod(Q,vec2(.36+.28*smoothstep(.30,.62,n3)+.12*moving,.5),0.).rgb*seam+textureLod(Q,vec2(.62,.5),0.).rgb*bloom*(.3+.8*n1.g))*smoothstep(9.9,8.9,abs(X.x))*hid;c+=sk;hot+=sk;}}
    // the tail will not stay inside the frame
    if(cm.y+cm.z>0.){vec3 tl=vec3(.80,.91,1.)*(cm.y*.42+cm.z*.26)*(1.-in3*m)*film*smoothstep(.45,1.,cool)*smoothstep(.02,.0,f.y);c+=tl;hot+=tl;}
  }

  // The Footballer. Two black guards standing in the flow, and everything cut into them still hot
  if(fb.w>.004){float fk=fb.y/D0;const float FA=1260./1110.;float FH=fb.z*FA;vec2 fx=vec2(P.x*fk-fb.x,CZ+(P.y-CZ)*fk);vec2 fu=vec2(fx.x/fb.z+.5,1.-(fx.y+(1.-fb.w)*FH)/FH);
    float shed=1.-fc.x;if(abs(fx.x)<fb.z*.75&&fx.y>-2.&&fu.y>-.06){
      float dy=fx.y-.46*(textureLod(L,vec2(fx.x*.10+.6,.37+t*.0011),2.).b-.5)-.20*(textureLod(L,vec2(fx.x*.31+.2,.83-t*.0023),2.).b-.5),fhid=1.-rock*smoothstep(fb.y+1.5,fb.y,dep);
      vec2 fg1=vec2(pu*fk/fb.z,0.),fg2=vec2(0.,pu*fk/FH);vec3 q=textureGrad(F,clamp(fu,.002,.998),fg1,fg2).rgb;float inn=step(abs(fu.x-.5),.5)*step(0.,fu.y)*step(fu.y,1.);
      float fm=smoothstep(.25,.75,q.b)*inn*smoothstep(-.03,.05,dy)*fhid;
      if(fm>.002){float lum=pow(q.r,2.7),up=max(dy,0.);float n2=textureLod(L,vec2(fu.x*1.9,fu.y*.9-t*.012),1.5).g;
        vec3 b=vec3(.0007,.0009,.0013)+vec3(.90,.95,1.)*lum*(.09+.15*fc.x);                      // its own light, the colour of ash
        b+=lit((.022+lum*1.8)*smoothstep(.0,.22,fb.w)*beat*(.08*exp(-up*.42)+.32*exp(-up*1.5))*(1.+.35*shed));                // the river, from underneath
        float ht=clamp(shed*1.25+.95*fc.y,0.,1.4),low=exp(-up*.95)*smoothstep(.0,.22,fb.w);
        b+=fire(q.g*q.g*(3.1*ht*(.45+.9*n2)+(.10+.55*low)*(.55+.75*n2)*(.8+.2*br)));                // what is cut into it
        vec2 r1=vec2(6.1,.55),r2=vec2(2.3,.30);float run=textureGrad(L,vec2(fu.x*r1.x+.13,fu.y*r1.y-t*.020),fg1*r1*1.6,fg2*r1*1.6).g*.62+textureGrad(L,vec2(fu.x*r2.x+.41,fu.y*r2.y-t*.011),fg1*r2,fg2*r2).b*.5;b+=fire(1.5*smoothstep(.67,.86,run+.06*shed-.05*(1.-exp(-up*.6)))*smoothstep(0.,.25,shed));      // and the river still running off it
        c=mix(c,b,fm);hot=mix(hot,b*.8,fm);}
      float edge0=smoothstep(.15,.8,textureLod(F,vec2(clamp(fu.x,.002,.998),clamp(1.-(1.-fb.w)-.012,.002,.998)),4.).b)*step(abs(fu.x-.5),.5);
      float n3=textureLod(L,vec2(fx.x*.24+.4,dy*.6+t*.0016),1.).g,fs=exp(-abs(dy)*(dy>0.?17.:10.))*(.10+.85*smoothstep(.28,.60,n3));
      vec3 sk=(textureLod(Q,vec2(.36+.28*smoothstep(.30,.62,n3)+.12*shed,.5),0.).rgb*fs+textureLod(Q,vec2(.6,.5),0.).rgb*exp(-abs(dy)*(dy>0.?5.5:1.9))*(.04+.26*shed+.4*fc.y)*(.3+.8*n3))*edge0*fhid;c+=sk;hot+=sk;}}

  // him
  vec2 mu=vec2((P0.x-mp.x)/(mp.z-mp.x),(mp.w-P0.y)/(mp.w-mp.y));float ma=0.;
  if(mu.x>0.&&mu.x<1.&&mu.y>0.&&mu.y<1.){vec4 m=textureGrad(M,mu,vec2(pu/(mp.z-mp.x),0.),vec2(0.,pu/(mp.w-mp.y)));ma=m.a;vec3 b=unshow(m.rgb);float rim=smoothstep(.06,.30,m.r-m.b);b=mix(b*vec3(.55,.62,.78),b*(1.1+.5*(bh-.5)),rim);b=mix(b,b*.35,smoothstep(.80,1.,mu.y)*(1.-rim));c=mix(c,b,ma);hot*=1.-ma;}

#ifdef GLOW
  O=vec4(sqrt(clamp(hot*ex/6.,0.,1.)),1.);
#else
  // glow, and the thin smoke that hangs over the river and only shows where the river lights it
  vec2 gu=vec2(v.x,1.-v.y);vec3 g1=texture(G1,gu).rgb,g2=texture(G2,gu).rgb;g1*=g1*6.;g2*=g2*6.;
  c*=ex;
  float bank=smoothstep(9.6,6.,P.y)*smoothstep(-6.,1.5,P.y);
  c+=g1*vec3(.055,.044,.040)+g2*vec3(.060,.038,.030)*(1.+1.5*bank*smoothstep(.30,.80,sm)*(1.-ma*.7));
  // a few embers, in no hurry
  for(int i=0;i<3;i++){float k=float(i),sc=.95+k*.5;vec2 g=P0*sc+vec2(sin(P.y*.5+t*.22+k)*.5+k*3.1,-t*(.17+k*.08));vec2 id=floor(g);float e2=h1(id+k*17.);vec2 o=fract(g)-.5+.33*vec2(sin(t*.5+e2*30.),cos(t*.4+e2*50.));
    c+=vec3(1.,.30,.06)*step(.90,e2)*smoothstep(-4.,0.,P.y)*exp(-max(P.y-4.,0.)*.22)*smoothstep(.040,.0,length(o))*1.5*max(0.,.35+.65*sin(t*(1.6+e2*3.)+e2*70.))*ex;}
  float vg=1.-.40*pow(length((v-vec2(.5,.48))*vec2(min(asp,1.)*1.1,1.)),2.2)*1.5;c*=vg*(1.-hush);
  O=vec4(clamp(show(c)+grain(),0.,1.),1.);
#endif
}`,

  /* 3. Inside Elouise. The still, with the weather let back in. */
  elouise: `
uniform sampler2D E;uniform vec4 rc;uniform float open,edge,rage;uniform vec4 view; // rc: where the still sits on screen. view: x, y, width of the window on the still, depth
const float STY=.45050;
void main(){
  vec2 f=(v-rc.xy)/(rc.zw-rc.xy);                  // 0..1 across the still itself; above 0 is the sky it grew
  float n=texture(L,vec2(v.x*asp,v.y)*.8+t*.01).g;
  vec2 o=max(vec2(0.),max(-v+vec2(rc.x,mix(rc.y,-1.,open)),v-rc.zw));float cov=mix(1.-step(.0001,o.x+o.y),1.,step(.999,open));
  vec2 e=vec2(clamp(f.x,.0015,.9985),STY+(1.-STY)*f.y);float top=smoothstep(0.,-.02,e.y);e.y=clamp(e.y,.001,.999);
  vec3 c=dec3(texture(E,e).rgb);c*=.40+.52*c/(c+.12);c*=mix(1.,.6,top);
  vec2 p=vec2(f.x*1.3269,1.-f.y);
  float fogn=texture(L,vec2(p.x*.16+t*.007,p.y*.30+t*.0016)).b*.6+texture(L,vec2(p.x*.42+t*.017,p.y*.7)).g*.4;
  float air=smoothstep(.40,.62,p.y)*(1.-smoothstep(2.2,3.6,p.y));
  c*=1.+.42*(fogn-.5)*air;
  vec3 cm=comet(p,vec2(.4530,.8037),vec2(.9270,.3751));float flick=.88+.12*sin(t*6.1)*sin(t*2.3);
  // keep it behind the bone and the trees: only the open sky takes it
  float sky=smoothstep(.70,.80,p.y+.10*step(1.,p.x));c*=mix(1.,.52,smoothstep(.48,1.05,p.y));
  c+=vec3(.84,.94,1.)*(cm.x*.80+cm.y*1.75)*sky*flick*rage+vec3(.52,.74,.95)*cm.z*.95*smoothstep(.25,.75,p.y)*flick*rage;
  // snow drifting along the ground
  float gd=smoothstep(.40,.05,p.y)*smoothstep(.035,.16,c.b);float dr=texture(L,vec2(p.x*.55-t*.11,p.y*2.4+.05*sin(p.x*7.+t))).g;c+=vec3(.60,.72,.82)*smoothstep(.55,.95,dr)*gd*.050;
  // and falling, near and far
  vec2 s=vec2(v.x*asp,v.y);
  for(int i=0;i<5;i++){float k=float(i);float sc=26./(1.+k*.85);vec2 g=s*sc+vec2(t*(1.1+k*.42)+sin(v.y*5.+t*.5+k)*.35+k*5.3-view.x*sc*(.10+k*.06),-t*(1.3+k*.55));vec2 id=floor(g);float h=h1(id+k*11.);float sz=.045+.035*k*h;vec2 w=fract(g)-.5+(.48-sz*1.9)*vec2(sin(h*60.),cos(h*91.));
    c+=vec3(.78,.88,.96)*step(.62,h1(id+k*5.+2.))*smoothstep(sz*1.9,sz*.2,length(w*vec2(1.,.82)))*(.27-.040*k)*(.6+.4*h);}
  float vg=1.-.46*pow(length((v-vec2(.5,.46))*vec2(min(asp,1.)*1.1,1.)),2.);c*=mix(1.,vg,open);
  c+=vec3(.75,.88,1.)*edge*(.25+.6*n);
  O=vec4(clamp(show(c)+grain(),0.,1.),1.)*cov;
}`
};
