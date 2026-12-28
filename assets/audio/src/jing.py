import math, random, struct
from array import array
SEED=303
random.seed(SEED)
SR=48000
N=6*SR
F0=147.0
L=array("d",[0.0])*N
R=array("d",[0.0])*N
# different recipe: partial set, amplitude-modulated shimmer, brighter mallet, wide stereo
parts=[(0.5,0.35,2.2),(1.0,1.0,3.0),(1.33,0.4,2.4),(1.72,0.5,2.0),(2.38,0.45,1.7),(2.91,0.3,1.4),(3.64,0.25,1.1),(4.83,0.15,0.8),(6.17,0.1,0.6),(7.6,0.06,0.45)]
for i,(r,a,tau) in enumerate(parts):
    f=F0*r
    for ch,buf in ((0,L),(1,R)):
        fd=f+(0.35+0.5*i)*(1 if ch==0 else -1)*0.5
        ph=random.random()*6.283
        mr=0.4+0.37*i; mp=random.random()*6.283
        md=0.25 if i>0 else 0.1
        g=a*0.5
        k=math.exp(-1/(tau*SR))
        env=1.0
        w=2*math.pi*fd/SR
        wm=2*math.pi*mr/SR
        for n in range(N):
            if env<1e-5: break
            at=min(1.0,n/(0.006*SR))
            s=math.sin(ph+w*n)*(1-md+md*math.sin(mp+wm*n))
            buf[n]+=g*env*at*s
            env*=k
# mallet thump
lp=0.0
for n in range(int(0.05*SR)):
    e=math.exp(-n/(0.012*SR))*min(1,n/(0.003*SR))
    lp+=0.15*(random.uniform(-1,1)-lp)
    L[n]+=0.4*lp*e; R[n]+=0.4*lp*e
fade=SR
for n in range(fade):
    g=n/(fade-1)
    L[N-1-n]*=g; R[N-1-n]*=g
pk=max(max(map(abs,L)),max(map(abs,R)))
sc=0.7/pk
d=array("h",[0])*(2*N)
for n in range(N):
    d[2*n]=int(L[n]*sc*32767); d[2*n+1]=int(R[n]*sc*32767)
with open("out.wav","wb") as f:
    db=d.tobytes()
    f.write(b"RIFF"+struct.pack("<I",36+len(db))+b"WAVEfmt "+struct.pack("<IHHIIHH",16,1,2,SR,SR*4,4,16)+b"data"+struct.pack("<I",len(db))+db)
