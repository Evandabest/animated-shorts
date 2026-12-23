"""Speak voice/<project>/script.json through the Vocalize API as one POST /tts/batch (project and run: project.json).
usage: vocalize_api.py <model> <edge voice> <pitch>
Vocalize speaks each line, trims it, shortens its inner pauses, levels it and joins the lines with the gaps in voice/<project>/timing.json.
Writes voice/build/<project>/<run>/voice_tight.wav (the joined take), zh/<id>.wav (each line) and manifest.json (where each line landed)."""
import io, json, os, sys, urllib.error, urllib.request, zipfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from paths import VOICE_DIR, BUILD_DIR
if len(sys.argv) != 4: sys.exit("usage: vocalize_api.py <model> <edge voice> <pitch>. Lines can't be redone alone: the whole script is spoken in one call.")
model, voice, pitch = sys.argv[1:4]
API = os.environ.get("VOCALIZE_URL", "http://127.0.0.1:8011")
os.makedirs(f"{BUILD_DIR}/zh", exist_ok=True)
script = json.load(open(f"{VOICE_DIR}/script.json")); timing = json.load(open(f"{VOICE_DIR}/timing.json"))
missing = [id for id, _, _ in script if id not in timing["gap"]]
if missing: sys.exit(f"timing.json has no gap for: {missing}")
lines = [dict(id=id, text=text, rate=rate, gap_after=timing["gap"][id], max_pause=timing.get("inner", {}).get(id, 0.12)) for id, text, rate in script]
body = dict(voice=voice, model=model, pitch=int(pitch), protect=0.33, export_format="wav", lines=lines, output="zip")
req = urllib.request.Request(API + "/tts/batch", json.dumps(body).encode(), {"Content-Type": "application/json"})
try: z = zipfile.ZipFile(io.BytesIO(urllib.request.urlopen(req, timeout=3600).read()))
except urllib.error.HTTPError as e: sys.exit(f"/tts/batch failed ({e.code}): {e.read().decode(errors='replace')}")
m = json.loads(z.read("manifest.json"))
assert [l["id"] for l in m["lines"]] == [l["id"] for l in lines], "manifest lines don't match the script"
open(f"{BUILD_DIR}/voice_tight.wav", "wb").write(z.read(m["file"]))
for l in m["lines"]: open(f"{BUILD_DIR}/zh/{l['id']}.wav", "wb").write(z.read(l["file"]))
json.dump(m, open(f"{BUILD_DIR}/manifest.json", "w"), indent=1)
print(len(lines), "lines, stitched by Vocalize -> voice_tight.wav, manifest.json")
