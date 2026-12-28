import math, random, struct
from array import array
SEED = 2
random.seed(SEED)
SR = 48000
N = int(0.3*SR)
L = array("d", [0.0])*N
# modal membrane: higher pitch ~330 Hz, stick-struck wooden rim-like click
modes = [(330,1.0,45),(330*1.59,0.6,60),(330*2.14,0.45,80),(330*2.65,0.3,100),(165,0.4,35)]
ph = [0.0]*len(modes)
lp = 0.0; lp2 = 0.0
for i in range(N):
    t = i/SR
    s = 0.0
    for k,(f,a,d) in enumerate(modes):
        fr = f*(1+0.12*math.exp(-t*60))
        ph[k] += 2*math.pi*fr/SR
        s += a*math.sin(ph[k])*math.exp(-t*d)
    n = random.uniform(-1,1)
    # bandpass-ish noise: highpass minus lowpass
    lp += 0.35*(n-lp)
    hp = n-lp
    lp2 += 0.08*(n-lp2)
    s += 1.4*hp*math.exp(-t*450) + 0.8*lp2*math.exp(-t*120)
    # fades
    if i < 48: s *= i/48
    if i > N-480: s *= (N-i)/480
    L[i] = s
pk = max(abs(x) for x in L)
g = 0.7/pk
d = bytearray()
for x in L:
    v = struct.pack("<h", int(x*g*32767))
    d += v+v
with open("out.wav","wb") as f:
    f.write(b"RIFF"+struct.pack("<I",36+len(d))+b"WAVEfmt "+struct.pack("<IHHIIHH",16,1,2,SR,SR*4,4,16)+b"data"+struct.pack("<I",len(d))+bytes(d))
