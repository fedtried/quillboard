import type { MapDoc } from '../../data/visualTypes';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawBackground(ctx: CanvasRenderingContext2D, w: number, h: number, bg: MapDoc['background']) {
  const grid = (step: number, color: string) => {
    ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.beginPath();
    for (let x = 0; x <= w; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    for (let y = 0; y <= h; y += step) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();
  };
  const g = ctx.createLinearGradient(0, 0, w, h);
  if (bg === 'plain') {
    const dark = document.documentElement.dataset.theme === 'dark';
    ctx.fillStyle = dark ? '#1e2128' : '#ffffff'; ctx.fillRect(0, 0, w, h);
    grid(80, dark ? '#2a2e38' : '#e3e3df');
    return;
  }
  if (bg === 'sea') { g.addColorStop(0, '#b4c4cd'); g.addColorStop(1, '#9db1bf'); } else { g.addColorStop(0, '#e9d8b5'); g.addColorStop(1, '#d9c29a'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  if (bg === 'sea') grid(100, 'rgba(60,85,105,.22)');
  const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, bg === 'sea' ? 'rgba(30,50,65,.3)' : 'rgba(90,55,20,.4)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
}

/** Render the map (background, strokes, pins) to a PNG and download it. */
export async function exportMapPng(map: Pick<MapDoc, 'name' | 'background' | 'imageDataUrl' | 'aspect' | 'pins' | 'strokes'>) {
  const W = 2000;
  const aspect = map.aspect > 0 ? map.aspect : 4 / 3;
  const H = Math.round(W / aspect);
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available');
  const img = map.imageDataUrl ? await loadImage(map.imageDataUrl) : null;
  if (img) ctx.drawImage(img, 0, 0, W, H); else drawBackground(ctx, W, H, map.background);

  const k = W / 1000;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const s of map.strokes) {
    if (!s.points.length) continue;
    ctx.strokeStyle = s.color; ctx.lineWidth = s.width * k; ctx.beginPath();
    const [fx, fy] = s.points[0];
    ctx.moveTo(fx * W, fy * H);
    if (s.points.length === 1) ctx.lineTo(fx * W + 0.01, fy * H);
    for (let i = 1; i < s.points.length - 1; i++) {
      const [ax, ay] = s.points[i]; const [bx, by] = s.points[i + 1];
      ctx.quadraticCurveTo(ax * W, ay * H, ((ax + bx) / 2) * W, ((ay + by) / 2) * H);
    }
    if (s.points.length > 1) { const l = s.points[s.points.length - 1]; ctx.lineTo(l[0] * W, l[1] * H); }
    ctx.stroke();
  }

  const r = 22;
  ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.font = '600 26px system-ui, sans-serif'; ctx.lineJoin = 'round';
  for (const p of map.pins) {
    const x = p.x * W, y = p.y * H;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = p.color; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
    if (p.label) {
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.strokeText(p.label, x, y + r + 6);
      ctx.fillStyle = '#1f1a14'; ctx.fillText(p.label, x, y + r + 6);
    }
  }

  const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, 'image/png'));
  if (!blob) throw new Error('Could not create the picture');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `${(map.name || 'map').replace(/[^\w\- ]+/g, '').trim() || 'map'}.png`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
