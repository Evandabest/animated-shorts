"""Speak voice/<project>/script.json through the Vocalize API (project and run: project.json).
usage: vocalize_api.py <model> <edge voice> <pitch> [only ids]
  no ids: one POST /tts/batch for the whole script. Vocalize speaks each line, trims it, shortens its inner pauses, levels it and joins
          the lines with the gaps in voice/<project>/timing.json. Writes zh/<id>.wav per line and voice_tight.wav, the stitched take.
  ids:    one POST /tts per line named, overwriting zh/<id>.wav; tools/audio.sh time then re-stitches with the same Vocalize code."""
import io, json, os, sys, urllib.error, urllib.request, zipfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from paths import VOICE_DIR, BUILD_DIR
model, voice, pitch = sys.argv[1:4]; only = set(sys.argv[4:])
API = os.environ.get("VOCALIZE_URL", "http://127.0.0.1:8011")
os.makedirs(f"{BUILD_DIR}/zh", exist_ok=True)
script = json.load(open(f"{VOICE_DIR}/script.json"))
ids = [id for id, _, _ in script]
if only - set(ids): sys.exit(f"not in script.json: {sorted(only - set(ids))}")
timing = json.load(open(f"{VOICE_DIR}/timing.json"))
if set(ids) - set(timing["gap"]): sys.exit(f"timing.json has no gap for: {sorted(set(ids) - set(timing['gap']))}")
voice_settings = dict(voice=voice, model=model, pitch=int(pitch), protect=0.33, export_format="wav")

def post(path, body):
    r = urllib.request.Request(API + path, json.dumps(body).encode(), {"Content-Type": "application/json"})
    try: return urllib.request.urlopen(r, timeout=3600).read()
    except urllib.error.HTTPError as e: sys.exit(f"{path} failed ({e.code}): {e.read().decode(errors='replace')}")

if only:
    for id, text, rate in script:
        if id not in only: continue
        open(f"{BUILD_DIR}/zh/{id}.wav", "wb").write(post("/tts", dict(voice_settings, text=text, tts_rate=rate))); print(id, flush=True)
    # the stitched take no longer matches its lines; tools/audio.sh time rebuilds it
    if os.path.exists(f"{BUILD_DIR}/voice_tight.wav"): os.remove(f"{BUILD_DIR}/voice_tight.wav")
else:
    lines = [dict(id=id, text=text, rate=rate, gap_after=timing["gap"][id], max_pause=timing.get("inner", {}).get(id, 0.12)) for id, text, rate in script]
    z = zipfile.ZipFile(io.BytesIO(post("/tts/batch", dict(voice_settings, lines=lines, output="zip"))))
    for name in z.namelist():
        if name.startswith("lines/"): id = name.rsplit("/", 1)[1].split("_", 1)[1].rsplit(".", 1)[0]; open(f"{BUILD_DIR}/zh/{id}.wav", "wb").write(z.read(name)); print(id, flush=True)
        else: open(f"{BUILD_DIR}/voice_tight.wav", "wb").write(z.read(name))
    print(len(lines), "lines, stitched by Vocalize -> voice_tight.wav")
