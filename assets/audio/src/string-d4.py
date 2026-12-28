import math, random, struct
from array import array
SEED = 303
random.seed(SEED)
SR = 48000
N = SR * 3
F0 = 293.66
buf = array("d", [0.0]) * N
# modal synthesis: slightly inharmonic string with stiffness, plus body resonances
B = 0.0004
modes = []
for h in range(1, 19):
    f = F0 * h * math.sqrt(1 + B * h * h)
    amp = (1.0 / h) * (0.6 + 0.4 * math.cos(h * 0.9)) ** 2
    dec = 1.6 / (1 + 0.35 * h) + 0.15  # seconds time constant
    modes.append((f, amp, dec))
for f, amp, dec in modes:
    k = math.exp(-1.0 / (dec * SR))
    a = amp
    w = 2 * math.pi * f / SR
    ph = random.random() * 0.3
    for i in range(N):
        if a < 1e-5:
            break
        buf[i] += a * math.sin(ph)
        ph += w
        a *= k
# pitch drop at attack: small extra bend partial
a = 0.15
for i in range(int(0.12 * SR)):
    t = i / SR
    f = F0 * (1 + 0.04 * math.exp(-t * 40))
    buf[i] += 0.0
# nail transient: filtered noise
lp = 0.0
for i in range(int(0.02 * SR)):
    n = random.uniform(-1, 1)
    lp += 0.5 * (n - lp)
    buf[i] += (n - lp) * 0.5 * math.exp(-i / (0.004 * SR))
# wooden body thump
ph = 0
for i in range(int(0.25 * SR)):
    t = i / SR
    buf[i] += 0.25 * math.sin(2 * math.pi * 150 * t) * math.exp(-t * 25)
# fade-in/out
for i in range(int(0.002 * SR)):
    buf[i] *= i / (0.002 * SR)
for i in range(int(0.1 * SR)):
    buf[N - 1 - i] *= i / (0.1 * SR)
pk = max(abs(x) for x in buf)
g = 0.7 / pk
out = bytearray()
for x in buf:
    v = int(x * g * 32767)
    out += struct.pack("<hh", v, v)
with open("out.wav", "wb") as f:
    d = bytes(out)
    f.write(b"RIFF" + struct.pack("<I", 36 + len(d)) + b"WAVEfmt " + struct.pack("<IHHIIHH", 16, 1, 2, SR, SR * 4, 4, 16) + b"data" + struct.pack("<I", len(d)) + d)
