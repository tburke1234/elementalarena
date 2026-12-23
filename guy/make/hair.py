# real hair: thousands of thin strand ribbons growing out of his scalp
from build import *
from scipy.spatial import cKDTree
from PIL import Image,ImageDraw,ImageFilter
def strands(png='site/strand.webp'):
    rng=np.random.default_rng(3);W,H=1024,1024;a=np.zeros((H,W),np.float32);col=np.zeros((H,W),np.float32);y=np.arange(H)/H
    for k in range(4):           # 4 different locks side by side
        x0=k*256
        for i in range([70,54,40,26][k]):
            c0=128+rng.normal(0,46);t0=128+(c0-128)*rng.uniform(.25,.9)+rng.normal(0,14);b=rng.uniform(-22,22);L=rng.uniform(.62,1.0);w=rng.uniform(1.4,3.4);sh=rng.uniform(.45,1)
            cx=c0+(t0-c0)*y**1.4+b*np.sin(y*np.pi*rng.uniform(.7,1.5));al=np.clip((L-y)/.16,0,1)*np.clip(y/.02,0,1);ww=w*(.35+.65*np.clip((L-y)/.5,0,1))
            for j in range(H):
                if al[j]<=0:continue
                l=int(cx[j]-ww[j]-1);r=int(cx[j]+ww[j]+2)
                for x in range(max(6,l),min(250,r)):
                    v=al[j]*max(0,min(1,ww[j]-abs(x-cx[j])+.5))
                    if v>a[j,x0+x]*.98:col[j,x0+x]=sh;a[j,x0+x]=max(a[j,x0+x],v)
    # bleed colour outwards so edges are not dark
    c_=Image.fromarray((col*255).astype('uint8'));m=Image.fromarray((np.minimum(a,1)*255).astype('uint8'));bl=np.array(c_.filter(ImageFilter.GaussianBlur(5)),float)/np.maximum(np.array(m.point(lambda v:255 if v>0 else 0).filter(ImageFilter.GaussianBlur(5)),float)/255,.02);cc=np.where(a>.05,col*255,np.clip(bl,60,255))
    Image.merge('RGBA',[Image.fromarray(cc.astype('uint8'))]*3+[m]).save(png,quality=88,method=6)
sm_=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def make(seed=5):
    rng=np.random.default_rng(seed);n=load(D+'hair/short02/short02.npz');o=mhclo(D+'hair/short02/short02.mhclo');SP=fit(o,c).astype(float);SF,_=quads(n);SW=fitw(o)
    # the skin of the head under it
    hb=HEAD;hN=normals(hb[0],hb[1]);hu=np.unique(hb[1]);hu=hu[hb[0][hu][:,1]>7.2];ht=cKDTree(hb[0][hu])
    sN=normals(SP,SF)
    cen=SP.mean(0)*[0,1,1];s=np.sign(((SP-cen)*sN).sum(1).mean());sN*=s;st=cKDTree(SP)
    # sample roots on the hair shell, only where the shell is close to the skin
    a=SP[SF];ar=np.linalg.norm(np.cross(a[:,2]-a[:,0],a[:,3]-a[:,1]),axis=1);pick=rng.choice(len(SF),6400,p=ar/ar.sum());w=rng.dirichlet([1,1,1,1],6400);R0=(a[pick]*w[...,None]).sum(1);RN=(sN[SF[pick]]*w[...,None]).sum(1);RN/=np.linalg.norm(RN,axis=1)[:,None]
    crown=np.array([.12,9.28,.0]);top=SP[:,1].max();V_=[];N_=[];U_=[];W_=[];T_=[];TG=[];RO=[];base=0;SEG=7
    al=np.array(Image.open(D+'hair/short02/short02_diffuse.png'))[...,3]/255.;tc=n['texco'];uvR=(tc[_[pick]]*w[...,None]).sum(1);dens=al[((1-uvR[:,1])*2047).astype(int).clip(0,2047),(uvR[:,0]*2047).astype(int).clip(0,2047)]
    for i in range(len(R0)):
        q=R0[i];nn=RN[i];h=q[1]
        # where on the head is it
        fr=np.clip((q[2]-.35)/.9,-1,1);side=np.clip(abs(q[0])/.75,0,1);up_=np.clip((q[1]-8.35)/.75,0,1)
        if dens[i]<.35+.4*rng.random():continue
        if q[2]>.50 and q[1]<8.80:continue
        if q[2]>1.0 and q[1]<8.93+rng.normal(0,.03):continue
        fl=q-crown;fl-=nn*(fl@nn);fl/=max(np.linalg.norm(fl),1e-6)
        sw=np.cross(nn,fl)                                     # a natural whorl
        d=fl*1.0+sw*(.35*np.exp(-np.linalg.norm(q-crown)/.5))+np.array([0,-.25,0])
        if up_>.25 and fr>-.1:
            kx=np.clip((q[0]+.62)/.45,0,1);d=d*(.45-.2*kx)+np.array([.62*kx-.12*(1-kx)+rng.normal(0,.15),.50*kx+.12,.10*kx-.30*(1-kx)])*up_          # swept over the front
        d+=rng.normal(0,.17,3)*(1+.8*up_);L=(.34+.42*up_+.10*max(fr,0)*up_)*rng.uniform(.7,1.15);L*=1-.45*side*(1-up_)
        p=q-nn*(.10+.05*rng.random());lift=(.05+.17*up_*rng.random()**1.4+.06*max(fr,0)*up_);wd=(.06+.045*rng.random())*(1-.45*(1-up_))*(1+.35*up_);cl=rng.normal(0,.5,3)*.35;pts=[p]
        d-=nn*(d@nn);d/=np.linalg.norm(d);d=d*(1-.25*up_)+nn*(lift*1.6);d/=np.linalg.norm(d);step=L/(SEG-1)
        for k in range(1,SEG):
            t=k/(SEG-1);d=d+cl*.35*t+np.array([0,-.22*t*(1.2-.75*up_),0])-(sN[st.query(p)[1]]*(.55*t));d/=np.linalg.norm(d);p=p+d*step
            dd,ii=st.query(p);m=sN[ii];hh=(p-SP[ii])@m;lo=-.06+.10*t*rng.random()
            if hh<lo:p=p+m*(lo-hh);d=d-m*min(0,d@m);d/=np.linalg.norm(d)
            pts.append(p)
        pts=np.array(pts);tg=np.gradient(pts,axis=0);tg/=np.linalg.norm(tg,axis=1)[:,None];sd=np.cross(tg,nn+.35*rng.normal(0,1,3));sd/=np.linalg.norm(sd,axis=1)[:,None]
        t=np.linspace(0,1,SEG);hw=wd*(1-.45*t**2);lk=rng.choice(4,p=[.4,.3,.2,.1]);sh=rng.random()
        for sgn in(-1,1):V_.append(pts+sd*(sgn*hw)[:,None]);U_.append(np.stack([np.full(SEG,(lk+(.5+.47*sgn))/4),1-t],1))
        sn=nn*.75+(pts-np.array([0,8.45,.35]))/1.0*.5;sn/=np.linalg.norm(sn,axis=1)[:,None]
        for sgn in(-1,1):N_.append(sn);TG.append(np.c_[tg,np.full(SEG,sh)]);W_.append(np.repeat(SW[SF[pick[i]][0]][None],SEG,0))
        for k in range(SEG-1):T_+=[(base+k,base+SEG+k,base+k+1),(base+k+1,base+SEG+k,base+SEG+k+1)]
        base+=2*SEG
    P=np.concatenate(V_);tan=np.concatenate(TG).astype(np.float32);print('hair ribbons',base//(2*SEG),len(P),'verts')
    # how deep inside the hair a point is -> darker
    dd,ii=st.query(P);dep=((P-SP[ii])*sN[ii]).sum(1)
    ao=np.clip((dep+.16)/.42,0,1);ao=np.maximum(ao,.30+.35*sm_(9.0,8.4,P[:,1]))
    x=np.concatenate([tan[:,:3],ao[:,None]],1);ex=np.round(np.clip(x,-1,1)*32767).astype(np.int16)
    return dict(p=P,n=np.concatenate(N_),u=np.concatenate(U_),w=np.concatenate(W_),t=np.array(T_),ex=dict(tan=ex),tint=tan[:,3])
if __name__=='__main__':strands()
