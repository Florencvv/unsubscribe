#!/usr/bin/env python3
"""QA screenshots of the site with headless Chrome over the DevTools protocol.

Needs: Chrome or Edge, Python 3 with the `websockets` package, and the site served locally:
    python -m http.server 8950 -d docs
    python scripts/qa_shots.py            # writes qa/*.png
    QA_SET=stage2 python scripts/qa_shots.py   # plan switch set (Max + Basic, phone/tablet/desktop) into qa/stage2/
"""
from __future__ import annotations

import asyncio
import base64
import json
import os
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

import websockets

ROOT = Path(__file__).resolve().parent.parent
QA = ROOT / "qa" / os.environ.get("QA_SUBDIR", "stage2" if os.environ.get("QA_SET") == "stage2" else "")
BASE = os.environ.get("QA_BASE", "http://localhost:8950/")
PORT = 9333
BROWSERS = [r"C:\Program Files\Google\Chrome\Application\chrome.exe",
            r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "google-chrome", "chromium"]

ALL_JS = ("document.getElementById('r-total').scrollIntoView({block:'center'});"
          "new Promise(r => setTimeout(() => { document.getElementById('btn-all').click(); r(1); }, 300))")


class CDP:
    def __init__(self, ws):
        self.ws, self.i = ws, 0

    async def call(self, method, **params):
        self.i += 1
        my = self.i
        await self.ws.send(json.dumps({"id": my, "method": method, "params": params}))
        while True:
            msg = json.loads(await self.ws.recv())
            if msg.get("id") == my:
                if "error" in msg:
                    raise RuntimeError(f"{method}: {msg['error']}")
                return msg.get("result", {})


async def shot(cdp, name, w, h, url, mobile=False, full=False, js=None, wait=1.2, scale=1, scroll_to=None):
    await cdp.call("Emulation.setDeviceMetricsOverride", width=w, height=h, deviceScaleFactor=scale, mobile=mobile)
    sep = "&" if "?" in url.split("#")[0] else "?"
    base, _, frag = url.partition("#")
    await cdp.call("Page.navigate", url=base + sep + "qa=" + name + ("#" + frag if frag else ""))
    await asyncio.sleep(1.6)
    if js:
        await cdp.call("Runtime.evaluate", expression=js, awaitPromise=True)
        await asyncio.sleep(wait)
    if scroll_to:
        await cdp.call("Runtime.evaluate", expression=scroll_to)
        await asyncio.sleep(0.5)
    params = {"format": "png"}
    if full:
        m = await cdp.call("Page.getLayoutMetrics")
        cs = m.get("cssContentSize") or m["contentSize"]
        params.update(captureBeyondViewport=True, clip={"x": 0, "y": 0, "width": w, "height": cs["height"], "scale": 1})
    res = await cdp.call("Page.captureScreenshot", **params)
    (QA / name).write_bytes(base64.b64decode(res["data"]))
    print("wrote", QA / name)


async def run(jobs):
    data = json.loads(urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json/list").read())
    page = next(t for t in data if t["type"] == "page")
    async with websockets.connect(page["webSocketDebuggerUrl"], max_size=200_000_000) as ws:
        cdp = CDP(ws)
        await cdp.call("Page.enable")
        for j in jobs:
            await shot(cdp, **j)


def main():
    QA.mkdir(parents=True, exist_ok=True)
    exe = next((b for b in BROWSERS if Path(b).exists()), None)
    if not exe:
        sys.exit("Chrome/Edge not found")
    prof = tempfile.mkdtemp(prefix="unsub-qa-")
    proc = subprocess.Popen([exe, "--headless=new", f"--remote-debugging-port={PORT}", f"--user-data-dir={prof}",
                             "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--hide-scrollbars",
                             "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(40):
            try:
                urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json/version", timeout=1)
                break
            except Exception:
                time.sleep(0.25)
        only = set(sys.argv[1:])
        jobs = [
            dict(name="phone-full.png", w=390, h=844, url=BASE, mobile=True),
            dict(name="phone-full-page.png", w=390, h=844, url=BASE, mobile=True, full=True),
            dict(name="phone-zero.png", w=390, h=844, url=BASE, mobile=True, js=ALL_JS, wait=3.5),
            dict(name="phone-zero-page.png", w=390, h=844, url=BASE, mobile=True, full=True, js=ALL_JS, wait=3.5),
            dict(name="desktop-full.png", w=1440, h=900, url=BASE),
            dict(name="desktop-zero.png", w=1440, h=900, url=BASE, js=ALL_JS, wait=3.5),
            dict(name="desktop-zero-page.png", w=1440, h=900, url=BASE, full=True, js=ALL_JS, wait=3.5),
            dict(name="phone-install.png", w=390, h=844, url=BASE, mobile=True,
                 js="(async()=>{const l=document.querySelector('.line');l.querySelector('.line-cancel').click();"
                    "document.querySelectorAll('.line input')[2].click();"
                    "await new Promise(r=>setTimeout(r,700));l.querySelector('[data-toggle-inst]').click();"
                    "l.scrollIntoView({block:'start'});return 1})()", wait=1.0),
            dict(name="share-card.png", w=1080, h=1350, url=BASE + "#card=1"),
        ]
        if os.environ.get("QA_SET") == "stage2":
            basic = BASE + "#plan=basic"
            jobs = []
            for dev, w, h, mob in (("phone", 390, 844, True), ("tablet", 820, 1180, True), ("desktop", 1440, 900, False)):
                for plan, url in (("max", BASE), ("basic", basic)):
                    jobs.append(dict(name=f"{dev}-{plan}.png", w=w, h=h, url=url, mobile=mob))
                    jobs.append(dict(name=f"{dev}-{plan}-page.png", w=w, h=h, url=url, mobile=mob, full=True))
                    jobs.append(dict(name=f"{dev}-{plan}-zero.png", w=w, h=h, url=url, mobile=mob, js=ALL_JS, wait=3.5))
            jobs += [
                dict(name="phone-mixed.png", w=390, h=844, url=BASE, mobile=True,
                     js="(async()=>{const c=document.querySelectorAll('.plan-chip[data-plan]');c[0].click();c[2].click();"
                        "document.querySelector('.line').scrollIntoView({block:'start'});window.scrollBy(0,-170);return 1})()", wait=1.0),
                dict(name="phone-receipt-head.png", w=390, h=844, url=BASE, mobile=True, scroll_to="document.getElementById('receipt').scrollIntoView({block:'start'})"),
                dict(name="desktop-max-gpu.png", w=1440, h=900, url=BASE + "#hw=gpu-12"),
                dict(name="share-card-max.png", w=1080, h=1350, url=BASE + "#card=1"),
                dict(name="share-card-basic.png", w=1080, h=1350, url=BASE + "#card=1&plan=basic"),
            ]
        if only:
            jobs = [j for j in jobs if j["name"] in only]
        asyncio.run(run(jobs))
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except Exception:
            proc.kill()


if __name__ == "__main__":
    main()
