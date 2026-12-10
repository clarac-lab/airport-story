// Half-edge-collapse QEM decimation that keeps UV seams and open borders intact.
// in.bin: int nv, int nt, double pos[nv*3], int tri[nt*3], float tuv[nt*6]
// out.bin: int nt2, int tri[nt2*3], float tuv[nt2*6]   (vertex positions unchanged, indices into original welded verts)
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
typedef struct { int *t; int n, cap; } List;
static int nv, nt, live;
static double *P, *Q; static int *T; static float *UV; static char *dead, *vdead;
static List *VT; static unsigned *stamp;
typedef struct { double c; int v; unsigned s; int b; } H;
static H *heap; static int hn, hcap;
static void hpush(H e){ if(hn==hcap){hcap=hcap?hcap*2:1024;heap=realloc(heap,hcap*sizeof(H));} int i=hn++; while(i){int p=(i-1)/2; if(heap[p].c<=e.c)break; heap[i]=heap[p]; i=p;} heap[i]=e; }
static H hpop(void){ H r=heap[0], e=heap[--hn]; int i=0; for(;;){int l=2*i+1; if(l>=hn)break; int m=(l+1<hn&&heap[l+1].c<heap[l].c)?l+1:l; if(heap[m].c>=e.c)break; heap[i]=heap[m]; i=m;} heap[i]=e; return r; }
static void ladd(List *l,int t){ if(l->n==l->cap){l->cap=l->cap?l->cap*2:8;l->t=realloc(l->t,l->cap*sizeof(int));} l->t[l->n++]=t; }
static void lclean(List *l){ int k=0; for(int i=0;i<l->n;i++) if(!dead[l->t[i]]) l->t[k++]=l->t[i]; l->n=k; }
static void qadd_plane(double *q,double a,double b,double c,double d,double w){ q[0]+=w*a*a;q[1]+=w*a*b;q[2]+=w*a*c;q[3]+=w*a*d;q[4]+=w*b*b;q[5]+=w*b*c;q[6]+=w*b*d;q[7]+=w*c*c;q[8]+=w*c*d;q[9]+=w*d*d; }
static double qeval(const double *q,const double *v){ double x=v[0],y=v[1],z=v[2]; return q[0]*x*x+2*q[1]*x*y+2*q[2]*x*z+2*q[3]*x+q[4]*y*y+2*q[5]*y*z+2*q[6]*y+q[7]*z*z+2*q[8]*z+q[9]; }
static void tnorm(const double *a,const double *b,const double *c,double *n){ double u[3]={b[0]-a[0],b[1]-a[1],b[2]-a[2]},w[3]={c[0]-a[0],c[1]-a[1],c[2]-a[2]}; n[0]=u[1]*w[2]-u[2]*w[1];n[1]=u[2]*w[0]-u[0]*w[2];n[2]=u[0]*w[1]-u[1]*w[0]; }
static int corner(int t,int v){ for(int k=0;k<3;k++) if(T[3*t+k]==v) return k; return -1; }
#define MAXN 96
typedef struct { int v, cnt; float ua[2][2], ub[2][2]; int seam; } Nb;
static int gather(int a, Nb *nb){ // neighbours of a with edge counts
  int nn=0; List *l=&VT[a]; lclean(l);
  for(int i=0;i<l->n;i++){ int t=l->t[i]; int ka=corner(t,a); float *ua=&UV[6*t+2*ka];
    for(int k=0;k<3;k++){ if(k==ka) continue; int v=T[3*t+k]; float *ub=&UV[6*t+2*k]; int j; for(j=0;j<nn;j++) if(nb[j].v==v) break;
      if(j==nn){ if(nn==MAXN) return -1; nb[nn].v=v; nb[nn].cnt=0; nb[nn].seam=0; nn++; }
      if(nb[j].cnt<2){ nb[j].ua[nb[j].cnt][0]=ua[0];nb[j].ua[nb[j].cnt][1]=ua[1];nb[j].ub[nb[j].cnt][0]=ub[0];nb[j].ub[nb[j].cnt][1]=ub[1]; }
      nb[j].cnt++; } }
  for(int j=0;j<nn;j++){ if(nb[j].cnt!=2) nb[j].seam=1; else if(nb[j].ua[0][0]!=nb[j].ua[1][0]||nb[j].ua[0][1]!=nb[j].ua[1][1]||nb[j].ub[0][0]!=nb[j].ub[1][0]||nb[j].ub[0][1]!=nb[j].ub[1][1]) nb[j].seam=1; }
  return nn;
}
static int isnb(int a,int v){ List *l=&VT[a]; for(int i=0;i<l->n;i++){int t=l->t[i]; if(dead[t])continue; if(T[3*t]==v||T[3*t+1]==v||T[3*t+2]==v) return 1;} return 0; }
// test collapse a->b; returns cost or -1
static double test(int a,int b,const Nb *e,int nn){
  // link condition
  int common=0; for(int j=0;j<nn;j++){ if(e[j].v==b) continue; if(isnb(b,e[j].v)) common++; }
  int eb=-1; for(int j=0;j<nn;j++) if(e[j].v==b) eb=j;
  if(eb<0) return -1; int need=(e[eb].cnt==2)?2:1; if(e[eb].cnt>2) return -1; if(common!=need) return -1;
  List *l=&VT[a]; const double *pb=&P[3*b];
  for(int i=0;i<l->n;i++){ int t=l->t[i]; int ka=corner(t,a); int has_b=corner(t,b)>=0; if(has_b) continue;
    // map uv
    float *ua=&UV[6*t+2*ka]; int found=0; float nu[2];
    for(int k=0;k<e[eb].cnt&&k<2;k++) if(e[eb].ua[k][0]==ua[0]&&e[eb].ua[k][1]==ua[1]){ nu[0]=e[eb].ub[k][0]; nu[1]=e[eb].ub[k][1]; found=1; }
    if(!found) return -1;
    const double *p0=&P[3*T[3*t]],*p1=&P[3*T[3*t+1]],*p2=&P[3*T[3*t+2]]; double n0[3],n1[3]; tnorm(p0,p1,p2,n0);
    const double *q[3]={p0,p1,p2}; q[ka]=pb; tnorm(q[0],q[1],q[2],n1);
    double l0=sqrt(n0[0]*n0[0]+n0[1]*n0[1]+n0[2]*n0[2]),l1=sqrt(n1[0]*n1[0]+n1[1]*n1[1]+n1[2]*n1[2]);
    if(l1<1e-14) return -1; if(l0>1e-14 && (n0[0]*n1[0]+n0[1]*n1[1]+n0[2]*n1[2])<0.3*l0*l1) return -1;
    // uv orientation
    float *u0=&UV[6*t],*u1=&UV[6*t+2],*u2=&UV[6*t+4]; float w[3][2]={{u0[0],u0[1]},{u1[0],u1[1]},{u2[0],u2[1]}};
    double s0=(w[1][0]-w[0][0])*(w[2][1]-w[0][1])-(w[1][1]-w[0][1])*(w[2][0]-w[0][0]);
    w[ka][0]=nu[0]; w[ka][1]=nu[1];
    double s1=(w[1][0]-w[0][0])*(w[2][1]-w[0][1])-(w[1][1]-w[0][1])*(w[2][0]-w[0][0]);
    if(s0*s1<=0 && fabs(s0)>1e-12) return -1;
  }
  double q[10]; for(int k=0;k<10;k++) q[k]=Q[10*a+k]+Q[10*b+k];
  double c=qeval(q,pb); return c<0?0:c;
}
static void eval(int a){
  stamp[a]++; if(vdead[a]) return;
  Nb e[MAXN]; int nn=gather(a,e); if(nn<=0) return;
  int nseam=0; for(int j=0;j<nn;j++) if(e[j].seam) nseam++;
  if(nseam!=0 && nseam!=2) return; // seam corner: locked
  double best=1e300; int bb=-1;
  for(int j=0;j<nn;j++){ if(nseam==2 && !e[j].seam) continue; double c=test(a,e[j].v,e,nn); if(c>=0&&c<best){best=c;bb=e[j].v;} }
  if(bb>=0){ H h={best,a,stamp[a],bb}; hpush(h); }
}
static void collapse(int a,int b){
  Nb e[MAXN]; int nn=gather(a,e); int eb=-1; for(int j=0;j<nn;j++) if(e[j].v==b) eb=j;
  List *l=&VT[a];
  for(int i=0;i<l->n;i++){ int t=l->t[i]; if(dead[t]) continue; if(corner(t,b)>=0){ dead[t]=1; live--; continue; }
    int ka=corner(t,a); float *ua=&UV[6*t+2*ka];
    for(int k=0;k<e[eb].cnt&&k<2;k++) if(e[eb].ua[k][0]==ua[0]&&e[eb].ua[k][1]==ua[1]){ ua[0]=e[eb].ub[k][0]; ua[1]=e[eb].ub[k][1]; break; }
    T[3*t+ka]=b; ladd(&VT[b],t); }
  for(int k=0;k<10;k++) Q[10*b+k]+=Q[10*a+k];
  vdead[a]=1; l->n=0;
  lclean(&VT[b]); Nb e2[MAXN]; int n2=gather(b,e2); eval(b); for(int j=0;j<n2;j++) eval(e2[j].v);
}
int main(int argc,char**argv){
  int target=atoi(argv[3]); FILE*f=fopen(argv[1],"rb"); fread(&nv,4,1,f); fread(&nt,4,1,f);
  P=malloc(sizeof(double)*3*nv); T=malloc(sizeof(int)*3*nt); UV=malloc(sizeof(float)*6*nt);
  fread(P,8,3*nv,f); fread(T,4,3*nt,f); fread(UV,4,6*nt,f); fclose(f);
  Q=calloc(10*(size_t)nv,8); dead=calloc(nt,1); vdead=calloc(nv,1); VT=calloc(nv,sizeof(List)); stamp=calloc(nv,4); live=nt;
  for(int t=0;t<nt;t++){ for(int k=0;k<3;k++) ladd(&VT[T[3*t+k]],t);
    double n[3]; double *a=&P[3*T[3*t]]; tnorm(a,&P[3*T[3*t+1]],&P[3*T[3*t+2]],n); double L=sqrt(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]); if(L<1e-20) continue;
    double w=L*0.5; n[0]/=L;n[1]/=L;n[2]/=L; double d=-(n[0]*a[0]+n[1]*a[1]+n[2]*a[2]);
    for(int k=0;k<3;k++) qadd_plane(&Q[10*T[3*t+k]],n[0],n[1],n[2],d,w); }
  // seam / border constraint planes
  for(int v=0;v<nv;v++){ Nb e[MAXN]; int nn=gather(v,e); if(nn<0) continue;
    for(int j=0;j<nn;j++){ int u=e[j].v; if(!e[j].seam||u<v) continue;
      List *l=&VT[v]; for(int i=0;i<l->n;i++){ int t=l->t[i]; if(corner(t,u)<0) continue;
        double n[3]; tnorm(&P[3*T[3*t]],&P[3*T[3*t+1]],&P[3*T[3*t+2]],n); double *pa=&P[3*v],*pc=&P[3*u];
        double ed[3]={pc[0]-pa[0],pc[1]-pa[1],pc[2]-pa[2]}; double m[3]={ed[1]*n[2]-ed[2]*n[1],ed[2]*n[0]-ed[0]*n[2],ed[0]*n[1]-ed[1]*n[0]};
        double L=sqrt(m[0]*m[0]+m[1]*m[1]+m[2]*m[2]); if(L<1e-20) continue; m[0]/=L;m[1]/=L;m[2]/=L; double d=-(m[0]*pa[0]+m[1]*pa[1]+m[2]*pa[2]);
        double el2=ed[0]*ed[0]+ed[1]*ed[1]+ed[2]*ed[2]; double w=10.0*el2;
        qadd_plane(&Q[10*v],m[0],m[1],m[2],d,w); qadd_plane(&Q[10*u],m[0],m[1],m[2],d,w); } } }
  for(int v=0;v<nv;v++) eval(v);
  fprintf(stderr,"start live %d heap %d\n",live,hn);
  long it=0;
  while(live>target && hn){ H h=hpop(); if(vdead[h.v]||h.s!=stamp[h.v]||vdead[h.b]) continue;
    // re-test (neighbourhood may have changed through b side)
    Nb e[MAXN]; int nn=gather(h.v,e); if(nn<=0) continue; double c=test(h.v,h.b,e,nn); if(c<0){ eval(h.v); continue; }
    if(c>h.c*1.0001+1e-18){ H r={c,h.v,h.s,h.b}; hpush(r); continue; }
    collapse(h.v,h.b); if(++it%100000==0) fprintf(stderr,"it %ld live %d heap %d cost %.3g\n",it,live,hn,h.c); }
  fprintf(stderr,"end live %d\n",live);
  FILE*o=fopen(argv[2],"wb"); fwrite(&live,4,1,o); for(int t=0;t<nt;t++) if(!dead[t]) fwrite(&T[3*t],4,3,o); for(int t=0;t<nt;t++) if(!dead[t]) fwrite(&UV[6*t],4,6,o); fclose(o);
  return 0;
}
