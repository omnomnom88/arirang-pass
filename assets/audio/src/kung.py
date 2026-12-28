import math, random, struct
SEED = 22
random.seed(SEED)
SR = 48000
N = int(SR*0.8)
L = [0.0]*N
ph = 0.0
ph2 = 0.0
lp = 0.0
for i in range(N):
    t = i/SR
    # pitch fall 142 -> 92 Hz over 0.8s (exponential-ish shape)
    f = 92 + 50*math.exp(-t/0.25)
    f = 92 + (f-92)*(1 - t/0.8*0.0)
    ph += 2*math.pi*f/SR
    # membrane modes: fundamental, inharmonic ~1.5x, ~2.3x with faster decay
    s = math.sin(ph)*math.exp(-t/0.28)
    s += 0.3*math.sin(1.5*ph+0.5)*math.exp(-t/0.09)
    s += 0.12*math.sin(2.3*ph)*math.exp(-t/0.05)
    # soft leather thud: low-passed noise
    n = random.uniform(-1, 1)
    lp += 0.15*(n-lp)
    s += 0.5*lp*math.exp(-t/0.012)
    a = min(1, t/0.003)
    r = min(1, (0.8-t)/0.04)
    L[i] = s*a*max(0, r)
pk = max(abs(x) for x in L)
d = bytearray()
for x in L:
    v = int(x/pk*0.7*32767)
    d += struct.pack('<hh', v, v)
h = b'RIFF'+struct.pack('<I', 36+len(d))+b'WAVEfmt '+struct.pack('<IHHIIHH', 16,1,2,SR,SR*4,4,16)+b'data'+struct.pack('<I', len(d))
open('out.wav','wb').write(h+d)
