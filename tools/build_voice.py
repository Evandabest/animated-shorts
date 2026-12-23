"""Time every word of the stitched take: voice/build/<project>/<run>/voice_tight.wav -> src/words.json. Run by tools/audio.sh time.
The take is stitched by Vocalize (/tts/batch). This uses the same code, engines/vocalize/vocalize/stitch.py, to find where each line
landed, and re-stitches the take from zh/<id>.wav first if it is missing or no longer matches its lines (after redoing single lines)."""
import json, os, subprocess, sys, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from paths import ROOT as root, VOICE_DIR, BUILD_DIR
sys.path.insert(0, f"{root}/engines/vocalize"); from vocalize import stitch as S
timing = json.load(open(f"{VOICE_DIR}/timing.json")); GAP, INNER = timing["gap"], timing.get("inner", {})
take = f"{BUILD_DIR}/voice_tight.wav"
segs, takes, t, sr = [], [], S._LEAD_SECONDS, None
for id, text, _ in json.load(open(f"{VOICE_DIR}/script.json")):
    path, mx = f"{BUILD_DIR}/zh/{id}.wav", INNER.get(id, 0.12)
    y, rate = sf.read(path, dtype="float32"); y = y if y.ndim == 1 else y.mean(axis=1); sr = sr or rate
    n = len(S._tighten(y, rate, mx)) / rate
    segs.append(dict(id=id, start=t, end=t + n, toks=text.split())); takes.append((path, GAP[id], mx)); t += n + GAP[id]
want = t + S._TAIL_SECONDS
if not os.path.exists(take) or abs(sf.info(take).duration - want) > 1.5 / sr:
    S.stitch(takes, take); print("re-stitched", take, "from its lines")
sp = lambda w: "".join(c for c in w.upper() if "A" <= c <= "Z" or c == "'")
toks = [w for s in segs for w in s["toks"]]
for s in segs: s["words"] = [sp(w) for w in s["toks"]]
json.dump(dict(audio=take, aligner_dir=f"{root}/engines/aligner", output_dir=BUILD_DIR, segments=[{k: s[k] for k in ("start", "end", "words")} for s in segs]), open(f"{BUILD_DIR}/align_req.json", "w"))
subprocess.run([sys.executable, "-I", f"{root}/engines/align_worker.py"], stdin=open(f"{BUILD_DIR}/align_req.json"), check=True)
r = json.load(open(f"{BUILD_DIR}/result.json")); assert "error" not in r, r
W = [x for s in r["segments"] for x in s]; assert len(W) == len(toks)
json.dump([dict(w=w, s=round(x["start"], 3), e=round(x["end"], 3)) for w, x in zip(toks, W)], open(f"{root}/src/words.json", "w"))
print(len(W), "words", round(W[-1]["end"], 2), "s", round(len(W)/W[-1]["end"]*60), "wpm; low scores", [(w, round(x["score"], 2)) for w, x in zip(toks, W) if x["score"] < .5])
i = 0
for s in segs: print(i, s["id"], round(s["start"], 2), round(s["end"], 2)); i += len(s["toks"])
