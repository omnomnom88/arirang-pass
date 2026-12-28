import math, random, struct
from array import array
SEED=1
random.seed(SEED)
SR=48000
N=SR*3
f0=493.88
buf=array("d",[0.0])*N
# gayageum: silk string pluck, bright attack, slightly inharmonic partials
partials=[(1,1.0,1.6),(2.0,0.55,2.4),(3.0,0.4,3.2),(4.01,0.25,4.5),(5.02,0.15,6),(6.03,0.1,8),(7.05,0.06,10)]
for i,(r,a,d) in enumerate(partials):
    w=2*math.pi*f0*r/SR
    # slight detune pair for beating
    for det,g in ((1.0,0.6),(1.0017,0.4)):
        ww=w*det
        ph=random.random()*0.3
        k=math.exp(-d/SR)
        env=a*g
        for n in range(N):
            if env<1e-5: break
            buf[n]+=env*math.sin(ph+ww*n)
            env*=k
# pluck noise transient (bandpassed-ish)
lp=0.0
for n in range(int(0.02*SR)):
    x=random.uniform(-1,1)
    lp+=0.5*(x-lp)
    buf[n]+=(x-lp)*0.5*math.exp(-n/(0.004*SR))
# attack ramp 2ms and release
for n in range(96): buf[n]*=n/96
for n in range(SR//5): buf[N-1-n]*=n/(SR//5)
pk=max(abs(x) for x in buf)
s=0.7/pk
d=bytearray()
for x in buf:
    v=int(x*s*32767)
    d+=struct.pack("<hh",v,v)
h=b"RIFF"+struct.pack("<I",36+len(d))+b"WAVEfmt "+struct.pack("<IHHIIHH",16,1,2,SR,SR*4,4,16)+b"data"+struct.pack("<I",len(d))
open("out.wav","wb").write(h+bytes(d))