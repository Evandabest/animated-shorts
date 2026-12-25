"""Generate new narration, timed captions and sound stems for the transistor short."""
import argparse
import asyncio
import json
import re
import subprocess
import tempfile
import wave
from pathlib import Path

import numpy as np

SAMPLE_RATE = 48000
ROOT = Path(__file__).resolve().parents[2]
PROJECT = "BillionsOfTransistors"

def ffmpeg(*args):
    return subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *map(str, args)],
                          check=True, capture_output=True).stdout

def decoded(path):
    pcm = ffmpeg("-i", path, "-ac", 1, "-ar", SAMPLE_RATE, "-f", "f32le", "-")
    return np.frombuffer(pcm, dtype="<f4").copy()

def write_wav(path, samples):
    with wave.open(str(path), "wb") as output:
        output.setparams((1, 2, SAMPLE_RATE, 0, "NONE", "not compressed"))
        output.writeframes(np.clip(samples * 32767, -32768, 32767).astype("<i2").tobytes())

def clean(word):
    return re.sub(r"[^\w’'-]", "", word)

async def edge_take(text, rate, pitch, path):
    import edge_tts
    if path.exists() and path.with_suffix(".json").exists():
        return json.loads(path.with_suffix(".json").read_text())
    voice = edge_tts.Communicate(text, "en-US-AndrewNeural", rate=f"{rate:+d}%", pitch=f"{pitch:+d}Hz", boundary="WordBoundary")
    timestamps = []
    with path.open("wb") as output:
        async for event in voice.stream():
            if event["type"] == "audio":
                output.write(event["data"])
            elif event["type"] == "WordBoundary":
                start = event["offset"] / 10_000_000
                end = start + event["duration"] / 10_000_000
                timestamps.append([event["text"], start, end])
    path.with_suffix(".json").write_text(json.dumps(timestamps))
    return timestamps

def local_take(text, rate, path, whisper):
    spoken = text.replace("A17", "A seventeen")
    subprocess.run(["say", "-v", "Reed (English (US))", "-r", str(rate), "-o", str(path), spoken], check=True)
    segments, _ = whisper.transcribe(decoded(path)[::3], language="en", beam_size=5, word_timestamps=True)
    result = [[w.word.strip(), w.start, w.end] for segment in segments for w in segment.words]
    for i in range(len(result)-1):
        if result[i][0].lower() == "a" and result[i+1][0].lower() in ("seventeen", "17"):
            result[i:i+2] = [["A17", result[i][1], result[i+1][2]]]
            break
    return result

def normalize(source, destination, level):
    ffmpeg("-i", source, "-af", f"loudnorm=I={level}:TP=-1.5:LRA=2", "-ar", SAMPLE_RATE, destination)

def measure(path):
    p = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(path), "-af", "ebur128=peak=true",
                        "-f", "null", "-"], check=True, capture_output=True, text=True)
    return p.stderr.split("Summary:")[-1].strip()

async def produce(args):
    root = args.root
    build = root / "voice" / "build" / PROJECT / args.run
    public = build / "assets"
    lines = build / "takes"
    for directory in (public, lines):
        directory.mkdir(parents=True, exist_ok=True)
    from faster_whisper import WhisperModel
    whisper = WhisperModel(args.model, device="cpu", compute_type="int8", cpu_threads=4)
    source = json.loads((build / "script.json").read_text())
    timeline, captions, joined, transcript = [], [], [], []
    elapsed = 0
    for i, (shot, text, direction, rate) in enumerate(source):
        if args.local:
            path = lines / (shot + ".aiff")
            timestamps = local_take(text, rate, path, whisper)
        else:
            path = lines / (shot + ".mp3")
            pitch = [0,4,1,-1,0,-3,4,1,0,-5,-7,0,-6,2,5,3,1,2,0,2,-5][i]
            timestamps = await asyncio.wait_for(edge_take(text, round((rate-188)*.55), pitch, path), 22)
        if args.converted:
            path = build / "zhongli" / (shot + ".wav")
        data = decoded(path)
        envelope = np.max(np.abs(data[:len(data)//240*240].reshape(-1, 240)), axis=1)
        voiced = np.flatnonzero(envelope > .0045)
        if not len(voiced) or not timestamps:
            raise RuntimeError(f"No audible narration or timestamps for {shot}")
        start = max(0, voiced[0]*240 - 1920)
        end = min(len(data), (voiced[-1]+1)*240 + 2640)
        speech = data[start:end].copy()
        padding = .16 if shot == "under" else (.27 if shot == "end" else .074)
        # Target 208 wpm with small gaps and room for the reveal.
        target = len(text.split()) / (208/60) - padding
        factor = max(.87, min(1.24, len(speech)/SAMPLE_RATE/target))
        if abs(factor-1) > .012:
            with tempfile.TemporaryDirectory() as temp:
                fn = Path(temp) / "trim.wav"
                write_wav(fn, speech)
                pcm = ffmpeg("-i", fn, "-af", f"atempo={factor:.6f}", "-f", "f32le", "-")
                speech = np.frombuffer(pcm, dtype="<f4").copy()
        else:
            factor = 1
        speech[:192] *= np.linspace(0,1,192)
        speech[-384:] *= np.linspace(1,0,384)
        duration = len(speech) + round(SAMPLE_RATE*padding)
        timeline.append(dict(id=shot, start=round(elapsed/SAMPLE_RATE, 5), end=round((elapsed+duration)/SAMPLE_RATE, 5)))
        expected = [clean(s) for s in text.split()]
        heard = [clean(item[0]).lower() for item in timestamps]
        # Edge's returned words are the synthesis boundary events. Verify the soundtrack separately.
        if len(heard) != len(expected):
            print(f"Boundary discrepancy {shot}: {heard} vs {expected}", flush=True)
        for index, (word, onset, offset) in enumerate(timestamps):
            label = expected[index] if len(heard) == len(expected) else clean(word)
            s = max(0, (onset-start/SAMPLE_RATE)/factor)
            e = max(s+.055, (offset-start/SAMPLE_RATE)/factor)
            captions.append(dict(w=label, s=round(elapsed/SAMPLE_RATE+s,4), e=round(elapsed/SAMPLE_RATE+e,4)))
        verified, _ = whisper.transcribe(speech[::3].copy(), language="en", beam_size=5,
                                         condition_on_previous_text=False)
        actual = " ".join(segment.text.strip() for segment in verified)
        transcript.append((shot,text,actual))
        print(f"{shot:10} {elapsed/SAMPLE_RATE:5.2f}s | {actual}", flush=True)
        joined.extend([speech, np.zeros(duration-len(speech), dtype=np.float32)])
        elapsed += duration

    voice = np.concatenate(joined)
    seconds = np.arange(len(voice)) / SAMPLE_RATE
    score = .0014 * np.sin(2*np.pi*55*seconds) + .0010 * np.sin(2*np.pi*82.4*seconds)
    effects = np.zeros(len(voice))
    rng = np.random.default_rng(1900)

    def lay(track, audio, at):
        start = round(SAMPLE_RATE * max(at,0))
        count = min(len(audio), len(track)-start)
        if count > 0:
            track[start:start+count] += audio[:count]

    for i, shot in enumerate(timeline):
        t = shot["start"]
        if i not in (10,11,12):
            notes = [220, 329.63, 369.99, 493.88, 277.18, 440]
            grain = np.arange(SAMPLE_RATE*2)/SAMPLE_RATE
            hz = notes[i%len(notes)] * (2 if i%4 == 3 else 1)
            ring = .007 * (np.sin(2*np.pi*hz*grain) + .31*np.sin(2*np.pi*2.01*hz*grain))
            lay(score, ring*(1-np.exp(-grain*170))*np.exp(-grain*3.7), t+.12)
        if i in (1,2,4,5,7,9,14,15,19):
            jet = np.arange(19200)/SAMPLE_RATE
            noise = np.convolve(rng.standard_normal(len(jet)), np.hanning(25)/12, mode="same")
            body = np.sin(2*np.pi*(92*jet+230*jet**2))
            lay(effects, (noise*.007 + body*.003)*np.sin(np.pi*jet/.4)**2, t-.12)
        if i in (3,11,13,16,17,18):
            tick = np.arange(14160)/SAMPLE_RATE
            hz = 715 if i==13 else 292
            lay(effects, .019*np.sin(2*np.pi*hz*tick)*(1-np.exp(-tick*490))*np.exp(-tick*27),
                t + (.71 if i==13 else .25))
    fade = np.minimum(1, seconds/.12) * np.minimum(1,(seconds[-1]-seconds)/.20)
    write_wav(build/"voice_raw.wav", voice)
    normalize(build/"voice_raw.wav",build/"voice.wav",-14)
    write_wav(build/"score.wav", score*fade)
    write_wav(build/"effects.wav", effects*fade)
    write_wav(build/"bed_raw.wav",(score+effects)*fade)
    normalize(build/"bed_raw.wav",build/"bed.wav",-31)
    write_wav(build/"premix.wav",decoded(build/"voice.wav") + decoded(build/"bed.wav"))
    normalize(build/"premix.wav", public/"mix.wav",-14)
    (build/"transcript.json").write_text(json.dumps(transcript, indent=2)+"\n")
    (build/"measurements.txt").write_text("\n\n".join(f"{name}\n{measure(path)}" for name,path in
        [("Voice",build/"voice.wav"),("Bed",build/"bed.wav"),("Mix",public/"mix.wav")])+"\n")
    target = root / "src" / "transistors" / "timing.json"
    target.write_text(json.dumps(dict(length=round(elapsed/SAMPLE_RATE,5),shots=timeline,words=captions),indent=2)+"\n")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", type=Path, default=ROOT)
    parser.add_argument("--run", default="v11")
    parser.add_argument("--model", default="small")
    parser.add_argument("--converted", action="store_true", help="Use the converted Zhongli WAVs.")
    parser.add_argument("--local", action="store_true", help="Use the installed macOS Reed voice.")
    asyncio.run(produce(parser.parse_args()))
