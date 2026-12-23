"""Time every word of the joined take: voice/build/<project>/<run>/voice_tight.wav -> src/words.json. Run by tools/audio.sh time.
Where each line sits in the take comes from manifest.json, which Vocalize returned with it (tools/audio.sh voice)."""
import json, os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from paths import ROOT as root, VOICE_DIR, BUILD_DIR
take = f"{BUILD_DIR}/voice_tight.wav"
if not os.path.exists(f"{BUILD_DIR}/manifest.json"): sys.exit("No manifest.json: run tools/audio.sh voice first.")
at = {l["id"]: l for l in json.load(open(f"{BUILD_DIR}/manifest.json"))["lines"]}
script = json.load(open(f"{VOICE_DIR}/script.json"))
if [id for id, _, _ in script] != list(at): sys.exit("script.json changed since the voice was made: run tools/audio.sh voice again.")
segs = [dict(id=id, start=at[id]["start"], end=at[id]["end"], toks=text.split()) for id, text, _ in script]
sp = lambda w: "".join(c for c in w.upper() if "A" <= c <= "Z" or c == "'")
toks = [w for s in segs for w in s["toks"]]
json.dump(dict(audio=take, aligner_dir=f"{root}/engines/aligner", output_dir=BUILD_DIR, segments=[dict(start=s["start"], end=s["end"], words=[sp(w) for w in s["toks"]]) for s in segs]), open(f"{BUILD_DIR}/align_req.json", "w"))
subprocess.run([sys.executable, "-I", f"{root}/engines/align_worker.py"], stdin=open(f"{BUILD_DIR}/align_req.json"), check=True)
r = json.load(open(f"{BUILD_DIR}/result.json")); assert "error" not in r, r
W = [x for s in r["segments"] for x in s]; assert len(W) == len(toks)
json.dump([dict(w=w, s=round(x["start"], 3), e=round(x["end"], 3)) for w, x in zip(toks, W)], open(f"{root}/src/words.json", "w"))
print(len(W), "words", round(W[-1]["end"], 2), "s", round(len(W)/W[-1]["end"]*60), "wpm; low scores", [(w, round(x["score"], 2)) for w, x in zip(toks, W) if x["score"] < .5])
i = 0
for s in segs: print(i, s["id"], round(s["start"], 2), round(s["end"], 2)); i += len(s["toks"])
