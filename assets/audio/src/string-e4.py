import math, random, struct
from array import array
SEED=1
random.seed(SEED)
SR=48000
N=SR*3
f0=329.63
buf=array("d",[0.0])*N
# plucked silk string: inharmonic slight partials, higher decay faster
parts=[]
for h in range(1,15):
    fr=f0*h*math.sqrt(1+0.0003*h*h)
    amp=(1.0/h)*(0.6+0.4*math.cos(h*0.9))**1 
    dec=1.6+0.5*h  # decay rate per sec
    parts.append((fr,abs(amp),dec,random.random()*6.28))
for fr,amp,dec,ph in parts:
    w=2*math.pi*fr/SR
    k=math.exp(-dec/SR)
    a=amp
    # slow decay for fundamental
    s=math.sin(ph) if False else 0.0
    c=math.cos(0.0); 
    # recurrence oscillator
    y1=math.sin(-w+0.0); y2=math.sin(-2*w)
    cw=2*math.cos(w)
    for i in range(N):
        y=cw*y1-y2
        y2=y1;y1=y
        a*=k
        if a<1e-5: break
        buf[i]+=a*y
# attack noise pluck
lp=0.0
for i in range(int(0.02*SR)):
    e=math.exp(-i/(0.004*SR))
    n=random.uniform(-1,1)
    lp+=0.3*(n-lp)
    buf[i]+=0.5*e*lp
# attack ramp 2ms
for i in range(96): buf[i]*=i/96
for i in range(2400): buf[N-1-i]*=i/2400
m=max(abs(x) for x in buf)
g=0.7/m
d=array("h",[int(x*g*32767) for x in buf])
fr=bytearray()
for x in d: fr+=struct.pack("<hh",x,x)
with open("out.wav","wb") as f:
    f.write(b"RIFF"+struct.pack("<I",36+len(fr))+b"WAVEfmt "+struct.pack("<IHHIIHH",16,1,2,SR,SR*4,4,16)+b"data"+struct.pack("<I",len(fr))+fr)
