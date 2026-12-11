# Sources for data/tools.json
All checked 2026-12-11. Format: what | value | URL | date checked. Prices are US list prices, monthly billing, before tax, no promos.

## Paid prices
- ChatGPT Plus price | $20/mo | https://help.openai.com/en/articles/6950777-what-is-chatgpt-plus | 2026-12-11
- Google AI Pro price | $19.99/mo | https://gemini.google/subscriptions/?hl=en | 2026-12-11
- Perplexity Pro price | $20/mo (official blog table, "Prices in USD as of October 2026") | https://www.perplexity.ai/hub/blog/ai-costs | 2026-12-11
- GitHub Copilot Pro price | $10/user/mo | https://github.com/features/copilot/plans | 2026-12-11
- Midjourney Standard price | $30/mo (NOT VERIFIED: page returns 403 to automated requests; value from search-engine snippet of this official page) | https://docs.midjourney.com/hc/en-us/articles/27870484040333-Comparing-Midjourney-Plans | 2026-12-11
- Krea Basic price | $9/mo monthly ($5.25 yearly) | https://www.krea.ai/pricing | 2026-12-11
- Topaz Gigapixel Personal price | $29/mo monthly ($19 with annual commitment) | https://www.topazlabs.com/pricing | 2026-12-11
- Photoroom Pro price | $12.99/mo (page structured data "Pro (monthly)"; yearly $89.99) | https://www.photoroom.com/pricing | 2026-12-11
- Runway Standard price | $15/mo monthly ($12 annual) | https://runway.com/pricing | 2026-12-11
- ElevenLabs Creator price | $22/mo (NOT VERIFIED: site geo-blocks our location; value from search-engine snippets of this official page) | https://elevenlabs.io/pricing | 2026-12-11
- Suno Pro price | $10/mo monthly ($8 yearly) | https://suno.com/pricing | 2026-12-11
- Otter.ai Pro price | $16.99/user/mo monthly (temporary 50% promo shown, ignored) | https://otter.ai/pricing | 2026-12-11
- Grammarly Pro price | $30/member/mo monthly | https://support.grammarly.com/hc/en-us/articles/115000090011 | 2026-12-11
- Descript Hobbyist price | $24/person/mo monthly ($16 annual) | https://www.descript.com/pricing | 2026-12-11

## Left out (and why)
- Cursor | pricing link now redirects to grok.com/pricing (Cursor became "Grok Build" inside the X subscription after the SpaceX/xAI deal), no clean standalone plan | https://cursor.com/pricing -> https://grok.com/pricing | 2026-12-11
- remove.bg | site redirects to Canva (utm_campaign=remove_bg_sunsetting) | https://www.remove.bg/pricing | 2026-12-11
- Adobe Photoshop, Canva Pro | official pricing pages return 403 to automated requests | https://www.adobe.com/products/photoshop/plans.html , https://www.canva.com/pricing/ | 2026-12-11

## Free alternatives: repo live (HTTP 200) + license (GitHub API / LICENSE file)
- ollama/ollama | 200, MIT | https://github.com/ollama/ollama | 2026-12-11
- janhq/jan | 200, Apache-2.0 (LICENSE file; API says NOASSERTION) | https://github.com/janhq/jan | 2026-12-11
- ItzCrazyKns/Vane | 200, MIT (old URL ItzCrazyKns/Perplexica 301-redirects here) | https://github.com/ItzCrazyKns/Vane | 2026-12-11
- cline/cline | 200, Apache-2.0 | https://github.com/cline/cline | 2026-12-11
- anomalyco/opencode | 200, MIT (sst/opencode redirects here) | https://github.com/anomalyco/opencode | 2026-12-11
- Comfy-Org/ComfyUI | 200, GPL-3.0 (comfyanonymous/ComfyUI redirects here) | https://github.com/Comfy-Org/ComfyUI | 2026-12-11
- invoke-ai/InvokeAI | 200, Apache-2.0 | https://github.com/invoke-ai/InvokeAI | 2026-12-11
- upscayl/upscayl | 200, AGPL-3.0 | https://github.com/upscayl/upscayl | 2026-12-11
- danielgatis/rembg | 200, MIT | https://github.com/danielgatis/rembg | 2026-12-11
- Wan-Video/Wan2.2 | 200, Apache-2.0 | https://github.com/Wan-Video/Wan2.2 | 2026-12-11
- resemble-ai/chatterbox | 200, MIT (README: kept public as an archive, no updates) | https://github.com/resemble-ai/chatterbox | 2026-12-11
- hexgrad/kokoro | 200, Apache-2.0 | https://github.com/hexgrad/kokoro | 2026-12-11
- ACE-Music/ACE-Step-1.5 | 200, MIT (ace-step/ACE-Step-1.5 redirects here) | https://github.com/ACE-Music/ACE-Step-1.5 | 2026-12-11
- Zackriya-Solutions/meetily | 200, MIT | https://github.com/Zackriya-Solutions/meetily | 2026-12-11
- chidiwilliams/buzz | 200, MIT | https://github.com/chidiwilliams/buzz | 2026-12-11
- languagetool-org/languagetool | 200, LGPL-2.1 | https://github.com/languagetool-org/languagetool | 2026-12-11
- Automattic/harper | 200, Apache-2.0 | https://github.com/Automattic/harper | 2026-12-11
- KDE/kdenlive | 200, GPL-3.0 (mirror of KDE GitLab) | https://github.com/KDE/kdenlive | 2026-12-11

## Free alternatives: install commands and hardware claims (from each project's own README/docs)
- Ollama install | curl -fsSL https://ollama.com/install.sh | sh ; Windows irm https://ollama.com/install.ps1 | iex | https://github.com/ollama/ollama#download | 2026-12-11
- gpt-oss-20b memory | "as little as 16GB memory" | https://ollama.com/library/gpt-oss | 2026-12-11
- Jan install | app download (Windows/macOS/Linux) | https://github.com/janhq/jan#installation | 2026-12-11
- Jan Apple Silicon | MLX engine page in docs | https://jan.ai/docs/desktop | 2026-12-11
- Vane install | docker run -d -p 3000:3000 -v vane-data:/home/vane/data --name vane itzcrazykns1337/vane:latest | https://github.com/ItzCrazyKns/Vane#installation | 2026-12-11
- Cline install | VS Marketplace saoudrizwan.claude-dev ; npm i -g cline ; Ollama/LM Studio supported | https://github.com/cline/cline | 2026-12-11
- OpenCode install | curl -fsSL https://opencode.ai/v2/install | bash ; npm i -g @opencode/cli@latest | https://github.com/anomalyco/opencode#installation | 2026-12-11
- ComfyUI install | Comfy Desktop download (Windows, macOS) | https://github.com/Comfy-Org/ComfyUI | 2026-12-11
- ComfyUI hardware claim | "as low as 4GB vram + 8GB ram" (we list 8 GB as realistic) | https://github.com/Comfy-Org/ComfyUI | 2026-12-11
- Invoke install | Invoke Launcher (Win EXE, macOS Apple Silicon DMG macOS 14+, Linux AppImage) | https://github.com/invoke-ai/InvokeAI#install | 2026-12-11
- Invoke min VRAM | SDXL 8 GB, FLUX.2 8 GB, Z-Image 8 GB (README table) | https://github.com/invoke-ai/InvokeAI | 2026-12-11
- Invoke status | hosted service shut down after team joined Adobe; OSS continues | https://github.com/invoke-ai/InvokeAI | 2026-12-11
- Upscayl install | brew install --cask upscayl ; upscayl.org ; Flathub ; Mac App Store ; needs Vulkan GPU | https://github.com/upscayl/upscayl#-installation | 2026-12-11
- rembg install | pip install "rembg[cpu,cli]" ; BiRefNet models available | https://github.com/danielgatis/rembg#installation | 2026-12-11
- Wan2.2 install | git clone + pip install -r requirements.txt ; TI2V-5B on 24 GB (4090) natively | https://github.com/Wan-Video/Wan2.2 | 2026-12-11
- Wan2.2 5B on 8 GB | "should fit well on 8GB vram with the ComfyUI native offloading" | https://docs.comfy.org/tutorials/video/wan/wan2_2 | 2026-12-11
- Chatterbox install | pip install chatterbox-tts ; device cuda/cpu/mps ; Nano 3x realtime on 8 CPU cores | https://github.com/resemble-ai/chatterbox#installation | 2026-12-11
- Kokoro install | pip install kokoro soundfile + espeak-ng ; 82M params | https://github.com/hexgrad/kokoro | 2026-12-11
- ACE-Step 1.5 install | git clone ... && uv sync && uv run acestep ; "less than 4GB of VRAM" ; MPS/ROCm/CPU supported | https://github.com/ACE-Music/ACE-Step-1.5 | 2026-12-11
- Meetily install | Windows .exe / macOS Apple Silicon .dmg from GitHub Releases ; speaker ID is PRO-only | https://github.com/Zackriya-Solutions/meetily#installation | 2026-12-11
- Buzz install | Flatpak io.github.chidiwilliams.Buzz / Snap ; Win+Mac via SourceForge page linked in README ; Mac needs Apple Silicon | https://github.com/chidiwilliams/buzz#installation | 2026-12-11
- LanguageTool local server | java -cp languagetool-server.jar org.languagetool.server.HTTPServer --port 8081 --allow-origin | https://dev.languagetool.org/http-server | 2026-12-11
- LanguageTool download | LanguageTool-stable.zip (HTTP 200) | https://languagetool.org/download/LanguageTool-stable.zip | 2026-12-11
- Harper install | Chrome / Firefox extension, Harper Desktop, editor plugins; English only | https://writewithharper.com/docs/integrations/chrome-extension | 2026-12-11
- Kdenlive install | Windows, macOS arm64 DMG, Linux | https://kdenlive.org/download/ | 2026-12-11
- Kdenlive speech-to-text | Whisper and VOSK subtitles + Speech Editor | https://docs.kdenlive.org/en/effects_and_filters/speech_to_text.html | 2026-12-11

## Rejected candidates
- Continue (continuedev/continue) | README: "no longer actively maintained and is read-only" | https://github.com/continuedev/continue | 2026-12-11
- WanGP (deepbeepmeep/WanGP) | custom "WanGP Community License", not OSI open source | https://github.com/deepbeepmeep/WanGP | 2026-12-11
- Open WebUI | custom "Open WebUI License" with branding clause | https://github.com/open-webui/open-webui | 2026-12-11
- YuE (music) | needs Linux + 24 GB NVIDIA GPU | https://github.com/multimodal-art-projection/YuE | 2026-12-11
- LTX-2 (video) | code Apache-2.0 but weights under LTX-2.x Community License, 22B model, VRAM not stated | https://github.com/Lightricks/LTX-2 | 2026-12-11
- Roo Code | repo archived | https://github.com/RooCodeInc/Roo-Code | 2026-12-11

## Top individual plans (monthly billing), added 2026-12-11
- ChatGPT top | Pro 500 $500/mo (Pro 100 $100, Pro 200 $200) | https://help.openai.com/en/articles/9793128-what-is-chatgpt-pro | 2026-12-11
- Google AI top | AI Ultra 20x $199.99/mo (Ultra 5x $99.99) | https://gemini.google/subscriptions/?hl=en | 2026-12-11
- Perplexity top | Max $200/mo (official blog table, USD as of Oct 2026) | https://www.perplexity.ai/hub/blog/ai-costs | 2026-12-11
- GitHub Copilot top | Max $100/user/mo (Pro+ $39) | https://github.com/features/copilot/plans | 2026-12-11
- Midjourney top | Mega $120/mo (NOT VERIFIED: 403; search snippet of the official page) | https://docs.midjourney.com/hc/en-us/articles/27870484040333-Comparing-Midjourney-Plans | 2026-12-11
- Krea top | Max 100k $165/mo monthly | https://www.krea.ai/pricing | 2026-12-11
- Topaz top | Topaz Studio $79/mo, cancel anytime (structured data says $69; visible $79 used) | https://www.topazlabs.com/pricing | 2026-12-11
- Photoroom top | Ultra $99/mo (structured data "Ultra (monthly)") | https://www.photoroom.com/pricing | 2026-12-11
- Runway top | Max $95/mo monthly | https://runway.com/pricing | 2026-12-11
- ElevenLabs top | Pro $99/mo (NOT VERIFIED: geo-blocked; search snippets of the official page; Scale $299 has 3 seats = team) | https://elevenlabs.io/pricing | 2026-12-11
- Suno top | Platinum $120/mo monthly (Premier $30) | https://suno.com/pricing | 2026-12-11
- Otter top individual | Pro $16.99/mo (Business is "For medium-sized teams") | https://otter.ai/pricing | 2026-12-11
- Grammarly top individual | Pro $30/mo (only paid individual plan) | https://support.grammarly.com/hc/en-us/articles/115000090011 | 2026-12-11
- Descript top | Business $65/person/mo monthly (up to 5 seats, no stated minimum) | https://www.descript.com/pricing | 2026-12-11

## Added paid creator tools (base + top, monthly billing)
- Higgsfield base | Starter $19/mo | https://higgsfield.ai/pricing.md | 2026-12-11
- Higgsfield top | Ultra 9,000 credits $375/mo ($229 first-month promo ignored) | https://higgsfield.ai/pricing.md | 2026-12-11
- Luma Dream Machine base | Plus $30/mo | https://lumalabs.ai/pricing | 2026-12-11
- Luma Dream Machine top | Ultra $300/mo | https://lumalabs.ai/pricing | 2026-12-11
- Pika base | Starter $10/mo | https://pika.art/pricing | 2026-12-11
- Pika top | Fancy "from $95/month billed monthly" (starting price) | https://pika.art/pricing | 2026-12-11
- Adobe Firefly base | Standard US$9.99/mo | https://www.adobe.com/products/firefly/plans.html | 2026-12-11
- Adobe Firefly top | Pro Plus US$49.99/mo | https://www.adobe.com/products/firefly/plans.html | 2026-12-11
- Kling | NOT ADDED: membership page renders prices client-side only, no official figure readable | https://kling.ai/app/membership/membership-plan | 2026-12-11
- Free mapping | Higgsfield/Luma/Pika -> Wan2.2 + ComfyUI ; Adobe Firefly -> ComfyUI + Invoke | (existing verified entries) | 2026-12-11
- Midjourney Mega $120 / ElevenLabs Pro $99 top prices: checked by hand on the official pages, 2026-12-11.
