"""Narrate voice/script.json with Vocalize's speech stage. Run with Vocalize's own Python from its folder.
usage: python -P vocalize_take.py <project> <edge voice>   (no RVC model: stock narrator)"""
import asyncio, json, os, sys
root, voice = sys.argv[1], sys.argv[2]
sys.path.insert(0, os.getcwd())
from vocalize import engine
async def main():
    for id, text, rate in json.load(open(f"{root}/voice/script.json")):
        await engine.synthesize_tts(text, voice, rate, f"{root}/voice/build/raw/{id}.mp3")
asyncio.run(main())
