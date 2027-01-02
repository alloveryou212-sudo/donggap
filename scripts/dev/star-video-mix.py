# the film's sound: what the page itself was heard to play (effects.flac, from test/star-video.mjs) over a very quiet bed in the same key. usage: star-video-mix.py marks.json effects.wav out.wav
import json, sys, wave, numpy as np
T = json.load(open(sys.argv[1]))['seconds']; w = wave.open(sys.argv[2]); sr = w.getframerate(); assert sr == 48000 and w.getnchannels() == 2
fx = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2) / 32768; n = int(T * sr); fx = np.pad(fx, ((0, max(0, n - len(fx))), (0, 0)))[:n]; bed = np.zeros((n, 2))
def pad(at, d, fs, g):
    i = int(at * sr); x = np.arange(min(int(d * sr), n - i)) / sr
    if len(x) < 1: return
    e = np.minimum(1, x / 2.6) * np.minimum(1, np.maximum(0, (d - x) / 3.0))
    for pan, off in ((.38, 0), (.62, .7)):
        s = sum(np.sin(2 * np.pi * f * x + .8 * np.sin(2 * np.pi * .11 * x + k + off)) / (1 + .4 * k) for k, f in enumerate(fs)) * e * g
        bed[i:i + len(x), 0] += s * np.cos(pan * np.pi / 2); bed[i:i + len(x), 1] += s * np.sin(pan * np.pi / 2)
D = 73.42; st = lambda k: D * 2 ** (k / 12); chords = [[0, 12, 19, 24, 28], [-3, 9, 16, 21, 24], [-7, 5, 12, 21, 24], [-5, 7, 14, 19, 26]]; at = 0; k = 0
while at < T: pad(at, 10.5, [st(x) for x in chords[k % 4]], .016); at += 7.6; k += 1
# where the page plays, the bed steps back
e = np.abs(fx).max(1); h = sr // 50; env = np.repeat([e[i:i + h].max() if len(e[i:i + h]) else 0 for i in range(0, n, h)], h)[:n]; env = np.convolve(env, np.ones(sr // 2) / (sr // 2), 'same'); bed *= (1 - .7 * np.minimum(1, env * 5))[:, None]
out = bed + fx; f = int(1.8 * sr); out[-f:] *= np.linspace(1, 0, f)[:, None]; out /= max(1, np.abs(out).max() / .89); o = wave.open(sys.argv[3], 'wb'); o.setnchannels(2); o.setsampwidth(2); o.setframerate(sr); o.writeframes((out * 32767).astype('<i2').tobytes()); print(f'{T:.1f} s, peak {20 * np.log10(np.abs(out).max()):.1f} dB')
