// Grafik kanvas: donat, batang, dan cincin. Tanpa pustaka — digambar
// langsung supaya first load tetap kecil dan tidak ada dependensi.
function setup(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return null;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}
function font(px, weight) { return `${weight || 600} ${px}px system-ui, -apple-system, "Segoe UI", sans-serif`; }

export function drawDonut(canvas, slices) {
  const s = setup(canvas); if (!s) return;
  const { ctx, w, h } = s;
  const total = slices.reduce((a, x) => a + x.value, 0);
  const cx = w / 2, cy = h / 2, r = Math.min(w, h) / 2 - 8, inner = r * 0.62;
  let a = -Math.PI / 2;
  slices.forEach((sl) => {
    const sweep = (sl.value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, a, a + sweep);
    ctx.closePath();
    ctx.fillStyle = sl.color;
    ctx.fill();
    a += sweep;
  });
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath(); ctx.arc(cx, cy, inner, 0, Math.PI * 2); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#1f2a24';
  ctx.font = font(15, 700); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('Total', cx, cy - 12);
  ctx.font = font(13, 700);
  ctx.fillText(slices.totalLabel || '', cx, cy + 8);
}

export function drawBars(canvas, rows) {
  const s = setup(canvas); if (!s) return;
  const { ctx, w, h } = s;
  const padL = 46, padB = 22, padT = 8;
  const max = Math.max(...rows.flatMap((r) => [r.a, r.b])) * 1.1;
  const bw = (w - padL - 10) / rows.length;
  const barW = Math.min(22, (bw - 14) / 2);
  ctx.font = font(10, 500); ctx.fillStyle = '#5c6b60'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (let g = 0; g <= 2; g++) {
    const y = padT + ((h - padB - padT) * g) / 2;
    const v = max * (1 - g / 2);
    ctx.fillText(v >= 1000000 ? (v / 1000000).toFixed(0) + ' jt' : Math.round(v / 1000) + ' rb', padL - 6, y);
    ctx.strokeStyle = '#e5e0d3'; ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - 4, y); ctx.stroke();
  }
  rows.forEach((r, i) => {
    const x0 = padL + i * bw + (bw - barW * 2 - 4) / 2;
    const ha = ((h - padB - padT) * r.a) / max, hb = ((h - padB - padT) * r.b) / max;
    ctx.fillStyle = '#2e7d4f';
    ctx.fillRect(x0, h - padB - ha, barW, ha);
    ctx.fillStyle = '#d96c3f';
    ctx.fillRect(x0 + barW + 4, h - padB - hb, barW, hb);
    ctx.fillStyle = '#1f2a24'; ctx.font = font(11, 600); ctx.textAlign = 'center';
    ctx.fillText(r.label, padL + i * bw + bw / 2, h - 7);
  });
}

export function drawRing(canvas, fraction, label) {
  const s = setup(canvas); if (!s) return;
  const { ctx, w, h } = s;
  const cx = w / 2, cy = h / 2, r = Math.min(w, h) / 2 - 6;
  ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.strokeStyle = '#e7efe8';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = fraction > 1 ? '#c24b6a' : '#2e7d4f';
  ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(fraction, 1)); ctx.stroke();
  ctx.fillStyle = '#1f2a24'; ctx.font = font(17, 700); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, cy);
}
