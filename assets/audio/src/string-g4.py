import math, random, struct
from array import array
SEED=3
random.seed(SEED)
SR=48000
N=SR*3
F=392.0
L=array("d",[0.0])*N
R=array("d",[0.0])*N
modes=[]
B=0.00012
for h in range(1,21):
    f=F*h*math.sqrt(1+B*h*h)
    amp=(1.0/h)*abs(math.sin(math.pi*h*0.18))+0.01
    dec=0.9+0.28*h*h**0.3
    modes.append((f,amp,dec))
TW=2*math.pi/SR
for i,(f,a,d) in enumerate(modes):
    for det,pan in ((0.0,0.45),(0.35,0.55)):
        ff=f+det*(1 if i%2 else -1)*0.5
        ph=random.random()*0.3
        k=math.exp(-d/SR)
        env=a*0.5
        gl=math.cos(pan*math.pi/2); gr=math.sin(pan*math.pi/2)
        w=ff*TW
        s0=math.sin(ph); s1=math.sin(ph+w)
        c=2*math.cos(w)
        for n in range(N):
            v=s0*env
            L[n]+=v*gl; R[n]+=v*gr
            s0,s1=s1,c*s1-s0
            env*=k
            if env<1e-6: break
y=0.0
for n in range(int(0.02*SR)):
    e=(1-n/(0.02*SR))**2
    y+=0.45*(random.uniform(-1,1)-y)
    L[n]+=y*e*0.25; R[n]+=y*e*0.25
for n in range(int(0.25*SR)):
    e=math.exp(-n/SR*18)
    v=math.sin(2*math.pi*130*n/SR)*e*0.15
    L[n]+=v; R[n]+=v
fade=int(0.3*SR)
for n in range(fade):
    g=n/fade
    L[N-1-n]*=g; R[N-1-n]*=g
for n in range(200):
    L[n]*=n/200; R[n]*=n/200
pk=max(max(abs(x) for x in L),max(abs(x) for x in R))
g=0.7/pk
out=array("h")
for n in range(N):
    out.append(int(L[n]*g*32767)); out.append(int(R[n]*g*32767))
d=out.tobytes()
with open("out.wav","wb") as f:
    f.write(b"RIFF"+struct.pack("<I",36+len(d))+b"WAVEfmt "+struct.pack("<IHHIIHH",16,1,2,SR,SR*4,4,16)+b"data"+struct.pack("<I",len(d))+d)
