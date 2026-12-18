"""Send voice/script.json to the Vocalize API, one request per line. usage: vocalize_api.py <project> <model> <edge voice> <pitch> <out dir> [only ids]"""
import json, sys, urllib.request
root, model, voice, pitch, out = sys.argv[1:6]; only = set(sys.argv[6:])
for id, text, rate in json.load(open(f"{root}/voice/script.json")):
    if only and id not in only: continue
    body = dict(text=text, voice=voice, model=model, tts_rate=rate, pitch=int(pitch), protect=0.33, export_format="wav")
    r = urllib.request.Request("http://127.0.0.1:8011/tts", json.dumps(body).encode(), {"Content-Type": "application/json"})
    open(f"{root}/voice/{out}/{id}.wav", "wb").write(urllib.request.urlopen(r, timeout=300).read()); print(id, flush=True)
