/* Relato de Desvios – tela do colaborador + utilidades de tela. */
(function () {
  const RD = window.RD, api = RD.api;
  const $ = id => document.getElementById(id);
  const LS = localStorage;
  const ler = (k, d) => { try { const v = JSON.parse(LS.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const gravar = (k, v) => LS.setItem(k, JSON.stringify(v));
  const ui = RD.ui = { $, ler, gravar };

  // ---------- mensagens ----------
  let tMsg;
  ui.msg = function (texto, tipo, ms) {
    const m = $('msg');
    m.textContent = texto; m.className = tipo || 'in'; m.style.display = 'block';
    clearTimeout(tMsg);
    tMsg = setTimeout(() => { m.style.display = 'none'; }, ms || 5000);
  };
  ui.erro = (pref, e) => ui.msg(pref + ': ' + ((e && e.message) || e), 'er', 9000);

  // ---------- entrega de arquivos (PC, Android e iPhone) ----------
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function barra(url, nome, rotulo) {
    let b = $('barra');
    if (b) b.remove();
    b = document.createElement('div');
    b.id = 'barra';
    b.innerHTML = 'Arquivo pronto: <a href="' + url + '" download="' + RD.esc(nome) + '" target="_blank" rel="noopener">' + rotulo + '</a> <button aria-label="Fechar">×</button>';
    b.querySelector('button').onclick = () => b.remove();
    document.body.appendChild(b);
    setTimeout(() => b.remove(), 120000);
  }
  ui.dl = async function (bytes, nome, mime) {
    const blob = new Blob([bytes], { type: mime });
    if (IOS) {
      try {
        const f = new File([blob], nome, { type: mime });
        if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: nome }); return; }
      } catch (e) { if (e && e.name === 'AbortError') return; }
      barra(URL.createObjectURL(blob), nome, 'Abrir arquivo');
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
    barra(url, nome, 'Baixar');
  };

  // ---------- telas ----------
  const TELAS = ['vSemObra', 'vColab', 'vLogin', 'vAdmin'];
  ui.tela = function (id) { TELAS.forEach(t => $(t).classList.toggle('hide', t !== id)); document.body.classList.toggle('admin', id === 'vAdmin'); window.scrollTo(0, 0); };

  // ---------- obra do link ----------
  let obra = null;
  async function resolverObra() {
    const guardada = ler('rd_obra', null);
    // sem ?o= (aberto pelo ícone): usa o código guardado, mas busca o nome e as áreas atualizados
    const cod = new URLSearchParams(location.search).get('o') || (guardada && guardada.codigo);
    if (!cod) return null;
    try {
      const o = await api.obraDoCodigo(cod);
      if (!o) return { invalida: true };
      const v = { codigo: cod, nome: o.nome, areas: o.areas || [] };
      gravar('rd_obra', v);
      return v;
    } catch (e) {
      // sem internet: usa o que já sabe sobre esse código
      if (guardada && guardada.codigo === cod) return guardada;
      const v = { codigo: cod, nome: '(confirma quando houver internet)', areas: [] };
      gravar('rd_obra', v);
      return v;
    }
  }

  function areasSelect() {
    const s = $('f_area'), atual = s.value || ler('rd_area', '');
    const areas = (obra && obra.areas) || [];
    s.innerHTML = '<option value="">Escolha…</option>' + areas.map(a => '<option>' + RD.esc(a) + '</option>').join('') + '<option value="__outra">Outros (escrever)</option>';
    if (atual && areas.includes(atual)) s.value = atual;
    else if (atual && atual !== '__outra') { s.value = '__outra'; $('f_areaOutra').value = atual; }
    $('f_areaOutra').classList.toggle('hide', s.value !== '__outra');
  }

  // ---------- formulário ----------
  let tipo = '', foto = null;
  function limpar() {
    tipo = ''; foto = null;
    document.querySelectorAll('#tipos button').forEach(b => b.classList.remove('on'));
    ['f_local', 'f_descricao', 'f_sugestoes'].forEach(i => { $(i).value = ''; });
    $('f_fotoCam').value = ''; $('f_fotoGal').value = ''; $('fotoPrev').innerHTML = '';
    const d = new Date();
    $('f_data').value = RD.hojeISO(d); $('f_hora').value = RD.horaAgora(d);
    $('f_relator').value = '';   // não preenche o nome: quem quiser fica anônimo
    areasSelect();
  }
  function dados() {
    const area = $('f_area').value === '__outra' ? $('f_areaOutra').value.trim() : $('f_area').value;
    return {
      tipo, local: $('f_local').value.trim(), data: $('f_data').value, hora: $('f_hora').value,
      descricao: $('f_descricao').value.trim(),
      sugestoes: $('f_sugestoes').value.trim(), relator: RD.nomeRelator($('f_relator').value), area, foto
    };
  }

  function reduzirFoto(file) {
    return new Promise((ok, falha) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        ok(c.toDataURL('image/jpeg', 0.7));
      };
      img.onerror = () => { URL.revokeObjectURL(url); falha(new Error('não foi possível ler a imagem')); };
      img.src = url;
    });
  }

  // ---------- fila ----------
  let enviando = false;
  async function enviarFila() {
    if (enviando) return;
    enviando = true;
    try {
      let fila = ler('rd_fila', []);
      for (const it of fila.slice()) {
        try {
          const r = await api.enviar(it);
          fila = ler('rd_fila', []).filter(x => x.id !== it.id);
          gravar('rd_fila', fila);
          const meus = ler('rd_meus', []);
          const m = meus.find(x => x.id === it.id);
          if (m) { m.num = r.num; m.obra = r.obra || m.obra; m.situacao = 'aberto'; delete m.erro; gravar('rd_meus', meus); }
        } catch (e) {
          if (e.tipo === 'rede' || e.tipo === 'instavel') break;   // passageiro: continua na fila
          const txt = e.tipo === 'codigo_invalido' ? 'o link da obra não vale mais — peça o link novo ao administrador'
            : e.tipo === 'dados_invalidos' ? 'dados recusados pelo servidor' : e.message;
          fila = ler('rd_fila', []); const f = fila.find(x => x.id === it.id); if (f) { f.erro = txt; gravar('rd_fila', fila); }
          const meus = ler('rd_meus', []); const m = meus.find(x => x.id === it.id); if (m) { m.erro = txt; gravar('rd_meus', meus); }
        }
      }
    } finally {
      enviando = false;
      if (!$('pMeus').classList.contains('hide')) desenharMeus();
    }
  }
  ui.enviarFila = enviarFila;

  async function atualizarSituacoes() {
    const meus = ler('rd_meus', []);
    const env = meus.filter(m => m.num);
    if (!env.length) return;
    try {
      const r = await api.meus(env.map(m => ({ id: m.id, chave: m.chave })));
      const atual = ler('rd_meus', []);
      const vieram = new Set((r || []).map(x => x.id));
      for (const x of r || []) {
        const m = atual.find(y => y.id === x.id);
        if (m) { m.situacao = x.situacao; m.prazo = x.prazo; delete m.apagado; }
      }
      // enviado antes, mas o servidor não achou mais: o administrador apagou
      if (Array.isArray(r)) for (const m of atual) if (m.num && !vieram.has(m.id)) m.apagado = true;
      gravar('rd_meus', atual);
    } catch (e) { /* sem internet: mostra o que tem */ }
  }

  function desenharMeus() {
    const meus = ler('rd_meus', []);
    const fila = ler('rd_fila', []);
    const el = $('listaMeus');
    if (!meus.length) { el.innerHTML = '<div class="vazio">Nenhum relato enviado deste aparelho ainda.</div>'; return; }
    el.innerHTML = meus.slice().reverse().map(m => {
      const naFila = fila.some(f => f.id === m.id);
      let sit, cls;
      if (m.erro) { sit = 'Não enviado'; cls = 'erro'; }
      else if (m.apagado) { sit = 'Apagado pelo administrador'; cls = 'fila'; }
      else if (naFila || !m.num) { sit = 'Na fila (sem internet)'; cls = 'fila'; }
      else { const s = RD.situacaoReal(m); sit = RD.SITUACOES[s]; cls = s; }
      return '<div class="item"><div class="l1"><span>' + (m.num ? 'Nº ' + m.num : 'Aguardando envio') + ' · ' + RD.esc(RD.TIPOS[m.tipo] || '') +
        '</span><span class="sit ' + cls + '">' + sit + '</span></div><div class="l2">' + RD.esc(m.obra || '') + ' · ' + RD.fmtData(m.data) + ' ' + RD.esc(m.hora || '') +
        (m.local ? ' · ' + RD.esc(m.local) : '') + (m.prazo && m.situacao !== 'concluido' ? ' · prazo ' + RD.fmtData(m.prazo) : '') + '</div>' +
        (m.erro ? '<div class="l2" style="color:var(--vm)">' + RD.esc(m.erro) + '</div>' : '') +
        (m.apagado ? '' : '<div class="acoes" style="margin-top:8px"><button class="btn sec pe" data-pdf="' + m.id + '">📄 PDF</button></div>') + '</div>';
    }).join('');
    el.querySelectorAll('[data-pdf]').forEach(b => b.onclick = () => pdfMeu(b.dataset.pdf));
  }

  async function pdfMeu(id) {
    const m = ler('rd_meus', []).find(x => x.id === id);
    if (!m) return;
    let r = null;
    try { if (m.num) r = await api.meuRelato(m.id, m.chave); } catch (e) { /* sem internet: usa o que tem no aparelho */ }
    if (!r) {
      if (!m.frente) { ui.msg('Sem internet: abra com internet para gerar o PDF deste relato.', 'er', 7000); return; }
      r = Object.assign({ num: m.num }, m.frente);
      if (m.num) ui.msg('Sem internet: o PDF sai sem a foto.', 'in', 7000);
    }
    try {
      const bytes = await RD.pdfRelato(r, r.obra || m.obra || '', null, { soFrente: true });
      await ui.dl(bytes, 'Meu_Relato_' + (r.num || 'na_fila') + '.pdf', 'application/pdf');
    } catch (e) { ui.erro('Erro ao gerar PDF', e); }
  }

  async function enviarRelato() {
    const d = dados();
    const falta = RD.validarFrente(d);
    if (falta.length) { ui.msg('Preencha: ' + falta.join(', '), 'er', 7000); return; }
    const it = { id: RD.uuid(), chave: RD.novaChave(), codigo: obra.codigo, dados: d, criado: new Date().toISOString() };
    try {
      gravar('rd_fila', ler('rd_fila', []).concat([it]));
    } catch (e) {
      ui.msg('Sem espaço no aparelho para guardar este relato com foto. Tire a foto e tente de novo.', 'er', 9000);
      return;
    }
    const meus = ler('rd_meus', []);
    meus.push({ id: it.id, chave: it.chave, obra: obra.nome, tipo: d.tipo, data: d.data, hora: d.hora, local: d.local, situacao: 'aberto',
      frente: { tipo: d.tipo, local: d.local, data: d.data, hora: d.hora, descricao: d.descricao, sugestoes: d.sugestoes, relator: d.relator, area: d.area } });
    gravar('rd_meus', meus.slice(-300));
    gravar('rd_area', d.area);
    $('btnEnviar').disabled = true;
    await enviarFila();
    $('btnEnviar').disabled = false;
    const m = ler('rd_meus', []).find(x => x.id === it.id);
    if (m && m.num) ui.msg('Relato Nº ' + m.num + ' enviado. Obrigado!', 'ok', 6000);
    else if (m && m.erro) ui.msg('Relato guardado, mas não enviado: ' + m.erro, 'er', 10000);
    else if (navigator.onLine === false) ui.msg('Sem internet: o relato ficou guardado e será enviado quando houver internet.', 'in', 8000);
    else ui.msg('Não foi possível falar com o servidor agora. O relato ficou guardado e será enviado quando houver internet e o servidor responder.', 'in', 9000);
    limpar();
  }

  function abaColab(qual) {
    $('tabNovo').classList.toggle('on', qual === 'novo');
    $('tabMeus').classList.toggle('on', qual === 'meus');
    $('pNovo').classList.toggle('hide', qual !== 'novo');
    $('pMeus').classList.toggle('hide', qual !== 'meus');
    if (qual === 'meus') { desenharMeus(); atualizarSituacoes().then(desenharMeus); }
  }

  ui.mostrarColab = async function () {
    obra = await resolverObra();
    if (!obra || obra.invalida) {
      $('obraNome').textContent = '';
      if (obra && obra.invalida) {
        $('semObraTit').textContent = 'Link de obra inválido';
        $('semObraTxt').textContent = 'Este link não vale mais. Peça o link atualizado ao administrador.';
      }
      ui.tela('vSemObra');
      return;
    }
    $('obraNome').textContent = 'Obra: ' + obra.nome;
    ui.tela('vColab');
    limpar();
    abaColab('novo');
  };

  // ---------- eventos ----------
  document.querySelectorAll('#tipos button').forEach(b => b.onclick = () => {
    tipo = b.dataset.tipo;
    document.querySelectorAll('#tipos button').forEach(x => x.classList.toggle('on', x === b));
  });
  $('f_area').onchange = () => {
    $('f_areaOutra').classList.toggle('hide', $('f_area').value !== '__outra');
    if ($('f_area').value === '__outra') $('f_areaOutra').focus();
  };
  // foto: câmera ou galeria. As duas usam a mesma variável; a última escolhida vale.
  function tirarFoto() { foto = null; $('f_fotoCam').value = ''; $('f_fotoGal').value = ''; $('fotoPrev').innerHTML = ''; }
  async function fotoEscolhida(input, outro) {
    const f = input.files[0];
    if (!f) return;                       // cancelou: mantém a foto que já estava
    try {
      const nova = await reduzirFoto(f);
      foto = nova;
      $(outro).value = '';
      $('fotoPrev').innerHTML = '<img alt="Foto do desvio" src="' + foto + '"><button type="button" class="btn sec pe" style="margin-top:6px" id="tiraFoto">Remover foto</button>';
      $('tiraFoto').onclick = tirarFoto;
    } catch (e) { input.value = ''; ui.erro('Erro na foto', e); }
  }
  $('btnCamera').onclick = () => $('f_fotoCam').click();
  $('btnGaleria').onclick = () => $('f_fotoGal').click();
  $('f_fotoCam').onchange = () => fotoEscolhida($('f_fotoCam'), 'f_fotoGal');
  $('f_fotoGal').onchange = () => fotoEscolhida($('f_fotoGal'), 'f_fotoCam');
  $('btnEnviar').onclick = enviarRelato;
  $('tabNovo').onclick = () => abaColab('novo');
  $('tabMeus').onclick = () => abaColab('meus');
  $('lnkAdmin').onclick = e => { e.preventDefault(); if (api.sessao() && ui.mostrarAdmin) ui.mostrarAdmin(); else ui.tela('vLogin'); };
  $('btnVoltar').onclick = () => ui.mostrarColab();

  // logo oficial para os PDFs (fica guardado pelo sw.js para uso offline)
  fetch('logo.png').then(r => r.ok ? r.arrayBuffer() : null).then(b => { if (b) RD.logoBytes = new Uint8Array(b); }).catch(() => {});

  window.addEventListener('online', enviarFila);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) enviarFila(); });
  setInterval(enviarFila, 60000);

  // início: administrador logado vai direto para a tela dele, a não ser que tenha aberto um link de obra
  document.addEventListener('DOMContentLoaded', () => {
    const temLink = new URLSearchParams(location.search).has('o');
    if (api.sessao() && !temLink && ui.mostrarAdmin) ui.mostrarAdmin();
    else ui.mostrarColab();
    enviarFila();
  });
})();
