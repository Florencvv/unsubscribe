#!/usr/bin/env python3
"""Render the README banner and the social card from HTML with headless Chrome/Edge.

Writes:
  assets/banner.png   1280x640 static banner (also the fallback)
  assets/og.png       1200x630 social card (copied to docs/og.png for GitHub Pages)
  assets/banner.webp  1280x640 animated loop (~5.2 s, 30 fps)        } needs the `websockets` package
  assets/banner.gif   1280x640 animated fallback                       } and ffmpeg (FFMPEG env var or PATH)

One HTML page (assets/src/banner.html) draws every state of the receipt from a time value: setT(t).
The static images are the frame at t = HOLD; the animation is the same page stepped at 30 fps over the CDP.
Reads data/tools.json if present, else data/sample.json. Top (Max) plan prices are the hero.
Usage:  python scripts/render_assets.py            # static + animated
        python scripts/render_assets.py --static   # PNGs only
"""
from __future__ import annotations

import asyncio
import base64
import html
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
SRC = ASSETS / "src"
BROWSERS = [r"C:\Program Files\Google\Chrome\Application\chrome.exe",
            r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "google-chrome", "chromium"]
FFMPEG = [os.environ.get("FFMPEG", ""),
          "ffmpeg"]
FPS = 30
LOOP = 5.2      # seconds, seamless
HOLD = 4.0      # time of the static frame (stamp on, everything struck)
ROWS = 6        # receipt lines drawn in the banner (the loudest top-plan prices)
CDP_PORT = 9334

TEAR_TOP = "M0 12L0 1.6L4.8 6.8L10.3 0.5L15.6 7.4L19.9 1.5L24.2 7.5L28.6 0.5L33.6 8.5L38.0 0.8L43.5 8.9L48.9 1.2L55.0 6.5L60.9 1.0L65.4 6.7L70.2 2.2L74.8 7.9L80.3 1.2L85.6 6.6L89.9 0.8L95.4 7.5L100.3 1.6L105.4 7.2L111.2 1.9L115.9 7.9L121.1 2.3L126.8 7.1L132.9 0.6L138.0 8.4L144 1.6L144 12Z"


def load():
    for n in ("tools.json", "sample.json"):
        p = ROOT / "data" / n
        if p.exists():
            return json.loads(p.read_text(encoding="utf-8"))
    sys.exit("no data")


def top(p: dict) -> float:
    return p.get("usd_month_top", p["usd_month"])


CSS = """
@font-face { font-family: JB; src: url(../../docs/fonts/jetbrains-mono-latin-400-normal.woff2); font-weight: 400; }
@font-face { font-family: JB; src: url(../../docs/fonts/jetbrains-mono-latin-500-normal.woff2); font-weight: 500; }
@font-face { font-family: In; src: url(../../docs/fonts/inter-latin-500-normal.woff2); font-weight: 500; }
@font-face { font-family: In; src: url(../../docs/fonts/inter-latin-800-normal.woff2); font-weight: 800; }
@font-face { font-family: Cv; src: url(../../docs/fonts/caveat-latin-700-normal.woff2); font-weight: 700; }
* { box-sizing: border-box; margin: 0; }
html, body { width: __W__px; height: __H__px; overflow: hidden; }
body { position: relative; font-family: In; color: #1c1b19;
  background: radial-gradient(900px 600px at 25% 20%, #f6f3ed, rgba(246,243,237,0) 70%), radial-gradient(900px 700px at 80% 110%, #d6cfc1, rgba(214,207,193,0) 70%), #ebe7df; }
body::before { content: ""; position: absolute; inset: 0; opacity: .6;
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .35  0 0 0 0 .31  0 0 0 0 .25  0 0 0 .11 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>"); }
.wrap { position: absolute; inset: 0; transform: scale(__K__); transform-origin: 0 0; width: 1280px; height: __HK__px; }
.left { position: absolute; left: 72px; top: 0; bottom: 0; width: 590px; display: flex; flex-direction: column; justify-content: center; gap: 20px; }
.kick { align-self: flex-start; display: inline-flex; align-items: center; gap: 10px; padding: 8px 15px 8px 12px; border-radius: 99px; background: rgba(255,255,255,.6); border: 1px solid rgba(0,0,0,.07); font: 500 18px JB; }
.kick i { width: 10px; height: 10px; border-radius: 50%; background: #c8322a; box-shadow: 0 0 0 4px rgba(200,50,42,.15); }
h1 { font: 800 62px/.98 In; letter-spacing: -.045em; }
.hero { display: flex; align-items: center; gap: 16px; font: 800 72px/1 In; letter-spacing: -.045em; margin-top: 4px; }
.hero .was { position: relative; }
.hero .was::after { content: ""; position: absolute; left: -6px; right: -6px; top: 50%; height: 7px; border-radius: 4px; background: rgba(196,38,30,.9); transform: rotate(-3deg); }
.hero svg { width: 58px; height: 30px; flex: none; }
.hero svg path { fill: none; stroke: #15744a; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.hero .now { color: #15744a; }
.year { font: 500 23px/1.3 JB; color: #3a3833; letter-spacing: -.01em; }
.year b { font: 800 34px/1 In; letter-spacing: -.03em; color: #15744a; }
.sub { font: 500 19px/1.45 In; color: #67635a; max-width: 520px; }
.shadow { position: absolute; left: 684px; top: 30px; width: 548px; height: 1000px; filter: drop-shadow(0 2px 2px rgba(40,30,15,.1)) drop-shadow(0 24px 40px rgba(60,45,20,.22)); }
.r { height: 100%; padding: 34px 32px; font: 400 18px/1.5 JB;
  background: linear-gradient(90deg, rgba(120,105,80,.07), rgba(120,105,80,0) 7%, rgba(120,105,80,0) 93%, rgba(120,105,80,.07)), #fcfbf7;
  -webkit-mask: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='144' height='12' viewBox='0 0 144 12'><path d='__TEAR__'/></svg>") 0 0/144px 12px repeat-x, linear-gradient(#000 0 0) 0 11px/100% 100% no-repeat; }
.r h2 { text-align: center; font: 800 34px/1 In; letter-spacing: -.02em; }
.r .m { text-align: center; margin-top: 8px; font-size: 13.5px; letter-spacing: .16em; color: #67635a; }
.rule { border-top: 2px dashed #cfc9bd; margin: 15px 0 8px; }
.heads { display: grid; grid-template-columns: 268px 1fr; font: 500 12.5px JB; letter-spacing: .14em; color: #67635a; margin: 2px 0 2px; }
.heads span:last-child { padding-left: 26px; }
ul { list-style: none; padding: 0; width: 100%; }
li { position: relative; display: grid; grid-template-columns: auto 1fr auto; width: 268px; align-items: baseline; gap: 8px; height: 38px; padding-top: 5px; font-weight: 500; }
li > .n { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 170px; }
.dots { border-bottom: 2px dotted #cdc6b9; transform: translateY(-5px); }
.s { position: absolute; left: -6px; top: 8px; width: 282px; height: 18px; overflow: visible; }
.s path { fill: none; stroke: rgba(196,38,30,.9); stroke-linecap: round; }
.s .s1 { stroke-width: 3; } .s .s2 { stroke-width: 1.4; opacity: .55; }
.a { position: absolute; left: 290px; top: 3px; display: flex; align-items: center; gap: 6px; font: 700 28px/1 Cv; color: #15744a; transform: rotate(-1.5deg); white-space: nowrap; padding-right: 6px; }
.a svg { width: 26px; height: 16px; }
.a path { fill: none; stroke: #15744a; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.more { position: relative; height: 22px; margin-top: 3px; text-align: center; font-size: 14.5px; }
.more span { position: absolute; inset: 0; }
.more .m0 { color: #67635a; } .more .m1 { color: #15744a; font-weight: 500; }
.dbl { border-top: 2.5px solid #1c1b19; margin: 10px 0 0; height: 7px; border-bottom: 2.5px solid #1c1b19; }
.tot { position: relative; text-align: center; padding-top: 12px; height: 140px; }
.tot .l { display: block; font: 500 14px JB; letter-spacing: .3em; color: #67635a; }
.slide { display: inline-flex; flex-direction: column; align-items: center; }
.roller { display: inline-flex; align-items: flex-start; height: 1em; overflow: hidden; margin-top: 6px; font: 800 86px/1 In; letter-spacing: -.04em; font-variant-numeric: tabular-nums lining-nums; }
.roller .col { display: inline-block; height: 1em; overflow: hidden; width: .62em; }
.roller .strip { display: flex; flex-direction: column; }
.roller .strip b { display: block; height: 1em; text-align: center; font-weight: 800; }
.roller .sep { display: inline-block; width: .24em; overflow: hidden; text-align: center; }
.roller .dot { display: inline-block; width: .26em; text-align: center; }
.stamp { position: absolute; right: -6px; top: 20px; display: flex; flex-direction: column; align-items: center; padding: 8px 18px 7px; border-radius: 14px;
  border: 5px solid rgba(196,38,30,.9); box-shadow: inset 0 0 0 2.5px #fcfbf7, inset 0 0 0 5px rgba(196,38,30,.9); color: rgba(196,38,30,.92); mix-blend-mode: multiply;
  -webkit-mask: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='260' height='260'><filter id='g'><feTurbulence type='fractalNoise' baseFrequency='.55' numOctaves='3' seed='7'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.6 2.25'/></filter><rect width='100%' height='100%' filter='url(%23g)'/></svg>"); }
.stamp b { font: 800 15px In; letter-spacing: .32em; margin-right: -.32em; }
.stamp strong { font: 800 60px/.95 In; letter-spacing: -.03em; }
.sample { position: absolute; right: 18px; bottom: 14px; font: 500 14px JB; color: #c8322a; border: 1.5px dashed #c8322a; padding: 3px 8px; border-radius: 6px; background: rgba(252,251,247,.8); }
"""

# Timeline (seconds). Everything is a pure function of t, so any frame can be drawn at any time.
JS = r"""
const LOOP = __LOOP__, HOLD = __HOLD__;
const START = __START__;           // total at the top plans, e.g. 2708.97
const clamp = (x) => Math.max(0, Math.min(1, x));
const seg = (t, a, d) => clamp((t - a) / d);
const outC = (x) => 1 - Math.pow(1 - x, 3);
const inOut = (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const inC = (x) => x * x * x;
const mix = (a, b, k) => a + (b - a) * k;
function hexMix(a, b, k) { const pa = a.match(/\w\w/g).map(h => parseInt(h, 16)), pb = b.match(/\w\w/g).map(h => parseInt(h, 16));
  return "rgb(" + pa.map((v, i) => Math.round(mix(v, pb[i], k))).join(",") + ")"; }

const rows = [...document.querySelectorAll("li")];
const T_STRIKE0 = 0.35, T_STEP = 0.2, T_STRIKE = 0.26;
const T_ROLL = T_STRIKE0 + rows.length * T_STEP + 0.05, ROLL = 0.9, COL_STEP = 0.055;
const T_STAMP = T_ROLL + ROLL + 6 * COL_STEP - 0.05, STAMP = 0.18;
const RESET = 0.62, T_RESET = LOOP - RESET - 0.08;

// roller
const roller = document.querySelector(".roller");
const startTxt = START.toFixed(2);
const ints = startTxt.split(".")[0], decs = startTxt.split(".")[1];
let h = '<span>$</span>';
const strip = '<span class="strip">' + [0,1,2,3,4,5,6,7,8,9].map(d => "<b>" + d + "</b>").join("") + "</span>";
for (let i = 0; i < ints.length; i++) {
  if (i > 0 && (ints.length - i) % 3 === 0) h += '<span class="sep" data-after="' + (i - 1) + '">,</span>';
  h += '<span class="col int">' + strip + "</span>";
}
h += '<span class="dot">.</span><span class="col dec">' + strip + '</span><span class="col dec">' + strip + "</span>";
roller.innerHTML = h;
const cols = [...roller.querySelectorAll(".col")], seps = [...roller.querySelectorAll(".sep")];
const startDigits = (ints + decs).split("").map(Number);
const n = cols.length;

function setT(t) {
  t = ((t % LOOP) + LOOP) % LOOP;
  const back = seg(t, T_RESET, RESET);            // 0 -> 1 during the loop reset
  const fadeOut = 1 - inOut(clamp(back * 1.6));   // struck marks fade away first

  rows.forEach((li, k) => {
    const a = T_STRIKE0 + k * T_STEP;
    const p = outC(seg(t, a, T_STRIKE));
    const path = li.querySelectorAll(".s path");
    const p2 = outC(seg(t, a + 0.06, T_STRIKE));
    path[0].style.strokeDashoffset = 1 - p;
    path[1].style.strokeDashoffset = 1 - p2;
    path[0].style.visibility = p > 0 ? "visible" : "hidden";
    path[1].style.visibility = p2 > 0 ? "visible" : "hidden";
    li.querySelector(".s").style.opacity = fadeOut;
    const g = outC(seg(t, a + 0.16, 0.26));
    const alt = li.querySelector(".a");
    alt.style.clipPath = "inset(-10px " + ((1 - g) * 100).toFixed(2) + "% -10px -4px)";
    alt.style.opacity = Math.min(g * 1.4, 1) * fadeOut;
    const grey = p * fadeOut;
    li.querySelectorAll(".n,.p").forEach(e => e.style.color = hexMix("1c1b19", "7d786e", grey));
  });

  const mt = outC(seg(t, T_STRIKE0 + rows.length * T_STEP - 0.05, 0.25)) * fadeOut;
  document.querySelector(".more .m0").style.opacity = 1 - mt;
  document.querySelector(".more .m1").style.opacity = mt;

  // total: each digit rolls down to 0, rightmost first; leading digits fold away.
  // Loop reset: the $0.00 fades out, the digits jump back while invisible, the full price fades in.
  const swapped = back >= 0.45;
  const fo = back <= 0 ? 1 : (!swapped ? 1 - outC(back / 0.45) : outC((back - 0.45) / 0.55));
  roller.style.opacity = fo;
  roller.style.transform = swapped ? "translateY(" + ((1 - fo) * 0.1).toFixed(4) + "em)" : "none";
  cols.forEach((col, i) => {
    const delay = (n - 1 - i) * COL_STEP;
    const k = swapped ? 0 : inOut(seg(t, T_ROLL + delay, ROLL));
    const d = startDigits[i] * (1 - k);
    col.firstChild.style.transform = "translateY(" + (-d).toFixed(4) + "em)";
    const lead = i < ints.length - 1;
    const w = lead && !swapped ? 1 - outC(seg(t, T_ROLL + delay + 0.2, 0.38)) : 1;
    col.style.width = (0.62 * w).toFixed(4) + "em";
    col.style.opacity = w;
  });
  seps.forEach(s => { const c = cols[Number(s.dataset.after)]; s.style.width = (0.24 * parseFloat(c.style.opacity)).toFixed(4) + "em"; s.style.opacity = c.style.opacity; });

  // stamp thunk + tiny shake, then everything slides back for the loop
  const st = seg(t, T_STAMP, STAMP);
  const stamp = document.querySelector(".stamp");
  const lift = outC(clamp(back * 2));
  const sOp = st > 0 ? (st < .6 ? st / .6 * .9 : .93) : 0;
  stamp.style.opacity = sOp * (1 - lift);
  const sc = st < 1 ? mix(1.9, 1, inC(st)) : 1 + lift * .25;
  const rot = st < 1 ? mix(-17, -11, inC(st)) : -11;
  stamp.style.transform = "rotate(" + rot + "deg) scale(" + sc.toFixed(4) + ")";
  stamp.style.visibility = st > 0 && lift < 1 ? "visible" : "hidden";
  const sh = seg(t, T_STAMP + STAMP - 0.01, 0.17);
  const shake = sh > 0 && sh < 1 ? [0, 2, -2, 1.5, -1, 0][Math.floor(sh * 6)] : 0;
  document.querySelector(".shadow").style.transform = "translate(" + shake + "px," + (shake * -0.5) + "px)";
  const slide = outC(seg(t, T_STAMP - 0.05, 0.42)) * (1 - inOut(clamp(back * 1.3)));
  document.querySelector(".slide").style.transform = "translateX(" + (-58 * slide).toFixed(2) + "px)";
}
window.setT = setT;
setT(location.hash ? parseFloat(location.hash.slice(1)) : HOLD);
"""


def page(d: dict, w: int, h: int) -> str:
    paid = d["paid"]
    free = d["free"]
    total_top = sum(top(p) for p in paid)

    def short(n):
        return re.sub(r"\s*\([^)]*\)", "", n).strip()

    def row_name(n):  # the receipt column fits ~15 characters
        n = short(n)
        return n.split()[0] if len(n) > 15 else n

    def best(pid):
        alts = [f for f in free if pid in f.get("replaces", [])]
        alts.sort(key=lambda f: (-f.get("how_close", 0), f.get("min_vram_gb", 0)))
        return short(alts[0]["name"]) if alts else ""

    show = sorted(paid, key=lambda p: -top(p))[:ROWS]
    rows = []
    for i, p in enumerate(show):
        y0, y1, y2, y3 = 9 + (i % 3) * .9, 7 + (i % 2) * 2.4, 10 - (i % 2) * 2.2, 8 + (i % 2) * 1.2
        d1 = f"M2 {y0:.1f} C 85 {y1:.1f}, 185 {y2:.1f}, 280 {y3:.1f}"
        d2 = f"M20 {y0 + 3:.1f} C 98 {y1 + 2:.1f}, 196 {y2 + 2.6:.1f}, 270 {y3 + 1.6:.1f}"
        rows.append(
            f'<li><span class="n">{html.escape(row_name(p["name"]))}</span><span class="dots"></span><span class="p">${top(p):,.2f}</span>'
            f'<svg class="s" viewBox="0 0 282 18"><path class="s1" pathLength="1" stroke-dasharray="1 1" d="{d1}"/><path class="s2" pathLength="1" stroke-dasharray="1 1" d="{d2}"/></svg>'
            f'<span class="a"><svg viewBox="0 0 30 18"><path d="M2 10.5c6-1.6 12 .6 23-1.4"/><path d="M19.5 4.2c2.4 1.6 4.3 3.3 6 5-2 1.3-3.8 3-5.2 4.8"/></svg>{html.escape(best(p["id"]))}</span></li>')
    more = len(paid) - len(show)
    sample = '<div class="sample">SAMPLE DATA</div>' if d.get("_sample") else ""
    k = w / 1280
    css = (CSS.replace("__W__", str(w)).replace("__H__", str(h)).replace("__K__", f"{k:.4f}")
           .replace("__HK__", f"{h / k:.1f}").replace("__TEAR__", TEAR_TOP))
    js = (JS.replace("__LOOP__", str(LOOP)).replace("__HOLD__", str(HOLD)).replace("__START__", f"{total_top:.2f}"))
    more_html = (f'<p class="more"><span class="m0">+ {more} more subscriptions</span><span class="m1">+ {more} more, all cancelled</span></p>'
                 if more > 0 else "")
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{css}</style></head><body><div class="wrap">
<div class="left">
  <div class="kick"><i></i>unsubscribe</div>
  <h1>Cancel every<br>AI subscription.</h1>
  <div class="hero"><span class="was">${round(total_top):,}/mo</span><svg viewBox="0 0 44 24"><path d="M2 13c9-2 18 1 36-2"/><path d="M31 5c3 2 6 4 8 6-3 2-5 4-7 7"/></svg><span class="now">$0</span></div>
  <p class="year"><b>${int(total_top * 12 + 1e-6):,}</b> a year back in your pocket.</p>
  <p class="sub">Every paid AI tool has a free, open-source alternative that runs on your own computer.</p>
</div>
<div class="shadow"><div class="r">
  <h2>YOUR AI BILL</h2><p class="m">MONTHLY &middot; TOP PLANS</p>
  <div class="rule"></div>
  <div class="heads"><span>YOU PAY</span><span>FREE INSTEAD</span></div>
  <ul>{''.join(rows)}</ul>
  {more_html}
  <div class="dbl"></div>
  <div class="tot"><div class="slide"><span class="l">TOTAL</span><div class="roller"></div></div>
    <div class="stamp"><b>PAID</b><strong>$0</strong><b>FOREVER</b></div></div>
</div></div>
</div>{sample}<script>{js}</script></body></html>"""


def find_exe(cands):
    return next((b for b in cands if b and (Path(b).exists() or shutil.which(b))), None)


def render_static(exe: str, d: dict, prof: str) -> None:
    for name, w, h in (("banner", 1280, 640), ("og", 1200, 630)):
        src = SRC / f"{name}.html"
        src.write_text(page(d, w, h), encoding="utf-8")
        out = ASSETS / f"{name}.png"
        subprocess.run([exe, "--headless=new", f"--user-data-dir={prof}", "--no-first-run", "--disable-extensions",
                        "--hide-scrollbars", "--force-device-scale-factor=1", f"--window-size={w},{h}",
                        "--virtual-time-budget=3000", "--allow-file-access-from-files", f"--screenshot={out}", src.as_uri()],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=False, timeout=120)
        print("wrote", out)
    shutil.copyfile(ASSETS / "og.png", ROOT / "docs" / "og.png")


async def _frames(url: str, frames_dir: Path, w: int, h: int) -> int:
    import websockets  # only needed for the animation

    tabs = json.loads(urllib.request.urlopen(f"http://127.0.0.1:{CDP_PORT}/json/list").read())
    target = next(t for t in tabs if t["type"] == "page")
    async with websockets.connect(target["webSocketDebuggerUrl"], max_size=200_000_000) as ws:
        i = 0

        async def call(method, **params):
            nonlocal i
            i += 1
            my = i
            await ws.send(json.dumps({"id": my, "method": method, "params": params}))
            while True:
                msg = json.loads(await ws.recv())
                if msg.get("id") == my:
                    if "error" in msg:
                        raise RuntimeError(f"{method}: {msg['error']}")
                    return msg.get("result", {})

        await call("Page.enable")
        await call("Emulation.setDeviceMetricsOverride", width=w, height=h, deviceScaleFactor=1, mobile=False)
        await call("Page.navigate", url=url)
        await asyncio.sleep(1.0)
        await call("Runtime.evaluate", expression="document.fonts.ready.then(() => 1)", awaitPromise=True)
        await asyncio.sleep(0.3)
        count = round(LOOP * FPS)
        for f in range(count):
            await call("Runtime.evaluate", expression=f"setT({f / FPS:.5f}); new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))", awaitPromise=True)
            res = await call("Page.captureScreenshot", format="png", clip={"x": 0, "y": 0, "width": w, "height": h, "scale": 1})
            (frames_dir / f"f{f:04d}.png").write_bytes(base64.b64decode(res["data"]))
        return count


def render_anim(exe: str, prof: str) -> None:
    ff = find_exe(FFMPEG)
    if not ff:
        sys.exit("ffmpeg not found: set FFMPEG=path/to/ffmpeg")
    src = SRC / "banner.html"
    frames = Path(tempfile.mkdtemp(prefix="unsub-frames-"))
    proc = subprocess.Popen([exe, "--headless=new", f"--remote-debugging-port={CDP_PORT}", f"--user-data-dir={prof}",
                             "--no-first-run", "--disable-extensions", "--hide-scrollbars", "--allow-file-access-from-files",
                             "--force-device-scale-factor=1", "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(60):
            try:
                urllib.request.urlopen(f"http://127.0.0.1:{CDP_PORT}/json/version", timeout=1)
                break
            except Exception:
                time.sleep(0.25)
        t0 = time.time()
        n = asyncio.run(_frames(src.as_uri() + "#0", frames, 1280, 640))
        print(f"{n} frames in {time.time() - t0:.0f} s")
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except Exception:
            proc.kill()
    pattern = str(frames / "f%04d.png")
    webp = ASSETS / "banner.webp"
    gif = ASSETS / "banner.gif"
    subprocess.run([ff, "-y", "-v", "error", "-framerate", str(FPS), "-i", pattern, "-c:v", "libwebp_anim", "-lossless", "0",
                    "-quality", "80", "-compression_level", "6", "-loop", "0", "-an", str(webp)], check=True)
    # GIF: 25 fps (GIF delays are whole centiseconds, 4 cs keeps the loop length exact); one palette for the
    # whole loop so still areas stay identical between frames (small diffs)
    subprocess.run([ff, "-y", "-v", "error", "-framerate", str(FPS), "-i", pattern, "-filter_complex",
                    "[0:v]fps=25,split[a][b];[a]palettegen=max_colors=192:stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle",
                    "-loop", "0", str(gif)], check=True)
    for p in (webp, gif):
        print("wrote", p, f"{p.stat().st_size / 1e6:.2f} MB")
    keep = os.environ.get("KEEP_FRAMES")
    if keep:
        Path(keep).mkdir(parents=True, exist_ok=True)
        for f in sorted(frames.glob("*.png")):
            shutil.copyfile(f, Path(keep) / f.name)
    shutil.rmtree(frames, ignore_errors=True)


def main():
    exe = find_exe(BROWSERS)
    if not exe:
        sys.exit("Chrome/Edge not found")
    d = load()
    SRC.mkdir(parents=True, exist_ok=True)
    prof = tempfile.mkdtemp(prefix="unsub-assets-")
    try:
        render_static(exe, d, prof)
        if "--static" not in sys.argv:
            render_anim(exe, tempfile.mkdtemp(prefix="unsub-anim-"))
    finally:
        shutil.rmtree(prof, ignore_errors=True)


if __name__ == "__main__":
    main()
