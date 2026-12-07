import numpy as np,cv2
def render(PP,UU,F,T,ang,a2,cy,hs,S=300):
    """painter's-order flat-shaded render. PP:(n,3) UU:(n,2) F:(m,3) T:texture HxWx3. ang=yaw rad. frames whole body"""
    c,s=np.cos(ang),np.sin(ang);R=np.array([[c,0,s],[0,1,0],[-s,0,c]])
    Q=PP@R.T;mn=Q.min(0);mx=Q.max(0);h=mx[1]-mn[1];sc=S*.9/h;cxm=(mn[0]+mx[0])/2
    X=(Q[:,0]-cxm)*sc+S/2;Y=S*.95-(Q[:,1]-mn[1])*sc;Z=Q[:,2]
    img=np.full((S,S,3),235,np.uint8);H,W=T.shape[:2]
    tri=F;zc=Z[tri].mean(1);order=np.argsort(zc)
    uvc=UU[tri].mean(1);tx=np.clip((uvc[:,0]*(W-1)).astype(int),0,W-1);ty=np.clip(((1-uvc[:,1])*(H-1)).astype(int),0,H-1);col=T[ty,tx]
    e1=Q[tri[:,1]]-Q[tri[:,0]];e2=Q[tri[:,2]]-Q[tri[:,0]];n=np.cross(e1,e2);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    sh=np.clip(.55+.45*np.abs(n[:,2]),0,1)
    pts=np.stack([X[tri],Y[tri]],-1).astype(np.int32)
    for i in order:
        cv2.fillConvexPoly(img,pts[i],(col[i]*sh[i]).astype(int).tolist())
    return img,None
