/* GPU check: reads the graphics card name from WebGL and maps it to memory.
   Runs entirely in the browser. Nothing is sent anywhere. */
(function () {
  "use strict";

  // Ordered: more specific patterns first. [regex, GB]
  var TABLE = [
    // NVIDIA laptop parts (less memory than desktop cards with the same name)
    [/rtx\s*5090.*laptop/i, 24], [/rtx\s*5080.*laptop/i, 16], [/rtx\s*5070\s*ti.*laptop/i, 12], [/rtx\s*5070.*laptop/i, 8], [/rtx\s*506\d.*laptop/i, 8],
    [/rtx\s*4090.*laptop/i, 16], [/rtx\s*4080.*laptop/i, 12], [/rtx\s*4070.*laptop/i, 8], [/rtx\s*4060.*laptop/i, 8], [/rtx\s*4050.*laptop/i, 6],
    [/rtx\s*3080\s*ti.*laptop/i, 16], [/rtx\s*3080.*laptop/i, 8], [/rtx\s*3070.*laptop/i, 8], [/rtx\s*3060.*laptop/i, 6], [/rtx\s*3050.*laptop/i, 4],
    // NVIDIA desktop
    [/rtx\s*pro\s*6000/i, 96], [/rtx\s*6000\s*ada/i, 48], [/rtx\s*a6000/i, 48], [/rtx\s*a5000/i, 24], [/rtx\s*a4000/i, 16],
    [/rtx\s*5090/i, 32], [/rtx\s*5080/i, 16], [/rtx\s*5070\s*ti/i, 16], [/rtx\s*5070/i, 12], [/rtx\s*5060\s*ti/i, 16], [/rtx\s*5060/i, 8], [/rtx\s*5050/i, 8],
    [/rtx\s*4090/i, 24], [/rtx\s*4080/i, 16], [/rtx\s*4070\s*ti\s*super/i, 16], [/rtx\s*4070/i, 12], [/rtx\s*4060\s*ti/i, 8], [/rtx\s*4060/i, 8],
    [/rtx\s*3090/i, 24], [/rtx\s*3080\s*ti/i, 12], [/rtx\s*3080/i, 10], [/rtx\s*3070/i, 8], [/rtx\s*3060\s*ti/i, 8], [/rtx\s*3060/i, 12], [/rtx\s*3050/i, 8],
    [/titan\s*rtx/i, 24], [/rtx\s*2080\s*ti/i, 11], [/rtx\s*2080/i, 8], [/rtx\s*2070/i, 8], [/rtx\s*2060\s*super/i, 8], [/rtx\s*2060/i, 6],
    [/gtx\s*1080\s*ti/i, 11], [/gtx\s*1080/i, 8], [/gtx\s*1070/i, 8], [/gtx\s*1660/i, 6], [/gtx\s*1650/i, 4], [/gtx\s*1060/i, 6], [/gtx\s*1050/i, 4],
    [/tesla\s*v100/i, 16], [/\bh100\b/i, 80], [/\ba100\b/i, 40], [/\bl40s?\b/i, 48], [/\bl4\b/i, 24], [/tesla\s*t4|\bt4\b/i, 16],
    // AMD
    [/rx\s*9070\s*xt/i, 16], [/rx\s*9070/i, 16], [/rx\s*9060\s*xt/i, 16], [/rx\s*9060/i, 8],
    [/rx\s*7900\s*xtx/i, 24], [/rx\s*7900\s*xt/i, 20], [/rx\s*7900\s*gre/i, 16], [/rx\s*7800\s*xt/i, 16], [/rx\s*7700\s*xt/i, 12], [/rx\s*7600\s*xt/i, 16], [/rx\s*7600/i, 8],
    [/rx\s*69[05]0\s*xt/i, 16], [/rx\s*6800/i, 16], [/rx\s*67[05]0\s*xt/i, 12], [/rx\s*6700/i, 10], [/rx\s*66[05]0/i, 8], [/rx\s*6500/i, 4],
    [/radeon\s*vii/i, 16], [/rx\s*5700/i, 8], [/rx\s*5600/i, 6], [/rx\s*5[78]0\b/i, 8],
    // Intel discrete
    [/arc.*b580/i, 12], [/arc.*b570/i, 10], [/arc.*a770/i, 16], [/arc.*a750/i, 8], [/arc.*a580/i, 8], [/arc.*a380/i, 6]
  ];

  // Integrated graphics: treat as CPU only (shared system memory, slow for AI).
  var INTEGRATED = /(intel.*(uhd|iris|hd graphics))|(radeon(\(tm\))?\s*graphics)|(radeon\s*\d{3,4}m)|(vega\s*\d+\s*graphics)|(adreno)|(mali)|(powervr)|(microsoft basic render)|(llvmpipe)|(swiftshader)|(software)/i;
  var APPLE = /apple\s*(m\d)(\s*(pro|max|ultra))?/i;

  function readRenderer() {
    try {
      var c = document.createElement("canvas");
      var gl = c.getContext("webgl") || c.getContext("experimental-webgl");
      if (!gl) return "";
      var ext = gl.getExtension("WEBGL_debug_renderer_info");
      var r = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      var lose = gl.getExtension("WEBGL_lose_context");
      if (lose) lose.loseContext();
      return String(r || "");
    } catch (e) { return ""; }
  }

  // Clean "ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 (0x00002786) Direct3D11 vs_5_0 ps_5_0, D3D11)" into "NVIDIA GeForce RTX 4070".
  function prettyName(raw) {
    var s = raw;
    var m = /^ANGLE \(([^,]*),\s*(.*?)(,\s*[^,]*)?\)$/.exec(s);
    if (m) s = m[2];
    s = s.replace(/\(0x[0-9a-f]+\)/ig, "").replace(/Direct3D\d+.*$/i, "").replace(/ANGLE Metal Renderer:\s*/i, "")
         .replace(/,?\s*Unspecified Version/i, "").replace(/\s*\/PCIe\/SSE2/i, "").replace(/OpenGL.*$/i, "").replace(/\s+/g, " ").trim();
    return s || raw;
  }

  /* Returns { raw, name, profile } where profile is null (unknown) or { kind: "gpu"|"apple"|"cpu", gb, guess } */
  function detect() {
    var raw = readRenderer();
    var name = prettyName(raw);
    var out = { raw: raw, name: name, profile: null, note: "" };
    if (!raw) { out.note = "unreadable"; return out; }

    var am = APPLE.exec(raw);
    if (am) {
      var tier = (am[3] || "").toLowerCase();
      var guess = tier === "ultra" ? 64 : tier === "max" ? 36 : tier === "pro" ? 16 : 16;
      out.name = "Apple " + am[1].toUpperCase() + (am[3] ? " " + am[3][0].toUpperCase() + am[3].slice(1).toLowerCase() : "");
      out.profile = { kind: "apple", gb: guess, guess: true };
      return out;
    }
    if (/apple gpu/i.test(raw)) { // Safari hides the chip name
      out.name = "Apple silicon";
      out.profile = { kind: "apple", gb: 16, guess: true };
      return out;
    }
    for (var i = 0; i < TABLE.length; i++) {
      if (TABLE[i][0].test(raw)) { out.profile = { kind: "gpu", gb: TABLE[i][1], guess: false }; return out; }
    }
    if (/swiftshader|llvmpipe|software|basic render/i.test(raw)) { out.note = "software"; return out; }
    if (INTEGRATED.test(raw)) { out.profile = { kind: "cpu", gb: 0, guess: true }; out.note = "integrated"; return out; }
    out.note = "unknown";
    return out;
  }

  /* Does a free tool fit this computer? Returns { ok, tag } */
  var MAC_SIZES = [8, 16, 24, 32, 48, 64, 96, 128];
  function fit(tool, p) {
    var need = Number(tool.min_vram_gb) || 0;
    var ram = Number(tool.min_ram_gb) || 0;
    var ramTxt = ram ? " \u00b7 " + ram + " GB RAM" : "";
    if (!p) return { ok: true, tag: need ? "needs " + need + " GB GPU" : "no GPU needed" + ramTxt };
    if (p.kind === "cpu") {
      if (tool.cpu_only || need === 0) return { ok: true, tag: "runs on CPU" + ramTxt };
      return { ok: false, tag: "needs a " + need + " GB GPU" };
    }
    if (p.kind === "apple") {
      if (tool.apple_silicon === false) return { ok: false, tag: "not on Mac yet" };
      var macNeed = Math.max(ram, Math.ceil(need / 0.75)); // macOS keeps part of unified memory for itself
      if (macNeed <= p.gb) return { ok: true, tag: "runs on your Mac" };
      var size = MAC_SIZES.filter(function (x) { return x >= macNeed; })[0] || macNeed;
      return { ok: false, tag: "needs a " + size + " GB Mac" };
    }
    if (need <= p.gb) return { ok: true, tag: need ? "fits your " + p.gb + " GB" : "no GPU needed" + ramTxt };
    return { ok: false, tag: "needs " + need + " GB GPU" };
  }

  window.UnsubGPU = { detect: detect, fit: fit, prettyName: prettyName };
})();
