# Soundtrack for the internet film: a sparse music-box score + effects from the earshot bank + synthesized beds, all timed from cues.json.
# Every time comes from voice/build/<project>/<run>/cues.json (node tools/dump_cues.mjs) and cam_moves.json (node tools/camspeed.mjs), so sound
# follows the picture. With no voice take yet (voice_tight.wav missing in the run's build folder) it builds music, effects and beds only.
# Run with earshot's venv python:  <venv>/python -P tools/mix.py   (project and run: project.json)
# Writes voice/build/<project>/<run>/stems/*.wav, a copy of the mix there, and public/mix.wav (48 kHz stereo: voice centre, instruments and whooshes panned, beds decorrelated).
import json, subprocess, re, sys, wave, os
import numpy as np
from earshot.forge import bank

SR = 48000
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from paths import ROOT, BUILD_DIR
CUE = json.load(open(BUILD_DIR + "/cues.json"))
DUR = CUE["duration"]
N = int(DUR * SR)
os.makedirs(BUILD_DIR + "/stems", exist_ok=True)
rng = np.random.default_rng(11)

def read_wav(p, af=None, ch=1):
    cmd = ["ffmpeg", "-v", "quiet", "-i", p] + (["-af", af] if af else []) + ["-ac", str(ch), "-ar", str(SR), "-f", "f32le", "-"]
    y = np.frombuffer(subprocess.run(cmd, capture_output=True).stdout, np.float32).astype(np.float64)
    return y.reshape(-1, 2) if ch == 2 else y

def write_wav(p, y):
    y = np.asarray(y)
    if y.ndim == 1: y = np.repeat(y[:, None], 2, axis=1)
    d = (np.clip(y, -1, 1) * 32767).astype(np.int16)
    with wave.open(p, "wb") as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes(d.tobytes())

def lufs(y):
    tmp = BUILD_DIR + "/_m.wav"; write_wav(tmp, y)
    out = subprocess.run(["ffmpeg", "-nostats", "-i", tmp, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    I = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", out)[-1]); LRA = float(re.findall(r"LRA:\s+([\d.]+) LU", out)[-1])
    tp = re.findall(r"Peak:\s+(-?[\d.inf]+) dBFS", out)
    return I, LRA, float(tp[-1]) if tp else None

cache = {}
def snd(sid, pitch=None, dur=None, seed=None):
    k = (sid, pitch, dur, seed)
    if k not in cache:
        y, meta = bank.render(sid, seed=seed, dur=dur, pitch=pitch, peak_db=-1.0, checks=False)
        y = np.asarray(y, np.float64)
        if y.ndim == 2: y = y.mean(axis=1)
        cache[k] = y
    return cache[k]

def place(buf, y, t, gain_db=0.0, align="onset", pan=0.0):
    y = y * 10 ** (gain_db / 20)
    if align == "peak": t -= np.argmax(np.abs(y)) / SR
    if align == "end": t -= len(y) / SR
    i = int(round(t * SR))
    if i < 0: y = y[-i:]; i = 0
    j = min(N, i + len(y))
    if j <= i: return
    a = (pan + 1) * np.pi / 4
    buf[i:j, 0] += y[: j - i] * np.cos(a) * np.sqrt(2)
    buf[i:j, 1] += y[: j - i] * np.sin(a) * np.sqrt(2)


T, C = CUE["anchors"], CUE["cuts"] + [DUR]
MOVES = json.load(open(BUILD_DIR + "/cam_moves.json"))
tt = np.arange(N) / SR
music, fx = np.zeros((N, 2)), np.zeros((N, 2))
PAN = {"mallet/glock": -0.5, "mallet/celesta": 0.5, "pluck/kalimba_soft": -0.1, "mallet/pluck": 0.35}
def note(t, p, inst="mallet/glock", g=0.0): place(music, snd(inst, pitch=p), t, g, pan=PAN.get(inst, 0.0))
CH = {"G": ["D5", "G5", "B5", "G5"], "C": ["C5", "E5", "G5", "E5"], "D": ["D5", "F#5", "A5", "F#5"], "Em": ["E5", "G5", "B5", "G5"], "Am": ["C5", "E5", "A5", "E5"]}
BASS = {"G": "G3", "C": "C3", "D": "D3", "Em": "E3", "Am": "A3"}
def arp(t0, t1, prog, step, inst, g, skip=(), bass_g=-10):
    t, k = t0, 0
    while t < t1 - 0.02:
        ch = prog[(k // 4) % len(prog)]
        if k % 4 == 0: note(t, BASS[ch], "pluck/kalimba_soft", bass_g)
        if (k % 8) not in skip: note(t, CH[ch][k % 4], inst, g)
        t += step; k += 1


W = json.load(open(ROOT + "/src/words.json")); s = lambda i: W[i]["s"]
# ---------- score
arp(0.0, T["vanished"] - 0.05, ["G", "C"], 0.2, "mallet/celesta", -13, skip=(1, 5))
for k, p in enumerate(["D5", "C5", "A4", "E4"]): note(T["vanished"] + k * 0.12, p, "mallet/celesta", -13)          # the line dies: a small fall
arp(C[1], C[3] - 0.05, ["Em", "C", "Am", "D"], 0.2, "mallet/pluck", -13, skip=(3, 7))
arp(C[3], C[6] - 0.05, ["G", "C", "G", "D"], 0.26, "mallet/celesta", -12, skip=(1, 5))
arp(C[6], C[7] - 0.05, ["Em", "Am"], 0.3, "mallet/pluck", -14, skip=(1, 3, 5, 7))
arp(C[8], C[11] - 0.05, ["Am", "Em", "C", "D"], 0.24, "mallet/pluck", -13, skip=(1, 5))
arp(C[11], C[14] - 0.1, ["Em", "Am", "Em", "D"], 0.3, "mallet/celesta", -14, skip=(1, 3, 5))
note(T["nothing"], "E4", "mallet/celesta", -12); note(T["nothing"] + 0.5, "B4", "mallet/celesta", -15)                # thinned out at the turn
for k, (a, p) in enumerate(((T["money"], "E5"), (T["milk2"], "G5"), (T["trucks"], "B5"))): note(a, p, "mallet/glock", -9); note(a, ["C3", "D3", "E3"][k], "pluck/kalimba_soft", -6)
arp(C[18], C[19] - 0.05, ["C", "G"], 0.22, "mallet/celesta", -12)
arp(C[19], T["yes"] - 0.1, ["Em", "C", "Am", "Em"], 0.36, "mallet/celesta", -14, skip=(1, 3, 6))
for a, p in ((T["yes"], "E5"), (T["paid"], "G5"), (T["turn"], "D5")): note(a, p, "mallet/glock", -8)
note(C[21] - 0.28, "E3", "pluck/kalimba_soft", -5)
arp(C[21], C[24] - 0.05, ["G", "D", "Em", "C"], 0.26, "mallet/celesta", -12, skip=(1, 5))
for k, p in enumerate(["G5", "B5", "D6"]): note(T["greg"] + k * 0.1, p, "mallet/glock", -11)
for k, p in enumerate(["D5", "C#5", "C5"]): note(T["nine"] + 0.1 + k * 0.2, p, "mallet/pluck", -10)
arp(C[25], C[26] - 0.2, ["C", "D"], 0.2, "mallet/pluck", -14, skip=(3, 7))
arp(C[26], T["end"], ["G", "C"], 0.24, "mallet/celesta", -11, skip=(1, 5))
for k, p in enumerate(["G4", "B4", "D5", "G5"]): note(T["end"] + 0.12 + k * 0.05, p, "mallet/celesta", -10)
# ---------- effects
def hit(id, t, g, al="peak", pan=0.0, **k): place(fx, snd(id, **k), t, g, al, pan)
for m in MOVES: hit("whoosh_fast/tight" if m["s"] < 0.6 else "whoosh_big/deep", m["t"], -17 + 5 * m["s"])
for a in C[1:-1]: hit("swish/soft", a, -20)
hit("pro_zip/down", T["vanished"], -10, "onset"); hit("toggle/off", T["vanished"], -8)
for i in (12, 14, 15): hit("knock/plastic", s(i) + 0.03, -6)
hit("swipe/flick", T["times"] - 0.05, -12)
for k in range(10): hit("hover_tick/mid", s(17) + k * 0.12, -13 - (k % 3) * 2, pan=(-0.5, 0.4, 0.1, -0.2, 0.6)[k % 5])          # everyone shaking routers
hit("ui_pop/soft", s(29), -12); hit("ui_pop/soft", s(31), -12); hit("swish/stick", s(35), -12)
hit("notify/m0", T["milk"] + 0.1, -16, "onset")
hit("ui_pop/blip", T["asks"], -8, "onset")
for k in range(1, 12):
    a = T["asks"] + k * 0.25
    if a < C[7]: hit("hover_tick/ping", a, -17)
hit("ui_pop/fall", T["never"] + 0.25, -10, "onset"); hit("swipe/paper", s(60), -11); hit("swipe/cloth", T["cant"] + 0.15, -8)
hit("tap/table", T["cashonly"], -6); hit("pro_click/soft", s(77), -9); hit("ui_pop/blip", s(77) + 0.05, -12, "onset")
hit("tap/knuckle", T["thin"] + 0.1, -12); hit("swipe/paper", s(95), -8); hit("knock/desk", T["nothing"] - 0.1, -18)
hit("impact/metal", T["trucks"] - 0.05, -22)
hit("drip/plink", s(127), -10); hit("whoosh_big/deep", s(125) + 0.15, -9)
for k, a in enumerate(np.arange(C[19] + 0.4, C[21], 0.62)): hit(("drip/bubble", "drip/tiny", "drip/bloop")[k % 3], a, -17 - (k % 2) * 3, "onset", pan=(-0.5, 0.5, 0)[k % 3])
for a, g in ((T["yes"], -9), (T["paid"], -9), (T["turn"], -9)): hit("pro_zip/up", a - 0.06, g - 5, "onset")
hit("pro_zip/down_warm", C[21] - 0.28, -12, "onset")
hit("pop/1", T["batteries"] + 0.2, -8); hit("swish/soft", T["greg"] + 0.2, -11); hit("pro_notify/ding_1822", T["back"] - 0.2, -13, "onset")
k, a = 0, T["back"] + 0.05
while a < C[26] - 0.15: hit(("notify/m0", "notify/m1", "notify/m2", "notify/m3")[k % 4], a, -14, "onset", pan=0.25 * (-1) ** k); a += max(0.075, 0.3 * 0.86 ** k); k += 1
hit("tap/glass", s(196), -14)
# ---------- beds: one per place, and the sounds that belong to it
def win(a, b, ramp=0.06): return np.clip((tt - a) / ramp, 0, 1) * np.clip((b - tt) / ramp, 0, 1)
def colored(n, center, width):
    b = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR)
    b *= 1 / np.sqrt(np.maximum(f, 20)) * np.exp(-((np.log(np.maximum(f, 1) / center)) ** 2) / width)
    y = np.fft.irfft(b, n); return y / np.abs(y).max()
def colored2(c, w): return np.stack([colored(N, c, w), colored(N, c, w)], axis=1)
P = lambda *sh: sum(win(C[n - 1], C[n]) for n in sh)
home, street, shop, eve, sky, sea, night = P(1, 2, 4, 15, 26), P(3, 5, 27), P(6, 7, 8, 9, 10, 11, 12, 16, 17), P(13, 14, 18), P(19), P(20, 21), P(22, 23, 24, 25)
hum = np.sin(2 * np.pi * 60 * tt) * 0.5 + np.sin(2 * np.pi * 120 * tt) * 0.35 + np.sin(2 * np.pi * 180 * tt) * 0.12
engine = (np.sin(2 * np.pi * 41 * tt) + 0.6 * np.sin(2 * np.pi * 82 * tt + 0.4)) * (0.75 + 0.25 * np.sin(2 * np.pi * 10.2 * tt))
amb = colored2(350, 0.5) * 0.35 * home[:, None] + colored2(900, 0.6) * 0.5 * street[:, None] + (hum[:, None] * 0.14 + colored2(500, 0.5) * 0.35) * shop[:, None]
amb += (engine[:, None] * 0.22 + colored2(260, 0.6) * 0.45) * eve[:, None] + colored2(800, 0.5) * 0.9 * sky[:, None] + colored2(130, 0.7) * 1.0 * sea[:, None] + colored2(420, 0.7) * 0.3 * night[:, None]
birds = np.zeros((N, 2)); crick = np.zeros((N, 2)); crack = np.zeros((N, 2)); buzz = np.zeros((N, 2))
for n in (3, 5, 27):
    for _ in range(5):
        a = rng.uniform(C[n - 1], C[n] - 0.25); L = int(rng.uniform(0.07, 0.15) * SR); x = np.arange(L) / L; f0 = rng.uniform(3000, 4400)
        y = np.sin(2 * np.pi * np.cumsum(f0 + 700 * np.sin(x * 9)) / SR) * np.sin(np.pi * x) ** 2; place(birds, y, a, -10, "onset", rng.uniform(-0.7, 0.7))
a = C[21] + 0.1
while a < C[25] - 0.3:
    for j in range(3):
        L = int(0.022 * SR); x = np.arange(L) / L; place(crick, np.sin(2 * np.pi * 4300 * np.arange(L) / SR) * np.sin(np.pi * x), a + j * 0.045, -15, "onset", -0.6 if int(a * 2) % 2 else 0.6)
    a += 0.52
for _ in range(95):
    a = rng.uniform(C[21], C[25] - 0.1); L = int(rng.uniform(0.002, 0.012) * SR); y = rng.standard_normal(L) * np.exp(-np.arange(L) / (L / 4)); place(crack, y, a, rng.uniform(-24, -9), "onset", rng.uniform(-0.2, 0.2))
tb = tt - s(183); on = (tt > s(183)) & (tt < C[26]) & ((np.floor(np.maximum(tb, 0) * 4) % 2) == 1)
buzz += (np.sign(np.sin(2 * np.pi * 155 * tt)) * 0.06 * np.convolve(on.astype(float), np.ones(400) / 400, "same"))[:, None]
amb += birds * 0.5 + crick * 0.5 + crack * 0.6 + buzz

vpath = BUILD_DIR + "/voice_tight.wav"
voice = np.zeros((N, 2))
if os.path.exists(vpath):
    v = read_wav(vpath, "highpass=f=70,acompressor=threshold=-24dB:ratio=1.5:attack=5:release=80:makeup=1")
    # the level is ridden by section: hushed for the turn and the sea floor, full for the jokes
    ride = np.interp(tt, *zip(*[(0, 1), (C[14] - 0.1, 0.5), (C[14] + 0.1, -2.5), (C[18] - 0.1, -2.0), (C[19], -2.0), (C[19] + 0.2, -3.0), (T["yes"] - 0.1, -3.0), (T["yes"], -1.0), (C[21], -2.0), (C[22], -0.5), (T["nine"], 1.0), (DUR, 1.0)]))
    v = np.pad(v, (0, max(0, N - len(v))))[:N] * 10 ** (0.55 * ride / 20)
    voice[: min(N, len(v))] = v[:N, None]; voice *= 10 ** ((-14.0 - lufs(voice)[0]) / 20)
music *= 10 ** ((-32.0 - lufs(music)[0]) / 20)
fx *= 10 ** ((-32.0 - lufs(fx)[0]) / 20)
amb *= 10 ** ((-40.0 - lufs(amb)[0]) / 20)
bed = music + fx + amb
bed *= 10 ** ((-14.0 - 16.5 - lufs(bed)[0]) / 20)          # 16.5 LU under the voice
mix = voice + bed
mix *= np.clip((DUR - tt) / 0.4, 0, 1)[:, None]
write_wav(BUILD_DIR + "/mix_prelimit.wav", mix)
gain_db = 0.0
for _ in range(4):
    af = f"volume={gain_db}dB,aresample=192000,alimiter=limit=0.74:attack=3:release=60:level=false,aresample=48000"
    mix = read_wav(BUILD_DIR + "/mix_prelimit.wav", af, ch=2)[:N]
    I = lufs(mix)[0]
    if abs(I + 14.0) < 0.2: break
    gain_db += -14.0 - I
os.makedirs(ROOT + "/public", exist_ok=True)
for name, y in [("voice", voice), ("music", music), ("fx", fx), ("amb", amb), ("bed", bed)]: write_wav(BUILD_DIR + f"/stems/{name}.wav", y)
write_wav(ROOT + "/public/mix.wav", mix); write_wav(BUILD_DIR + "/mix.wav", mix)
Im, LRA, TP = lufs(mix)
print(json.dumps({"dur": DUR, "voice": os.path.exists(vpath), "mix_LUFS": Im, "mix_LRA": LRA, "mix_truepeak_dBFS": TP, "whooshes": len(MOVES)}))
