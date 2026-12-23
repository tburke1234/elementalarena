import sys;sys.path.insert(0,'.')
from lib import *
from PIL import Image,ImageDraw,ImageFilter
c=B['coord'].copy()
def t(n,w):target(c,n,w)
t('macrodetails/caucasian-male-young',1);t('macrodetails/universal-male-young-averagemuscle-averageweight',.45);t('macrodetails/universal-male-young-maxmuscle-averageweight',.55)
FACE=[('chin/chin-jaw-drop-decr',.15),('chin/chin-width-incr',.25),('chin/chin-prominent-incr',.25),('cheek/l-cheek-bones-incr',.35),('cheek/r-cheek-bones-incr',.35),('cheek/l-cheek-volume-decr',.35),('cheek/r-cheek-volume-decr',.35),('nose/nose-width2-decr',.3),('nose/nose-point-width-decr',.3),('nose/nose-hump-incr',.12),('mouth/mouth-lowerlip-volume-incr',.2),('mouth/mouth-angles-up',.45),('eyebrows/eyebrows-trans-forward',.25),('eyebrows/eyebrows-angle-up',.3),('eyes/l-eye-scale-decr',.12),('eyes/r-eye-scale-decr',.12),('head/head-oval',.3),('head/head-fat-decr',.2),('neck/neck-scale-horiz-incr',.15),('asym/asym-nose-1-l',.12),('asym/asym-mouth-1-r',.15),('asym/asym-brown-1-l',.2)]
for n,w in FACE:
    if 'targets/'+n+'.index' in T:t(n,w)
    else:print('no target',n)
# ---- bones
sk=json.load(open(D+'rigs/default.mhskel'));wt=json.load(open(D+'rigs/default_weights.mhw'))['weights']
KEEP=re.compile(r'^(root|spine|neck|head|jaw|eye\.|orbicularis|clavicle|shoulder|upperarm|lowerarm|wrist|metacarpal|finger|pelvis|upperleg|lowerleg|foot|toe1-1)')
par={}
for b,v in sk['bones'].items():
    p=v['parent'];par[b]=p
def up(b):
    while b and not KEEP.match(b):b=par[b]
    return b
bones=[]
def walk(b):
    if KEEP.match(b):bones.append(b)
    for x in sk['bones']:
        if par[x]==b:walk(x)
for b in sk['bones']:
    if par[b] is None:walk(b)
bi={b:i for i,b in enumerate(bones)};print(len(bones),'bones')
head=lambda b,k='head':c[sk['joints'][sk['bones'][b][k]]].mean(0)
W=np.zeros((len(c),len(bones)))
for b,l in wt.items():
    u=b
    if b.startswith('toe'):u='toe1-1'+b[-2:]
    u=up(u)
    if l:
        a=np.array(l);np.add.at(W[:,bi[u]],a[:,0].astype(int),a[:,1])
W/=np.maximum(W.sum(1),1e-9)[:,None]
floor=None
# ---- pieces
def fitw(o):
    w=np.abs(o['w'])+1e-6;w/=w.sum(1)[:,None];return (W[o['ref']]*w[:,:,None]).sum(1)
def piece(path):
    n=load(D+path+'.npz');o=mhclo(D+path+'.mhclo');F,U=quads(n);tc=n['texco'].astype(float);return fit(o,c).astype(float),F,U,tc,fitw(o),o
def comp(F,n):
    p=list(range(n))
    def f(a):
        while p[a]!=a:p[a]=p[p[a]];a=p[a]
        return a
    for q in F:
        r=f(q[0])
        for v in q[1:]:p[f(v)]=r
    return np.array([f(i) for i in range(n)])
P,F,U,uv,A,o=piece('clothes/male_casualsuit02/male_casualsuit02');k=comp(F,len(P));rs=np.unique(k);top=max(rs,key=lambda r:P[k==r][:,1].max());ft=k[F[:,0]]==top
cloth=dict(top=(P,F[ft],U[ft],uv,A),jeans=(P,F[~ft],U[~ft],uv,A))
P2,F2,U2,uv2,A2,o2=piece('clothes/shoes05/shoes05')
dele=set(o['delete'])|set(o2['delete'])
fm=B['group']==groups().index('body');bf=B['fvert'].astype(int);bu=B['fuvs'].astype(int);d=np.zeros(len(c),bool);d[list(dele)]=True
m=fm&~d[bf].all(1);HEAD=(c.astype(float),bf[m],bu[m],B['texco'].astype(float),W)
OUT={}
def emit(name,part,sub=1,fl=None):
    P,F,U,uv,A=part;P,F,A,_=compact(P,F,A);uu,ui=np.unique(U,return_inverse=True);U=ui.reshape(U.shape);uv=uv[uu]
    for _ in range(sub):P,F,U,uv,A=subdiv(P,F,U,uv,A)
    N=normals(P,F);pr=np.stack([F.reshape(-1),U.reshape(-1)],1);key,ix=np.unique(pr,axis=0,return_inverse=True);ix=ix.reshape(-1,4)
    tri=np.concatenate([ix[:,[0,1,2]],ix[:,[0,2,3]]]);tri=tri[(tri[:,0]!=tri[:,1])&(tri[:,1]!=tri[:,2])&(tri[:,0]!=tri[:,2])]
    OUT[name]=dict(p=P[key[:,0]],n=N[key[:,0]],u=uv[key[:,1]],w=A[key[:,0]],t=tri);print(name,len(key),'verts',len(tri),'tris')
EXTRA={}
def write(dst):
    fy=min(v['p'][:,1].min() for v in OUT.values());off=np.array([0,-fy,0]);man={'bones':[],'mesh':{}};buf=bytearray()
    def put(a):
        while len(buf)%4:buf.append(0)
        s=len(buf);buf.extend(a.tobytes());return s
    for b in bones:man['bones'].append([b,bi[up(par[b])] if par[b] else -1,[round(float(x),4) for x in (head(b)+off)/10]])
    for k,v in OUT.items():
        p=(v['p']+off)/10;lo=p.min(0);hi=p.max(0);q=np.round((p-lo)/(hi-lo)*65535).astype(np.uint16)
        ix=np.argsort(-v['w'],1)[:,:4];w=np.take_along_axis(v['w'],ix,1);w/=np.maximum(w.sum(1),1e-9)[:,None];wb=np.round(w*255).astype(int);wb[:,0]+=255-wb.sum(1)
        u=v['u'];ul=u.min(0);uh=u.max(0)
        man['mesh'][k]=dict(nv=len(p),nt=len(v['t']),lo=lo.round(5).tolist(),hi=hi.round(5).tolist(),ul=ul.round(5).tolist(),uh=uh.round(5).tolist(),p=put(q),n=put(np.round(v['n']*32767).astype(np.int16)),u=put(np.round((u-ul)/(uh-ul)*65535).astype(np.uint16)),j=put(ix.astype(np.uint8)),w=put(wb.astype(np.uint8)),t=put(v['t'].astype(np.uint16 if len(p)<65536 else np.uint32)),big=int(len(p)>=65536))
        for x in v.get('ex',{}):man['mesh'][k][x]=put(v['ex'][x])
        for x in('ao','ed'):
            if x in v:man['mesh'][k][x]=put(np.round(v[x].clip(0,1)*255).astype(np.uint8) if x=='ao' else v[x].astype(np.float32)/10)
    man.update(EXTRA(off) if callable(EXTRA) else EXTRA);json.dump(man,open(dst+'/guy.json','w'),separators=(',',':'));open(dst+'/guy.bin','wb').write(buf);print('bin',len(buf)//1024,'KB','height',max(v['p'][:,1].max() for v in OUT.values())/10-fy/10)
