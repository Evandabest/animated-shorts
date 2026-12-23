"""Speak voice/<project>/script.json through the Vocalize API (project and run: project.json).
usage: vocalize_api.py <model> <edge voice> <pitch> [--lines | ids...]
  (nothing)  one POST /tts/batch for the whole script (default). If Edge-TTS fails, all of it is spoken by Kokoro.
  --lines    one POST /tts per line instead, so progress is visible and finished lines are kept if a later one fails.
  ids...     redo only these lines with POST /tts, then join the script again from the takes on disk.
Per line, Edge-TTS is retried and there is no Kokoro fallback, so one film never mixes two speakers.
Every way writes voice/build/<project>/<run>/voice_tight.wav, zh/<id>.wav and manifest.json (where each line landed)."""
import io, json, os, sys, time, urllib.error, urllib.request, zipfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from paths import ROOT, VOICE_DIR, BUILD_DIR
TRIES = 5
if len(sys.argv) < 4: sys.exit(__doc__)
model, voice, pitch = sys.argv[1:4]; rest = sys.argv[4:]
per_line = bool(rest); only = [a for a in rest if a != "--lines"]
API = os.environ.get("VOCALIZE_URL", "http://127.0.0.1:8011")
os.makedirs(f"{BUILD_DIR}/zh", exist_ok=True)
script = json.load(open(f"{VOICE_DIR}/script.json")); timing = json.load(open(f"{VOICE_DIR}/timing.json"))
missing = [id for id, _, _ in script if id not in timing["gap"]]
if missing: sys.exit(f"timing.json has no gap for: {missing}")
ids = [id for id, _, _ in script]
pause = {id: (timing["gap"][id], timing.get("inner", {}).get(id, 0.12)) for id in ids}
settings = dict(voice=voice, model=model, pitch=int(pitch), protect=0.33, export_format="wav")
MANIFEST, TAKE = f"{BUILD_DIR}/manifest.json", f"{BUILD_DIR}/voice_tight.wav"

def post(path, body):
    req = urllib.request.Request(API + path, json.dumps(body).encode(), {"Content-Type": "application/json"})
    return urllib.request.urlopen(req, timeout=3600).read()

def save(path, data):
    with open(path, "wb") as f: f.write(data)

def batch():
    lines = [dict(id=id, text=text, rate=rate, gap_after=pause[id][0], max_pause=pause[id][1]) for id, text, rate in script]
    try: z = zipfile.ZipFile(io.BytesIO(post("/tts/batch", dict(settings, lines=lines, output="zip"))))
    except urllib.error.HTTPError as e: sys.exit(f"/tts/batch failed ({e.code}): {e.read().decode(errors='replace')}")
    m = json.loads(z.read("manifest.json"))
    assert [l["id"] for l in m["lines"]] == ids, "manifest lines don't match the script"
    save(TAKE, z.read(m["file"]))
    for l in m["lines"]: save(f"{BUILD_DIR}/zh/{l['id']}.wav", z.read(l["file"]))
    return m

def speak(id, text, rate):
    for attempt in range(1, TRIES + 1):
        try: return post("/tts", dict(settings, text=text, tts_rate=rate, fallback=False))
        except urllib.error.HTTPError as e:
            detail = e.read().decode(errors="replace")
            if attempt == TRIES or "Text-to-speech failed" not in detail:
                sys.exit(f"line '{id}' failed ({e.code}): {detail}")
            print(f"{id}: Edge-TTS failed, retry {attempt}", flush=True); time.sleep(3 * attempt)

def line_by_line():
    unknown = [id for id in only if id not in ids]
    if unknown: sys.exit(f"not in script.json: {unknown}")
    if only and os.path.exists(MANIFEST) and json.load(open(MANIFEST)).get("engine") == "kokoro":
        sys.exit("The last take was spoken by Kokoro, so redoing lines with Edge would mix speakers. Redo the whole script.")
    todo = [l for l in script if not only or l[0] in only]
    if only:
        absent = [id for id in ids if id not in only and not os.path.exists(f"{BUILD_DIR}/zh/{id}.wav")]
        if absent: sys.exit(f"no earlier take for {absent}: list them too, or run without ids")
    # The old take no longer matches once a line is replaced.
    for path in (TAKE, MANIFEST):
        if os.path.exists(path): os.remove(path)
    for id, text, rate in todo:
        save(f"{BUILD_DIR}/zh/{id}.wav", speak(id, text, rate)); print(id, flush=True)
    sys.path.insert(0, f"{ROOT}/engines/vocalize"); sys.dont_write_bytecode = True
    from vocalize.stitch import stitch
    import soundfile as sf
    spans = stitch([(f"{BUILD_DIR}/zh/{id}.wav", *pause[id]) for id in ids], TAKE)
    return dict(file="voice_tight.wav", engine="edge", sample_rate=sf.info(TAKE).samplerate,
                lines=[dict(id=id, file=f"zh/{id}.wav", start=round(a, 4), end=round(b, 4)) for id, (a, b) in zip(ids, spans)])

m = line_by_line() if per_line else batch()
with open(MANIFEST, "w") as f: json.dump(m, f, indent=1)
print(len(ids), "lines ->", "voice_tight.wav, manifest.json", f"(engine: {m['engine']})")
