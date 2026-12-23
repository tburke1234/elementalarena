from garment import *
import hair,build
OUT.clear();emit('skin',HEAD,1);emit('top',(TP,TF,TU,Tuv,TA),0);emit('jeans',cloth['jeans'],1);emit('shoes',(P2,F2,U2,uv2,A2),0)
for n,f in[('eyes','eyes/high-poly/high-poly'),('brows','eyebrows/eyebrow010/eyebrow010'),('lash','eyelashes/eyelashes01/eyelashes01'),('cap','hair/short02/short02')]:emit(n,piece(f)[:5],0)
H=hood();emit('hood',H,0);OUT['mantle']=mantle();OUT['cord'],OUT['tip']=strings(H);OUT['clasp']=clasps(OUT['mantle']);OUT['hair']=hair.make();cp=OUT['cap'];qp=cp['p'];cp['ao']=(1-sm(.62,.95,qp[:,2])*sm(9.25,9.02,qp[:,1]))*.9
# light-blocking points from every solid piece
rng=np.random.default_rng(0);ep=[];en=[];ea=[]
for k in('skin','top','jeans','shoes','hood','mantle'):
    v=OUT[k];a=v['p'][v['t']];cr=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]);ar=np.linalg.norm(cr,axis=1)/2;n=int(max(200,ar.sum()/.0075));i=rng.choice(len(ar),n,p=ar/ar.sum());w=rng.dirichlet([1,1,1],n);ep.append((a[i]*w[...,None]).sum(1));en.append(cr[i]/np.maximum(2*ar[i],1e-9)[:,None]);ea.append(np.full(n,ar.sum()/n))
v=OUT['cap'];tt=v['t'][v['ao'][v['t']].min(1)>.6];a=v['p'][tt];cr=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]);ar=np.linalg.norm(cr,axis=1)/2;n=int(ar.sum()/.0075);i=rng.choice(len(ar),n,p=ar/ar.sum());ep.append(a[i].mean(1));en.append(cr[i]/np.maximum(2*ar[i],1e-9)[:,None]);ea.append(np.full(n,ar.sum()/n));ep,en,ea=map(np.concatenate,(ep,en,ea));print('ao points',len(ep))
for k in('skin','top','jeans','shoes','hood','mantle','eyes','cord'):v=OUT[k];q_=ao(v['p'],v['n'],ep,en,ea);v['ao']=(q_*1.12).clip(.08,1)**1.25 if k not in('skin','eyes') else 1-(1-(q_*1.15).clip(0,1))*(.7 if k=='skin' else .3);print(k,'ao',v['ao'].mean().round(2),v['ao'].min().round(2))
q,w=capepins(OUT['mantle'],34)
def extra(off):
    ix=np.argsort(-w,1)[:,:4];ww=np.take_along_axis(w,ix,1);ww/=ww.sum(1)[:,None];return dict(pins=[[*map(lambda x:round(float(x),4),(a+off)/10),*map(int,i),*map(lambda x:round(float(x),3),b)] for a,i,b in zip(q,ix,ww)])
build.EXTRA=extra;write('site')
