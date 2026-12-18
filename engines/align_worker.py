"""Force-align known words to speech with a local CTC model. Runs under Vocalize's Python.

Reads one JSON request from stdin and writes result.json into its output folder.
Each word arrives as a spelling of A to Z and apostrophes. Times come from the
frames the model assigns to its letters. Nothing is estimated from text length.
"""

import json
import sys
from pathlib import Path

RATE = 16000


def align(request: dict) -> dict:
    import soundfile
    import soxr
    import torch
    import torchaudio.functional as audio_functional
    from transformers import Wav2Vec2ForCTC

    folder = Path(request["aligner_dir"])
    vocabulary = json.loads((folder / "vocab.json").read_text(encoding="utf-8"))
    preprocessing = json.loads((folder / "preprocessor_config.json").read_text(encoding="utf-8"))
    model = Wav2Vec2ForCTC.from_pretrained(folder, local_files_only=True).eval()
    blank, separator = model.config.pad_token_id, vocabulary["|"]

    samples, rate = soundfile.read(request["audio"], dtype="float32")
    if rate != RATE:
        samples = soxr.resample(samples, rate, RATE)

    segments = []
    for segment in request["segments"]:
        clip = torch.from_numpy(samples[round(segment["start"] * RATE):round(segment["end"] * RATE)].copy())
        if preprocessing.get("do_normalize"):
            clip = (clip - clip.mean()) / (clip.std() + 1e-7)
        with torch.inference_mode():
            scores = model(clip[None]).logits[0].log_softmax(-1)
        targets, sizes = [], []
        for spelling in segment["words"]:
            if targets:
                targets.append(separator)
            tokens = [vocabulary[letter] for letter in spelling]
            targets += tokens
            sizes.append(len(tokens))
        path, path_scores = audio_functional.forced_align(scores[None], torch.tensor([targets]), blank=blank)
        spans = audio_functional.merge_tokens(path[0], path_scores[0].exp(), blank=blank)
        if len(spans) != len(targets):
            raise RuntimeError("The aligner did not place every letter.")

        seconds = len(clip) / RATE / scores.shape[0]
        words, position = [], 0
        for size in sizes:
            letters_in_word = spans[position:position + size]
            frames = sum(len(span) for span in letters_in_word)
            words.append({
                "start": segment["start"] + letters_in_word[0].start * seconds,
                "end": segment["start"] + letters_in_word[-1].end * seconds,
                "score": sum(span.score * len(span) for span in letters_in_word) / frames,
            })
            position += size + 1
        segments.append(words)
    return {"segments": segments}


def main() -> None:
    request = json.load(sys.stdin)
    try:
        result = align(request)
    except Exception as error:
        result = {"error": str(error)[:600] or type(error).__name__}
    (Path(request["output_dir"]) / "result.json").write_text(json.dumps(result), encoding="utf-8")


if __name__ == "__main__":
    main()
