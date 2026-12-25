"""Apply the requested Vocalize RVC checkpoint to the fresh Edge takes."""
import argparse
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--run", default="v11")
    args = parser.parse_args()
    build = ROOT / "voice" / "build" / "BillionsOfTransistors" / args.run
    engine = ROOT / "engines" / "vocalize"
    output = build / "zhongli"
    output.mkdir(parents=True, exist_ok=True)
    os.environ["VOICES_DIR"] = str(ROOT / "voice" / "models")
    os.environ["TMP_DIR"] = str(build / "vocalize_tmp")
    os.environ.setdefault("PYTORCH_ENABLE_MPS_FALLBACK", "1")
    os.chdir(engine)
    sys.path.insert(0, str(engine))
    from vocalize.engine import convert
    from vocalize.schemas import TTSRequest

    for take in sorted((build / "takes").glob("*.mp3")):
        target = output / (take.stem + ".wav")
        if target.exists() and target.stat().st_mtime > take.stat().st_mtime and target.stat().st_size > 200:
            continue
        request = TTSRequest(text=take.stem, voice="en-US-AndrewNeural", model="zhongli", pitch=-2,
                             protect=.33, export_format="wav")
        convert(str(take), str(target), request)
        if not target.exists() or target.stat().st_size <= 200:
            raise RuntimeError(f"Vocalize did not convert {take.name}")
        print(f"Converted {take.stem}", flush=True)

if __name__ == "__main__":
    main()
