/* Gráfico de barras simples em canvas (sem biblioteca). */
(function (root) {
  const RD = root.RD;
  RD.PALETA = ['#1F4E9C', '#d98a00', '#c62828', '#1d8a4e', '#6a3fa0', '#0f8b8d', '#8a5a2b', '#7a8699'];

  RD.pizza = function (canvas, rotulos, valores, opts) {
    opts = opts || {};
    canvas.dataset.tipo = 'pizza';
    const dpr = root.devicePixelRatio || 1;
    const w0 = canvas.clientWidth || 320;
    // tela estreita: pizza em cima e legenda embaixo, com altura que caiba tudo
    if (w0 < 360) canvas.style.height = Math.round(Math.min(w0 * 0.6, 170) + 30 + rotulos.length * 20) + 'px';
    else canvas.style.height = '';
    const w = canvas.clientWidth || 320, h = canvas.clientHeight || 240;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const font = '12px -apple-system,Segoe UI,Roboto,Arial,sans-serif';
    const total = valores.reduce((s, v) => s + (v || 0), 0);
    if (!total) {
      g.fillStyle = '#6b7486'; g.font = font; g.textAlign = 'center';
      g.fillText('Sem relatos para mostrar', w / 2, h / 2);
      return;
    }
    const cor = i => (opts.cores && opts.cores[i]) || RD.PALETA[i % RD.PALETA.length];
    const estreito = w < 360;
    const r = estreito ? Math.min(w * 0.3, 85) : Math.max(40, Math.min(h / 2 - 12, w * 0.24));
    const cx = estreito ? w / 2 : r + 14, cy = estreito ? r + 8 : h / 2;
    let a = -Math.PI / 2;
    valores.forEach((v, i) => {
      if (!v) return;
      const b = a + 2 * Math.PI * v / total;
      g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, a, b); g.closePath();
      g.fillStyle = cor(i); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
      const pct = Math.round(100 * v / total);
      if (pct >= 7) {
        const m = (a + b) / 2;
        g.fillStyle = '#fff'; g.font = 'bold 12px -apple-system,Segoe UI,Roboto,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(pct + '%', cx + Math.cos(m) * r * 0.62, cy + Math.sin(m) * r * 0.62);
      }
      a = b;
    });
    // legenda
    g.textAlign = 'left'; g.textBaseline = 'middle';
    const lx = estreito ? 12 : cx + r + 22, ly0 = estreito ? cy + r + 18 : cy - (rotulos.length * 20) / 2 + 10;
    rotulos.forEach((t, i) => {
      const y = ly0 + i * 20;
      if (y > h - 4) return;
      g.fillStyle = cor(i); g.fillRect(lx, y - 6, 12, 12);
      g.fillStyle = '#1d2433'; g.font = font;
      let txt = String(t).replace(/\n/g, ' ') + '  ' + (valores[i] || 0) + ' (' + Math.round(100 * (valores[i] || 0) / total) + '%)';
      while (txt.length > 4 && g.measureText(txt).width > w - lx - 16) txt = txt.slice(0, -2) + '…';
      g.fillText(txt, lx + 18, y);
    });
  };

  RD.barras = function (canvas, rotulos, valores, opts) {
    opts = opts || {};
    canvas.dataset.tipo = 'barras';
    canvas.style.height = '';
    const dpr = root.devicePixelRatio || 1;
    const w = canvas.clientWidth || 320, h = canvas.clientHeight || 240;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const n = rotulos.length;
    const font = '12px -apple-system,Segoe UI,Roboto,Arial,sans-serif';
    if (!n || !valores.some(v => v > 0)) {
      g.fillStyle = '#6b7486'; g.font = font; g.textAlign = 'center';
      g.fillText('Sem relatos para mostrar', w / 2, h / 2);
      return;
    }
    const max = Math.max(1, ...valores);
    const base = h - 38, topo = 22, esq = 8, dir = w - 8;
    const larg = (dir - esq) / n, bw = Math.min(56, larg * 0.62);
    // linha de base
    g.strokeStyle = '#d6deeb'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(esq, base + 0.5); g.lineTo(dir, base + 0.5); g.stroke();
    g.font = font; g.textAlign = 'center';
    rotulos.forEach((r, i) => {
      const v = valores[i] || 0;
      const x = esq + larg * i + (larg - bw) / 2;
      const bh = (base - topo) * v / max;
      g.fillStyle = (opts.cores && opts.cores[i]) || '#1F4E9C';
      const raio = Math.min(4, bh);
      g.beginPath();
      g.moveTo(x, base); g.lineTo(x, base - bh + raio); g.quadraticCurveTo(x, base - bh, x + raio, base - bh);
      g.lineTo(x + bw - raio, base - bh); g.quadraticCurveTo(x + bw, base - bh, x + bw, base - bh + raio); g.lineTo(x + bw, base);
      g.closePath(); g.fill();
      g.fillStyle = '#1d2433'; g.font = 'bold 12px -apple-system,Segoe UI,Roboto,Arial,sans-serif';
      g.fillText(String(v), x + bw / 2, base - bh - 6);
      g.fillStyle = '#4a5468'; g.font = font;
      const partes = String(r).split('\n');
      partes.forEach((p, k) => {
        let t = p;
        while (t.length > 3 && g.measureText(t).width > larg - 2) t = t.slice(0, -2) + '…';
        g.fillText(t, x + bw / 2, base + 15 + k * 13);
      });
    });
  };
})(window);
