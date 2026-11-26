/* Prosty wykres liniowy na <canvas> – bez bibliotek */
'use strict';

const LineChart = (() => {
  function niceTicks(min, max, count) {
    const span = max - min;
    const raw = span / count;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const n = raw / mag;
    const step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
    const lo = Math.floor(min / step) * step;
    const hi = Math.ceil(max / step) * step;
    const ticks = [];
    for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
    return ticks;
  }

  /**
   * points: [{x: timestamp, y: number}] w kolejności chronologicznej
   * opts: { color, format(v), formatX(x) }
   */
  function draw(canvas, points, opts = {}) {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const css = getComputedStyle(document.documentElement);
    const muted = css.getPropertyValue('--muted').trim() || '#9b9ba6';
    const grid = css.getPropertyValue('--line').trim() || '#2e2e36';
    const bg = css.getPropertyValue('--surface').trim() || '#16161a';
    const color = opts.color || css.getPropertyValue('--accent').trim() || '#c5f26b';
    const fmt = opts.format || ((v) => String(v));
    const fmtX = opts.formatX || ((x) => new Date(x).toLocaleDateString('pl-PL', { day: 'numeric', month: 'short' }));

    ctx.font = '600 12px -apple-system, BlinkMacSystemFont, system-ui, sans-serif';
    ctx.textBaseline = 'middle';

    if (!points.length) {
      ctx.fillStyle = muted;
      ctx.textAlign = 'center';
      ctx.fillText('Brak danych', w / 2, h / 2);
      return;
    }

    const ys = points.map((p) => p.y);
    let minY = Math.min(...ys);
    let maxY = Math.max(...ys);
    if (minY === maxY) {
      const pad = maxY === 0 ? 1 : Math.abs(maxY) * 0.15;
      minY -= pad; maxY += pad;
    } else {
      const pad = (maxY - minY) * 0.15;
      minY -= pad; maxY += pad;
    }
    if (minY < 0 && Math.min(...ys) >= 0) minY = 0;
    const ticks = niceTicks(minY, maxY, 4);
    minY = ticks[0];
    maxY = ticks[ticks.length - 1];

    const labelW = Math.max(...ticks.map((t) => ctx.measureText(fmt(t)).width));
    const L = labelW + 14, R = 14, T = 12, B = 28;
    const pw = w - L - R;
    const ph = h - T - B;
    const n = points.length;
    const X = (i) => (n === 1 ? L + pw / 2 : L + (i / (n - 1)) * pw);
    const Y = (v) => T + ph - ((v - minY) / (maxY - minY)) * ph;

    // siatka + etykiety osi Y
    ctx.strokeStyle = grid;
    ctx.lineWidth = 1;
    ctx.fillStyle = muted;
    ctx.textAlign = 'right';
    for (const t of ticks) {
      const y = Math.round(Y(t)) + 0.5;
      ctx.beginPath();
      ctx.moveTo(L, y);
      ctx.lineTo(w - R, y);
      ctx.stroke();
      ctx.fillText(fmt(t), L - 8, y);
    }

    // etykiety osi X (pierwsza / środkowa / ostatnia data)
    const xl = h - B / 2 + 2;
    ctx.textAlign = n === 1 ? 'center' : 'left';
    ctx.fillText(fmtX(points[0].x), X(0), xl);
    if (n > 1) {
      ctx.textAlign = 'right';
      ctx.fillText(fmtX(points[n - 1].x), X(n - 1), xl);
    }
    if (n > 4 && pw > 240) {
      const m = Math.floor((n - 1) / 2);
      ctx.textAlign = 'center';
      ctx.fillText(fmtX(points[m].x), X(m), xl);
    }

    // wypełnienie pod linią
    if (n > 1) {
      const grad = ctx.createLinearGradient(0, T, 0, T + ph);
      grad.addColorStop(0, hexA(color, 0.35));
      grad.addColorStop(1, hexA(color, 0));
      ctx.beginPath();
      ctx.moveTo(X(0), Y(points[0].y));
      for (let i = 1; i < n; i++) ctx.lineTo(X(i), Y(points[i].y));
      ctx.lineTo(X(n - 1), T + ph);
      ctx.lineTo(X(0), T + ph);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(X(0), Y(points[0].y));
      for (let i = 1; i < n; i++) ctx.lineTo(X(i), Y(points[i].y));
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // punkty
    const r = n > 40 ? 0 : n > 20 ? 2.5 : 4;
    ctx.fillStyle = color;
    for (let i = 0; i < n; i++) {
      const last = i === n - 1;
      const rr = last ? 6 : r;
      if (!rr) continue;
      ctx.beginPath();
      ctx.arc(X(i), Y(points[i].y), rr, 0, Math.PI * 2);
      ctx.fill();
      if (last) {
        ctx.lineWidth = 3;
        ctx.strokeStyle = bg;
        ctx.stroke();
      }
    }
  }

  function hexA(hex, a) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
    if (!m) return hex;
    const v = parseInt(m[1], 16);
    return `rgba(${(v >> 16) & 255},${(v >> 8) & 255},${v & 255},${a})`;
  }

  return { draw };
})();
