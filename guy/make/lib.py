import numpy as np,json,re
import os
D=os.environ.get('MAKEHUMAN','makehuman/data/')
T=np.load(D+'targets.npz',allow_pickle=True)
B=np.load(D+'3dobjs/base.npz',allow_pickle=True)
names=[n.decode() for n in b''.join([bytes([0]) if x==b'' else x for x in B['fgstr']]).split(b'\0')] if False else None
def groups():
    s=b''.join([x if len(x) else b'\0' for x in B['fgstr']]).decode();i=[int(k) for k in B['fgidx']]+[len(s)];return [s[a:b].strip('\0') for a,b in zip(i,i[1:])]
def target(c,name,w):
    k='targets/'+name;ix=T[k+'.index'];v=T[k+'.vector'];c[ix]+=v.astype(np.float32)*(1e-3 if v.dtype.kind=='i' else 1)*w
def mhclo(path):
    o=dict(scale={},verts=[],delete=[],z_depth=0);mode=None
    for l in open(path,errors='ignore'):
        l=l.split('#')[0].strip()
        if not l:continue
        w=l.split()
        if w[0] in('x_scale','y_scale','z_scale'):o['scale'][w[0][0]]=(int(w[1]),int(w[2]),float(w[3]));continue
        if w[0]=='verts':
            mode='v';continue
        if w[0]=='delete_verts':mode='d';continue
        if mode!='d' and re.match(r'^\d+$',w[0]):
            if len(w)==1:o['verts'].append((int(w[0]),int(w[0]),int(w[0]),1,0,0,0,0,0))
            else:o['verts'].append(tuple(map(int,w[:3]))+tuple(map(float,w[3:9])))
        elif mode=='d':
            i=0
            while i<len(w):
                if i+2<len(w) and w[i+1]=='-':o['delete']+=range(int(w[i]),int(w[i+2])+1);i+=3
                else:o['delete'].append(int(w[i]));i+=1
        else:o[w[0]]=' '.join(w[1:])
    a=np.array(o['verts']);o['ref']=a[:,:3].astype(int);o['w']=a[:,3:6];o['off']=a[:,6:9];return o
def fit(o,c):
    s=np.ones(3)
    for i,k in enumerate('xyz'):
        if k in o['scale']:a,b,d=o['scale'][k];s[i]=abs(c[a,i]-c[b,i])/d
    return (c[o['ref']]*o['w'][:,:,None]).sum(1)+o['off']*s
def load(path):
    n=np.load(path,allow_pickle=True);return n
def quads(n,mask=None):
    f=n['fvert'].astype(int);u=n['fuvs'].astype(int);return(f,u) if mask is None else(f[mask],u[mask])
# Catmull-Clark, one step. P positions, F quads (tri = last repeated / equal first), U uv idx, uv coords, A extra attributes (linear)
def subdiv(P,F,U,uv,A):
    n=len(P);fc=P[F].mean(1);fa=A[F].mean(1);m=len(F);E={};ei=np.zeros((m,4),int);ef=[]
    e=np.stack([F,np.roll(F,-1,1)],-1).reshape(-1,2);es=np.sort(e,1);key,inv,cnt=np.unique(es,axis=0,return_inverse=True,return_counts=True);inv=inv.reshape(-1);ne=len(key);ei=inv.reshape(m,4)
    mid=P[key].mean(1);am=A[key].mean(1);fs=np.zeros((ne,3));np.add.at(fs,inv,np.repeat(fc,4,0));inner=cnt==2
    ep=mid.copy();ep[inner]=(P[key[inner]].sum(1)+fs[inner])/4
    val=np.zeros(n);np.add.at(val,F.reshape(-1),1);Fs=np.zeros((n,3));np.add.at(Fs,F.reshape(-1),np.repeat(fc,4,0))
    Rs=np.zeros((n,3));rc=np.zeros(n);np.add.at(Rs,key[:,0],mid);np.add.at(Rs,key[:,1],mid);np.add.at(rc,key[:,0],1);np.add.at(rc,key[:,1],1)
    v=np.maximum(val,1)[:,None];vp=(Fs/v+2*Rs/np.maximum(rc,1)[:,None]+(v-3)*P)/v
    bd=np.zeros(n,bool);b=key[~inner];bd[b.reshape(-1)]=True;bs=np.zeros((n,3));bc=np.zeros(n);np.add.at(bs,b[:,0],mid[~inner]);np.add.at(bs,b[:,1],mid[~inner]);np.add.at(bc,b[:,0],1);np.add.at(bc,b[:,1],1)
    vb=P.copy();ok=bc==2;vb[ok]=(bs[ok]+2*P[ok])/4;vp[bd]=vb[bd];vp[val==0]=P[val==0]
    P2=np.concatenate([vp,ep,fc]);A2=np.concatenate([A,am,fa]);fi=n+ne+np.arange(m);E0=n+ei
    F2=np.stack([np.stack([F[:,i],E0[:,i],fi,E0[:,i-1]],-1) for i in range(4)],1).reshape(-1,4)
    ue=np.sort(np.stack([U,np.roll(U,-1,1)],-1).reshape(-1,2),1);uk,ui=np.unique(ue,axis=0,return_inverse=True);ui=ui.reshape(m,4);nu=len(uv)
    uv2=np.concatenate([uv,uv[uk].mean(1),uv[U].mean(1)]);uf=nu+len(uk)+np.arange(m);U0=nu+ui
    U2=np.stack([np.stack([U[:,i],U0[:,i],uf,U0[:,i-1]],-1) for i in range(4)],1).reshape(-1,4);return P2,F2,U2,uv2,A2
def normals(P,F):
    a,b,c,d=(P[F[:,i]] for i in range(4));fn=np.cross(c-a,d-b);N=np.zeros_like(P)
    for i in range(4):np.add.at(N,F[:,i],fn)
    return N/np.maximum(np.linalg.norm(N,axis=1),1e-12)[:,None]
def compact(P,F,A):
    u,i=np.unique(F,return_inverse=True);return P[u],i.reshape(F.shape),A[u],u
def bvh(path):
    L=open(path).read().split('\n');st=[];J=[];i=0;nch=0
    while not L[i].strip().startswith('MOTION'):
        w=L[i].split();i+=1
        if not w:continue
        if w[0] in('ROOT','JOINT'):J.append(dict(n=' '.join(w[1:]),p=st[-1] if st else -1,ch=[],at=0));st.append(len(J)-1)
        elif w[0]=='End':st.append(-2)
        elif w[0]=='}':st.pop()
        elif w[0]=='OFFSET' and st[-1]>=0:J[st[-1]]['off']=np.array(list(map(float,w[1:4])))
        elif w[0]=='CHANNELS':J[st[-1]]['ch']=w[2:];J[st[-1]]['at']=nch;nch+=len(w[2:])
    nf=int(L[i+1].split()[-1]);fr=np.array([list(map(float,l.split())) for l in L[i+3:i+3+nf]]);return J,fr
def rot(ax,d):
    a=np.radians(d);c,s=np.cos(a),np.sin(a);return np.array({'X':[[1,0,0],[0,c,-s],[0,s,c]],'Y':[[c,0,s],[0,1,0],[-s,0,c]],'Z':[[c,-s,0],[s,c,0],[0,0,1]]}[ax])
Z2Y=np.array([[1,0,0],[0,0,1],[0,-1,0]],float)
def pose(J,f,zup):
    R=[];pos=None
    for j in J:
        M=np.eye(3);p=np.zeros(3)
        for k,c in enumerate(j['ch']):
            v=f[j['at']+k]
            if 'rot' in c:M=M@rot(c[0],v)
            else:p['XYZ'.index(c[0])]=v
        if zup:M=Z2Y@M@Z2Y.T;p=Z2Y@p
        R.append(M)
        if pos is None:pos=p
    return R,pos
def m2q(M):
    t=np.trace(M)
    if t>0:s=np.sqrt(t+1)*2;q=[(M[2,1]-M[1,2])/s,(M[0,2]-M[2,0])/s,(M[1,0]-M[0,1])/s,.25*s]
    else:
        i=int(np.argmax(np.diag(M)));j,k=(i+1)%3,(i+2)%3;s=np.sqrt(max(1e-12,1+M[i,i]-M[j,j]-M[k,k]))*2;q=[0]*4;q[i]=.25*s;q[j]=(M[j,i]+M[i,j])/s;q[k]=(M[k,i]+M[i,k])/s;q[3]=(M[k,j]-M[j,k])/s
    q=np.array(q);return q/np.linalg.norm(q)
