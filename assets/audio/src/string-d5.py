import math, random, array, struct
SEED=303
random.seed(SEED)
SR=48000
N=SR*3
f0=587.33
L=array.array("d",[0.0])*N
# modal synthesis: silk string with body resonances, slight stiffness inharmonicity
B=0.0004
parts=[]
for h in range(1,15):
    f=f0*h*math.sqrt(1+B*h*h)
    amp=(1.0/h)*(abs(math.sin(math.pi*h*0.18))+0.15)  # pluck position comb
    dec=1.3+ 0.0*h
    tau=1.1/(1+0.35*(h-1))+0.12
    parts.append((f,amp,tau,random.random()*6.28))
for f,a,tau,ph in parts:
    w=2*math.pi*f/SR
    k=math.exp(-1/(tau*SR))
    env=a
    for i in range(N):
        if env<1e-5: break
        L[i]+=env*math.sin(w*i+ph)
        env*=k
# body thump: short low resonance
w=2*math.pi*210/SR;e=0.25
for i in range(6000):
    L[i]+=e*math.sin(w*i);e*=0.9993
# pluck noise click, lowpassed-differenced
y=0.0
for i in range(300):
    n=random.uniform(-1,1)
    y+=0.5*(n-y)
    L[i]+=0.5*y*math.exp(-i/50)
# attack ramp and end fade
for i in range(60): L[i]*=i/60
for i in range(4800): L[N-1-i]*=i/4800
p=max(abs(x) for x in L)
g=0.7/p
data=array.array("h",[0])*(2*N)
for i in range(N):
    s=int(L[i]*g*32767)
    data[2*i]=s;data[2*i+1]=s
with open("out.wav","wb") as fh:
    d=data.tobytes()
    fh.write(b"RIFF"+struct.pack("<I",36+len(d))+b"WAVEfmt "+struct.pack("<IHHIIHH",16,1,2,SR,SR*4,4,16)+b"data"+struct.pack("<I",len(d))+d)
