from build import *
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter,distance_transform_edt,map_coordinates
Z=dict(np.load('hood_top.npz'));TP,TF,TU,Tuv,TA,P0=Z['P'],Z['F'],Z['U'],Z['uv'],Z['A'],Z['P0'];sa,sl,cuffm,bandm=Z['sa'],Z['sleeve'],Z['cuff'],Z['band'];ylo=P0[Z['hem']][:,1].mean()
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def smoothmesh(P,F,n,k=.5):
    E=np.unique(np.sort(np.stack([F,np.roll(F,-1,1)],-1).reshape(-1,2),1),axis=0);dg=np.bincount(E.reshape(-1),minlength=len(P))[:,None]
    for _ in range(n):
        L=np.zeros_like(P);np.add.at(L,E[:,0],P[E[:,1]]);np.add.at(L,E[:,1],P[E[:,0]]);P=P*(1-k)+k*L/np.maximum(dg,1)
    return P
# ---- the front pocket sticks out a little
def pocket(x,y):      # signed distance-ish, >0 inside
    b=ylo+.60;t=ylo+2.55;h=(y-b)/(t-b);side=1.62-.62*sm(.38,1.0,h);return np.minimum(np.minimum(y-b,t-y),side-np.abs(x))
Nt=normals(TP,TF);fr=(Nt[:,2]>.15)&~sl
pk=pocket(P0[:,0],P0[:,1]);TP=TP+Nt*(np.where(fr,sm(-.02,.07,pk),0)*.075)[:,None]
# ---- hood, worn down
def drape(X,F,m):
    P=X.copy();n=len(P);rng=np.random.default_rng(6);hb=HEAD;hu=np.unique(hb[1]);hu=hu[(hb[0][hu][:,1]>5.6)&(hb[0][hu][:,1]<8.2)];hn=normals(hb[0],hb[1]);CP=np.concatenate([TP,hb[0][hu]]);CN=np.concatenate([Nt,hn[hu]]);tr=cKDTree(CP)
    E=np.unique(np.sort(np.stack([F,np.roll(F,-1,1)],-1).reshape(-1,2),1),axis=0);dg=np.concatenate([F[:,[0,2]],F[:,[1,3]]]);nr=n//m;ii=np.arange(n);b1=np.stack([ii,(ii+2*m)%n],1);b2=np.stack([ii,ii+2],1)[ii%m<m-2];b3=np.stack([ii,(ii+4*m)%n],1)
    cs=[]
    for e,k,q in((E,1.,1.14),(dg,.5,1.12),(b1,.16,1.10),(b2,.16,1.06)):l=np.linalg.norm(P[e[:,1]]-P[e[:,0]],axis=1);cs.append((e,np.maximum(l*q,.02),k,np.maximum(np.bincount(e.reshape(-1),minlength=n),1)[:,None]))
    pin=(ii%m)<2;X=X+rng.normal(0,.03,X.shape)*(~pin)[:,None];v=np.zeros_like(X);h=1/60
    for st in range(150):
        pv=X.copy();v*=.96;X=X+v*h+np.array([0,-20.,0])*h*h;X[pin]=P[pin]
        for it in range(8):
            for e,l0,k,dc in cs:
                d=X[e[:,1]]-X[e[:,0]];l=np.maximum(np.linalg.norm(d,axis=1),1e-9);w=d*((l-l0)/l*.5*k)[:,None];X+=np.stack([np.bincount(e[:,0],w[:,i],n)-np.bincount(e[:,1],w[:,i],n) for i in range(3)],1)/dc*1.5
            ds=X-P;dl=np.linalg.norm(ds,axis=1);X=P+ds*np.minimum(1,.19/np.maximum(dl,1e-9))[:,None];X[pin]=P[pin]
            if it%2:
                dd,ix=tr.query(X,workers=-1);hh=((X-CP[ix])*CN[ix]).sum(1);mg=np.where((rho(X)<R0+.1)&(rho(X)>.75)&(ix<len(TP)),.20,.06);b=(hh<mg)&(dd<.6);X[b]+=CN[ix][b]*(mg-hh)[b][:,None]
        v=(X-pv)/h;s=np.linalg.norm(v,axis=1);v*=np.minimum(1,10/np.maximum(s,1e-9))[:,None]
    return smoothmesh(X,F,1,.35)
def hood():
    L=Z['neck'];Q=TP[L];cen=Q.mean(0);ph=np.arctan2(Q[:,0]-cen[0],Q[:,2]-cen[2]);o=np.argsort(ph);ph,Q=ph[o],Q[o];n=112;a=np.linspace(-np.pi,np.pi,n,endpoint=False);ring=np.stack([np.interp(a,np.r_[ph[-1]-2*np.pi,ph,ph[0]+2*np.pi],np.r_[Q[-1:,i],Q[:,i],Q[:1,i]]) for i in range(3)],1)
    front=np.array([(-.10,-.16),(.06,-.08),(.17,-.02),(.22,.08),(.18,.20),(.10,.26),(.02,.25),(-.04,.16),(-.07,.04)]);side=np.array([(-.10,-.22),(.20,-.24),(.46,-.22),(.62,.02),(.54,.32),(.33,.50),(.13,.46),(.0,.28),(-.04,-.02)]);back=np.array([(-.10,-.25),(.24,-.75),(.52,-1.42),(.92,-1.78),(1.18,-1.30),(1.08,-.45),(.80,.26),(.42,.36),(.16,-.02)])
    from scipy.interpolate import CubicSpline
    m=30;s=np.linspace(0,1,m);cs=lambda K:CubicSpline(np.linspace(0,1,len(K)),K)(s);f,sd,b=cs(front),cs(side),cs(back);P=np.zeros((n,m,3));rng=np.random.default_rng(2)
    for i,t in enumerate(a):
        w=abs(t)/np.pi;k1=sm(.10,.48,w);k2=sm(.45,.86,w);pr=(f*(1-k1)+sd*k1)*(1-k2)+b*k2
        out=np.array([np.sin(t)*1.0,0,np.cos(t)]);
        fold=.075*np.sin(t*7+s*3.1+1.3)*np.sin(s*np.pi)+.05*np.sin(t*13-s*6)*np.sin(s*np.pi)+.03*np.sin(t*23+s*9)*np.sin(s*np.pi);fold*=.3+.7*k1
        P[i]=ring[i]+out*(pr[:,0]+fold)[:,None]+np.array([0,1,0])*(pr[:,1]+.35*fold*np.cos(s*5))[:,None]
        P[i,:,1]-=.10*np.exp(-(t/.16)**2)*sm(.35,.7,s)          # little dip where it meets in front
    V_=P.reshape(-1,3);F=[];U=[];uv=[]
    for i in range(n+1):
        for j in range(m):uv.append((i/n*4.2,s[j]*1.0))
    for i in range(n):
        for j in range(m-1):F.append((i*m+j,((i+1)%n)*m+j,((i+1)%n)*m+j+1,i*m+j+1));U.append((i*m+j,(i+1)*m+j,(i+1)*m+j+1,i*m+j+1))
    F,U=np.array(F),np.array(U);V_=smoothmesh(V_,F,1);V_=drape(V_,F,m);nn=normals(V_,F);tr=cKDTree(TP);_,ix=tr.query(V_);h=((V_-TP[ix])*Nt[ix]).sum(1);far=np.linalg.norm(V_-TP[ix],axis=1);push=np.where((far<.6)&(h<.05),.05-h,0);V_=V_+Nt[ix]*np.minimum(push,.35)[:,None];
    # keep off the skin of his neck
    hb=HEAD;hu=np.unique(hb[1]);hu=hu[(hb[0][hu][:,1]>6)&(hb[0][hu][:,1]<7.9)];hn=normals(hb[0],hb[1]);ht=cKDTree(hb[0][hu])
    for _ in range(3):
        dd,q=ht.query(V_);q=hu[q];h=((V_-hb[0][q])*hn[q]).sum(1);V_=V_+hn[q]*np.where((dd<.7)&(h<.07),.07-h,0)[:,None]
    _,ix=tr.query(V_);W_=TA[ix];return V_,F,U,np.array(uv),smoothmesh(W_,F,6)
def flat(P,N,t,w,u,ed=None):return dict(p=P,n=N,u=u,w=w,t=np.asarray(t))
def near(P):return cKDTree(TP).query(P)[1]
# surface of the hoodie in front of a point
frv=np.where((Nt[:,2]>0)&~sl)[0];ftr=cKDTree(P0[frv][:,:2]);ftr=cKDTree(TP[frv][:,:2])
def surf(x,y):
    d,i=ftr.query([x,y],k=6);w=1/(d+1e-3);w/=w.sum();return (TP[frv[i]]*w[:,None]).sum(0)
def tube(path,r,seg=10,uvk=1):
    path=np.array(path);m=len(path);tg=np.gradient(path,axis=0);tg/=np.linalg.norm(tg,axis=1)[:,None];up_=np.array([1.,0,0]);P=[];N=[];U_=[];t=[]
    ln=np.r_[0,np.cumsum(np.linalg.norm(np.diff(path,axis=0),axis=1))]
    for i in range(m):
        s=np.cross(tg[i],up_);s/=np.linalg.norm(s);b=np.cross(tg[i],s);rr=r[i] if np.ndim(r) else r
        for j in range(seg+1):
            a=j/seg*2*np.pi;n_=s*np.cos(a)+b*np.sin(a);P.append(path[i]+n_*rr);N.append(n_);U_.append((j/seg,ln[i]*uvk))
    for i in range(m-1):
        for j in range(seg):q=i*(seg+1)+j;t+=[(q,q+1,q+seg+1),(q+1,q+seg+2,q+seg+1)]
    return np.array(P),np.array(N),np.array(t),np.array(U_)
def merge(parts):
    P=[];N=[];T_=[];U_=[];b=0
    for p,n,t,u in parts:P.append(p);N.append(n);T_.append(np.asarray(t)+b);U_.append(u);b+=len(p)
    P=np.concatenate(P);return dict(p=P,n=np.concatenate(N),t=np.concatenate(T_),u=np.concatenate(U_),w=TA[near(P)])
def strings(H):
    cord=[];tip=[];HP=H[0]
    for sg,ln in((-1,1.95),(1,2.15)):
        x0=sg*.42;path=[]
        for k in range(26):
            t=k/25;y=6.40-ln*t;x=x0+sg*(.10*t+.035*np.sin(t*6+sg));p=surf(x,y);path.append([x,y,p[2]+.075-.05*(1-sm(0,.10,t))])
        path=np.array(path);path[0]+=[-sg*.02,.02,-.10];path[:,2]=gaussian_filter(path[:,2],1.2,mode='nearest');cord.append(tube(path,.036,9,3));e=path[-1];d=(path[-1]-path[-3]);d/=np.linalg.norm(d);tip.append(tube([e-d*.02,e,e+d*.01,e+d*.22,e+d*.235,e+d*.236],[.030,.046,.050,.050,.040,.0001],14))
    return merge(cord),merge(tip)
CM=np.array([0,6.95,.15])
def rho(P):q=P-CM;return np.sqrt((q[:,0]/1.28)**2+(q[:,1]*1.18)**2+(q[:,2]*.95)**2)
R0=2.02
def mantle():
    N=normals(TP,TF);S=smoothmesh(TP,TF,5);r=rho(S);x=S[:,0];y=S[:,1];z=S[:,2];front=sm(.1,.5,N[:,2]);op=.62+(6.6-y).clip(0)*.42
    d1=(R0-r)*.95;d2=np.where(front>0,(np.abs(x)-op)*1.0+(1-front)*3,9);ed=np.where(r<.80,-1,np.minimum(d1,d2));keep=(ed[TF]>-.12).any(1);F=TF[keep];U=TU[keep]
    P=S+N*(.085+.05*np.exp(-np.maximum(ed,0)/.12))[:,None];P,F2,X,u=compact(P,F,np.c_[TA,ed]);P=smoothmesh(P,F2,2);n=normals(P,F2);tri=np.concatenate([F2[:,[0,1,2]],F2[:,[0,2,3]]]);uv=np.stack([P[:,0]*.35,P[:,1]*.35+P[:,2]*.2],1)
    return dict(p=P,n=n,u=uv,w=X[:,:-1],t=tri,ed=X[:,-1])
def clasps(M):
    parts=[]
    for sg in(-1,1):
        tr=cKDTree(M['p']);d,i=tr.query([sg*1.02,5.93,1.0]);q=M['p'][i];n=M['n'][i];n=n/np.linalg.norm(n);s=np.cross(n,[0,1,0]);s/=np.linalg.norm(s);u=np.cross(s,n)
        prof=[(.0001,.10),(.05,.098),(.09,.085),(.105,.055),(.12,.05),(.135,.075),(.165,.085),(.195,.07),(.205,.03),(.205,-.03)];sg_=28;P=[];N=[];U_=[];t=[];pr=np.array(prof);tg=np.gradient(pr,axis=0)
        for j,(r,h) in enumerate(prof):
            nr=np.array([-tg[j][1],tg[j][0]]);nr=nr/np.linalg.norm(nr)
            for k in range(sg_+1):
                a=k/sg_*2*np.pi;ra=s*np.cos(a)+u*np.sin(a);P.append(q+ra*r+n*(h+.02));N.append(ra*nr[0]*-1*-1+n*nr[1]);U_.append((k/sg_,j/9))
        for j in range(len(prof)-1):
            for k in range(sg_):a=j*(sg_+1)+k;t+=[(a,a+sg_+1,a+1),(a+1,a+sg_+1,a+sg_+2)]
        P=np.array(P);t=np.array(t);fn=np.cross(P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]]);N=np.zeros_like(P);[np.add.at(N,t[:,q_],fn) for q_ in range(3)];w=np.arange(0,len(P),sg_+1);N[w]+=N[w+sg_];N[w+sg_]=N[w];N/=np.maximum(np.linalg.norm(N,axis=1),1e-9)[:,None];N*=np.sign((N*n).sum(1).mean());parts.append((P,N,t,np.array(U_)))
    return merge(parts)
def capepins(M,n=30):        # where the long cape hangs from: hidden under the back edge of the shoulder piece
    tr=TP;N=Nt;bk=np.where((N[:,2]<.25)|(sa*sl>.02))[0];xs=np.linspace(-1.62,1.62,n);out=[]
    for x in xs:
        # walk down the back until rho = target
        best=None;q=TP[(np.abs(TP[:,0]-x)<.12)&(N[:,2]<.35)];r=rho(q);i=np.argmin(np.abs(r-(R0-.42))+.3*np.maximum(0,q[:,2]-.2));out.append(q[i])
    out=np.array(out);out[:,1:]=np.stack([gaussian_filter(out[:,i],2,mode='nearest') for i in(1,2)],1);ix=near(out);out=out+Nt[ix]*.05;return out,TA[ix]
# ---- shadow in the creases (light that cannot get in)
def ao(P,N,ep,en,ea,rad=1.6):
    tr=cKDTree(ep);res=np.zeros(len(P))
    for s in range(0,len(P),4000):
        ids=tr.query_ball_point(P[s:s+4000]+N[s:s+4000]*.03,rad,workers=-1)
        for i,l in enumerate(ids):
            if not l:continue
            d=ep[l]-P[s+i]-N[s+i]*.03;q=(d*d).sum(1);r=np.sqrt(q)+1e-6;v=d/r[:,None];c1=(v@N[s+i]).clip(0);c2=np.abs((v*en[l]).sum(1));res[s+i]=(ea[l]*c1*c2/(np.pi*q+ea[l])*(1-r/rad)).sum()
    return 1-res.clip(0,.95)
