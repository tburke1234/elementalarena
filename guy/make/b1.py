from build import *
emit('skin',HEAD,1);emit('top',cloth['top'],1);emit('jeans',cloth['jeans'],1);emit('shoes',(P2,F2,U2,uv2,A2),0)
for n,f,s in[('eyes','eyes/high-poly/high-poly',0),('brows','eyebrows/eyebrow010/eyebrow010',0),('lash','eyelashes/eyelashes01/eyelashes01',0),('hair','hair/short02/short02',0)]:
    q=piece(f);emit(n,q[:5],s)
write('site')
def tex(src,dst,size=None,q=88,fn=None):
    im=Image.open(D+src);im=im.resize((size,size),Image.LANCZOS) if size and im.size[0]!=size else im
    if fn:im=fn(im)
    im.save('site/'+dst,quality=q,**({'method':6} if dst.endswith('webp') else {}))
def mask(im):
    m=Image.new('L',(2048,2048));d=ImageDraw.Draw(m)
    for f in HEAD[2]:d.polygon([(HEAD[3][i][0]*2048,(1-HEAD[3][i][1])*2048) for i in f],fill=255)
    m=m.filter(ImageFilter.MaxFilter(25));return Image.composite(im.convert('RGB'),Image.new('RGB',im.size,(205,160,135)),m)
tex('skins/textures/young_lightskinned_male_diffuse2.png','skin.webp',2048,90,mask)
tex('hair/short02/short02_diffuse.png','hair.webp',2048,88);tex('eyes/materials/brown_eye.png','eye.webp',1024,90);tex('eyebrows/eyebrow010/eyebrow010.png','brow.webp',512,90);tex('eyelashes/eyelashes01/eyelashes01.png','lash.webp',None,90)
tex('clothes/male_casualsuit02/male_casualsuit02_diffuse.png','cloth.webp',2048,88);tex('clothes/male_casualsuit02/male_casualsuit02_normal.png','clothn.webp',2048,90);tex('clothes/shoes05/shoes05_diffuse.png','shoes.webp',1024,88)
