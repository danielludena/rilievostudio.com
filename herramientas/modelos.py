"""Esculpe las figuras 3D de la web de Rilievo Studio y las guarda en assets/3d/*.js
Uso: pip install numpy scikit-image scipy && python3 herramientas/modelos.py assets/3d
Cada figura es una suma suave de formas simples (SDF). Unidades: ~2 de alto, base en y=0, mira hacia +z."""
import sys, base64, json, numpy as np
from skimage.measure import marching_cubes

def hexa(h, brillo=0): h=h.lstrip('#'); return np.array([int(h[i:i+2],16) for i in (0,2,4)]+[int(brillo*255)],float)
CREMA,MORADO,CAFE,NOCHE,ORO,BLANCO=hexa('#F1E6CF'),hexa('#8458B3'),hexa('#8A5636'),hexa('#1C1622',1),hexa('#E0A63A',.5),hexa('#F7F3EA')
LILA,ROSA,VERDE,TIERRA=hexa('#BFA0DC'),hexa('#EE8E9C'),hexa('#4F8F5B'),hexa('#4A3326')
V=np.array
def rot(p,ax,g):
    a=np.radians(g); c,s=np.cos(a),np.sin(a); x,y,z=p[...,0],p[...,1],p[...,2]
    if ax=='x': return np.stack([x,c*y+s*z,-s*y+c*z],-1)
    if ax=='y': return np.stack([c*x-s*z,y,s*x+c*z],-1)
    return np.stack([c*x+s*y,-s*x+c*y,z],-1)
def elip(p,c,r,giros=()):
    q=p-V(c)
    for ax,g in giros: q=rot(q,ax,g)
    r=V(r); k0=np.linalg.norm(q/r,axis=-1); k1=np.linalg.norm(q/(r*r),axis=-1)
    return k0*(k0-1)/np.maximum(k1,1e-6)
def caps(p,a,b,ra,rb=None):
    rb=ra if rb is None else rb; a,b=V(a),V(b); ab=b-a
    t=np.clip(((p-a)@ab)/(ab@ab),0,1); return np.linalg.norm(p-a-t[...,None]*ab,axis=-1)-(ra+(rb-ra)*t)
def cil(p,y0,y1,r,red):
    d=np.stack([np.hypot(p[...,0],p[...,2])-r+red,np.abs(p[...,1]-(y0+y1)/2)-(y1-y0)/2+red],-1)
    return np.minimum(d.max(-1),0)+np.linalg.norm(np.maximum(d,0),axis=-1)-red
def toro(p,c,R,r,giros=(),esc=1):
    q=p-V(c)
    for ax,g in giros: q=rot(q,ax,g)
    return np.hypot(np.hypot(q[...,0],q[...,2]/esc)-R,q[...,1])-r
def caja(p,c,b,r,giros=()):
    q=p-V(c)
    for ax,g in giros: q=rot(q,ax,g)
    d=np.abs(q)-V(b)+r; return np.linalg.norm(np.maximum(d,0),axis=-1)+np.minimum(d.max(-1),0)-r

class Figura:
    def __init__(s,p): s.p=p; s.d=np.full(p.shape[:-1],9.); s.col=np.zeros(p.shape[:-1]+(4,))
    def mas(s,d,color,k=.0,kc=None):
        """une una forma: k suaviza la geometría, kc el borde de color"""
        kc=max(k*.35,.006) if kc is None else kc
        m=np.clip(.5+.5*(s.d-d)/kc,0,1)[...,None]; s.col=s.col*(1-m)+color*m
        if k: h=np.clip(.5+.5*(s.d-d)/k,0,1); s.d=s.d*(1-h)+d*h-k*h*(1-h)
        else: s.d=np.minimum(s.d,d)
    def menos(s,d,k,color=None):
        h=np.clip(.5-.5*(s.d+d)/k,0,1); s.d=s.d*(1-h)-d*h+k*h*(1-h)
        if color is not None: m=np.clip(1-(d-.0)/.012,0,1)[...,None]; s.col=s.col*(1-m)+color*m
    def pinta(s,d,color,k=.02): m=np.clip(.5-d/k,0,1)[...,None]; s.col=s.col*(1-m)+color*m
par=lambda f:[f(1),f(-1)]

def perro(p):
    f=Figura(p); A=hexa('#F3E7D0')
    f.mas(caps(p,(0,.42,-.2),(0,.94,.06),.43,.33),A)
    for s in (1,-1):
        f.mas(elip(p,(s*.33,.33,-.04),(.2,.31,.36),[('x',-12)]),A,.09)
        f.mas(caps(p,(s*.19,.9,.16),(s*.2,.14,.33),.135,.105),A,.07)
        f.mas(elip(p,(s*.2,.1,.4),(.135,.1,.18)),A,.05)
        f.mas(elip(p,(s*.42,.09,.24),(.125,.09,.21),[('y',s*14)]),A,.05)
    f.mas(caps(p,(0,.3,-.58),(.1,.52,-.8),.1,.085),A,.08); f.mas(caps(p,(.1,.52,-.8),(.2,.8,-.76),.085,.06),CAFE,.05,.06)
    f.mas(caps(p,(0,1.0,.06),(0,1.25,.12),.27,.27),A,.1)
    f.mas(elip(p,(0,1.55,.13),(.43,.4,.39)),A,.09)
    f.mas(elip(p,(0,1.42,.47),(.205,.165,.22)),BLANCO,.09,.05)
    f.mas(elip(p,(0,1.31,.42),(.13,.08,.15)),BLANCO,.05,.05)
    f.pinta(elip(p,(.21,1.62,.42),(.17,.2,.3)),CAFE,.03)
    f.pinta(elip(p,(-.2,.62,-.5),(.34,.3,.3)),CAFE,.05)
    f.menos(caps(p,(0,1.375,.72),(0,1.345,.69),.012),.02,CAFE)
    for s in (1,-1): f.menos(caps(p,(0,1.35,.69),(s*.11,1.36,.62),.011),.018,CAFE)
    for s in (1,-1):
        f.mas(caps(p,(s*.33,1.8,.05),(s*.47,1.62,.08),.1,.13),CAFE,.06)
        f.mas(elip(p,(s*.5,1.45,.1),(.085,.27,.185),[('z',s*10)]),CAFE,.06)
    f.mas(cil(p,-.17,.015,.93,.05),MORADO,0)
    extra=[esfera((s*.17,1.585,.465),(.068,.078,.05),NOCHE,[('y',s*16)]) for s in (1,-1)]
    extra+=[esfera((0,1.5,.665),(.092,.066,.055),NOCHE),anillo((0,1.13,.1),.285,.045,MORADO,-8),esfera((0,1.03,.405),(.062,.062,.025),ORO),anillo((0,-.085,0),.92,.022,ORO,0,120)]
    return f,extra

def astronauta(p):
    f=Figura(p); A=hexa('#F2ECDF')
    f.mas(caps(p,(0,.62,0),(0,.88,0),.33,.3),A)
    f.mas(caja(p,(0,.86,-.33),(.27,.34,.15),.1),MORADO,.02)
    for s in (1,-1):
        f.mas(caps(p,(s*.17,.55,0),(s*.19,.2,.02),.165,.155),A,.05)
        f.mas(elip(p,(s*.2,.11,.07),(.17,.12,.25)),MORADO,.03)
    f.mas(caps(p,(.3,.98,0),(.62,1.12,.06),.125,.115),A,.07); f.mas(caps(p,(.62,1.12,.06),(.74,1.44,.12),.115,.105),A,.03)
    f.mas(elip(p,(.765,1.55,.14),(.125,.14,.12)),MORADO,.03); f.mas(caps(p,(.68,1.52,.17),(.6,1.6,.2),.045),MORADO,.03)
    f.mas(caps(p,(-.3,.98,0),(-.52,.74,.1),.125,.115),A,.07); f.mas(caps(p,(-.52,.74,.1),(-.42,.52,.27),.115,.105),A,.03)
    f.mas(elip(p,(-.39,.45,.32),(.12,.125,.13)),MORADO,.03)
    f.mas(elip(p,(0,1.5,.02),(.5,.47,.47)),A,.03)
    for s in (1,-1): f.mas(caps(p,(s*.47,1.5,0),(s*.54,1.5,0),.13),MORADO,.02)
    f.menos(elip(p,(0,1.5,.4),(.37,.31,.19)),.03)
    f.mas(caja(p,(0,.86,.29),(.17,.11,.07),.03),LILA,.01)
    f.mas(caps(p,(.2,1.12,-.36),(.22,2.02,-.3),.014),ORO); f.mas(elip(p,(.22,2.04,-.3),(.05,.05,.05)),ORO)
    f.mas(cil(p,-.17,.015,.86,.05),hexa('#33283F'),0)
    for (x,z,r) in [(.55,.35,.12),(-.62,.12,.09),(-.45,-.5,.13),(.5,-.45,.08),(-.05,.68,.07)]:
        f.menos(elip(p,(x,.05,z),(r,.06,r)),.03)
    extra=[esfera((0,1.5,.27),(.385,.325,.2),NOCHE),anillo((0,1.11,.0),.27,.05,MORADO,0)]
    extra+=[esfera((-.08+i*.08,.88,.36),(.026,.026,.015),c) for i,c in enumerate([ROSA,ORO,MORADO])]
    return f,extra

def cactus(p):
    f=Figura(p); r=np.hypot(p[...,0],p[...,2]); t=np.arctan2(p[...,2],p[...,0]); y=p[...,1]
    def pencas(d,eje,n,amp): return d+amp*np.abs(np.sin(n*eje/2))
    h=np.clip(y/.86,0,1); R=.46+.2*np.sin(h*2.35)-.03*h
    f.mas((np.maximum(np.abs(r-R*(1+.075*np.cos(9*(t+h*1.05))))-.055,np.abs(y-.43)-.41)-.012)*.72,MORADO)
    f.mas(np.maximum(r-.58,np.abs(y-.62)-.1)*.8,TIERRA,0); f.mas(np.maximum(r-.46,np.abs(y-.06)-.05)*.8,MORADO,0)
    f.mas(pencas(caps(p,(0,.7,0),(0,1.66,0),.27,.25),t,11,.035)*.85,VERDE,.0)
    for s,y0,y1,x in ((1,1.12,1.6,.5),(-1,1.0,1.34,.47)):
        q=np.arctan2(p[...,2],p[...,0]-s*x)
        f.mas(caps(p,(s*.2,y0,0),(s*(x-.03),y0+.05,0),.115),VERDE,.03)
        f.mas(pencas(caps(p,(s*x,y0+.06,0),(s*x,y1,0),.135,.125),q,8,.02)*.85,VERDE,.04)
    for c,e in (((0,1.94,0),1),((.5,1.74,0),.72)):
        for k in range(6):
            a=k*np.pi/3; f.mas(elip(p,(c[0]+.085*e*np.cos(a),c[1]+.02,c[2]+.085*e*np.sin(a)),(.085*e,.05*e,.055*e),[('y',np.degrees(a)),('z',28)]),ROSA,.012)
        f.mas(elip(p,(c[0],c[1]+.045*e,c[2]),(.045*e,.045*e,.045*e)),ORO,.004)
    return f,[]

def esfera(c,r,color,giros=(),n=22):
    u,v=np.meshgrid(np.linspace(0,2*np.pi,2*n+1),np.linspace(0,np.pi,n+1)); P=np.stack([np.sin(v)*np.cos(u),np.cos(v),np.sin(v)*np.sin(u)],-1)*V(r)
    for ax,g in giros: P=rot(P,ax,-g)
    return rejilla(P+V(c),color)
def anillo(c,R,r,color,inc,n=56,m=12):
    u,v=np.meshgrid(np.linspace(0,2*np.pi,n+1),np.linspace(0,2*np.pi,m+1)); P=np.stack([(R+r*.6*np.cos(v))*np.cos(u),r*np.sin(v),(R+r*.6*np.cos(v))*np.sin(u)],-1)
    return rejilla(rot(P,'x',inc)+V(c),color)
def rejilla(P,color):
    a,b=P.shape[:2]; I=np.arange(a*b).reshape(a,b); q=[I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]]
    T=np.concatenate([np.stack([q[0],q[1],q[2]],-1).reshape(-1,3),np.stack([q[0],q[2],q[3]],-1).reshape(-1,3)]); v=P.reshape(-1,3)
    n=np.cross(v[T[:,1]]-v[T[:,0]],v[T[:,2]]-v[T[:,0]]); cen=v.mean(0)
    return v,T,np.tile(color,(len(v),1))

def exporta(nombre,fn,out,paso=.0265,lim=((-1.02,1.02),(-.22,2.16),(-1.02,1.02))):
    ej=[np.arange(a,b+paso,paso) for a,b in lim]; G=np.stack(np.meshgrid(*ej,indexing='ij'),-1).astype(np.float32)
    f,extra=fn(G); v,t,_,_=marching_cubes(f.d,0); t=t[:,::-1]
    i=np.minimum(np.floor(v).astype(int),V(f.d.shape)-2); w=v-i; col=0
    for dx in (0,1):
        for dy in (0,1):
            for dz in (0,1):
                pe=np.prod(np.where([dx,dy,dz],w,1-w),1)[:,None]; col=col+pe*f.col[i[:,0]+dx,i[:,1]+dy,i[:,2]+dz]
    v=v*paso+V([a for a,_ in lim])
    # suavizado de Taubin: quita el escalonado de la malla sin encoger la figura
    from scipy.sparse import coo_matrix, diags
    e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]); A=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(len(v),)*2).tocsr(); A.data[:]=1
    L=diags(1/np.asarray(A.sum(1)).ravel())@A
    for _ in range(5):
        for lam in (.5,-.53): v=v+lam*(L@v-v)
    vol=np.einsum('ij,ij->i',v[t[:,0]],np.cross(v[t[:,1]],v[t[:,2]])).sum()
    if vol<0: t=t[:,::-1]
    for ev,et,ec in extra:
        s=np.einsum('ij,ij->i',ev[et[:,0]]-ev.mean(0),np.cross(ev[et[:,1]]-ev.mean(0),ev[et[:,2]]-ev.mean(0))).sum()
        if s<0: et=et[:,::-1]
        t=np.concatenate([t,et+len(v)]); v=np.concatenate([v,ev]); col=np.concatenate([col,ec])
    # ordena los vértices por uso: así los índices se comprimen mucho mejor
    u,first=np.unique(t.ravel(),return_index=True); orden=u[np.argsort(first)]; inv=np.zeros(len(v),int); inv[orden]=np.arange(len(orden)); t=inv[t]; v=v[orden]; col=col[orden]
    assert len(v)<65536
    mn,mx=v.min(0),v.max(0); pos=np.round((v-mn)/(mx-mn)*65535).astype('<u2'); d=np.diff(t.ravel().astype(np.int64),prepend=0)
    b=lambda a:base64.b64encode(a.tobytes()).decode()
    json_=json.dumps({'min':mn.round(5).tolist(),'max':mx.round(5).tolist(),'pos':b(pos),'ind':b((d&0xffff).astype('<u2')),'col':b(np.clip(col,0,255).round().astype('u1'))})
    open(f'{out}/{nombre}.js','w').write(f'/* Figura 3D generada con herramientas/modelos.py: no se edita a mano */\n(window.FIGURAS=window.FIGURAS||{{}})["{nombre}"]={json_};\n')
    print(nombre,len(v),'vértices',len(t),'triángulos')
if __name__=='__main__':
    for n,fn in (('perro',perro),('astronauta',astronauta),('cactus',cactus)):
        if len(sys.argv)<3 or n in sys.argv[2:]: exporta(n,fn,sys.argv[1])
