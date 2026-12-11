/* QR code: matriz, SVG para a tela. Usa www/lib/qrcode.js (window.RDQR). */
(function (root) {
  const RD = root.RD;
  RD.qrMatriz = function (texto) {
    const Q = root.RDQR;
    if (!Q) throw new Error('biblioteca do QR code não carregou');
    const q = new Q.QRCode(-1, Q.Nivel.M);   // M: aguenta até ~15% do código sujo ou riscado
    q.addData(texto);
    q.make();
    const n = q.getModuleCount(), m = [];
    for (let y = 0; y < n; y++) { const l = []; for (let x = 0; x < n; x++) l.push(q.isDark(y, x)); m.push(l); }
    return m;
  };
  RD.qrSvg = function (texto, px) {
    const m = RD.qrMatriz(texto), n = m.length, borda = 4, t = n + borda * 2;
    let d = '';
    m.forEach((l, y) => l.forEach((v, x) => { if (v) d += 'M' + (x + borda) + ' ' + (y + borda) + 'h1v1h-1z'; }));
    return '<svg class="qr" xmlns="http://www.w3.org/2000/svg" width="' + px + '" height="' + px + '" viewBox="0 0 ' + t + ' ' + t +
      '" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect width="' + t + '" height="' + t + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
  };
})(typeof window !== 'undefined' ? window : globalThis);
