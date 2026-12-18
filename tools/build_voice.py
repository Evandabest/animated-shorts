"""voice/build/<project>/<run>/zh/*.wav -> voice/build/<project>/<run>/voice_tight.wav + src/words.json. Trims each line by level, shortens inner pauses, joins, then force-aligns
every word with the aligner in engines/. Run by tools/audio.sh: build_voice.py"""
import json, os, subprocess, sys, re, unicodedata, numpy as np, soundfile as sf, soxr
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from paths import ROOT as root, VOICE_DIR, BUILD_DIR
SR = 48000
GAP = dict(hook1=.16, hook2=.10, hook3=.18, lovely=.2, milk=.1, reader=.14, four=.2, cash=.18, shelves=.3, strange=.14, three=.3, cloud=.16, answers=.34, aloud=.14, trade=.12, greg=.34, back=.16, end=0)
INNER = dict(answers=.2, lovely=.16, greg=.18, strange=.2, end=.22)
out, segs, t = [np.zeros(int(.06*SR), np.float32)], [], .06
for id, text, _ in json.load(open(f"{VOICE_DIR}/script.json")):
    y, sr = sf.read(f"{BUILD_DIR}/zh/{id}.wav", dtype="float32"); y = y if y.ndim == 1 else y.mean(1); y = soxr.resample(y, sr, SR)
    h = SR//100; e = np.array([np.sqrt(np.mean(y[i:i+h]**2)) for i in range(0, len(y)-h, h)]); db = 20*np.log10(e/np.percentile(e, 95)+1e-9)
    on = db > -38; ix = np.flatnonzero(on); a, b = max(0, ix[0]-4), min(len(on), ix[-1]+7)
    keep, i, mx = [], a, INNER.get(id, .12)
    while i < b:
        j = i
        while j < b and on[j] == on[i]: j += 1
        n = j-i
        if not on[i] and n*.01 > mx:
            k = int(mx*50); keep += [(i, i+k), (j-k, j)]
        else: keep.append((i, j))
        i = j
    m = []
    for p, q in keep:
        if m and m[-1][1] == p: m[-1][1] = q
        else: m.append([p, q])
    f = int(.005*SR); parts = []
    for p, q in m:
        x = y[p*h:q*h].copy(); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f); parts.append(x)
    x = np.concatenate(parts); x *= .09/np.sqrt(np.mean(x[np.abs(x) > .01]**2))
    segs.append(dict(id=id, start=t, end=t+len(x)/SR, toks=text.split())); out += [x, np.zeros(int(GAP[id]*SR), np.float32)]; t += len(x)/SR+int(GAP[id]*SR)/SR
out.append(np.zeros(int(.3*SR), np.float32)); y = np.concatenate(out); sf.write(f"{BUILD_DIR}/voice_tight.wav", y, SR)
sp = lambda w: "".join(c for c in w.upper() if "A" <= c <= "Z" or c == "'")
toks = []
for s in segs:
    s["words"] = []
    for w in s["toks"]: s["words"].append(sp(w)); toks.append(w)
json.dump(dict(audio=f"{BUILD_DIR}/voice_tight.wav", aligner_dir=f"{root}/engines/aligner", output_dir=BUILD_DIR, segments=[{k: s[k] for k in ("start", "end", "words")} for s in segs]), open(f"{BUILD_DIR}/align_req.json", "w"))
subprocess.run([sys.executable, "-I", f"{root}/engines/align_worker.py"], stdin=open(f"{BUILD_DIR}/align_req.json"), check=True)
r = json.load(open(f"{BUILD_DIR}/result.json")); assert "error" not in r, r
W = [x for s in r["segments"] for x in s]; assert len(W) == len(toks)
json.dump([dict(w=w, s=round(x["start"], 3), e=round(x["end"], 3)) for w, x in zip(toks, W)], open(f"{root}/src/words.json", "w"))
print(len(W), "words", round(W[-1]["end"], 2), "s", round(len(W)/W[-1]["end"]*60), "wpm; low scores", [(w, round(x["score"], 2)) for w, x in zip(toks, W) if x["score"] < .5])
i = 0
for s in segs: print(i, s["id"], round(s["start"], 2), round(s["end"], 2)); i += len(s["toks"])
