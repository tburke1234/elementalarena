# drapes the hoodie on him: extra fabric + gravity = real folds
from build import *
from scipy.spatial import cKDTree
import time
rng=np.random.default_rng(4)
def solve(lv,steps,start,iters):
    P,F,U,uv,A=cloth['top'];P,F,A,_=compact(P,F,A);uu,ui=np.unique(U,return_inverse=True);U=ui.reshape(U.shape);uv=uv[uu]
    S0=None if start is None else start[0]
    for _ in range(lv):P,F,U,uv,A=subdiv(P,F,U,uv,A)
    if start is not None:
        Xs=start[1]
        Xs=subdiv(Xs,start[2],start[3],start[4],start[5])[0]
    n=len(P);N=normals(P,F);print(n,'verts')
    def edges(F):
        e=np.sort(np.stack([F,np.roll(F,-1,1)],-1).reshape(-1,2),1);k,c_=np.unique(e,axis=0,return_counts=True);return k,c_
    E,cn=edges(F);bE=E[cn==1]
    # boundary loops
    adj={}
    for a,b in bE:adj.setdefault(a,[]).append(b);adj.setdefault(b,[]).append(a)
    seen=set();loops=[]
    for s in adj:
        if s in seen:continue
        L=[s];seen.add(s);q=s
        while 1:
            nx=[x for x in adj[q] if x not in seen]
            if not nx:break
            q=nx[0];seen.add(q);L.append(q)
        loops.append(np.array(L))
    for L in loops:print('loop',len(L),P[L].mean(0).round(2))
    neck=max(loops,key=lambda L:P[L][:,1].mean());hem=min(loops,key=lambda L:P[L][:,1].mean());wr=[L for L in loops if abs(P[L][:,0].mean())>2]
    # arm coordinate: 0 shoulder .. 1 wrist
    def arm(P,s):
        a=head('upperarm01.'+s);b=head('lowerarm01.'+s);w=head('wrist.'+s);l1=np.linalg.norm(b-a);l2=np.linalg.norm(w-b);u=(b-a)/l1;v=(w-b)/l2
        d1=(P-a)@u;d2=(P-b)@v;on=np.where(d2>0,l1+d2,np.minimum(d1,l1));r=np.where(d2>0,np.linalg.norm(P-b-np.outer(d2,v),axis=1),np.linalg.norm(P-a-np.outer(d1,u),axis=1));return on/(l1+l2),r,l1+l2
    aw=np.zeros(n)
    for s in'LR':aw=np.maximum(aw,A[:,[bi[b] for b in bones if b.endswith('.'+s) and b[:5] in('upper','lower','wrist') and 'leg' not in b]].sum(1))
    sL,_,AL=arm(P,'L');sR,_,_=arm(P,'R');sa=np.where(P[:,0]>0,sL,sR);sleeve=aw>.5
    ylo=P[hem][:,1].mean();print('hem y',ylo,'arm length',AL)
    cuff=sleeve&(sa>.86);band=~sleeve&(P[:,1]<ylo+.62)
    # body it must not go through: tights helper + jeans
    g=groups();bodyV=c.astype(float);bm=np.isin(B['group'],[g.index('helper-tights'),g.index('body')]);bN=normals(bodyV,B['fvert'][bm].astype(int));used=np.unique(B['fvert'][bm]);JP,JF=cloth['jeans'][0],cloth['jeans'][1];jN=normals(JP,JF);ju=np.unique(JF)
    CP=np.concatenate([bodyV[used],JP[ju]]);CN=np.concatenate([bN[used],jN[ju]]);tree=cKDTree(CP)
    X=P+N*(.10+.07*(~sleeve)[:,None])           # start puffed out
    X[band]=P[band]+N[band]*.06;X[cuff]=P[cuff]+N[cuff]*.03
    # constraints: edges, diagonals, bend
    dg=np.concatenate([F[:,[0,2]],F[:,[1,3]]]);nb={}
    ek={tuple(e):i for i,e in enumerate(E)}
    ff={}
    for i,q in enumerate(F):
        for a,b,c1,d1 in((q[0],q[1],q[2],q[3]),(q[1],q[2],q[3],q[0]),(q[2],q[3],q[0],q[1]),(q[3],q[0],q[1],q[2])):ff.setdefault((min(a,b),max(a,b)),[]).append((a,b,d1,c1))
    bd=[]
    for k,v in ff.items():
        if len(v)==2:
            p,q=v;m1={p[0]:p[2],p[1]:p[3]};m2={q[0]:q[2],q[1]:q[3]};bd+=[(m1[k[0]],m2[k[0]]),(m1[k[1]],m2[k[1]])]
    bd=np.array(bd)
    def rest(e):
        d=P[e[:,1]]-P[e[:,0]];l=np.linalg.norm(d,axis=1);m=(P[e[:,0]]+P[e[:,1]])/2;sl=sleeve[e[:,0]];up=np.abs(d[:,1])/np.maximum(l,1e-9);k=np.where(sl,1.13,np.where(up>.7,1.085,1.10));
        b=band[e].all(1)|cuff[e].all(1);k=np.where(b,1.0,k);return l*k
    C=[(E,rest(E),1.0),(dg,rest(dg),.6),(bd,rest(bd),.12)]
    ii=np.concatenate([x[0].reshape(-1) for x in C]);vx=np.zeros_like(X);pin=np.zeros(n,bool);pin[neck]=True;X[neck]=P[neck]+N[neck]*.06;X0=X.copy()
    deg=[np.bincount(e.reshape(-1),minlength=n) for e,_,_ in C]
    if start is not None:X=Xs.copy();X[neck]=X0[neck]
    X+=rng.normal(0,.02 if start is None else .006,X.shape)*(~(pin|band|cuff))[:,None]
    T0=time.time();dt=1/60;grav=np.array([0,-26.,0])
    lim=np.where(band|cuff,.12,np.where(sleeve,.30,.36));lim=np.minimum(lim,.05+.5*np.linalg.norm(P-P[neck].mean(0),axis=1).clip(.9)-.45)
    for st in range(steps):
        prev=X.copy();vx*=.965;X=X+vx*dt+grav*dt*dt;X[pin]=X0[pin]
        for it in range(iters):
            for (e,L,k),dgk in zip(C,deg):
                d=X[e[:,1]]-X[e[:,0]];l=np.maximum(np.linalg.norm(d,axis=1),1e-9);f=(l-L)/l*.5*k;f=np.where(l<L,f*(.55 if k==1 else 1),f);v=d*f[:,None];dx=np.stack([np.bincount(e[:,0],v[:,i],n)-np.bincount(e[:,1],v[:,i],n) for i in range(3)],1)
                X+=dx/np.maximum(dgk,1)[:,None]*1.5
            X[pin]=X0[pin]
            # ribbed bands hold on
            X[band]+=(X0[band]-X[band])*np.array([.05,.02,.05]);X[cuff]+=(X0[cuff]-X[cuff])*.06
            if 1:
                ds=X-P;dl=np.linalg.norm(ds,axis=1);X=P+ds*np.minimum(1,lim/np.maximum(dl,1e-9))[:,None]
                dd,ix=tree.query(X,k=3,workers=-1);w=1/(dd+1e-3);w/=w.sum(1)[:,None];q=(CP[ix]*w[...,None]).sum(1);nn=(CN[ix]*w[...,None]).sum(1);nn/=np.maximum(np.linalg.norm(nn,axis=1),1e-9)[:,None];h=((X-q)*nn).sum(1);th=np.where(cuff,.05,.075);h2=np.minimum(h-th,0);X-=nn*h2[:,None]
                fr=h<th+.02;X[fr]=X[fr]*.75+(prev[fr]+(X[fr]-prev[fr])*0+((X[fr]-prev[fr])*nn[fr]).sum(1)[:,None]*nn[fr])*.25
        vx=(X-prev)/dt;sp=np.linalg.norm(vx,axis=1);vx*=np.minimum(1,14/np.maximum(sp,1e-9))[:,None]
        if st%40==39:print(st,'move',round(float(np.linalg.norm(X-prev,axis=1).mean()),4),round(time.time()-T0,1),'s',flush=True)
    # a touch of smoothing so nothing is jagged
    for _ in range(2):
        L=np.zeros_like(X);np.add.at(L,E[:,0],X[E[:,1]]);np.add.at(L,E[:,1],X[E[:,0]]);X=X*.6+.4*L/np.bincount(E.reshape(-1),minlength=n)[:,None]
    return P,X,F,U,uv,A,dict(P=X,F=F,U=U,uv=uv,A=A,P0=P,neck=neck,hem=hem,sa=sa,sleeve=sleeve,cuff=cuff,band=band)


r=solve(1,110,None,8);r=solve(2,60,r,8);np.savez('hood_top.npz',**r[6])
