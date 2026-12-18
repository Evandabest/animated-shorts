# Soundtrack for the transistor film: a sparse music-box score + effects from the earshot bank + synthesized beds, all timed from cues.json.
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
arp(0.0, C[2] - 0.05, ["G", "C"], 0.2, "mallet/celesta", -12, skip=(1, 5))
arp(C[2], T["six"], ["Em", "C"], 0.14, "mallet/pluck", -13, skip=(3, 7))                                       # counting, too fast
for k, p in enumerate(["G4", "E4", "C4"]): note(T["six"] + k * 0.18, p, "mallet/pluck", -10)
for k, p in enumerate(["D6", "B5", "G5", "E5", "D5", "B4", "G4"]): note(T["shrink"] + k * 0.06, p, "mallet/celesta", -11)   # shrinking
arp(C[4], C[6] - 0.05, ["C", "G", "Am", "D"], 0.24, "mallet/celesta", -12, skip=(1, 5))
for k, p in enumerate(["B5", "G5", "E5", "B4"]): note(T["again"] + 0.1 + k * 0.07, p, "mallet/celesta", -11)
arp(C[6] + 0.5, C[8] - 0.1, ["Em", "C", "G", "D"], 0.26, "mallet/celesta", -12, skip=(1, 3, 5))
note(T["million"], "G5", "mallet/glock", -8); note(T["million"] + 0.12, "B5", "mallet/glock", -9)
arp(C[8], C[11] - 0.05, ["Am", "Em", "C", "D"], 0.18, "mallet/pluck", -12, skip=(3,))
for k, p in enumerate(["C5", "B4", "A4"]): note(T["not"] + k * 0.22, p, "mallet/pluck", -10)
note(C[12] + 0.1, "E4", "mallet/celesta", -13); note(T["picks"], "B4", "mallet/celesta", -13)                   # thinned out at the turn
for k, p in enumerate(["E4", "G4", "B4", "D5", "F#5", "B5"]): note(T["lights"] + k * 0.07, p, "mallet/glock", -9)
arp(C[14], C[16] - 0.05, ["Em", "C"], 0.3, "mallet/celesta", -13, skip=(1, 3, 5))
for a, p in ((T["no"], "E4"), (T["yes"], "G5"), (T["no2"], "E4"), (T["yes2"], "B5")): note(a, p, "mallet/glock", -7); note(a, "E3" if p == "E4" else "G3", "pluck/kalimba_soft", -5)
arp(C[17], T["transistor"] - 0.05, ["C", "D"], 0.26, "mallet/celesta", -12, skip=(1, 5))
for k, p in enumerate(["D5", "G5", "B5"]): note(T["transistor"] + k * 0.08, p, "mallet/glock", -8)
arp(C[18], C[19] - 0.05, ["Am", "Em"], 0.26, "mallet/pluck", -13, skip=(1, 5))
arp(C[19], T["flash"] - 0.05, ["C", "G", "Am", "Em"], 0.21, "mallet/celesta", -12, skip=(5,))
for k, p in enumerate(["G4", "B4", "D5", "G5", "B5", "D6"]): note(T["cities"] + k * 0.06, p, "mallet/glock", -9)
arp(C[23], C[25] - 0.05, ["C", "D"], 0.2, "mallet/pluck", -12, skip=(3, 7))
arp(C[25], C[26] - 0.05, ["G", "C"], 0.2, "mallet/celesta", -10, skip=(1,))
arp(C[26], T["fall"] - 0.05, ["G"], 0.3, "mallet/celesta", -13, skip=(1, 3, 5))
for k, p in enumerate(["G4", "B4", "D5", "G5"]): note(T["couch"] + 0.22 + k * 0.05, p, "mallet/celesta", -10)
# ---------- effects
def hit(id, t, g, al="peak", pan=0.0, **k): place(fx, snd(id, **k), t, g, al, pan)
for q in MOVES: hit("whoosh_fast/tight" if q["s"] < 0.6 else "whoosh_big/deep", q["t"], -17 + 5 * q["s"])
for a in C[1:-1]: hit("swish/soft", a, -20)
for k in range(16): hit("hover_tick/mid", T["count"] + (1 - 0.86 ** k) * 2.4, -13, pan=0.3 * (-1) ** k)               # the counter
hit("swipe/cloth", T["six"], -10)
hit("pro_zip/down", T["shrink"], -9, "onset"); hit("tap/glass", T["glass"] + 0.1, -7); hit("whoosh_big/deep", T["battery"], -10)
hit("tap/table", T["nail"] - 0.05, -9); hit("pro_zip/down_warm", T["again"], -10, "onset")
hit("whoosh_big/deep", T["under"] + 0.25, -8); hit("ui_pop/soft", T["million"], -10)
hit("pro_zip/down_warm", T["goin"], -12, "onset")
for k, a in enumerate(np.arange(C[9] + 0.1, C[11], 0.31)): hit("impact/metal", a, -25, pan=(-0.5, 0.5)[k % 2])          # floors going by
hit("impact/metal", C[11] + 0.05, -17); hit("swipe/flick", T["picks"] + 0.2, -11); hit("pro_notify/ding_1822", T["phone"], -15, "onset")
hit("toggle/off", T["lights"] - 0.05, -7); hit("pro_zip/up", T["lights"], -12, "onset")
hit("impact/metal", T["wraps"] + 0.3, -13); hit("knock/desk", T["wraps"] + 0.3, -8)
for a in (T["no"], T["no2"]): hit("ui_pop/fall", a, -9, "onset"); hit("knock/desk", a, -11)
for a in (T["yes"], T["yes2"]): hit("ui_pop/blip", a, -9, "onset"); hit("pro_zip/up", a, -14, "onset")
hit("pro_click/soft", T["one"], -9); hit("pop/1", T["transistor"], -8); hit("tap/table", T["hand"] - 0.28, -10)
a = np.ceil(C[19] / 0.42) * 0.42
while a < C[22]: hit("hover_tick/ping", a, -11, pan=0.2); hit("ui_pop/soft", a, -19); a += 0.42                      # one tick per tin drop
hit("whoosh_big/deep", T["cities"], -6); hit("impact/metal", T["appear"], -20)
for k in range(5): hit("knock/plastic", T["stood"] + 0.2 + k * 0.06, -8 - k, pan=(-0.6, 0.5, -0.2, 0.3, 0)[k])          # switches tipping upright
hit("swish/stick", T["edge"] - 0.25, -12); hit("whoosh_big/deep", C[25] + 0.6, -10)
hit("swish/stick", T["fall"], -9); hit("knock/desk", T["fall"] + 0.46, -3)                                          # the cat lands
# ---------- beds: one per place, and the sounds that belong to it
def win(a, b, ramp=0.06): return np.clip((tt - a) / ramp, 0, 1) * np.clip((b - tt) / ramp, 0, 1)
def colored(n, center, width):
    b = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR)
    b *= 1 / np.sqrt(np.maximum(f, 20)) * np.exp(-((np.log(np.maximum(f, 1) / center)) ** 2) / width)
    y = np.fft.irfft(b, n); return y / np.abs(y).max()
def colored2(c, w): return np.stack([colored(N, c, w), colored(N, c, w)], axis=1)
P = lambda *sh: sum(win(C[n - 1], C[n]) for n in sh)
home, deep, metal, fins, fab = P(1, 2, 3, 4, 13, 27, 28), P(5, 6, 7, 8, 19, 23, 24, 25, 26), P(9, 10, 11, 12), P(14, 15, 16, 17, 18), P(20, 21, 22)
hum = np.sin(2 * np.pi * 60 * tt) * 0.5 + np.sin(2 * np.pi * 120 * tt) * 0.35 + np.sin(2 * np.pi * 180 * tt) * 0.12
amb = colored2(350, 0.5) * 0.35 * home[:, None] + colored2(220, 0.7) * 0.8 * deep[:, None] + colored2(600, 0.4) * 0.6 * metal[:, None]
amb += (hum[:, None] * 0.16 * np.clip((tt - T["lights"]) / 0.3, 0, 1)[:, None] + colored2(160, 0.6) * 0.6) * fins[:, None] + (hum[:, None] * 0.22 + colored2(420, 0.6) * 0.5) * fab[:, None]

vpath = BUILD_DIR + "/voice_tight.wav"
voice = np.zeros((N, 2))
if os.path.exists(vpath):
    v = read_wav(vpath, "highpass=f=70,acompressor=threshold=-24dB:ratio=1.5:attack=5:release=80:makeup=1")
    # the level is ridden by section: hushed for the turn and the sea floor, full for the jokes
    ride = np.interp(tt, *zip(*[(0, 1), (C[4], 0), (C[6], -1.0), (C[8], 0.5), (C[12] - 0.1, 0.5), (C[12] + 0.1, -3.0), (C[13], -2.5), (T["lights"], -0.5), (T["no"], 1.0), (C[17], -1.5), (C[18], 0.5), (C[19], -1.0), (T["flash"], 0.0), (T["cities"], 1.0), (C[25], -0.5), (T["perfectly"], -1.5), (T["cat"], 0.5), (DUR, 0.5)]))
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
