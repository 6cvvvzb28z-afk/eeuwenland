#!/usr/bin/env python3
"""python3 test/sound_check.py [regex] [--pic] : loudness, peaks, clicks and tone of shots/sound_*.wav; --pic also makes spectrum pictures with ffmpeg"""
import sys, os, re, glob, subprocess, numpy as np
from scipy.io import wavfile
from scipy import signal
SH = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'shots'); a = [q for q in sys.argv[1:] if not q.startswith('--')]; rx = re.compile(a[0] if a else '.')
def kw(x, sr):   # K-weighting of ITU-R BS.1770, worked out for any sample rate
    f0, g, q = 1681.974450955533, 3.999843853973347, 0.7071752369554196; k = np.tan(np.pi * f0 / sr); vh = 10 ** (g / 20); vb = vh ** 0.4996667741545416; a0 = 1 + k / q + k * k
    x = signal.lfilter([(vh + vb * k / q + k * k) / a0, 2 * (k * k - vh) / a0, (vh - vb * k / q + k * k) / a0], [1, 2 * (k * k - 1) / a0, (1 - k / q + k * k) / a0], x, axis=0)
    f0, q = 38.13547087602444, 0.5003270373238773; k = np.tan(np.pi * f0 / sr); d = 1 + k / q + k * k; return signal.lfilter([1, -2, 1], [1, 2 * (k * k - 1) / d, (1 - k / q + k * k) / d], x, axis=0)
def lufs(x, sr):
    y = kw(x, sr); w = int(.4 * sr); h = int(.1 * sr); c = np.cumsum(np.concatenate([[0], (y ** 2).sum(axis=1)])); n = max(1, (len(y) - w) // h + 1); p = np.array([(c[i * h + w] - c[i * h]) / w for i in range(n)]) if len(y) >= w else np.array([(y ** 2).sum() / w]); L = -0.691 + 10 * np.log10(p + 1e-12)
    g = p[L > -70]; 
    if not len(g): return -99, L.max(), L
    t = -0.691 + 10 * np.log10(g.mean()) - 10; g2 = p[(L > -70) & (L > t)]; return -0.691 + 10 * np.log10(g2.mean()), L.max(), L
def clicks(x, sr):   # single samples that jump far more than their surroundings: residue of a short predictor against its own neighbourhood
    m = x.mean(axis=1); d = np.abs(m[3:] - 3 * m[2:-1] + 3 * m[1:-2] - m[:-3]); w = int(.004 * sr) | 1; loc = np.sqrt(signal.fftconvolve(d * d, np.ones(w) / w, 'same').clip(0)) + 1e-7; r = d / loc; k = np.where((r > 11) & (d > 2.5e-3))[0]; return k
print('%-22s %6s %7s %7s %7s %7s %6s %6s %6s %s' % ('scene', 'sec', 'LUFS', 'max M', 'phone', 'peak dB', 'crest', 'centr', 'L/R', 'clicks'))
for f in sorted(glob.glob(os.path.join(SH, 'sound_*.wav'))):
    n = os.path.basename(f)[6:-4]
    if not rx.search(n): continue
    sr, x = wavfile.read(f); x = x.astype(np.float64); x = x[:, None] if x.ndim == 1 else x
    if not np.isfinite(x).all(): print(n, 'NOT FINITE'); continue
    I, M, L = lufs(x, sr); hp = signal.sosfilt(signal.butter(4, 300, 'hp', fs=sr, output='sos'), x, axis=0); P, _, _ = lufs(hp, sr); up = np.abs(signal.resample_poly(x[:sr * 60], 4, 1, axis=0)).max() if len(x) else 0; pk = 20 * np.log10(max(up, np.abs(x).max()) + 1e-9)
    fr, ps = signal.welch(x.mean(axis=1), sr, nperseg=4096); cen = (fr * ps).sum() / (ps.sum() + 1e-20); cr = pk - 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9); co = np.corrcoef(x[:, 0], x[:, -1])[0, 1] if x.shape[1] > 1 and x.std() > 0 else 1; k = clicks(x, sr)
    print('%-22s %6.1f %7.1f %7.1f %7.1f %7.1f %6.1f %6.0f %6.2f %s' % (n, len(x) / sr, I, M, P, pk, cr, cen, co, (str(len(k)) + ' at ' + ' '.join('%.2f' % (q / sr) for q in k[:6])) if len(k) else '-'))
    if '--pic' in sys.argv: subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f, '-lavfi', 'showspectrumpic=s=1400x420:legend=1:scale=log:fscale=log:drange=90:limit=-10:stop=16000', f[:-4] + '.png'])
