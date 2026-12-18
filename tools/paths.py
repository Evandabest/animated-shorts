"""Where one project's run keeps its files; see tools/paths.mjs. Set in project.json, override with PROJECT=... RUN=...
usage: sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from paths import ROOT, OUT_DIR, VOICE_DIR, BUILD_DIR"""
import json, os
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
_cfg = json.load(open(os.path.join(ROOT, "project.json")))
PROJECT = os.environ.get("PROJECT") or _cfg["project"]
RUN = os.environ.get("RUN") or _cfg["run"]
OUT_DIR = os.path.join(ROOT, "out", PROJECT, RUN)
WORK_DIR = os.path.join(OUT_DIR, "_work")
VOICE_DIR = os.path.join(ROOT, "voice", PROJECT)
BUILD_DIR = os.path.join(ROOT, "voice", "build", PROJECT, RUN)
