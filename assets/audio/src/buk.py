import math, random, struct
from array import array
SEED=1
random.seed(SEED)
SR=48000
N=int(SR*1.2)
L=array("d",[0.0])*N
ph=0.0
ph2=0.0
lp=0.0
for i in range(N):
    t=i/SR
    # pitch glide 104->66 over 1.2s (fast-ish curve)
    f=66+(104-66)*math.exp(-t/0.35)
    ph+=2*math.pi*f/SR
    ph2+=2*math.pi*f*1.59/SR
    att=min(1,t/0.003)
    body=math.sin(ph)*math.exp(-t/0.28)
    over=math.sin(ph2)*0.3*math.exp(-t/0.08)
    sub=math.sin(2*ph)*0.25*math.exp(-t/0.12)
    n=random.uniform(-1,1)
    lp+=0.25*(n-lp)
    thump=lp*0.8*math.exp(-t/0.012)
    rel=min(1,(N-i)/(SR*0.05))
    L[i]=(body+over+sub+thump)*att*rel
pk=max(abs(x) for x in L)
d=bytearray()
for x in L:
    v=int(x/pk*0.7*32767)
    d+=struct.pack("<hh",v,v)
h=b"RIFF"+struct.pack("<I",36+len(d))+b"WAVEfmt "+struct.pack("<IHHIIHH",16,1,2,SR,SR*4,4,16)+b"data"+struct.pack("<I",len(d))
open("out.wav","wb").write(h+bytes(d))