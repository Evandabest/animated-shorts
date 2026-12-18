import sys, librosa, numpy as np
for p in sys.argv[1:]:
    y, sr = librosa.load(p, sr=16000); f, v, _ = librosa.pyin(y, fmin=50, fmax=400, sr=sr); f = f[~np.isnan(f)]
    print(p.split('/')[-2:], round(len(y)/sr,2), 's  f0 p5/50/95', np.percentile(f,[5,50,95]).round(), 'peak', abs(y).max().round(2))
