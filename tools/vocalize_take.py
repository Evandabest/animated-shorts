"""Narrate voice/<project>/script.json with Vocalize's speech stage. Run with Vocalize's own Python from its folder.
usage: python -P vocalize_take.py <edge voice>   (no RVC model: stock narrator)"""
import asyncio, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from paths import VOICE_DIR, BUILD_DIR
voice = sys.argv[1]
os.makedirs(f"{BUILD_DIR}/raw", exist_ok=True)
sys.path.insert(0, os.getcwd())
from vocalize import engine
async def main():
    for id, text, rate in json.load(open(f"{VOICE_DIR}/script.json")):
        await engine.synthesize_tts(text, voice, rate, f"{BUILD_DIR}/raw/{id}.mp3")
asyncio.run(main())
