# Soundtrack for the quartz watch film: a sparse music-box score + effects from the earshot bank + synthesized beds, all timed from cues.json.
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



# ---------- score: a music box round the fork, plucks in the factory, a climbing-down run on the stairs, hushed at the dial, warm for the close.
for k, p in enumerate(["G5", "D6", "B5"]): note(0.1 + k * 0.1, p, "mallet/glock", -11)
arp(0.3, T["imagine"] - 0.05, ["G", "Em"], 0.22, "mallet/celesta", -13, skip=(1, 5))
arp(T["imagine"], T["open"] - 0.2, ["Em", "C"], 0.3, "mallet/pluck", -13, skip=(1, 3, 5))
for k, p in enumerate(["G4", "B4", "D5", "G5"]): note(T["tuning"] + k * 0.09, p, "mallet/glock", -10)
arp(T["quartz"], T["so"] - 0.2, ["C", "D", "Em", "D"], 0.3, "mallet/celesta", -13, skip=(1, 3, 5))
arp(T["so"], T["shape"] - 0.3, ["G", "C", "D", "G"], 0.24, "mallet/celesta", -13, skip=(1, 5))
arp(T["shape"], T["problem"] - 0.2, ["C", "G", "Am", "D"], 0.24, "mallet/pluck", -13, skip=(3, 7))
arp(T["counts"], T["sixteen"] - 0.1, ["Em", "Am"], 0.34, "mallet/celesta", -13, skip=(1, 3, 5))
for k in range(16):   # one falling note per step
    at = [T["sixteen"] - 0.6, T["sixteen"], T["eightk"], T["four"]][k] if k < 4 else T["doit"] + (T["one"] - 0.1 - T["doit"]) * (k - 4) / 11
    note(at, ["B5", "A5", "G5", "F#5", "E5", "D5", "C5", "B4", "A4", "G4", "F#4", "E4", "D4", "C4", "B3", "G3"][k], "mallet/glock", -10)
arp(T["coil"] - 0.6, T["air"] - 0.1, ["C", "D", "G", "Em"], 0.25, "mallet/pluck", -13, skip=(1, 5))
arp(T["air"], T["drifts"] - 0.15, ["Am", "Em"], 0.36, "mallet/celesta", -14, skip=(1, 3, 5))
arp(T["drifts"], T["your"] - 0.2, ["G", "D", "Em", "C"], 0.22, "mallet/celesta", -12, skip=(1,))
for k, p in enumerate(["G4", "B4", "D5", "G5", "B5"]): note(T["counts2"] + k * 0.11, p, "mallet/celesta", -9)
note(T["well"], "G3", "pluck/kalimba_soft", -7)
# ---------- effects
def hit(id, t, g, al="peak", pan=0.0, **k): place(fx, snd(id, **k), t, g, al, pan)
for q in MOVES: hit("whoosh_fast/tight" if q["s"] < 0.6 else "whoosh_big/deep", q["t"], -19 + 5 * q["s"])
for a in C[1:-1]: hit("swish/soft", a, -22)
def thump(strength):   # a low thump with a burst of noise, made here so it lands with the picture
    n = int(0.5 * SR); u = np.arange(n) / SR
    f = 42 + 90 * np.exp(-u * 18)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-u * 9)
    crack = np.convolve(rng.standard_normal(n), np.ones(24) / 24, "same") * np.exp(-u * 30) * 1.6
    y = body + crack; return y / np.abs(y).max() * min(1.0, 0.45 + 0.4 * strength)
for bt, k in CUE["bangs"]: place(fx, thump(k), bt, -9 + 6 * (min(k, 1.6) - 1), "onset")
hit("pro_zip/up", T["shrink"], -15, "onset"); hit("pop/1", T["battery"], -13, pan=-0.3); hit("pop/1", T["chip"], -13); hit("pop/1", T["can"], -12, pan=0.3)
hit("toggle/off", T["open"] + 0.2, -9); hit("ui_pop/soft", T["tuning"], -13, "onset")
hit("impact/metal", T["zap"] + 0.1, -14); hit("pro_zip/up", T["makes"], -15, "onset", pan=-0.3)
for w, d in [("pushes", 0), ("swings", -0.2), ("answers", 0), ("again", 0)]: hit("ui_pop/soft", T[w] + d, -12, "onset", pan=-0.2)
hit("knock/desk", T["hates"] + 0.25, -13); hit("toggle/off", T["shape"], -12); hit("pro_zip/up", T["laser"], -13, "onset"); hit("pop/1", T["eight"] + 0.05, -10)
for i in range(8): hit("hover_tick/ping", T["no"] + 0.12 * i * (1 - 0.05 * i), -14)
hit("swish/soft", T["half"], -11); hit("swish/soft", T["halfagain"], -11)
for w in ["sixteen", "eightk", "four"]: hit("tap/table", T[w] + 0.2, -11)
for i in range(11): hit("tap/table", T["doit"] + (T["one"] - 0.1 - T["doit"]) * (i + 1) / 11, -15)
hit("ui_pop/blip", T["pulse"], -10, "onset"); hit("ui_pop/blip", T["everysec"] + 0.15, -12, "onset")
hit("toggle/off", T["flips"], -9); hit("toggle/off", T["magnet"] + 0.6, -12)
for d in [T["gears"], T["gears"] + 0.45, T["on"], T["on"] + 0.45]: hit("tap/table", d + 0.08, -12)
for w in ["jumps", "tick"]: hit("toggle/off", T[w] + 0.03, -8)
for d in [T["tick"] + 0.65, T["your"] + 0.13, T["feel"] + 0.03, T["just"] + 0.13, T["counts2"] + 0.53, T["well"] + 0.18]: hit("toggle/off", d, -11)
hit("pro_zip/up", T["pumped"], -13, "onset", pan=0.3)
hit("pop/1", T["month"], -13, pan=-0.3); hit("pop/1", T["days"], -13, pan=0.3)
# ---------- beds: the hum inside the watch, a brighter bench in the factory, a quiet room for the comparison
def win(a, b, ramp=0.06): return np.clip((tt - a) / ramp, 0, 1) * np.clip((b - tt) / ramp, 0, 1)
def colored(n, center, width):
    b = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR)
    b *= 1 / np.sqrt(np.maximum(f, 20)) * np.exp(-((np.log(np.maximum(f, 1) / center)) ** 2) / width)
    y = np.fft.irfft(b, n); return y / np.abs(y).max()
def colored2(c, w): return np.stack([colored(N, c, w), colored(N, c, w)], axis=1)
lab = win(C[11], C[14]); room = np.clip(win(C[24], C[26]), 0, 1); quiet = np.clip(win(C[23], C[24]) + win(C[26], DUR), 0, 1); inside = np.clip(1 - lab - room - quiet, 0, 1)
hum = (np.sin(2 * np.pi * 128 * tt) * 0.12 + np.sin(2 * np.pi * 256 * tt) * 0.05)[:, None]
amb = colored2(420, 0.9) * 0.4 * inside[:, None] + hum * inside[:, None] + colored2(900, 1.2) * 0.3 * lab[:, None] + colored2(350, 0.8) * 0.25 * room[:, None] + colored2(180, 0.5) * 0.12 * quiet[:, None]

vpath = BUILD_DIR + "/voice_tight.wav"
voice = np.zeros((N, 2))
if os.path.exists(vpath):
    v = read_wav(vpath, "highpass=f=70,acompressor=threshold=-24dB:ratio=1.5:attack=5:release=80:makeup=1")
    # the level is ridden by section: hushed for the turn and the sea floor, full for the jokes
    ride = np.interp(tt, *zip(*[(0, 0.5), (T["imagine"], 0), (T["quartz"], -0.2), (T["zap"], 0.6), (T["so"], 0), (T["problem"], -0.6), (T["counts"], 0), (T["doit"], 0.7), (T["coil"], 0), (T["air"], -0.4), (T["drifts"], 0.5), (T["your"], -0.6), (DUR, -0.4)]))
    v = np.pad(v, (0, max(0, N - len(v))))[:N] * 10 ** (1.25 * ride / 20)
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
