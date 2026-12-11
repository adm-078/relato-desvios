/* PDF do relato no modelo do papel R-01/025-01 (frente e verso). Usa pdf-lib (window.PDFLib). */
(function (root) {
  const RD = root.RD;
  const W = 595.28, H = 841.89, M = 42;
  const AZUL = [0.12, 0.31, 0.61];
  const EXTRA = '–—“”‘’•…€';

  // pdf-lib com fontes padrão só aceita WinAnsi: tira emoji e troca o resto por '?'
  function limpa(s) {
    s = RD.semEmoji(s).replace(/\r/g, '');
    let o = '';
    for (const ch of s) o += (ch.codePointAt(0) <= 0xff || EXTRA.includes(ch)) ? ch : '?';
    return o.replace(/\t/g, '  ');
  }
  function dataUrlBytes(u) {
    const b64 = String(u).split(',')[1] || '';
    if (typeof atob === 'function') {
      const bin = atob(b64), out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }
  async function imagem(doc, u) {
    if (!u) return null;
    try {
      const bytes = dataUrlBytes(u);
      return /^data:image\/png/i.test(u) ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
    } catch (e) { return null; }
  }

  // opts.soFrente: só o que o colaborador preencheu (sem medidas tomadas e sem a resposta do administrador)
  RD.pdfRelato = async function (r, obraNome, logoBytes, opts) {
    opts = opts || {};
    const L = root.PDFLib;
    if (!L) throw new Error('biblioteca do PDF não carregou');
    r = r || {};
    const doc = await L.PDFDocument.create();
    doc.setTitle('Relato de Desvios ' + (r.num ? 'Nº ' + r.num : ''));
    const f = await doc.embedFont(L.StandardFonts.Helvetica);
    const fb = await doc.embedFont(L.StandardFonts.HelveticaBold);
    const fbi = await doc.embedFont(L.StandardFonts.HelveticaBoldOblique);
    const azul = L.rgb(...AZUL), preto = L.rgb(0.1, 0.1, 0.1), cinza = L.rgb(0.45, 0.45, 0.45);
    const lb = logoBytes || RD.logoBytes;
    const logo = lb ? await doc.embedPng(lb).catch(() => null) : null;
    if (logo) RD.__usouLogo = true;

    let pg, y;
    const rodapes = [];
    function cabecalho(titulo) {
      pg = doc.addPage([W, H]);
      rodapes.push(pg);
      pg.drawRectangle({ x: M - 12, y: M - 12, width: W - 2 * M + 24, height: H - 2 * M + 24, borderColor: azul, borderWidth: 0.8 });
      if (logo) {
        const s = Math.min(110 / logo.width, 42 / logo.height);
        pg.drawImage(logo, { x: M, y: H - M - 42, width: logo.width * s, height: logo.height * s });
      } else {
        pg.drawText('FAGUNDES', { x: M, y: H - M - 26, size: 26, font: fbi, color: azul });
      }
      const tw = fb.widthOfTextAtSize(titulo, 15);
      pg.drawRectangle({ x: W - M - tw - 24, y: H - M - 34, width: tw + 24, height: 32, borderColor: azul, borderWidth: 1.6 });
      pg.drawText(titulo, { x: W - M - tw - 12, y: H - M - 23, size: 15, font: fb, color: azul });
      y = H - M - 62;
      const info = ['R-01/025-01', 'Revisão: 00'];
      if (r.num) info.push('Nº ' + r.num);
      if (obraNome) info.push('Obra: ' + limpa(obraNome));
      pg.drawText(info.join('     '), { x: M, y, size: 10.5, font: f, color: azul });
      y -= 22;
    }
    function precisa(h, titulo) { if (y - h < M + 20) cabecalho(titulo + ' (continuação)'); }
    function linhas(txt, font, size, larg) {
      const out = [];
      for (const par of limpa(txt).split('\n')) {
        let atual = '';
        for (const w of par.split(/ +/)) {
          let palavra = w;
          // palavra maior que a linha: quebra à força
          while (font.widthOfTextAtSize(palavra, size) > larg) {
            let i = palavra.length;
            while (i > 1 && font.widthOfTextAtSize(palavra.slice(0, i), size) > larg) i--;
            if (atual) { out.push(atual); atual = ''; }
            out.push(palavra.slice(0, i)); palavra = palavra.slice(i);
          }
          const t = atual ? atual + ' ' + palavra : palavra;
          if (font.widthOfTextAtSize(t, size) > larg && atual) { out.push(atual); atual = palavra; } else atual = t;
        }
        out.push(atual);
      }
      return out;
    }
    function campo(rotulo, valor, titulo, bloco) {
      const size = 10.5, lh = 14.5;
      precisa(lh * 2, titulo);
      pg.drawText(rotulo, { x: M, y, size: 10.5, font: fb, color: azul });
      if (!bloco) {
        const lx = M + fb.widthOfTextAtSize(rotulo, 10.5) + 6;
        const ls = linhas(valor || '', f, size, W - M - lx);
        ls.forEach((t, i) => {
          if (i) { y -= lh; precisa(lh, titulo); }
          const x = i ? M : lx;
          pg.drawText(t, { x, y, size, font: f, color: preto });
          pg.drawLine({ start: { x, y: y - 3 }, end: { x: W - M, y: y - 3 }, thickness: 0.4, color: azul });
        });
        y -= lh + 6;
        return;
      }
      y -= lh + 2;
      const ls = linhas(valor || '', f, size, W - 2 * M);
      while (ls.length < 2) ls.push('');
      for (const t of ls) {
        precisa(lh, titulo);
        pg.drawText(t, { x: M, y, size, font: f, color: preto });
        pg.drawLine({ start: { x: M, y: y - 3 }, end: { x: W - M, y: y - 3 }, thickness: 0.4, color: azul });
        y -= lh + 2;
      }
      y -= 6;
    }

    // ---------- Frente ----------
    const T1 = 'Relato de Desvios';
    cabecalho(T1);
    const tipos = Object.keys(RD.TIPOS);
    const colw = (W - 2 * M) / 3;
    tipos.forEach((k, i) => {
      const x = M + i * colw;
      const marc = r.tipo === k;
      pg.drawText((marc ? '(X) ' : '( ) ') + RD.TIPOS[k], { x, y, size: 10.5, font: marc ? fb : f, color: marc ? preto : azul });
    });
    y -= 28;
    campo('Local da ocorrência:', r.local, T1);
    campo('Data:', RD.fmtData(r.data) + (r.hora ? '        Hora: ' + r.hora : ''), T1);
    campo('Descrição:', r.descricao, T1, true);
    if (!opts.soFrente) campo('Medidas tomadas para solução:', r.medidas_tomadas, T1, true);
    campo('Sugestões para melhoria:', r.sugestoes, T1, true);
    campo('Nome do relator:', r.relator, T1);
    campo('Área:', r.area, T1);
    const foto = await imagem(doc, r.foto);
    if (foto) {
      // foto grande e centralizada, sempre na mesma página: encolhe para caber no espaço que sobra.
      // A imagem fica guardada na resolução original (até 1280 px), então não perde qualidade no zoom.
      const maxW = W - 2 * M;
      const disp = Math.max(40, y - (M + 20) - 22);
      const s = Math.min(maxW / foto.width, Math.min(disp, 520) / foto.height);
      const fw = foto.width * s, fh = foto.height * s, fx = (W - fw) / 2;
      pg.drawText('Foto do desvio:', { x: M, y, size: 10.5, font: fb, color: azul });
      y -= 12 + fh;
      pg.drawRectangle({ x: fx - 3, y: y - 3, width: fw + 6, height: fh + 6, borderColor: azul, borderWidth: 0.6 });
      pg.drawImage(foto, { x: fx, y, width: fw, height: fh });
      RD.__ultimaFoto = { x: fx, y, w: fw, h: fh };
      y -= 14;
    }

    // ---------- Verso ----------
    const T2 = 'Medidas Preventivas / Corretivas';
    if (!opts.soFrente) {
    cabecalho(T2);
    const temVerso = r.medidas_prev || r.responsavel || r.prazo || r.assinatura || r.data_verso;
    if (!temVerso) {
      pg.drawText('Aguardando resposta do administrador.', { x: M, y, size: 11, font: f, color: cinza });
      y -= 24;
    }
    campo('Medidas Preventivas / Corretivas:', r.medidas_prev, T2, true);
    campo('Nome do Responsável:', r.responsavel, T2);
    campo('Prazo para Solução:', RD.fmtData(r.prazo), T2);
    precisa(120, T2);
    const ass = await imagem(doc, r.assinatura);
    const bw = 260, bx = (W - bw) / 2;
    if (ass) {
      const s = Math.min(bw / ass.width, 70 / ass.height);
      pg.drawImage(ass, { x: bx + (bw - ass.width * s) / 2, y: y - 70, width: ass.width * s, height: ass.height * s });
    }
    y -= 76;
    pg.drawLine({ start: { x: bx, y }, end: { x: bx + bw, y }, thickness: 0.8, color: azul });
    const lt = 'Assinatura do Encarregado';
    pg.drawText(lt, { x: (W - f.widthOfTextAtSize(lt, 10.5)) / 2, y: y - 14, size: 10.5, font: f, color: azul });
    y -= 38;
    campo('Data:', RD.fmtData(r.data_verso), T2);
    const sit = RD.SITUACOES[RD.situacaoReal(r)] || '';
    campo('Situação:', sit + (r.concluido_em ? ' em ' + RD.fmtData(String(r.concluido_em).slice(0, 10)) : ''), T2);
    }

    rodapes.forEach((p, i) => {
      const t = 'Página ' + (i + 1) + ' de ' + rodapes.length;
      p.drawText(t, { x: W - M - f.widthOfTextAtSize(t, 8), y: M - 6, size: 8, font: f, color: cinza });
    });
    return await doc.save();
  };
  // ---------- Relatório geral (vários relatos) ----------
  RD.pdfGeral = async function (relatos, opts) {
    const L = root.PDFLib;
    if (!L) throw new Error('biblioteca do PDF não carregou');
    opts = opts || {};
    relatos = relatos || [];
    const hoje = opts.hoje || RD.hojeISO();
    const doc = await L.PDFDocument.create();
    doc.setTitle('Relatório Geral de Desvios');
    const f = await doc.embedFont(L.StandardFonts.Helvetica);
    const fb = await doc.embedFont(L.StandardFonts.HelveticaBold);
    const fbi = await doc.embedFont(L.StandardFonts.HelveticaBoldOblique);
    const azul = L.rgb(...AZUL), preto = L.rgb(0.1, 0.1, 0.1), cinza = L.rgb(0.45, 0.45, 0.45), claro = L.rgb(0.93, 0.95, 0.98);
    const CORS = { aberto: L.rgb(0.12, 0.31, 0.61), em_tratamento: L.rgb(0.85, 0.54, 0), vencido: L.rgb(0.78, 0.16, 0.16), concluido: L.rgb(0.11, 0.54, 0.31) };
    const sit = r => RD.situacaoReal(r, hoje);
    const pags = [];
    let pg, y;
    const logoG = RD.logoBytes ? await doc.embedPng(RD.logoBytes).catch(() => null) : null;
    if (logoG) RD.__usouLogo = true;
    function nova() {
      pg = doc.addPage([W, H]); pags.push(pg);
      if (logoG) {
        const s = 30 / logoG.height;
        pg.drawImage(logoG, { x: M, y: H - M - 28, width: logoG.width * s, height: 30 });
      } else pg.drawText('FAGUNDES', { x: M, y: H - M - 22, size: 22, font: fbi, color: azul });
      const t = 'Relatório Geral de Desvios';
      pg.drawText(t, { x: W - M - fb.widthOfTextAtSize(t, 14), y: H - M - 18, size: 14, font: fb, color: azul });
      pg.drawLine({ start: { x: M, y: H - M - 32 }, end: { x: W - M, y: H - M - 32 }, thickness: 1, color: azul });
      y = H - M - 50;
    }
    function precisa(h) { if (y - h < M + 16) nova(); }
    function corta(t, font, size, larg) {
      t = limpa(t).replace(/\n/g, ' ');
      if (font.widthOfTextAtSize(t, size) <= larg) return t;
      while (t.length > 1 && font.widthOfTextAtSize(t + '…', size) > larg) t = t.slice(0, -1);
      return t + '…';
    }
    function titulo(t) { precisa(80); y -= 6; pg.drawText(t, { x: M, y, size: 12.5, font: fb, color: azul }); y -= 18; }
    function barras(rot, val, cores) {
      const h = 110; precisa(h + 30);
      const max = Math.max(1, ...val), larg = (W - 2 * M) / rot.length, bw = Math.min(60, larg * 0.6), base = y - h;
      pg.drawLine({ start: { x: M, y: base }, end: { x: W - M, y: base }, thickness: 0.6, color: cinza });
      rot.forEach((r, i) => {
        const x = M + larg * i + (larg - bw) / 2, bh = (h - 16) * val[i] / max;
        if (bh > 0) pg.drawRectangle({ x, y: base, width: bw, height: bh, color: (cores && cores[i]) || azul });
        const v = String(val[i]);
        pg.drawText(v, { x: x + (bw - fb.widthOfTextAtSize(v, 9.5)) / 2, y: base + bh + 3, size: 9.5, font: fb, color: preto });
        const rr = corta(r, f, 8.5, larg - 4);
        pg.drawText(rr, { x: M + larg * i + (larg - f.widthOfTextAtSize(rr, 8.5)) / 2, y: base - 12, size: 8.5, font: f, color: preto });
      });
      y = base - 26;
    }

    const PAL = [[0.12, 0.31, 0.61], [0.85, 0.54, 0], [0.78, 0.16, 0.16], [0.11, 0.54, 0.31], [0.42, 0.25, 0.63], [0.06, 0.55, 0.55]];
    // pizza: fatias desenhadas como caminhos SVG (y para baixo a partir do ponto x,y do topo)
    function pizza(x0, titulo, rot, val, cores) {
      const r = 46, total = val.reduce((s, v) => s + v, 0);
      pg.drawText(titulo, { x: x0, y, size: 11, font: fb, color: azul });
      const cx = x0 + r, cyTopo = y - 14 - r;
      if (!total) { pg.drawText('Sem relatos', { x: x0, y: y - 30, size: 9.5, font: f, color: cinza }); return; }
      let a = -Math.PI / 2;
      val.forEach((v, i) => {
        if (!v) return;
        const b = a + 2 * Math.PI * v / total;
        const cor = cores ? cores[i] : L.rgb(...PAL[i % PAL.length]);
        if (v === total) pg.drawCircle({ x: cx, y: cyTopo, size: r, color: cor });
        else {
          const p = (t) => [(r * Math.cos(t)).toFixed(2), (r * Math.sin(t)).toFixed(2)];
          const [x1, y1] = p(a), [x2, y2] = p(b);
          pg.drawSvgPath('M 0 0 L ' + x1 + ' ' + y1 + ' A ' + r + ' ' + r + ' 0 ' + (b - a > Math.PI ? 1 : 0) + ' 1 ' + x2 + ' ' + y2 + ' Z',
            { x: cx, y: cyTopo, color: cor, borderColor: L.rgb(1, 1, 1), borderWidth: 1 });
        }
        a = b;
      });
      // legenda ao lado
      let ly = y - 24;
      rot.forEach((t, i) => {
        const cor = cores ? cores[i] : L.rgb(...PAL[i % PAL.length]);
        pg.drawRectangle({ x: x0 + 2 * r + 14, y: ly - 2, width: 9, height: 9, color: cor });
        const txt = corta(t + ': ' + val[i] + ' (' + Math.round(100 * val[i] / total) + '%)', f, 8.5, (W - 2 * M) / 2 - 2 * r - 26);
        pg.drawText(txt, { x: x0 + 2 * r + 28, y: ly, size: 8.5, font: f, color: preto });
        ly -= 15;
      });
    }

    nova();
    pg.drawText(limpa('Gerado em ' + RD.fmtData(hoje) + (opts.filtros ? '   ·   Filtros: ' + opts.filtros : '')), { x: M, y, size: 9.5, font: f, color: cinza });
    y -= 22;
    if (!relatos.length) {
      pg.drawText('Nenhum relato com os filtros escolhidos.', { x: M, y, size: 12, font: f, color: preto });
    } else {
      // indicadores
      const n = fn => relatos.filter(fn).length;
      const kp = [['Total', relatos.length], ['Abertos', n(r => sit(r) === 'aberto')], ['Em tratamento', n(r => sit(r) === 'em_tratamento')], ['Vencidos', n(r => sit(r) === 'vencido')], ['Concluídos', n(r => sit(r) === 'concluido')]];
      const kw = (W - 2 * M - 4 * 8) / 5;
      kp.forEach(([t, v], i) => {
        const x = M + i * (kw + 8);
        pg.drawRectangle({ x, y: y - 40, width: kw, height: 44, color: claro, borderColor: azul, borderWidth: 0.6 });
        pg.drawText(String(v), { x: x + (kw - fb.widthOfTextAtSize(String(v), 18)) / 2, y: y - 18, size: 18, font: fb, color: azul });
        pg.drawText(t, { x: x + (kw - f.widthOfTextAtSize(t, 8.5)) / 2, y: y - 33, size: 8.5, font: f, color: preto });
      });
      y -= 58;
      const tipos = Object.keys(RD.TIPOS);
      const sitsP = ['aberto', 'em_tratamento', 'vencido', 'concluido'];
      precisa(125);
      pizza(M, 'Distribuição por tipo', tipos.map(t => RD.TIPOS[t]), tipos.map(t => n(r => r.tipo === t)));
      pizza(W / 2 + 6, 'Distribuição por situação', sitsP.map(s => RD.SITUACOES[s]), sitsP.map(s => n(r => sit(r) === s)), sitsP.map(s => CORS[s]));
      y -= 125;
      titulo('Por tipo');
      barras(tipos.map(t => RD.TIPOS[t]), tipos.map(t => n(r => r.tipo === t)));
      const sits = ['aberto', 'em_tratamento', 'vencido', 'concluido'];
      titulo('Por situação');
      barras(sits.map(s => RD.SITUACOES[s]), sits.map(s => n(r => sit(r) === s)), sits.map(s => CORS[s]));
      // tabela por obra
      titulo('Por obra');
      const cols = [['Obra', 150], ['Total', 50], ['Abertos', 60], ['Em trat.', 60], ['Vencidos', 60], ['Concluídos', 70]];
      const linhaTab = (vals, negrito, fundo) => {
        precisa(18);
        if (fundo) pg.drawRectangle({ x: M, y: y - 5, width: W - 2 * M, height: 17, color: claro });
        let x = M + 4;
        vals.forEach((v, i) => { pg.drawText(corta(String(v), negrito ? fb : f, 9.5, cols[i][1] - 6), { x, y, size: 9.5, font: negrito ? fb : f, color: preto }); x += cols[i][1]; });
        y -= 17;
      };
      linhaTab(cols.map(c => c[0]), true, true);
      RD.agrupar(relatos, r => r.obra).forEach(g => {
        const c = s => g.itens.filter(r => sit(r) === s).length;
        linhaTab([g.chave, g.itens.length, c('aberto'), c('em_tratamento'), c('vencido'), c('concluido')]);
      });
      y -= 8;
      titulo('Por área');
      linhaTab(['Área'].concat(cols.slice(1).map(c => c[0])), true, true);
      RD.agrupar(relatos, r => r.area).forEach(g => {
        const c = s => g.itens.filter(r => sit(r) === s).length;
        linhaTab([g.chave === 'Sem obra' ? 'Sem área' : g.chave, g.itens.length, c('aberto'), c('em_tratamento'), c('vencido'), c('concluido')]);
      });
      // lista de relatos
      y -= 8;
      titulo('Relatos');
      const lc = [['Nº', 32], ['Data', 58], ['Obra', 62], ['Tipo', 122], ['Relator', 86], ['Situação', 70], ['Prazo', 81]];
      const cabLista = () => {
        precisa(36);
        pg.drawRectangle({ x: M, y: y - 5, width: W - 2 * M, height: 17, color: claro });
        let x = M + 3;
        lc.forEach(([t, w]) => { pg.drawText(t, { x, y, size: 9, font: fb, color: azul }); x += w; });
        y -= 17;
      };
      cabLista();
      relatos.slice().sort((a, b) => (a.num || 0) - (b.num || 0)).forEach(r => {
        const desc = linhasCurtas('Descrição: ' + (r.descricao || '') + (r.local ? '  ·  Local: ' + r.local : ''), f, 8.5, W - 2 * M - 40);
        if (y - 15 - desc.length * 11 < M + 16) { nova(); cabLista(); }
        let x = M + 3;
        const s = sit(r);
        [String(r.num || ''), RD.fmtData(r.data), r.obra || '', RD.TIPOS[r.tipo] || '', r.relator || '', RD.SITUACOES[s], RD.fmtData(r.prazo)].forEach((v, i) => {
          pg.drawText(corta(v, i === 5 ? fb : f, 9, lc[i][1] - 5), { x, y, size: 9, font: i === 5 ? fb : f, color: i === 5 ? CORS[s] : preto });
          x += lc[i][1];
        });
        y -= 12;
        desc.forEach(l => { pg.drawText(l, { x: M + 35, y, size: 8.5, font: f, color: cinza }); y -= 11; });
        pg.drawLine({ start: { x: M, y: y + 4 }, end: { x: W - M, y: y + 4 }, thickness: 0.3, color: L.rgb(0.8, 0.84, 0.9) });
        y -= 6;
      });
    }
    pags.forEach((p, i) => {
      const t = 'Página ' + (i + 1) + ' de ' + pags.length;
      p.drawText(t, { x: W - M - f.widthOfTextAtSize(t, 8), y: M - 6, size: 8, font: f, color: cinza });
    });
    return await doc.save();
  };

  // quebra em no máximo 3 linhas (o resto vira …)
  function linhasCurtas(txt, font, size, larg) {
    const palavras = limpa(txt).replace(/\n/g, ' ').split(/ +/);
    const out = []; let atual = '';
    for (const w of palavras) {
      const t = atual ? atual + ' ' + w : w;
      if (font.widthOfTextAtSize(t, size) > larg && atual) { out.push(atual); atual = w; } else atual = t;
      if (out.length === 3) break;
    }
    if (out.length < 3 && atual) out.push(atual);
    if (out.length === 3 && palavras.join(' ').length > out.join(' ').length + 1) out[2] = out[2].replace(/.{0,2}$/, '') + '…';
    return out.map(l => { while (l.length > 1 && font.widthOfTextAtSize(l, size) > larg) l = l.slice(0, -2) + '…'; return l; });
  }

  // vários relatos num PDF só (cada um com frente e verso)
  RD.pdfVarios = async function (lista, nomeObraFn, aoProgresso) {
    const L = root.PDFLib;
    if (!L) throw new Error('biblioteca do PDF não carregou');
    const final = await L.PDFDocument.create();
    final.setTitle('Relatos de Desvios');
    for (let i = 0; i < lista.length; i++) {
      const um = await L.PDFDocument.load(await RD.pdfRelato(lista[i], nomeObraFn ? nomeObraFn(lista[i]) : ''));
      (await final.copyPages(um, um.getPageIndices())).forEach(p => final.addPage(p));
      if (aoProgresso) aoProgresso(i + 1, lista.length);
    }
    return await final.save();
  };

  // cartaz A4 da obra para imprimir: logo, título, nome da obra e QR code grande
  RD.pdfCartazObra = async function (nomeObra, link, logoBytes) {
    const L = root.PDFLib;
    if (!L) throw new Error('biblioteca do PDF não carregou');
    const doc = await L.PDFDocument.create();
    doc.setTitle('QR code – Obra ' + nomeObra);
    const pg = doc.addPage([W, H]);
    const f = await doc.embedFont(L.StandardFonts.Helvetica);
    const fb = await doc.embedFont(L.StandardFonts.HelveticaBold);
    const azul = L.rgb(...AZUL), preto = L.rgb(0, 0, 0), cinza = L.rgb(0.35, 0.35, 0.35);
    const centro = (t, y, size, font, color) => pg.drawText(t, { x: (W - font.widthOfTextAtSize(t, size)) / 2, y, size, font, color });
    let y = H - 70;
    const lb = logoBytes || RD.logoBytes;
    const logo = lb ? await doc.embedPng(lb).catch(() => null) : null;
    if (logo) { const h = 90, w = logo.width * h / logo.height; pg.drawImage(logo, { x: (W - w) / 2, y: y - h, width: w, height: h }); y -= h + 40; }
    else { centro('FAGUNDES', y - 30, 40, fb, azul); y -= 80; }
    centro('Relato de Desvios', y, 30, fb, azul); y -= 38;
    centro(limpa('Obra: ' + nomeObra), y, 22, fb, preto); y -= 30;
    // QR: módulos pretos desenhados como quadrados (vetor = nítido em qualquer tamanho de impressão)
    const m = RD.qrMatriz(link), n = m.length, lado = 300, mod = lado / n, x0 = (W - lado) / 2, y0 = y - lado - 20;
    pg.drawRectangle({ x: x0 - 4 * mod, y: y0 - 4 * mod, width: lado + 8 * mod, height: lado + 8 * mod, color: L.rgb(1, 1, 1), borderColor: azul, borderWidth: 1.5 });
    m.forEach((l, yy) => l.forEach((v, xx) => {
      if (v) pg.drawRectangle({ x: x0 + xx * mod, y: y0 + (n - 1 - yy) * mod, width: mod + 0.05, height: mod + 0.05, color: preto });
    }));
    y = y0 - 4 * mod - 36;
    centro('Aponte a câmera do celular para o código', y, 15, fb, preto); y -= 22;
    centro('e registre o desvio que você encontrou. Não precisa de login.', y, 13, f, cinza); y -= 30;
    centro(limpa(link), y, 9.5, f, cinza);
    centro('Quase acidente  ·  Condição insegura  ·  Comportamento inseguro', 60, 11, f, azul);
    return await doc.save();
  };
})(typeof window !== 'undefined' ? window : globalThis);
