"""Compose frames/<n>/plan.json into out/kadr-yoriqnoma-<n>.mp4.

Frames are composed with OpenCV (scene + subtitle, cross-fades at changes) and piped raw to ffmpeg,
which muxes them with the voice-over.
"""
import json, subprocess, sys
from functools import lru_cache
from pathlib import Path
import cv2
import numpy as np

ROOT = Path(__file__).parent
OUT = ROOT / 'out'
OUT.mkdir(exist_ok=True)
FPS = 30
SCENE_FADE, SUB_FADE, EDGE_FADE = 0.5, 0.2, 0.4


def build(n: int) -> None:
    plan = json.loads((ROOT / 'frames' / str(n) / 'plan.json').read_text())
    L = plan['length']
    clips, subs = plan['clips'], plan['subs']

    @lru_cache(maxsize=None)
    def base(ci):
        return cv2.imread(clips[ci]['file'], cv2.IMREAD_COLOR)

    @lru_cache(maxsize=None)
    def sub_layer(si):
        rgba = cv2.imread(subs[si]['file'], cv2.IMREAD_UNCHANGED)
        a = rgba[:, :, 3:4].astype(np.float32) / 255.0
        return rgba[:, :, :3].astype(np.float32), a

    @lru_cache(maxsize=None)
    def composite(ci, si):
        img = base(ci)
        if si < 0:
            return img
        rgb, a = sub_layer(si)
        return (img.astype(np.float32) * (1 - a) + rgb * a).astype(np.uint8)

    def key_at(t):
        ci = max(i for i, c in enumerate(clips) if c['start'] <= t + 1e-6) if t >= 0 else 0
        si = -1
        for j, s in enumerate(subs):
            if s['start'] <= t < s['end']:
                si = j
        return ci, si

    # change points: every boundary where the (clip, sub) key changes
    times = sorted({0.0} | {c['start'] for c in clips} | {s['start'] for s in subs} | {s['end'] for s in subs})
    changes = []  # (t, old_key, new_key, fade)
    prev = key_at(0.0)
    for t in times[1:]:
        k = key_at(t)
        if k != prev:
            changes.append((t, prev, k, SCENE_FADE if k[0] != prev[0] else SUB_FADE))
            prev = k

    out = OUT / f'kadr-yoriqnoma-{n}.mp4'
    lead_ms = int(plan['lead'] * 1000)
    cmd = ['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error',
           '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '1920x1080', '-r', str(FPS), '-i', '-',
           '-i', plan['audio'],
           '-filter_complex', f'[1:a]adelay={lead_ms}|{lead_ms},apad,atrim=0:{L:.3f},'
                              f'afade=t=out:st={L - 0.4:.3f}:d=0.4[a]',
           '-map', '0:v', '-map', '[a]', '-t', f'{L:.3f}',
           '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-tune', 'stillimage', '-pix_fmt', 'yuv420p',
           '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', str(out)]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    total = int(round(L * FPS))
    black = np.zeros((1080, 1920, 3), np.uint8)
    last_bytes, last_sig = None, None
    for f in range(total):
        t = f / FPS
        cur = key_at(t)
        sig = ('k', cur)
        frame = None
        for (tc, old, new, d) in changes:
            if tc <= t < tc + d:
                w = (t - tc) / d
                w = w * w * (3 - 2 * w)  # smoothstep
                frame = cv2.addWeighted(composite(*old), 1 - w, composite(*new), w, 0)
                sig = None
                break
        if frame is None:
            frame = composite(*cur)
        if t < EDGE_FADE:
            frame = cv2.addWeighted(black, 1 - t / EDGE_FADE, frame, t / EDGE_FADE, 0)
            sig = None
        elif t > L - EDGE_FADE:
            w = max(0.0, (L - t) / EDGE_FADE)
            frame = cv2.addWeighted(black, 1 - w, frame, w, 0)
            sig = None
        if sig is not None and sig == last_sig:
            proc.stdin.write(last_bytes)
            continue
        b = frame.tobytes()
        last_bytes, last_sig = b, sig
        proc.stdin.write(b)
    proc.stdin.close()
    if proc.wait() != 0:
        raise SystemExit(f'ffmpeg failed for {n}')
    print(out.name, round(out.stat().st_size / 1e6, 2), 'MB', L, 's')


if __name__ == '__main__':
    for n in [int(a) for a in sys.argv[1:]] or range(1, 8):
        build(n)
