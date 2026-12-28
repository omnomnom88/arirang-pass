import math, random, struct
from array import array
SEED=1
random.seed(SEED)
SR=48000
N=SR*3
f0=440.0
buf=array("d",[0.0])*N
# gayageum: silk string, plucky bright attack, warm sustain, slight inharmonicity
parts=[]
for h in range(1,15):
    fr=f0*h*math.sqrt(1+0.0002*h*h)
    amp=1.0/(h**1.1)
    if h%7==0: amp*=0.5
    dec=1.1+0.9/h**0.5  # seconds-ish time constant
    dec=1.4/(1+0.25*(h-1))+0.12
    parts.append((fr,amp,dec))
for fr,amp,dec in parts:
    w=2*math.pi*fr/SR
    k=math.exp(-1/(dec*SR))
    a=amp; ph=0.0
    c=2*math.cos(w); s1=math.sin(-w); s2=math.sin(-2*w)
    for i in range(N):
        s=c*s1-s2; s2=s1; s1=s
        buf[i]+=a*s
        a*=k
        if a<1e-5: break
# pluck noise transient
lp=0.0
for i in range(int(0.02*SR)):
    n=random.uniform(-1,1)
    lp+=0.5*(n-lp)
    buf[i]+=0.35*(n-lp)*math.exp(-i/(0.003*SR))
# pitch drop at attack is subtle; skip. fade in/out
for i in range(int(0.002*SR)): buf[i]*=i/(0.002*SR)
for i in range(int(0.1*SR)): buf[N-1-i]*=i/(0.1*SR)
pk=max(abs(x) for x in buf)
g=0.7/pk
d=array("h",[0])*(2*N)
for i in range(N):
    v=int(buf[i]*g*32767)
    d[2*i]=v;d[2*i+1]=v
b=d.tobytes()
with open("out.wav","wb") as f:
    f.write(b"RIFF"+struct.pack("<I",36+len(b))+b"WAVEfmt "+struct.pack("<IHHIIHH",16,1,2,SR,SR*4,4,16)+b"data"+struct.pack("<I",len(b))+b)
