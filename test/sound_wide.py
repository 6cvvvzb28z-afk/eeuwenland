#!/usr/bin/env python3
"""python3 test/sound_wide.py out.png [from-to] file.wav ... : wide spectrograms (log frequency) with loudness over time"""
import sys, os, re, numpy as np, matplotlib
matplotlib.use('Agg'); import matplotlib.pyplot as plt
from scipy.io import wavfile
from scipy import signal
out, files = sys.argv[1], sys.argv[2:]; a, b = 0, 1e9
if re.match(r'^[\d.]+-[\d.]+$', files[0]): a, b = map(float, files.pop(0).split('-'))
fig, ax = plt.subplots(2 * len(files), 1, figsize=(17, 3.5 * len(files)), dpi=80, gridspec_kw=dict(height_ratios=[1, 4.2] * len(files), hspace=.12)); ax = np.atleast_1d(ax)
for i, f in enumerate(files):
    sr, x = wavfile.read(f); x = x.astype(np.float64); x = x[int(a * sr):int(min(b, len(x) / sr) * sr)]; m = x if x.ndim == 1 else x.mean(axis=1); h = int(.05 * sr); n = len(m) // h; e = 20 * np.log10(np.sqrt((m[:n * h].reshape(n, h) ** 2).mean(axis=1)) + 1e-7)
    p = ax[2 * i]; p.plot(a + np.arange(n) * .05, e, lw=.7, color='#1f4e79'); p.set_xlim(a, a + len(m) / sr); p.set_ylim(-75, -8); p.set_ylabel('dB', fontsize=7); p.tick_params(labelsize=6); p.grid(alpha=.3); p.set_title(os.path.basename(f), fontsize=9, pad=2, loc='left'); p.set_xticklabels([])
    N = 4096; hop = max(256, len(m) // 1500); F, T, Z = signal.stft(m, sr, nperseg=N, noverlap=N - hop, boundary=None); D = 20 * np.log10(np.abs(Z) + 1e-9); k = (F >= 40) & (F < 16000); q = ax[2 * i + 1]
    q.pcolormesh(a + T, F[k], D[k], vmin=-108, vmax=-38, cmap='magma', shading='nearest', rasterized=True); q.set_yscale('log'); q.set_ylim(50, 15000); q.set_yticks([100, 300, 1000, 3000, 10000]); q.set_yticklabels(['100', '300', '1k', '3k', '10k'], fontsize=6); q.minorticks_off(); q.tick_params(axis='x', labelsize=7); q.set_xlim(a, a + len(m) / sr)
fig.savefig(out, bbox_inches='tight'); print(out)
