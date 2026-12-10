// orthographic z-buffer rasterizer with per-pixel texture + smooth Lambert
// rast mesh.bin tex.rgb tw th yaw pitch zoom cx cy cz W H out.ppm
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
int main(int c,char**v){
  FILE*f=fopen(v[1],"rb"); int nv,nt; fread(&nv,4,1,f); fread(&nt,4,1,f);
  float*P=malloc(12*nv),*N=malloc(12*nv),*U=malloc(8*nv); int*I=malloc(12*nt);
  fread(P,4,3*nv,f); fread(N,4,3*nv,f); fread(U,4,2*nv,f); fread(I,4,3*nt,f); fclose(f);
  int tw=atoi(v[3]),th=atoi(v[4]); unsigned char*tx=malloc(3*tw*th); f=fopen(v[2],"rb"); fread(tx,1,3*tw*th,f); fclose(f);
  double yaw=atof(v[5])*M_PI/180,pit=atof(v[6])*M_PI/180,zm=atof(v[7]),cx=atof(v[8]),cy=atof(v[9]),cz=atof(v[10]); int W=atoi(v[11]),H=atoi(v[12]);
  double R[9]; double cy_=cos(yaw),sy=sin(yaw),cp=cos(pit),sp=sin(pit);
  // Ry then Rx
  double Ry[9]={cy_,0,sy,0,1,0,-sy,0,cy_},Rx[9]={1,0,0,0,cp,-sp,0,sp,cp};
  for(int i=0;i<3;i++)for(int j=0;j<3;j++){R[3*i+j]=0;for(int k=0;k<3;k++)R[3*i+j]+=Rx[3*i+k]*Ry[3*k+j];}
  float*X=malloc(12*nv),*NN=malloc(12*nv);
  for(int i=0;i<nv;i++){ double p[3]={P[3*i]-cx,P[3*i+1]-cy,P[3*i+2]-cz};
    for(int r=0;r<3;r++){ X[3*i+r]=R[3*r]*p[0]+R[3*r+1]*p[1]+R[3*r+2]*p[2]; NN[3*i+r]=R[3*r]*N[3*i]+R[3*r+1]*N[3*i+1]+R[3*r+2]*N[3*i+2]; }
    X[3*i]=W/2+X[3*i]*zm; X[3*i+1]=H/2-X[3*i+1]*zm; }
  float*zb=malloc(4*W*H); unsigned char*im=malloc(3*W*H);
  for(int i=0;i<W*H;i++){zb[i]=-1e30f; im[3*i]=225;im[3*i+1]=215;im[3*i+2]=240;}
  double L[3]={-0.35,0.55,0.75}; double ll=sqrt(L[0]*L[0]+L[1]*L[1]+L[2]*L[2]); for(int k=0;k<3;k++)L[k]/=ll;
  for(int t=0;t<nt;t++){ int a=I[3*t],b=I[3*t+1],d=I[3*t+2];
    double x0=X[3*a],y0=X[3*a+1],x1=X[3*b],y1=X[3*b+1],x2=X[3*d],y2=X[3*d+1];
    double area=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0); if(fabs(area)<1e-12) continue;
    int mnx=(int)floor(fmin(x0,fmin(x1,x2))),mxx=(int)ceil(fmax(x0,fmax(x1,x2))),mny=(int)floor(fmin(y0,fmin(y1,y2))),mxy=(int)ceil(fmax(y0,fmax(y1,y2)));
    if(mnx<0)mnx=0; if(mny<0)mny=0; if(mxx>W-1)mxx=W-1; if(mxy>H-1)mxy=H-1;
    for(int y=mny;y<=mxy;y++)for(int x=mnx;x<=mxx;x++){ double px=x+.5,py=y+.5;
      double w0=((x1-px)*(y2-py)-(x2-px)*(y1-py))/area, w1=((x2-px)*(y0-py)-(x0-px)*(y2-py))/area, w2=1-w0-w1;
      if(w0<0||w1<0||w2<0) continue;
      float z=w0*X[3*a+2]+w1*X[3*b+2]+w2*X[3*d+2]; int o=y*W+x; if(z<=zb[o]) continue; zb[o]=z;
      double u=w0*U[2*a]+w1*U[2*b]+w2*U[2*d], vv=w0*U[2*a+1]+w1*U[2*b+1]+w2*U[2*d+1];
      int tu=(int)(u*tw),tv=(int)(vv*th); if(tu<0)tu=0;if(tu>tw-1)tu=tw-1;if(tv<0)tv=0;if(tv>th-1)tv=th-1;
      double n[3]; for(int k=0;k<3;k++) n[k]=w0*NN[3*a+k]+w1*NN[3*b+k]+w2*NN[3*d+k]; double nl=sqrt(n[0]*n[0]+n[1]*n[1]+n[2]*n[2])+1e-12;
      double s=(n[0]*L[0]+n[1]*L[1]+n[2]*L[2])/nl; if(s<0)s=-s*0.3; s=0.55+0.5*s; if(s>1.05)s=1.05;
      for(int k=0;k<3;k++){ double cc=tx[3*(tv*tw+tu)+k]*s; im[3*o+k]=cc>255?255:(unsigned char)cc; } } }
  f=fopen(v[13],"wb"); fprintf(f,"P6 %d %d 255\n",W,H); fwrite(im,1,3*W*H,f); fclose(f); return 0; }
