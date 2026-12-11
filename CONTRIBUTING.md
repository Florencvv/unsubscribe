# Contributing

Adding a tool is one JSON entry. Thank you for keeping the list honest.

## Add or fix a free alternative

1. Edit `data/tools.json` and add an object to `free`:

```json
{
  "id": "short-id",
  "name": "Project Name",
  "replaces": ["midjourney"],
  "category": "image",
  "repo": "owner/name",
  "license": "Apache-2.0",
  "min_vram_gb": 8,
  "min_ram_gb": 16,
  "apple_silicon": true,
  "cpu_only": false,
  "how_close": 7,
  "note": "One honest line: what it does well and where the paid tool is still better.",
  "install": "the official command, or 'Download the app from https://...'",
  "install_source": "https://github.com/owner/name#installation"
}
```

2. Run `python scripts/build_readme.py` (standard library only). It checks the ids, rebuilds `README.md` and copies the data into `docs/data/` for the website.
3. If the totals changed, run `python scripts/render_assets.py` to redraw `assets/banner.png`, `assets/og.png` and the animated `assets/banner.webp` + `assets/banner.gif` (needs Chrome or Edge, the `websockets` package and ffmpeg; `--static` skips the animation).
4. Add the sources you checked to `data/SOURCES.md` and open a pull request.

## Add a paid tool

Add an object to `paid` with `id`, `name`, `plan`, `usd_month`, `category`, `price_source` (the official pricing page) and `price_checked` (YYYY-MM-DD). Use the monthly price of the most common individual plan, US dollars, before tax, no promotions.

## Rules

- **Real, live, open source.** The repo must exist and have an open-source license (OSI or similar). Check the license file, not a blog post.
- **Official install only.** Copy the command from the project's own README or docs and link that page in `install_source`. No mirrors, forks, third-party Docker images or "one-click" repacks.
- **Honest numbers.** `min_vram_gb` is what gives a usable result, not the theoretical minimum. `how_close` is 1-10 for everyday use (10 = you won't notice). Say where it falls short in `note`.
- **No** affiliate or referral links, no sponsored entries, no "uncensored" or jailbreak tools, nothing that breaks a service's terms.
- Prefer names without version digits where the project allows it.

## The website

`docs/` is plain HTML, CSS and JavaScript with no build step. Preview it with:

```sh
python -m http.server 8950 -d docs
```

Then open http://localhost:8950. Keep it free of external fonts, CDNs, trackers and cookies.
