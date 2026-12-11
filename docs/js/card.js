/* Share card: draws the crossed-out receipt into a 1080x1350 PNG on the user's device. */
(function () {
  "use strict";

  var W = 1080, H = 1350;
  var C = {
    bg1: "#f1ede6", bg2: "#d9d2c5", paper: "#fcfbf7", paperEdge: "#f0ece3",
    ink: "#1c1b19", muted: "#67635a", faint: "#a29d92", rule: "#cbc4b7",
    red: "rgba(196,38,30,0.92)", green: "#15744a", greenSoft: "#e3efe6"
  };
  var MONO = '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
  var SANS = '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  var HAND = '"Caveat", "Segoe Print", cursive';

  function rnd(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function money(v) { return "$" + v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function moneyRound(v) { return "$" + Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ","); }

  function noisePattern(ctx, alpha) {
    var n = document.createElement("canvas");
    n.width = n.height = 160;
    var nc = n.getContext("2d");
    var img = nc.createImageData(160, 160);
    var r = rnd(99);
    for (var i = 0; i < img.data.length; i += 4) {
      var v = 70 + r() * 60;
      img.data[i] = v; img.data[i + 1] = v * 0.92; img.data[i + 2] = v * 0.78;
      img.data[i + 3] = r() * 255 * alpha;
    }
    nc.putImageData(img, 0, 0);
    return ctx.createPattern(n, "repeat");
  }

  // receipt outline with torn top and bottom edges
  function receiptPath(ctx, x, y, w, h) {
    var r = rnd(7), step, cx;
    ctx.beginPath();
    ctx.moveTo(x, y + 6);
    cx = x; var up = false;
    while (cx < x + w - 10) {
      step = 9 + r() * 4; cx += step; up = !up;
      ctx.lineTo(Math.min(cx, x + w), y + (up ? r() * 4 : 11 + r() * 5));
    }
    ctx.lineTo(x + w, y + 6);
    ctx.lineTo(x + w, y + h - 6);
    cx = x + w; up = false;
    while (cx > x + 10) {
      step = 9 + r() * 4; cx -= step; up = !up;
      ctx.lineTo(Math.max(cx, x), y + h - (up ? r() * 4 : 11 + r() * 5));
    }
    ctx.lineTo(x, y + h - 6);
    ctx.closePath();
  }

  function dashed(ctx, x1, x2, y, color, dash) {
    ctx.save();
    ctx.strokeStyle = color || C.rule; ctx.lineWidth = 2.5; ctx.setLineDash(dash || [7, 7]);
    ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
    ctx.restore();
  }

  function strike(ctx, x1, x2, y, seed) {
    var r = rnd(seed + 11);
    ctx.save();
    ctx.strokeStyle = C.red; ctx.lineCap = "round";
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(x1, y + (r() - .5) * 5);
    ctx.bezierCurveTo(x1 + (x2 - x1) * .3, y + (r() - .5) * 7, x1 + (x2 - x1) * .65, y + (r() - .5) * 7, x2, y + (r() - .5) * 5);
    ctx.stroke();
    ctx.globalAlpha = .5; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x1 + 18, y + 4 + (r() - .5) * 3);
    ctx.bezierCurveTo(x1 + (x2 - x1) * .35, y + 3 + (r() - .5) * 5, x1 + (x2 - x1) * .7, y + 4 + (r() - .5) * 5, x2 - 10, y + 3);
    ctx.stroke();
    ctx.restore();
  }

  function fitText(ctx, text, maxW) {
    if (ctx.measureText(text).width <= maxW) return text;
    while (text.length > 1 && ctx.measureText(text + "…").width > maxW) text = text.slice(0, -1);
    return text + "…";
  }

  function spaced(ctx, text, x, y, spacing, align) {
    var w = 0, i;
    for (i = 0; i < text.length; i++) w += ctx.measureText(text[i]).width + (i < text.length - 1 ? spacing : 0);
    var sx = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
    var savedAlign = ctx.textAlign; ctx.textAlign = "left";
    for (i = 0; i < text.length; i++) { ctx.fillText(text[i], sx, y); sx += ctx.measureText(text[i]).width + spacing; }
    ctx.textAlign = savedAlign;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function stamp(ctx, cx, cy, k) {
    var sw = 330, sh = 196;
    var s = document.createElement("canvas");
    s.width = sw + 40; s.height = sh + 40;
    var sc = s.getContext("2d");
    sc.translate(20, 20);
    sc.strokeStyle = C.red; sc.fillStyle = C.red;
    sc.lineWidth = 8; roundRect(sc, 4, 4, sw - 8, sh - 8, 22); sc.stroke();
    sc.lineWidth = 3; roundRect(sc, 16, 16, sw - 32, sh - 32, 14); sc.stroke();
    sc.textAlign = "center"; sc.textBaseline = "alphabetic";
    sc.font = "800 26px " + SANS; spaced(sc, "PAID", sw / 2 + 5, 58, 11, "center");
    sc.font = "900 104px " + SANS; sc.fillText("$0", sw / 2, 148);
    sc.font = "800 20px " + SANS; spaced(sc, "FOREVER", sw / 2 + 4, 176, 8, "center");
    // rubber texture: knock out specks
    sc.globalCompositeOperation = "destination-out";
    var r = rnd(321);
    for (var i = 0; i < 900; i++) {
      var rr = r() < .9 ? r() * 1.6 + .4 : r() * 4 + 1.5;
      sc.globalAlpha = .35 + r() * .65;
      sc.beginPath(); sc.arc(-20 + r() * (sw + 40), -20 + r() * (sh + 40), rr, 0, Math.PI * 2); sc.fill();
    }
    sc.globalAlpha = 1; sc.globalCompositeOperation = "source-over";
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(-11 * Math.PI / 180); ctx.scale(k || 1, k || 1);
    ctx.globalCompositeOperation = "multiply";
    ctx.drawImage(s, -(sw + 40) / 2, -(sh + 40) / 2);
    ctx.restore();
  }

  function short(n) { return String(n || "").replace(/\s*\([^)]*\)/g, "").trim(); }

  function render(m) {
    var cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    var ctx = cv.getContext("2d");

    // background
    var g = ctx.createRadialGradient(W / 2, H * .25, 50, W / 2, H * .55, H * .9);
    g.addColorStop(0, C.bg1); g.addColorStop(1, C.bg2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = noisePattern(ctx, .10); ctx.fillRect(0, 0, W, H);

    // receipt geometry
    var rx = 150, rw = 780, ry = 56, rh = 1150;
    ctx.save();
    ctx.shadowColor = "rgba(60,45,20,0.26)"; ctx.shadowBlur = 50; ctx.shadowOffsetY = 22;
    receiptPath(ctx, rx, ry, rw, rh);
    var pg = ctx.createLinearGradient(0, ry, 0, ry + rh);
    pg.addColorStop(0, C.paper); pg.addColorStop(1, C.paperEdge);
    ctx.fillStyle = pg; ctx.fill();
    ctx.restore();
    ctx.save();
    receiptPath(ctx, rx, ry, rw, rh); ctx.clip();
    ctx.fillStyle = noisePattern(ctx, .06); ctx.fillRect(rx, ry, rw, rh);
    var side = ctx.createLinearGradient(rx, 0, rx + rw, 0);
    side.addColorStop(0, "rgba(120,105,80,0.08)"); side.addColorStop(.07, "rgba(120,105,80,0)");
    side.addColorStop(.93, "rgba(120,105,80,0)"); side.addColorStop(1, "rgba(120,105,80,0.08)");
    ctx.fillStyle = side; ctx.fillRect(rx, ry, rw, rh);
    ctx.restore();

    var L = rx + 58, R = rx + rw - 58, CX = W / 2;
    var y = ry + 92;

    ctx.fillStyle = C.ink; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.font = "800 58px " + SANS; ctx.fillText("YOUR AI BILL", CX, y);
    y += 38;
    ctx.fillStyle = C.muted; ctx.font = "400 19px " + MONO;
    spaced(ctx, m.sub || "MONTHLY \u00b7 ALL SUBSCRIPTIONS", CX, y, 3.2, "center");
    y += 34;
    ctx.textAlign = "left"; ctx.font = "400 18px " + MONO; ctx.fillText("CASHIER: YOU", L, y);
    ctx.textAlign = "right"; ctx.fillText(m.date || "", R, y);
    y += 22;
    dashed(ctx, L, R, y);

    // column heads
    var priceR = L + 372, altX = L + 404;
    y += 34;
    ctx.font = "500 15px " + MONO; ctx.fillStyle = C.muted;
    ctx.textAlign = "left"; spaced(ctx, "YOU PAID", L, y, 2.5, "left");
    spaced(ctx, "FREE INSTEAD", altX, y, 2.5, "left");

    // lines
    var lines = m.lines.slice(0, 12);
    var areaTop = y + 12, areaH = 440;
    var rowH = Math.min(46, (areaH - (m.lines.length > lines.length ? 28 : 0)) / Math.max(1, lines.length));
    var nameSize = Math.max(17, Math.min(23, rowH * .5));
    var handSize = Math.max(24, Math.min(34, rowH * .76));
    y = areaTop;
    lines.forEach(function (l, i) {
      var base = y + rowH * .68;
      ctx.font = "500 " + nameSize + "px " + MONO;
      var priceTxt = money(l.price);
      var pw = ctx.measureText(priceTxt).width;
      ctx.fillStyle = l.cancelled ? "#6f6a62" : C.ink;
      ctx.textAlign = "right"; ctx.fillText(priceTxt, priceR, base);
      ctx.textAlign = "left";
      var nm = fitText(ctx, short(l.name), priceR - pw - 22 - L);
      ctx.fillText(nm, L, base);
      var nw = ctx.measureText(nm).width;
      ctx.save(); ctx.fillStyle = "#cdc6b9";
      for (var dx = L + nw + 10; dx < priceR - pw - 8; dx += 8) { ctx.beginPath(); ctx.arc(dx, base - 2, 1.2, 0, 6.3); ctx.fill(); }
      ctx.restore();
      if (l.cancelled) {
        strike(ctx, L - 8, priceR + 8, base - nameSize * .3, i * 7 + 3);
        if (l.alt) {
          ctx.save();
          ctx.translate(altX, base + 1); ctx.rotate(-1.6 * Math.PI / 180);
          drawArrow(ctx, 0, -handSize * .27, 26);
          ctx.fillStyle = C.green; ctx.font = "700 " + handSize + "px " + HAND; ctx.textAlign = "left";
          ctx.fillText(fitText(ctx, short(l.alt), R - altX - 40), 38, 0);
          ctx.restore();
        }
      }
      y += rowH;
    });
    if (m.lines.length > lines.length) {
      ctx.fillStyle = C.muted; ctx.font = "400 17px " + MONO; ctx.textAlign = "center";
      ctx.fillText("+ " + (m.lines.length - lines.length) + " more" + (m.zero ? ", all cancelled" : ""), CX, y + 20);
    }

    y = areaTop + areaH + 18;
    dashed(ctx, L, R, y);
    y += 40;
    ctx.font = "400 21px " + MONO; ctx.fillStyle = C.muted; ctx.textAlign = "left";
    ctx.fillText("YOU WERE PAYING", L, y);
    ctx.textAlign = "right"; ctx.fillStyle = "#8b867d";
    var was = money(m.full) + " / mo";
    ctx.fillText(was, R, y);
    if (m.total < m.full) strike(ctx, R - ctx.measureText(was).width - 6, R + 6, y - 7, 77);
    y += 22;
    ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(R, y); ctx.moveTo(L, y + 7); ctx.lineTo(R, y + 7); ctx.stroke(); ctx.restore();

    // total
    var shift = m.zero ? 120 : 0;
    y += 50;
    ctx.fillStyle = C.muted; ctx.font = "500 21px " + MONO;
    spaced(ctx, "TOTAL", CX - shift, y, 8, "center");
    y += 116;
    var totTxt = money(m.total), totSize = 132;
    ctx.font = "800 " + totSize + "px " + SANS;
    while (totSize > 60 && ctx.measureText(totTxt).width > (R - L) - 2 * shift - 24) { totSize -= 4; ctx.font = "800 " + totSize + "px " + SANS; }
    ctx.fillStyle = C.ink; ctx.textAlign = "center";
    ctx.fillText(totTxt, CX - shift, y);
    var stampY = y - 50;

    // keep
    y += 28;
    if (m.keepYear > 0) {
      var kh = 70;
      ctx.fillStyle = C.greenSoft; roundRect(ctx, L, y, R - L, kh, 18); ctx.fill();
      ctx.font = "500 19px " + MONO; ctx.fillStyle = C.muted; ctx.textAlign = "left";
      var lbl = "YOU KEEP", kt = "$" + Math.floor(m.keepYear + 1e-6).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ","), yr = " / year";
      var lw = 0; for (var q = 0; q < lbl.length; q++) lw += ctx.measureText(lbl[q]).width + 5;
      ctx.font = "800 42px " + SANS; var kw = ctx.measureText(kt).width;
      ctx.font = "500 21px " + MONO; var yw = ctx.measureText(yr).width;
      var sx = CX - (lw + 18 + kw + yw) / 2;
      ctx.font = "500 19px " + MONO; ctx.fillStyle = C.muted; spaced(ctx, lbl, sx, y + 43, 5, "left");
      ctx.font = "800 42px " + SANS; ctx.fillStyle = C.green; ctx.fillText(kt, sx + lw + 18, y + 50);
      ctx.font = "500 21px " + MONO; ctx.fillStyle = C.muted; ctx.fillText(yr, sx + lw + 18 + kw, y + 50);
    }

    if (m.zero) stamp(ctx, R - 96, stampY, .76);

    // barcode + url
    y = ry + rh - 104;
    var r = rnd(1234), bx = CX - 200;
    ctx.fillStyle = C.ink;
    while (bx < CX + 200) { var bw = 2 + Math.floor(r() * 4); ctx.fillRect(bx, y, bw, 40); bx += bw + 2 + Math.floor(r() * 4); }
    y += 72;
    ctx.font = "500 23px " + MONO; ctx.textAlign = "center"; ctx.fillStyle = C.ink;
    ctx.fillText(m.url, CX, y);

    // below the receipt
    ctx.font = "800 36px " + SANS; ctx.fillStyle = C.ink; ctx.textAlign = "center";
    ctx.fillText("Cancel every AI subscription.", CX, H - 74);
    ctx.font = "500 20px " + MONO; ctx.fillStyle = C.muted;
    ctx.fillText(m.sample ? "SAMPLE DATA \u00b7 " + m.url : "free, open source, runs on your own computer", CX, H - 36);
    return cv;
  }

  function drawArrow(ctx, x, y, w) {
    ctx.save();
    ctx.strokeStyle = C.green; ctx.lineWidth = 3.4; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.bezierCurveTo(x + w * .35, y - 1, x + w * .65, y + 3, x + w, y);
    ctx.moveTo(x + w - 9, y - 7); ctx.lineTo(x + w + 1, y); ctx.lineTo(x + w - 8, y + 8);
    ctx.stroke();
    ctx.restore();
  }

  window.UnsubCard = { render: render, W: W, H: H };
})();
