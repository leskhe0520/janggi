// 장기판 장면을 빛 추적으로 그린다. gcc -O3 -march=native -ffast-math -fopenmp scene.c -lm
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
typedef struct{float x,y,z;}V;
static inline V v(float x,float y,float z){return(V){x,y,z};}
static inline V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} static inline V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V mul(V a,float s){return v(a.x*s,a.y*s,a.z*s);} static inline V had(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline V cross(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline V norm(V a){return mul(a,1/sqrtf(dot(a,a)));}
static inline uint32_t rn(uint32_t*s){*s^=*s<<13;*s^=*s>>17;*s^=*s<<5;return*s;} static inline float rf(uint32_t*s){return(rn(s)>>8)*(1.f/16777216);}
static float*bt,*pt[14];static int bw=1440,bh=1650,pn=208;
typedef struct{float x,y,z,R,h,a;int t;}P;static P ps[64];static int np;
static V tex(float*t,int w,int h,float u,float q,int ch,float*al){u=fminf(fmaxf(u,0),w-1.01f);q=fminf(fmaxf(q,0),h-1.01f);int i=u,j=q;float a=u-i,b=q-j;float o[4]={0};for(int k=0;k<ch;k++){float*p=t+(j*w+i)*ch+k;o[k]=(p[0]*(1-a)+p[ch]*a)*(1-b)+(p[w*ch]*(1-a)+p[w*ch+ch]*a)*b;}if(al)*al=o[3];return v(o[0],o[1],o[2]);}
static float hs(int a,int b,int c){uint32_t h=a*374761393u+b*668265263u+c*2147483647u;h=(h^(h>>13))*1274126177u;return((h^(h>>16))&0xffff)/65535.f;}
static float ns(float x,float y,int s){int i=floorf(x),j=floorf(y);float a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return(hs(i,j,s)*(1-a)+hs(i+1,j,s)*a)*(1-b)+(hs(i,j+1,s)*(1-a)+hs(i+1,j+1,s)*a)*b;}
typedef struct{float t;V n,al;float sp,ro;}H;
static int hitP(const P*p,V o,V d,H*h,int any){ // 볼록 팔각기둥 + 빗면
  float c=cosf(p->a),s=sinf(p->a);V q=v(o.x-p->x,o.y-p->y,o.z-p->z),l=v(q.x*c+q.y*s,-q.x*s+q.y*c,q.z),e=v(d.x*c+d.y*s,-d.x*s+d.y*c,d.z);
  float b=dot(v(l.x,l.y,l.z-p->h*.5f),e),cc=l.x*l.x+l.y*l.y+(l.z-p->h*.5f)*(l.z-p->h*.5f)-(p->R*p->R*1.2f+p->h*p->h*.25f);if(b*b-cc<0)return 0;
  float t0=1e-3f,t1=h->t;V n0=v(0,0,0);int k0=-1;const float bv=p->R*.13f,k7=.70710678f;static const float cx[8]={1,.70710678f,0,-.70710678f,-1,-.70710678f,0,.70710678f},cy[8]={0,.70710678f,1,.70710678f,0,-.70710678f,-1,-.70710678f};
  for(int i=0;i<18;i++){V n;float w;if(i==0){n=v(0,0,1);w=p->h;}else if(i==1){n=v(0,0,-1);w=0;}else if(i<10){n=v(cx[i-2],cy[i-2],0);w=p->R;}else{n=v(cx[i-10]*k7,cy[i-10]*k7,k7);w=(p->R+p->h-bv)*k7;}
    float nd=dot(n,e),x=w-dot(n,l);if(fabsf(nd)<1e-7f){if(x<0)return 0;continue;}float t=x/nd;if(nd<0){if(t>t0){t0=t;n0=n;k0=i;}}else if(t<t1)t1=t;if(t0>t1)return 0;}
  if(k0<0)return 0;if(any)return 1;V m=add(l,mul(e,t0));h->t=t0;
  V al;float sp=.35f,ro=.35f;if(k0==0||k0>=10){float sc=82/p->R,a;al=tex(pt[p->t],pn,pn,100+m.x*sc*(k0?0.985f:1),100+m.y*sc*(k0?.985f:1),4,&a);if(k0>=10)al=had(al,v(1.02f,1,.96f));}
  else{float u=(k0-2)*7+(-m.x*cy[k0-2]+m.y*cx[k0-2])*.02f,g=ns(m.z*.22f+ns(u*1.5f,m.z*.04f,p->t)*3,u*.6f,7+p->t),f=ns(m.z*.35f,u*2.5f,3);al=mul(v(.72f,.44f,.19f),.62f+.34f*g+.12f*f);ro=.5f;sp=.2f;}
  h->n=v(n0.x*c-n0.y*s,n0.x*s+n0.y*c,n0.z);h->al=al;h->sp=sp;h->ro=ro;return 1;}
static int hit(V o,V d,H*h,int any){int r=0;
  // 판 윗면과 옆면
  const float TH=95;if(d.z<0){float t=-o.z/d.z;if(t>1e-3f&&t<h->t){float x=o.x+d.x*t,y=o.y+d.y*t;if(x>0&&x<960&&y>0&&y<1060){if(any)return 1;h->t=t;h->n=v(0,0,1);h->al=tex(bt,bw,bh,x*1.5f,y*1.5f,3,0);h->sp=.3f;h->ro=.3f;r=1;}}
    t=(-TH-o.z)/d.z;if(t>1e-3f&&t<h->t){float x=o.x+d.x*t,y=o.y+d.y*t;if(any)return 1;h->t=t;h->n=v(0,0,1);float g=ns(x*.004f,y*.03f,5)*.6f+ns(x*.02f,y*.2f,6)*.4f;h->al=mul(v(.036f,.0085f,.008f),.7f+.6f*g);h->sp=.30f;h->ro=.24f;r=1;}}
  for(int k=0;k<4;k++){float dd=k<2?d.x:d.y,oo=k<2?o.x:o.y,w=k==0?0:k==1?960:k==2?0:1060;if(fabsf(dd)<1e-6f)continue;float t=(w-oo)/dd;if(t>1e-3f&&t<h->t){V m=add(o,mul(d,t));if(m.z<0&&m.z>-TH&&(k<2?m.y>0&&m.y<1060:m.x>0&&m.x<960)){if(any)return 1;float u=k<2?m.y:m.x;float g=ns(u*.012f+ns(u*.004f,m.z*.05f,9)*2,m.z*.09f,4)*.6f+ns(u*.02f,m.z*.7f,8)*.4f;h->t=t;h->n=k==0?v(-1,0,0):k==1?v(1,0,0):k==2?v(0,-1,0):v(0,1,0);h->al=mul(v(.30f,.115f,.040f),.45f+.8f*g);if(m.z>-3)h->al=mul(h->al,1.7f);h->sp=.25f;h->ro=.4f;r=1;}}}
  for(int i=0;i<np;i++)if(hitP(ps+i,o,d,h,any)){if(any)return 1;r=1;}
  return r;}
// 네모난 큰 조명
static V Lc={-520,-260,1150},Lu={420,-260,0},Lv={90,150,330};static V Le={15.5f,12.2f,8.6f};
static V sky(V d){float t=.5f+.5f*d.z;V c=add(mul(v(.020f,.005f,.006f),1-t),mul(v(.15f,.085f,.085f),t*t));float r=fmaxf(0,dot(d,norm(v(.9f,.5f,.35f))));return add(c,mul(v(.35f,.42f,.5f),powf(r,14)*.9f));}
static V trace(V o,V d,uint32_t*s,int dep){V c=v(0,0,0),w=v(1,1,1);V Ln=norm(cross(Lu,Lv));float LA=4*sqrtf(dot(cross(Lu,Lv),cross(Lu,Lv)));
  for(int b=0;b<dep;b++){H h={1e9f};if(!hit(o,d,&h,0)){ V l=sky(d);if(b>0){ // 조명이 비친 모습
        float nd=dot(d,Ln);if(fabsf(nd)>1e-5f){float t=dot(sub(Lc,o),Ln)/nd;if(t>0){V m=sub(add(o,mul(d,t)),Lc);float a=dot(m,Lu)/dot(Lu,Lu),q=dot(m,Lv)/dot(Lv,Lv);if(fabsf(a)<1&&fabsf(q)<1)l=add(l,mul(Le,b==1?.035f:.16f));}}}
      return add(c,had(w,l));}
    V p=add(o,mul(d,h.t));V n=h.n;if(dot(n,d)>0)n=mul(n,-1);p=add(p,mul(n,.05f));
    V q=add(Lc,add(mul(Lu,2*rf(s)-1),mul(Lv,2*rf(s)-1))),l=sub(q,p);float r2=dot(l,l);l=mul(l,1/sqrtf(r2));float nl=dot(n,l),ll=fabsf(dot(l,Ln));
    if(nl>0){H k={sqrtf(r2)-1};if(!hit(p,l,&k,1)){float g=nl*ll*LA/r2;V hv=norm(sub(l,d));float sp=h.sp*powf(fmaxf(0,dot(n,hv)),2/(h.ro*h.ro))*.25f/(h.ro*h.ro);c=add(c,had(w,had(Le,add(mul(h.al,g/3.14159f),mul(v(1,1,1),sp*g*.12f)))));}}
    float fr=.04f+.96f*powf(1-fmaxf(0,-dot(n,d)),5);float ps_=fminf(.9f,fr*h.sp*2);
    if(rf(s)<ps_){V r=sub(d,mul(n,2*dot(n,d)));float ro=h.ro*h.ro*.55f;r=norm(add(r,mul(v(2*rf(s)-1,2*rf(s)-1,2*rf(s)-1),ro)));if(dot(r,n)<=0)return c;d=r;}
    else{float a=6.2831853f*rf(s),z=sqrtf(rf(s)),y=sqrtf(1-z*z);V t=norm(fabsf(n.z)>.9f?cross(n,v(1,0,0)):cross(n,v(0,0,1))),bt_=cross(n,t);d=add(add(mul(t,cosf(a)*z),mul(bt_,sinf(a)*z)),mul(n,y));w=mul(had(w,h.al),1/(1-ps_)*(1-ps_));}
    o=p;}
  return c;}
int main(int c,char**a){int W=atoi(a[1]),HH=atoi(a[2]),spp=atoi(a[3]);float cam[8];for(int i=0;i<8;i++)cam[i]=atof(a[4+i]);float shx=atof(a[12]),shy=atof(a[13]);
  FILE*f=fopen("/tmp/sc_board.raw","rb");bt=malloc(bw*bh*12);fread(bt,12,bw*bh,f);fclose(f);f=fopen("/tmp/sc_pieces.raw","rb");for(int i=0;i<14;i++){pt[i]=malloc(pn*pn*16);fread(pt[i],16,pn*pn,f);}fclose(f);
  f=fopen("/tmp/sc_list.txt","r");while(fscanf(f,"%f %f %f %f %f %f %d",&ps[np].x,&ps[np].y,&ps[np].z,&ps[np].R,&ps[np].h,&ps[np].a,&ps[np].t)==7)np++;fclose(f);
  V eye=v(cam[0],cam[1],cam[2]),at=v(cam[3],cam[4],cam[5]),fw=norm(sub(at,eye)),rt=norm(cross(fw,v(0,0,1))),up=cross(rt,fw);rt=mul(rt,-1);/*y가 아래로 가는 왼손 좌표*/ float fl=cam[6],ap=cam[7],fd=sqrtf(dot(sub(at,eye),sub(at,eye)));
  float*o=malloc(W*HH*12);
  #pragma omp parallel for schedule(dynamic,4)
  for(int y=0;y<HH;y++)for(int x=0;x<W;x++){uint32_t s=(y*W+x)*2654435761u+12345;for(int i=0;i<4;i++)rn(&s);V t=v(0,0,0);for(int k=0;k<spp;k++){float u=((x+rf(&s))/W-.5f+shx)*W/HH,q=.5f-(y+rf(&s))/HH+shy;V d=norm(add(add(mul(fw,fl),mul(rt,u)),mul(up,q)));V fp=add(eye,mul(d,fd/dot(d,fw)));float r=ap*sqrtf(rf(&s)),g=6.2831853f*rf(&s);V e=add(eye,add(mul(rt,r*cosf(g)),mul(up,r*sinf(g))));V l=trace(e,norm(sub(fp,e)),&s,4);float m=fmaxf(l.x,fmaxf(l.y,l.z));if(m>6)l=mul(l,6/m);t=add(t,l);}o[(y*W+x)*3]=t.x/spp;o[(y*W+x)*3+1]=t.y/spp;o[(y*W+x)*3+2]=t.z/spp;}
  f=fopen(a[14],"wb");fwrite(o,12,W*HH,f);return 0;}
