# Soundtrack for the GPU film: a sparse music-box score + effects from the earshot bank + synthesized beds, all timed from cues.json.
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



# ---------- score: a sparse music box. Curious under the hook, low and stately for the geniuses, uneven as the grid waits, silent at the turn, then a cascade for the workers.
for k, p in enumerate(["G5", "D6", "B5"]): note(0.15 + k * 0.1, p, "mallet/glock", -11)
arp(0.3, C[3] - 0.05, ["G", "C"], 0.22, "mallet/celesta", -13, skip=(1, 5))                                        # the hook
arp(C[3], C[6] - 0.05, ["Em", "C"], 0.26, "mallet/celesta", -14, skip=(1, 3, 5))                                  # you, two grids, the chatbot
for k, p in enumerate(["B5", "A5", "G5", "E5"]): note(T["chatbot"] + 0.2 + k * 0.45, p, "mallet/glock", -12)       # each word it types
arp(C[6], C[8] - 0.05, ["Am", "Em"], 0.3, "mallet/pluck", -13, skip=(1, 3, 5))                                     # the geniuses: slow, stately
arp(C[8], C[11] - 0.05, ["Am", "D"], 0.24, "mallet/pluck", -12, skip=(3, 7))                                      # one cell at a time: a little tense
for k in range(5): note(T["rows"] - 0.05 + k * 0.11, ["A4", "C5", "E5", "A5", "C6"][k], "mallet/celesta", -11)     # row after row after row
note(T["waits"], "E3", "pluck/kalimba_soft", -8); note(T["turn"], "B3", "pluck/kalimba_soft", -9)                  # the music thins out at the turn
note(T["nocell"], "G4", "mallet/glock", -10); note(T["cellA"], "B4", "mallet/glock", -11); note(T["any"], "D5", "mallet/glock", -11); note(T["cellB"], "G5", "mallet/glock", -10)
SIX = ["G4", "A4", "B4", "D5", "E5", "G5", "A5", "B5", "D6", "E6"]
for k in range(16): note(T["sixteen"] - 0.1 + k * 0.058, SIX[min(9, k * 10 // 16)], "mallet/celesta", -11 + 0.15 * k)  # the workers stand up, a rising run
arp(C[15], T["flash"] - 0.05, ["G", "D"], 0.17, "mallet/pluck", -12, skip=(3,))                                    # only multiply, one cell
for k, p in enumerate(["G4", "B4", "D5", "G5", "B5", "D6"]): note(T["beat"] + 0.02, p, "mallet/glock", -9 - 0.4 * k)  # the single beat: a chord
note(T["beat"], "G3", "pluck/kalimba_soft", -5)
arp(T["allai"] + 0.1, T["tricky"] - 0.05, ["G", "C", "D", "G"], 0.17, "mallet/celesta", -12, skip=(1, 5))          # all AI is: steady and bright
note(T["tricky"], "F#4", "mallet/pluck", -9); note(T["tricky"] + 0.35, "C4", "mallet/pluck", -9); note(T["useless"], "E3", "pluck/kalimba_soft", -8)   # the fork: a clumsy two notes
arp(T["end"], T["easy"] - 0.05, ["G", "C"], 0.21, "mallet/celesta", -13, skip=(1, 5))
for k, p in enumerate(["G4", "B4", "D5", "G5"]): note(T["easy"] + k * 0.0, p, "mallet/celesta", -9)
note(T["easy"] + 0.1, "G3", "pluck/kalimba_soft", -8)
# ---------- effects
def hit(id, t, g, al="peak", pan=0.0, **k): place(fx, snd(id, **k), t, g, al, pan)
for q in MOVES: hit("whoosh_fast/tight" if q["s"] < 0.6 else "whoosh_big/deep", q["t"], -17 + 5 * q["s"])
for a in C[1:-1]: hit("swish/soft", a, -20)
hit("pro_zip/up", T["hook"] + 0.02, -15, "onset")
hit("pop/1", T["geniuses"], -13); hit("knock/desk", T["job"] + 0.05, -13)
for k in range(5): hit("ui_pop/blip", T["chatbot"] + 0.2 + k * 0.45, -14, "onset", pan=-0.3 + 0.15 * k)           # the chatbot types
hit("pop/1", T["hire"], -11)
for k in range(8): hit("tap/table", T["eight"] + 0.2 + k * 0.1, -18 - (k % 2) * 3, pan=-0.6 + 0.17 * k)             # eight sets of keys
n = 0; t0 = T["work"] + 0.2
while t0 + n * 0.1 < T["rows"]: hit("hover_tick/ping", t0 + n * 0.1, -26, pan=0.4 * (-1) ** n); n += 1               # one cell at a time: tick, tick, tick
hit("whoosh_fast/tight", T["rows"], -12); hit("pro_zip/up", T["rows"] - 0.05, -17, "onset")                           # the time-lapse
for k in range(4): hit("swipe/flick", T["rows"] + 0.35 + k * 0.33, -18, pan=0.5 * (-1) ** k)
hit("toggle/off", T["waits"] + 0.5, -14); hit("whoosh_big/deep", T["turn"] - 0.15, -13)
hit("hover_tick/ping", T["notice"], -12); hit("ui_pop/soft", T["notice"] + 0.1, -12, "onset")
for k, w in enumerate(["cellA", "any", "cellB"]): hit("ui_pop/blip", T[w], -11, "onset", pan=-0.5 + 0.5 * k)         # three cells, each alone
hit("pro_zip/up", T["sixteen"] - 0.12, -10, "onset")
for k in range(24): hit("ui_pop/blip", T["sixteen"] - 0.08 + k * 0.04, -24 + 0.12 * k, "onset", pan=0.8 * np.sin(k * 1.1))   # a wave of workers standing up
hit("pop/1", T["only"], -12); hit("ui_pop/soft", T["one"] + 0.02, -12, "onset"); hit("tap/table", T["onecell"], -12)
hit("pro_zip/up", T["flash"] - 0.45, -9, "onset"); hit("whoosh_big/deep", T["flash"] - 0.2, -8)
hit("impact/metal", T["beat"], -6); hit("pop/1", T["beat"] + 0.02, -8); hit("ui_pop/soft", T["beat"] + 0.05, -10, "onset")
W_ = [T["allai"] + 0.15, T["allai"] + 0.75, T["mult"], T["add"], T["repeat"]]
tt_ = T["billions"]
while tt_ < DUR - 0.2: W_.append(tt_); tt_ += 0.3
for k, w in enumerate(W_): hit("hover_tick/ping", w, -17 - (0 if k < 5 else 4), pan=0.6 * np.sin(k)); hit("whoosh_fast/tight", w + 0.05, -26, pan=0.3 * np.sin(k + 2))
hit("ui_pop/blip", T["mult"], -10, "onset"); hit("ui_pop/blip", T["add"], -10, "onset"); hit("ui_pop/soft", T["repeat"], -10, "onset")
hit("knock/desk", T["tricky"] + 0.1, -13)
for k in range(5): hit("toggle/off", T["tricky"] + 0.5 + k * 0.28, -22 - k, pan=0.5 * (-1) ** k)                      # the workers, stuck
hit("pop/1", T["useless"], -11); hit("pop/1", T["end"], -12); hit("ui_pop/blip", T["easy"], -10, "onset")
# ---------- beds: one per place
def win(a, b, ramp=0.06): return np.clip((tt - a) / ramp, 0, 1) * np.clip((b - tt) / ramp, 0, 1)
def colored(n, center, width):
    b = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR)
    b *= 1 / np.sqrt(np.maximum(f, 20)) * np.exp(-((np.log(np.maximum(f, 1) / center)) ** 2) / width)
    y = np.fft.irfft(b, n); return y / np.abs(y).max()
def colored2(c, w): return np.stack([colored(N, c, w), colored(N, c, w)], axis=1)
P = lambda *sh: sum(win(C[n - 1], C[n]) for n in sh)
hall, lay, fork = P(*[n for n in range(1, 18)], 22, 23), P(18, 19, 20), P(21)
hum = np.sin(2 * np.pi * 60 * tt) * 0.5 + np.sin(2 * np.pi * 120 * tt) * 0.25 + np.sin(2 * np.pi * 180 * tt) * 0.1
amb = (hum[:, None] * 0.25 + colored2(300, 0.6) * 0.5 + colored2(1800, 1.0) * 0.12) * hall[:, None] + (colored2(180, 0.8) * 0.5 + hum[:, None] * 0.12) * lay[:, None] + colored2(240, 0.7) * 0.35 * fork[:, None]
amb *= (1.0 + 0.6 * win(T["sixteen"] - 0.1, T["flash"] + 2.5, 0.6))[:, None]                                         # a fan hum swells once the workers are up

vpath = BUILD_DIR + "/voice_tight.wav"
voice = np.zeros((N, 2))
if os.path.exists(vpath):
    v = read_wav(vpath, "highpass=f=70,acompressor=threshold=-24dB:ratio=1.5:attack=5:release=80:makeup=1")
    # the level is ridden by section: hushed for the turn and the sea floor, full for the jokes
    ride = np.interp(tt, *zip(*[(0, 0.5), (T["job"], 0.8), (C[3], 0), (C[6], 0.3), (C[8], 0), (T["waits"], -0.4), (T["turn"] + 0.5, -1.0), (T["nocell"], -0.3), (T["sixteen"], 0.5), (T["beat"], 0.8), (T["allai"] + 0.5, 0), (T["tricky"], -0.3), (T["end"], 0.2), (T["easy"], 0.8), (DUR, -1.0)]))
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
