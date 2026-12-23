from garment import *
from PIL import Image,ImageDraw
S=2048
def raster(uv,U,F,attr,S=S):
    H=np.zeros((S,S,attr.shape[1]),np.float32);M=np.zeros((S,S),bool)
    for tri in((0,1,2),(0,2,3)):
        t=F[:,tri];q=uv[U[:,tri]]*[S,S];q[...,1]=S-q[...,1]
        for a,p in zip(t,q):
            x0,y0=np.floor(p.min(0)).astype(int)-1;x1,y1=np.ceil(p.max(0)).astype(int)+1;x0=max(x0,0);y0=max(y0,0);x1=min(x1,S-1);y1=min(y1,S-1)
            X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);d=(p[1,0]-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(p[1,1]-p[0,1])
            if abs(d)<1e-9:continue
            b=((X-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(Y-p[0,1]))/d;g=((p[1,0]-p[0,0])*(Y-p[0,1])-(X-p[0,0])*(p[1,1]-p[0,1]))/d;m=(b>-.02)&(g>-.02)&(b+g<1.02)
            if m.any():H[y0:y1+1,x0:x1+1][m]=(attr[a[0]]*(1-b-g)[m][:,None]+attr[a[1]]*b[m][:,None]+attr[a[2]]*g[m][:,None]);M[y0:y1+1,x0:x1+1]|=m
    return H,M
def noise(shape,sc,seed):
    r=np.random.default_rng(seed).normal(0,1,shape);g=gaussian_filter(r,sc,mode='wrap');return g/g.std()
def nrm(h,k):
    gy,gx=np.gradient(h);n=np.stack([-gx*k,gy*k,np.ones_like(h)],-1);n/=np.linalg.norm(n,axis=-1)[...,None];return Image.fromarray(((n*.5+.5)*255).round().astype('uint8'))
if __name__=='__main__':
    Q,M=raster(Tuv,TU,TF,np.c_[P0,sa,sl.astype(float),Nt]);x,y,z,s,sv=[Q[...,i] for i in range(5)];nz=Q[...,7];sv=sv>.5;inn=distance_transform_edt(M);AX=np.abs(x)
    base=np.array([38,42,51.]);n1=noise((S,S),.7,1);n2=noise((S,S),2.2,2);n3=noise((S,S),26,3);C=base*(1+.075*n1+.05*n2+.045*n3)[...,None];h=.10*n1+.16*n2
    # ribbed cuffs and waistband
    ang=np.arctan2(x,z-.25);hemb=(~sv)&(y<ylo+.62);rib=np.cos(ang*150);
    aa=np.zeros((S,S))
    for g_ in'LR':
        a,b=head('lowerarm01.'+g_),head('wrist.'+g_);u=(b-a)/np.linalg.norm(b-a);e1=np.cross(u,[0,0,1.]);e1/=np.linalg.norm(e1);e2=np.cross(u,e1);D_=np.stack([x-a[0],y-a[1],z-a[2]],-1);aa=np.where((x>0)==(g_=='L'),np.arctan2(D_@e2,D_@e1),aa)
    cf=sv&(s>.865);ribs=np.where(hemb,rib,np.where(cf,np.cos(aa*46),0));C*=(1+.13*ribs)[...,None];h+=.55*ribs;C[hemb|cf]*=.86
    def line(d,w):return np.exp(-(d/w)**2)
    for d in(np.where(~sv,y-(ylo+.62),9),np.where(sv,s-.865,9)*5.2):k=line(d,.03);C*=(1-.45*k)[...,None];h-=1.3*k
    # sewn seams at the edge of every fabric panel
    st=(np.sin((x*3+y*5+z*4)*9)>-.2)
    for r in(7,13):
        k=line(inn-r,1.0)*st*M*~(hemb|cf);C=C*(1-.0*k[...,None])+k[...,None]*np.array([20,21,23]);h+=.7*k
    k=line(inn-2,2.2)*M;C*=(1-.35*k)[...,None];h-=.9*k
    # gold stripes round the sleeves
    gold=np.array([214,160,58.]);wob=.0025*n3
    for c0,w in((.300,.020),(.365,.020),(.640,.013),(.685,.013)):
        d=np.abs(s+wob*.4-c0)*5.17;w2=w*5.17;k=(sv*sm(w2+.012,w2-.012,d));tw=.86+.10*np.sin((x*7-y*5+z*9)*9)+.06*n1;C=C*(1-k[...,None])+gold*(k*tw)[...,None];h+=1.0*k+.35*k*np.sin((x*7-y*5+z*9)*9);h-=.5*line(d-w2,.02)*sv
    # front pocket
    fr=(~sv)&(nz>.1);p=pocket(x,y);k=line(p,.035)*fr;C*=(1-.55*k)[...,None];h+=np.where(fr,2.6*sm(-.05,.05,p),0);dash=(np.sin((x*6+y*9)*8)>-.25)
    for o_ in(.09,.15):k=line(p-o_,.013)*fr*dash;C+=k[...,None]*30;h+=.6*k
    # lightning logo, stitched on the chest
    bolt=np.array([(.10,.62),(-.26,-.06),(-.02,-.06),(-.16,-.62),(.28,.12),(.03,.12),(.24,.62)])*.62+[.98,5.05]
    im=Image.new('L',(800,800));ImageDraw.Draw(im).polygon([tuple(((q-[.98,5.05])*[1,-1]*500+400)) for q in bolt],fill=255);sd=np.array(im)>0;sd=distance_transform_edt(sd)-distance_transform_edt(~sd);v=map_coordinates(sd,[(-(y-5.05)*500+400),((x-.98)*500+400)],order=1,mode='nearest')/500
    k=fr*sm(-.006,.012,v);tw=.9+.14*np.sin((x*1.0+y*2.2)*62);C=C*(1-k[...,None])+gold*1.06*(k*tw)[...,None];h+=1.6*k+.7*k*np.sin((x+y*2.2)*62);C*=(1-.5*(line(v+.012,.012)*fr))[...,None]
    # paint past the edges so seams never show
    ix=distance_transform_edt(~M,return_distances=False,return_indices=True);C=C[ix[0],ix[1]];h=h[ix[0],ix[1]]
    Image.fromarray(C.clip(0,255).astype('uint8')).save('site/top.webp',quality=86,method=6);nrm(h,.55).save('site/topn.webp',quality=86,method=6)
    # jeans: same denim, dyed almost black
    a=np.array(Image.open(D+'clothes/male_casualsuit02/male_casualsuit02_diffuse.png').convert('RGB'),float);l=a.mean(-1)/255;q=np.stack([l*.30+.035,l*.315+.038,l*.36+.048],-1)*255;q=q[840:2010,:1600];o_=np.zeros((2048,2048,3),'uint8')+18;o_[840:2010,:1600]=q.clip(0,255);Image.fromarray(o_).save('site/jeans.webp',quality=84,method=6)
    # shoes: red and white
    a=np.array(Image.open(D+'clothes/shoes05/shoes05_diffuse.png').convert('RGB'),float);mx,mn=a.max(-1),a.min(-1);grn=(a[...,1]>a[...,0]+18)&(a[...,1]>a[...,2]+18);l=a.mean(-1);wh=sm(95,150,l)*(mx-mn<60)
    b=a.copy();b[grn]=np.stack([l*1.5,l*.22,l*.2],-1)[grn];Y=np.arange(1024)[:,None]/1024;dk=(l<75)&(Y>.30)&(Y<.93);b[dk]=np.stack([l*2.3+58,l*.35+8,l*.35+10],-1)[dk];b[900:1024,775:]=a[900:1024,775:]*.25
    Image.fromarray(b.clip(0,255).astype('uint8')).save('site/shoes.webp',quality=88,method=6)
    n4=lambda sc,sd:gaussian_filter(np.random.default_rng(sd).normal(0,1,(512,512)),sc,mode='wrap')
    q=[a/a.std() for a in(n4(.7,1),n4(2.2,2),n4(20,3))];Image.fromarray((np.array([35,38,47.])*(1+.075*q[0]+.05*q[1]+.05*q[2])[...,None]).clip(0,255).astype('uint8')).save('site/fleece.webp',quality=88,method=6)
    # small repeating weaves for close-ups: jersey knit, and wool for the cape
    n=256;yy,xx=np.mgrid[0:n,0:n]/n;kn=np.abs(np.sin((xx*16+.18*np.abs(((yy*22)%1)-.5))*np.pi*1))**.6*.8+.35*np.cos(((yy*22)+np.abs(((xx*16)%1)-.5)*1.3)*2*np.pi)+.16*noise((n,n),1,5);nrm(kn,1.5).save('site/knit.webp',quality=90)
    wv=np.sin((xx*32+yy*32)*2*np.pi)*.5+.4*np.sin((xx*32-yy*32)*2*np.pi*.5)+.35*noise((n,n),1.2,6);nrm(wv,1.1).save('site/wool.webp',quality=90)
    # skin pores
    pr=np.zeros((512,512));rng=np.random.default_rng(1);p_=rng.integers(0,512,(5200,2));np.add.at(pr,(p_[:,0],p_[:,1]),rng.uniform(.4,1,5200));h=-gaussian_filter(pr,1.5,mode='wrap')*9+.10*noise((512,512),1.2,7)+.16*noise((512,512),5,8);nrm(h,1.6).save('site/pores.webp',quality=90)
