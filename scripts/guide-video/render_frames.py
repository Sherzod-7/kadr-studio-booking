"""Render scene, title, outro and subtitle PNGs (1920x1080) for the 7 guide videos.

Writes frames/<n>/scene-<k>.png, frames/<n>/sub-<j>.png and frames/<n>/plan.json
(scene/sentence timings derived from the voice-over's silences).
"""
import base64, json, re, subprocess, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).parent
REPO = Path(__file__).resolve().parents[2]
SCRIPT = json.loads((ROOT / 'script.json').read_text())
LEAD, TAIL, T = 0.6, 1.6, 0.5  # silence before voice, after voice, crossfade length

SEASON = {1: 'winter', 2: 'autumn', 3: 'winter', 4: 'spring', 5: 'summer', 6: 'winter', 7: 'spring'}
ACCENT = {'winter': '#2f5fc4', 'autumn': '#b4531c', 'spring': '#c2185b', 'summer': '#0b6e99'}
SHOTS = {
    'login': ['v1-login.png'], 'settings': ['v1-settings.png'], 'season': ['v1-season.png'],
    'catalog': ['v2-catalog.png'], 'map': ['map-all-800.jpg', 'map-yakkasaroy-800.jpg'],
    'cards': ['v2-cards.png'], 'studio': ['v2-studio.png'],
    'slots': ['v3-slots.png'], 'summary': ['v3-summary.png'], 'conflict': ['v3-conflict.png'],
    'form': ['v4-form.png'], 'card': ['v4-card.png'], 'click': ['v4-click.png'], 'gpay': ['v4-gpay.png'],
    'receipt': ['v5-receipt.png'], 'qr': ['v5-qr.png'], 'bookings': ['v5-bookings.png'],
    'plans': ['v6-plans.png'], 'license': ['v6-license.png'], 'activated': ['v6-activated.png'],
    'presets': ['v7-presets.png'], 'typing': ['v7-typing.png'], 'answer': ['v7-answer.png'],
}
LOGO = ('<svg viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#284BC1"/>'
        '<path d="M9 9h5M9 9v5M23 9h-5M23 9v5M9 23h5M9 23v-5M23 23h-5M23 23v-5" stroke="#fff" '
        'stroke-width="2.5" stroke-linecap="round"/></svg>')


def data_url(path: Path) -> str:
    mime = {'png': 'image/png', 'jpg': 'image/jpeg', 'webp': 'image/webp'}[path.suffix[1:]]
    return f'data:{mime};base64,' + base64.b64encode(path.read_bytes()).decode()


def sentences(text: str) -> list[str]:
    parts = re.split(r'(?<=[.!?…])\s+', text.strip())
    return [p for p in parts if p]


def silences(mp3: Path) -> list[float]:
    out = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(mp3), '-af',
                          'silencedetect=noise=-38dB:d=0.3', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([0-9.]+)', out)]
    en = [float(x) for x in re.findall(r'silence_end: ([0-9.]+)', out)]
    return [(a + b) / 2 for a, b in zip(st, en)]


def duration(mp3: Path) -> float:
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                                          '-of', 'csv=p=0', str(mp3)]).strip())


def plan_for(video: dict) -> dict:
    n = video['n']
    mp3 = ROOT / 'audio' / f'kadr-ovoz-{n}.mp3'
    dur, sil = duration(mp3), silences(mp3)
    sents = []  # (scene_index, sentence)
    for si, sc in enumerate(video['scenes']):
        for s in sentences(sc['text']):
            sents.append((si, s))
    weights = [len(s) + 12 for _, s in sents]
    total = sum(weights)
    # proportional boundaries, snapped to the nearest unused pause
    bounds, acc, used = [], 0.0, set()
    for w in weights[:-1]:
        acc += w
        guess = acc / total * dur
        best = None
        for i, m in enumerate(sil):
            if i in used or (bounds and m <= bounds[-1] + 0.6):
                continue
            if abs(m - guess) < 2.2 and (best is None or abs(m - guess) < abs(sil[best] - guess)):
                best = i
        if best is not None:
            used.add(best)
            bounds.append(sil[best])
        else:
            bounds.append(max(guess, (bounds[-1] + 0.8) if bounds else guess))
    starts = [0.0] + bounds
    ends = bounds + [dur]
    subs = []
    for j, ((si, s), a, b) in enumerate(zip(sents, starts, ends)):
        subs.append({'scene': si, 'text': s, 'start': round(a + LEAD, 3), 'end': round(b + LEAD, 3)})
    total_len = dur + LEAD + TAIL
    scenes = []
    for si in range(len(video['scenes'])):
        mine = [x for x in subs if x['scene'] == si]
        scenes.append({'start': 0.0 if si == 0 else mine[0]['start'], 'shot': video['scenes'][si]['shot']})
    for si, sc in enumerate(scenes):
        sc['end'] = scenes[si + 1]['start'] if si + 1 < len(scenes) else total_len
    subs[-1]['end'] = round(total_len - 0.3, 3)
    return {'n': n, 'title': video['title'], 'audio': str(mp3), 'voice': dur, 'length': round(total_len, 3),
            'lead': LEAD, 'xfade': T, 'scenes': scenes, 'subs': subs}


BASE_CSS = """
*{box-sizing:border-box;margin:0}
html,body{width:1920px;height:1080px;overflow:hidden;font-family:'Inter',sans-serif;-webkit-font-smoothing:antialiased}
.bg{position:absolute;inset:-40px;background-size:cover;background-position:center;filter:blur(18px) saturate(1.15) brightness(.82)}
.tint{position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,14,32,.30),rgba(8,14,32,.62))}
.top{position:absolute;left:64px;right:64px;top:26px;display:flex;align-items:center;gap:16px;color:#fff;font-size:24px;font-weight:600;letter-spacing:.2px}
.top svg{width:40px;height:40px}
.top .sp{flex:1}
.pill{padding:8px 18px;border-radius:999px;background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.35);backdrop-filter:blur(10px);font-weight:600;font-size:21px}
.shot{position:absolute;left:50%;top:92px;width:1488px;height:837px;transform:translateX(-50%);border-radius:26px;overflow:hidden;
 box-shadow:0 30px 80px rgba(0,0,0,.45),0 0 0 1px rgba(255,255,255,.4)}
.shot img{width:100%;height:100%;object-fit:cover;object-position:top center;display:block}
.step{position:absolute;left:50%;transform:translateX(-50%);bottom:28px;width:1488px;height:6px;border-radius:6px;background:rgba(255,255,255,.22);overflow:hidden}
.step i{display:block;height:100%;background:#fff;border-radius:6px}
.card{position:absolute;left:50%;top:50%;transform:translate(-50%,-54%);width:1240px;padding:72px 84px;border-radius:44px;
 background:rgba(255,255,255,.16);border:1.5px solid rgba(255,255,255,.5);backdrop-filter:blur(26px) saturate(1.4);
 box-shadow:0 40px 120px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.6);color:#fff;text-align:center}
.card .brand{display:inline-flex;align-items:center;gap:16px;font-size:34px;font-weight:700}
.card .brand svg{width:58px;height:58px}
.card .kicker{margin-top:44px;font-size:28px;font-weight:600;letter-spacing:3px;text-transform:uppercase;opacity:.85}
.card h1{margin-top:16px;font-size:92px;line-height:1.05;font-weight:800;letter-spacing:-2px;text-shadow:0 6px 30px rgba(0,0,0,.25)}
.card p{margin-top:28px;font-size:30px;opacity:.9}
.dots{margin-top:40px;display:flex;justify-content:center;gap:14px}
.dots b{width:16px;height:16px;border-radius:50%;background:rgba(255,255,255,.35)}
.dots b.on{background:#fff;width:46px;border-radius:10px}
"""


def page_scene(video, sc_idx, img_names, season, k_img):
    n, title = video['n'], video['title']
    shot = video['scenes'][sc_idx]['shot']
    bg = data_url(REPO / 'public/media' / f'bg-{season}-1280.webp')
    top = (f'<div class="top">{LOGO}<span>Kadr · Yo‘riqnoma</span><span class="sp"></span>'
           f'<span class="pill">{n}/7 · {title}</span></div>')
    if shot in ('title', 'outro'):
        dots = ''.join(f'<b class="{"on" if i == n else ""}"></b>' for i in range(1, 8))
        if shot == 'title':
            body = (f'<div class="card"><div class="brand">{LOGO}Kadr</div>'
                    f'<div class="kicker">{n}-dars · Yo‘riqnoma</div><h1>{title}</h1>'
                    f'<p>Kadr studiya bron qilish saytidan foydalanish</p><div class="dots">{dots}</div></div>')
        else:
            nxt = SCRIPT[n]['title'] if n < 7 else None
            kick = 'Keyingi dars' if nxt else 'Yo‘riqnoma tugadi'
            h = nxt or 'Rahmat!'
            sub = f'{n + 1}-dars · Yo‘riqnoma bo‘limida' if nxt else 'Kadr bilan studiya topish oson'
            body = (f'<div class="card"><div class="brand">{LOGO}Kadr</div>'
                    f'<div class="kicker">{kick}</div><h1>{h}</h1><p>{sub}</p><div class="dots">{dots}</div></div>')
        return f'<div class="bg" style="background-image:url({bg})"></div><div class="tint"></div>{body}'
    img = data_url(ROOT / 'shots' / img_names[k_img])
    content_n = len(video['scenes']) - 2
    pct = int(100 * sc_idx / max(content_n, 1))
    return (f'<div class="bg" style="background-image:url({bg})"></div><div class="tint"></div>{top}'
            f'<div class="shot"><img src="{img}"></div><div class="step"><i style="width:{pct}%"></i></div>')


SUB_CSS = """
*{box-sizing:border-box;margin:0}
html,body{width:1920px;height:1080px;background:transparent;font-family:'Inter',sans-serif;-webkit-font-smoothing:antialiased}
.sub{position:absolute;left:0;right:0;margin:0 auto;width:fit-content;bottom:64px;max-width:1500px;padding:18px 34px;border-radius:22px;
 background:rgba(10,16,34,.78);color:#fff;font-size:38px;line-height:1.32;font-weight:600;text-align:center;
 box-shadow:0 10px 40px rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.14)}
"""


def main(only=None):
    out_root = ROOT / 'frames'
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = br.new_page(viewport={'width': 1920, 'height': 1080}, device_scale_factor=1)
        for video in SCRIPT:
            n = video['n']
            if only and n not in only:
                continue
            plan = plan_for(video)
            d = out_root / str(n)
            d.mkdir(parents=True, exist_ok=True)
            season = SEASON[n]
            clips = []
            for si, sc in enumerate(plan['scenes']):
                imgs = SHOTS.get(sc['shot'], [None])
                # split a scene evenly over its images (e.g. map overview -> zoomed district)
                span = (sc['end'] - sc['start']) / len(imgs)
                for k in range(len(imgs)):
                    html = f'<html><head><style>{BASE_CSS}</style></head><body>{page_scene(video, si, imgs, season, k)}</body></html>'
                    pg.set_content(html, wait_until='load')
                    pg.wait_for_timeout(120)
                    f = d / f'scene-{len(clips):02d}.png'
                    pg.screenshot(path=str(f))
                    clips.append({'file': str(f), 'start': round(sc['start'] + k * span, 3),
                                  'end': round(sc['start'] + (k + 1) * span, 3)})
            for j, s in enumerate(plan['subs']):
                html = (f'<html><head><style>{SUB_CSS}</style></head><body>'
                        f'<div class="sub">{s["text"]}</div></body></html>')
                pg.set_content(html, wait_until='load')
                f = d / f'sub-{j:02d}.png'
                pg.screenshot(path=str(f), omit_background=True)
                s['file'] = str(f)
            plan['clips'] = clips
            (d / 'plan.json').write_text(json.dumps(plan, ensure_ascii=False, indent=1))
            print(n, plan['length'], len(clips), 'clips', len(plan['subs']), 'subs')
        br.close()


if __name__ == '__main__':
    main({int(a) for a in sys.argv[1:]} or None)
