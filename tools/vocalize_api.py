"""Send voice/<project>/script.json to the Vocalize API, one request per line. usage: vocalize_api.py <model> <edge voice> <pitch> [only ids]  (project and run: project.json)"""
import json, os, sys, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from paths import VOICE_DIR, BUILD_DIR
model, voice, pitch = sys.argv[1:4]; only = set(sys.argv[4:])
os.makedirs(f"{BUILD_DIR}/zh", exist_ok=True)
for id, text, rate in json.load(open(f"{VOICE_DIR}/script.json")):
    if only and id not in only: continue
    body = dict(text=text, voice=voice, model=model, tts_rate=rate, pitch=int(pitch), protect=0.33, export_format="wav", fallback=False)
    r = urllib.request.Request(f"http://127.0.0.1:{os.environ.get('PORT', '8647')}/tts", json.dumps(body).encode(), {"Content-Type": "application/json"})
    open(f"{BUILD_DIR}/zh/{id}.wav", "wb").write(urllib.request.urlopen(r, timeout=300).read()); print(id, flush=True)
