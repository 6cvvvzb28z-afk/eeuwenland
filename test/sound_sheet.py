#!/usr/bin/env python3
"""python3 test/sound_sheet.py out.png file.wav ... : contact sheet, per sound a waveform and a spectrogram (log frequency)"""
import sys, os, numpy as np, matplotlib
matplotlib.use('Agg'); import matplotlib.pyplot as plt
from scipy.io import wavfile
from scipy import signal
out, files = sys.argv[1], sys.argv[2:]
cols = min(6, len(files)); rows = -(-len(files) // cols)
fig = plt.figure(figsize=(cols * 3.1, rows * 2.75), dpi=80)
for i, f in enumerate(files):
    sr, x = wavfile.read(f); x = x.astype(np.float64)
    if x.dtype.kind == 'i': x /= 32768
    m = x if x.ndim == 1 else x.mean(axis=1)
    r, c = divmod(i, cols); H = 1 / rows; W = 1 / cols
    a = fig.add_axes([c * W + .028 * 6 / cols * .5 + .008, 1 - (r + 1) * H + H * .66, W * .84, H * .2]); t = np.arange(len(m)) / sr
    a.plot(t, m, lw=.4, color='#1f4e79'); a.set_xlim(0, t[-1]); a.axis('off'); a.set_title(os.path.basename(f)[:-4] + f'  {t[-1]:.2f}s pk{np.abs(x).max():.2f}', fontsize=8, pad=1)
    b = fig.add_axes([c * W + .028 * 6 / cols * .5 + .008, 1 - (r + 1) * H + H * .1, W * .84, H * .55])
    n = 256 if len(m) < sr * .5 else 512 if len(m) < sr * 1.2 else 1024
    if sr < 20000: n //= 2
    n = max(n, 128); F, T, Z = signal.stft(m, sr, nperseg=n, noverlap=n - max(1, min(n // 4, len(m) // 300 + 1)), nfft=max(n * 4, 2048))
    D = 20 * np.log10(np.abs(Z) + 1e-9); top = D.max(); k = F >= 40
    b.pcolormesh(T, F[k], D[k], vmin=top - 70, vmax=top, cmap='magma', shading='nearest', rasterized=True); b.set_yscale('log'); b.set_ylim(60, 14000)
    b.set_yticks([100, 300, 1000, 3000, 10000]); b.set_yticklabels(['.1', '.3', '1k', '3k', '10k'], fontsize=6); b.tick_params(axis='x', labelsize=6, pad=1); b.minorticks_off(); b.grid(True, lw=.2, alpha=.4); b.set_xlim(0, t[-1])
fig.savefig(out); print(out, len(files))
