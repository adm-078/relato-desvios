/* Relato de Desvios – tela do administrador. */
(function () {
  const RD = window.RD, api = RD.api, ui = RD.ui, $ = ui.$;
  const CORES_SIT = { aberto: '#1F4E9C', em_tratamento: '#d98a00', vencido: '#c62828', concluido: '#1d8a4e' };
  let relatos = [], obras = [], areas = [], filtro = 'todos', aberto = null, assinou = false;

  const nomeObra = id => { const o = obras.find(x => x.id === id); return o ? o.nome : ''; };
  const sitDe = r => RD.situacaoReal(r);

  function falhaSessao(e) {
    if (e && e.tipo === 'sessao') { api.sair(); ui.msg('Sua sessão expirou. Entre de novo.', 'er', 7000); ui.tela('vLogin'); return true; }
    return false;
  }

  async function carregar() {
    try {
      const [r, o, a] = await Promise.all([api.listar(), api.obras(), api.lerCfg('areas')]);
      relatos = r || []; obras = o || []; areas = a || [];
      try { ui.gravar('rd_cache', { relatos, obras, areas }); } catch (e) { /* cache grande demais */ }
    } catch (e) {
      if (falhaSessao(e)) return false;
      const c = ui.ler('rd_cache', null);
      if (c) { relatos = c.relatos; obras = c.obras; areas = c.areas; ui.msg('Sem conexão com o servidor: mostrando a última cópia guardada.', 'in', 6000); }
      else { ui.erro('Erro ao carregar', e); }
    }
    return true;
  }

  ui.mostrarAdmin = async function () {
    ui.tela('vAdmin');
    $('obraNome').textContent = 'Administrador' + ((api.sessao() || {}).email ? ' · ' + api.sessao().email.split('@')[0] : '');
    $('lnkAdmin').textContent = 'Sair (administrador)';
    aba('rel');
    if (await carregar()) desenharTudo();
  };

  function desenharTudo() { desenharRelatos(); desenharGraficos(); desenharEdit(); }

  // ---------- abas ----------
  function aba(q) {
    [['rel', 'aTabRel', 'aRel'], ['graf', 'aTabGraf', 'aGraf'], ['edit', 'aTabEdit', 'aEdit']].forEach(([k, b, p]) => {
      $(b).classList.toggle('on', k === q); $(p).classList.toggle('hide', k !== q);
    });
    if (q === 'graf') desenharGraficos();
  }
  $('aTabRel').onclick = () => aba('rel');
  $('aTabGraf').onclick = () => aba('graf');
  $('aTabEdit').onclick = () => aba('edit');

  // ---------- lista agrupada por obra ----------
  function desenharRelatos() {
    const cont = { todos: relatos.length, aberto: 0, em_tratamento: 0, vencido: 0, concluido: 0 };
    encherAreas($('fArea'));
    encherObrasPdf();
    const porNome = porArea(RD.filtrarNome(relatos, $('busca').value), $('fArea').value);
    cont.todos = porNome.length;
    porNome.forEach(r => cont[sitDe(r)]++);
    $('filtros').innerHTML = ['todos', 'aberto', 'em_tratamento', 'vencido', 'concluido'].map(k =>
      '<button data-f="' + k + '" class="' + (filtro === k ? 'on' : '') + '">' + (k === 'todos' ? 'Todos' : RD.SITUACOES[k]) + ' (' + cont[k] + ')</button>').join('');
    $('filtros').querySelectorAll('button').forEach(b => b.onclick = () => { filtro = b.dataset.f; desenharRelatos(); });
    const lista = filtrados();
    if (!lista.length) { $('grupos').innerHTML = '<div class="vazio">' + (relatos.length ? 'Nenhum relato nesta situação.' : 'Nenhum relato ainda.') + '</div>'; return; }
    const grupos = RD.agrupar(lista, r => nomeObra(r.obra_id));
    const abertos = new Set(Array.from(document.querySelectorAll('#grupos details[open]')).map(d => d.dataset.g));
    $('grupos').innerHTML = grupos.map(g => {
      const c = {}; g.itens.forEach(r => { const s = sitDe(r); c[s] = (c[s] || 0) + 1; });
      const chips = ['aberto', 'em_tratamento', 'vencido', 'concluido'].filter(s => c[s]).map(s => '<span class="sit ' + s + '">' + c[s] + ' ' + (c[s] === 1 ? RD.SITUACOES[s] : { aberto: 'Abertos', em_tratamento: 'Em tratamento', vencido: 'Vencidos', concluido: 'Concluídos' }[s]).toLowerCase() + '</span>').join('');
      return '<details class="grp" data-g="' + RD.esc(g.chave) + '"' + (abertos.has(g.chave) || grupos.length === 1 ? ' open' : '') + '><summary><span>' + RD.esc(g.chave) +
        ' · ' + g.itens.length + (g.itens.length === 1 ? ' relato' : ' relatos') + '</span><span class="chips">' + chips + '</span></summary><div class="cont">' +
        g.itens.map(r => '<div class="item" data-id="' + r.id + '" style="cursor:pointer"><div class="l1"><span>Nº ' + r.num + ' · ' + RD.esc(RD.TIPOS[r.tipo] || '') +
          '</span><span class="sit ' + sitDe(r) + '">' + RD.SITUACOES[sitDe(r)] + '</span></div><div class="l2">' + RD.fmtData(r.data) + ' ' + RD.esc(r.hora || '') +
          (r.local ? ' · ' + RD.esc(r.local) : '') + (r.relator ? ' · ' + RD.esc(r.relator) : '') + '</div><div class="l2">' + RD.esc((r.descricao || '').slice(0, 110)) + '</div></div>').join('') +
        '</div></details>';
    }).join('');
    $('grupos').querySelectorAll('.item').forEach(el => el.onclick = () => abrir(el.dataset.id));
  }

  const porArea = (lista, a) => a ? lista.filter(r => (r.area || '') === a) : lista;
  function filtrados() {
    return porArea(RD.filtrarNome(relatos, $('busca').value), $('fArea').value).filter(r => filtro === 'todos' || sitDe(r) === filtro);
  }
  function todasAreas() {
    const s = new Set((areas || []).concat(relatos.map(r => r.area).filter(Boolean)));
    return Array.from(s).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }
  function encherAreas(sel) {
    const atual = sel.value, lista = todasAreas();
    sel.innerHTML = '<option value="">Todas as áreas</option>' + lista.map(a => '<option value="' + RD.esc(a) + '">' + RD.esc(a) + '</option>').join('');
    if (lista.includes(atual)) sel.value = atual;
  }
  function textoFiltros() {
    const p = [];
    if ($('busca').value.trim()) p.push('Nome: ' + $('busca').value.trim());
    if ($('fArea').value) p.push('Área: ' + $('fArea').value);
    p.push('Situação: ' + (filtro === 'todos' ? 'Todos' : RD.SITUACOES[filtro]));
    return p.join(' · ');
  }
  $('busca').addEventListener('input', () => desenharRelatos());
  $('fArea').onchange = () => desenharRelatos();
  function encherObrasPdf() {
    const sel = $('fObraPdf'), atual = sel.value;
    sel.innerHTML = '<option value="">Todas as obras</option>' + obras.map(o => '<option value="' + o.id + '">' + RD.esc(o.nome) + '</option>').join('');
    if (obras.some(o => String(o.id) === atual)) sel.value = atual;
  }
  $('btnPdfTodos').onclick = async () => {
    const id = $('fObraPdf').value, nome = id ? nomeObra(Number(id)) : '';
    const b = $('btnPdfTodos'), txt = b.textContent;
    b.disabled = true;
    try {
      const lista = await api.relatosCompletos(id || null);
      if (!lista || !lista.length) { ui.msg('Nenhum relato ' + (nome ? 'na obra ' + nome : 'ainda') + '.', 'in'); return; }
      const bytes = await RD.pdfVarios(lista, r => nomeObra(r.obra_id), (k, n) => { b.textContent = 'Gerando ' + k + ' de ' + n + '…'; });
      await ui.dl(bytes, 'Relatos_' + (nome ? nome.replace(/[^\w\-]+/g, '_') : 'todas_as_obras') + '_' + RD.hojeISO() + '.pdf', 'application/pdf');
    } catch (e) { if (!falhaSessao(e)) ui.erro('Erro ao gerar os PDFs', e); }
    finally { b.disabled = false; b.textContent = txt; }
  };

  $('btnPdfGeral').onclick = async () => {
    try {
      const lista = filtrados().map(r => Object.assign({}, r, { obra: nomeObra(r.obra_id) }));
      const bytes = await RD.pdfGeral(lista, { filtros: textoFiltros() });
      await ui.dl(bytes, 'Relatorio_Geral_Desvios_' + RD.hojeISO() + '.pdf', 'application/pdf');
    } catch (e) { ui.erro('Erro ao gerar o relatório', e); }
  };

  // ---------- relato aberto (frente + verso) ----------
  async function abrir(id) {
    let r;
    try { r = await api.relato(id); } catch (e) { if (!falhaSessao(e)) r = relatos.find(x => x.id === id); }
    if (!r) { ui.msg('Relato não encontrado.', 'er'); return; }
    aberto = r; assinou = false;
    const dd = (t, v) => v ? '<dt>' + t + '</dt><dd>' + RD.esc(v) + '</dd>' : '';
    const sit = sitDe(r);
    $('modalBox').innerHTML =
      '<div class="top"><b style="color:var(--az);font-size:17px">Relato Nº ' + r.num + ' · ' + RD.esc(nomeObra(r.obra_id)) + '</b><span class="sit ' + sit + '">' + RD.SITUACOES[sit] + '</span></div>' +
      '<div class="card"><h3>Relato do colaborador</h3><dl class="ver">' + dd('Tipo', RD.TIPOS[r.tipo]) + dd('Local da ocorrência', r.local) +
      dd('Data e hora', RD.fmtData(r.data) + ' ' + (r.hora || '')) + dd('Descrição', r.descricao) +
      dd('Sugestões para melhoria', r.sugestoes) + dd('Nome do relator', r.relator) + dd('Área', r.area) + '</dl>' +
      (/^data:image\/(jpeg|png);base64,/.test(r.foto || '') ? '<img src="' + RD.esc(r.foto) + '" alt="Foto do desvio" style="max-width:100%;border-radius:10px;margin-top:10px">' : '') + '</div>' +
      '<div class="card"><h3>Resposta do administrador</h3>' +
      '<label for="v_tomadas" style="margin-top:0">Medidas tomadas para solução</label><textarea id="v_tomadas">' + RD.esc(r.medidas_tomadas || '') + '</textarea>' +
      '<label for="v_medidas">Medidas preventivas / corretivas</label><textarea id="v_medidas">' + RD.esc(r.medidas_prev || '') + '</textarea>' +
      '<label for="v_resp">Nome do responsável</label><input id="v_resp" value="' + RD.esc(r.responsavel || '') + '">' +
      '<div class="dois"><div><label for="v_prazo">Prazo para solução</label><input id="v_prazo" type="date" value="' + (r.prazo || '') + '"></div>' +
      '<div><label for="v_data">Data</label><input id="v_data" type="date" value="' + (r.data_verso || RD.hojeISO()) + '"></div></div>' +
      '<label>Assinatura do encarregado</label><canvas id="assin"></canvas>' +
      '<button class="btn sec pe" id="btnLimparAssin" style="margin-top:6px">Limpar assinatura</button></div>' +
      '<div class="acoes"><button class="btn" id="btnSalvarVerso">Salvar resposta</button>' +
      (r.situacao === 'concluido' ? '<button class="btn sec" id="btnReabrir">Reabrir</button>' : '<button class="btn ok" id="btnConcluir">Marcar como concluído</button>') +
      '<button class="btn sec" id="btnPdf">Baixar PDF</button><button class="btn sec" id="btnFechar">Fechar</button></div>';
    $('modal').classList.remove('hide');
    $('modal').scrollTop = 0;
    prepararAssinatura(r.assinatura);
    $('btnFechar').onclick = fechar;
    $('btnLimparAssin').onclick = () => { prepararAssinatura(null); assinou = true; };
    $('btnSalvarVerso').onclick = () => salvar(false);
    if ($('btnConcluir')) $('btnConcluir').onclick = () => salvar(true);
    if ($('btnReabrir')) $('btnReabrir').onclick = reabrir;
    $('btnPdf').onclick = () => pdf(aberto);
  }
  function fechar() { $('modal').classList.add('hide'); $('modalBox').innerHTML = ''; aberto = null; }

  function prepararAssinatura(existente) {
    const c = $('assin'), dpr = window.devicePixelRatio || 1;
    c.width = c.clientWidth * dpr; c.height = c.clientHeight * dpr;
    const g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.lineWidth = 2.4; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#111';
    c.dataset.vazia = existente ? '0' : '1';
    if (existente) {
      const im = new Image();
      im.onload = () => { const s = Math.min(c.clientWidth / im.width, c.clientHeight / im.height); g.drawImage(im, (c.clientWidth - im.width * s) / 2, (c.clientHeight - im.height * s) / 2, im.width * s, im.height * s); };
      im.src = existente;
    }
    let des = false, ult = null;
    const pos = e => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    c.onpointerdown = e => { des = true; ult = pos(e); c.setPointerCapture(e.pointerId); e.preventDefault(); };
    c.onpointermove = e => {
      if (!des) return;
      const p = pos(e);
      g.beginPath(); g.moveTo(ult[0], ult[1]); g.lineTo(p[0], p[1]); g.stroke();
      ult = p; assinou = true; c.dataset.vazia = '0';
    };
    c.onpointerup = c.onpointercancel = () => { des = false; };
  }
  function imagemAssinatura() {
    const c = $('assin');
    if (c.dataset.vazia === '1') return null;
    if (!assinou) return aberto.assinatura || null;
    return c.toDataURL('image/png');
  }

  async function salvar(concluir) {
    const medidas = $('v_medidas').value.trim();
    if (!medidas) { ui.msg('Preencha: Medidas preventivas / corretivas', 'er', 7000); return; }
    const campos = {
      medidas_tomadas: $('v_tomadas').value.trim() || null, medidas_prev: medidas, responsavel: $('v_resp').value.trim() || null, prazo: $('v_prazo').value || null,
      data_verso: $('v_data').value || RD.hojeISO(), assinatura: imagemAssinatura()
    };
    if (concluir) { campos.situacao = 'concluido'; campos.concluido_em = new Date().toISOString(); }
    else if (aberto.situacao === 'aberto') campos.situacao = 'em_tratamento';
    try {
      const r = await api.salvarVerso(aberto.id, campos);
      Object.assign(aberto, r);
      const i = relatos.findIndex(x => x.id === aberto.id);
      if (i >= 0) Object.assign(relatos[i], campos);
      ui.msg(concluir ? 'Relato Nº ' + aberto.num + ' concluído.' : 'Resposta salva.', 'ok');
      desenharRelatos(); desenharGraficos();
      if (concluir) fechar(); else abrir(aberto.id);
    } catch (e) { if (!falhaSessao(e)) ui.erro('Erro ao salvar', e); }
  }
  async function reabrir() {
    try {
      const campos = { situacao: 'em_tratamento', concluido_em: null };
      await api.salvarVerso(aberto.id, campos);
      const i = relatos.findIndex(x => x.id === aberto.id);
      if (i >= 0) Object.assign(relatos[i], campos);
      ui.msg('Relato reaberto.', 'ok'); desenharRelatos(); abrir(aberto.id);
    } catch (e) { if (!falhaSessao(e)) ui.erro('Erro ao reabrir', e); }
  }

  async function pdf(r) {
    try {
      const nome = nomeObra(r.obra_id);
      const bytes = await RD.pdfRelato(r, nome);
      await ui.dl(bytes, 'Relato_' + r.num + (nome ? '_' + nome.replace(/[^\w\-]+/g, '_') : '') + '.pdf', 'application/pdf');
    } catch (e) { ui.erro('Erro ao gerar PDF', e); }
  }

  // ---------- Excel e backup ----------
  $('btnExcel').onclick = async () => {
    try {
      const cab = ['Nº', 'Obra', 'Tipo', 'Data', 'Hora', 'Local', 'Área', 'Relator', 'Descrição', 'Medidas tomadas', 'Sugestões',
        'Medidas preventivas/corretivas', 'Responsável', 'Prazo', 'Data da resposta', 'Situação'];
      const base = filtrados();
      const linhas = base.slice().sort((a, b) => a.num - b.num).map(r => [r.num, nomeObra(r.obra_id), RD.TIPOS[r.tipo] || r.tipo, RD.fmtData(r.data), r.hora || '',
        r.local || '', r.area || '', r.relator || '', r.descricao || '', r.medidas_tomadas || '', r.sugestoes || '', r.medidas_prev || '', r.responsavel || '',
        RD.fmtData(r.prazo), RD.fmtData(r.data_verso), RD.SITUACOES[sitDe(r)]]);
      const res = [['Obra', 'Total', 'Abertos', 'Em tratamento', 'Vencidos', 'Concluídos', 'Quase acidente', 'Condição insegura', 'Comportamento inseguro']];
      RD.agrupar(base, r => nomeObra(r.obra_id)).forEach(g => {
        const n = f => g.itens.filter(f).length;
        res.push([g.chave, g.itens.length, n(r => sitDe(r) === 'aberto'), n(r => sitDe(r) === 'em_tratamento'), n(r => sitDe(r) === 'vencido'),
          n(r => sitDe(r) === 'concluido'), n(r => r.tipo === 'quase_acidente'), n(r => r.tipo === 'condicao_insegura'), n(r => r.tipo === 'comportamento_inseguro')]);
      });
      await ui.dl(RD.xlsx([{ name: 'Relatos', rows: [cab].concat(linhas) }, { name: 'Resumo', rows: res }]),
        'Relatos_Desvios_' + RD.hojeISO() + '.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    } catch (e) { ui.erro('Erro ao gerar Excel', e); }
  };
  $('btnBackup').onclick = async () => {
    let completos = relatos;
    try { completos = await api.backup(); } catch (e) { if (falhaSessao(e)) return; }
    const txt = JSON.stringify({ gerado_em: new Date().toISOString(), obras, areas, relatos: completos }, null, 1);
    await ui.dl(new TextEncoder().encode(txt), 'Backup_Relatos_Desvios_' + RD.hojeISO() + '.json', 'application/json');
  };
  $('btnAtualizar').onclick = async () => { if (await carregar()) { desenharTudo(); ui.msg('Lista atualizada.', 'ok', 2500); } };

  // ---------- gráficos ----------
  function desenharGraficos() {
    const sel = $('gObra'), atual = sel.value;
    sel.innerHTML = '<option value="">Todas</option>' + obras.map(o => '<option value="' + o.id + '">' + RD.esc(o.nome) + '</option>').join('');
    if (obras.some(o => String(o.id) === atual)) sel.value = atual;
    encherAreas($('gArea'));
    if ($('aGraf').classList.contains('hide')) return;
    const lista = porArea(RD.filtrarNome(relatos, $('gNome').value), $('gArea').value).filter(r => !sel.value || String(r.obra_id) === sel.value);
    const n = f => lista.filter(f).length;
    const conc = n(r => sitDe(r) === 'concluido');
    $('kpis').innerHTML = [['Total', lista.length], ['Abertos', n(r => sitDe(r) === 'aberto')], ['Em tratamento', n(r => sitDe(r) === 'em_tratamento')],
      ['Vencidos', n(r => sitDe(r) === 'vencido')], ['Concluídos', conc], ['% concluídos', (lista.length ? Math.round(100 * conc / lista.length) : 0) + '%']]
      .map(([t, v]) => '<div class="kpi"><b>' + v + '</b><span>' + t + '</span></div>').join('');
    const modo = ui.ler('rd_gmodo', 'barras');
    $('gModo').querySelectorAll('button').forEach(b => b.className = b.dataset.m === modo ? 'on' : '');
    const graf = (cv, rot, val, op) => (modo === 'pizza' ? RD.pizza : RD.barras)(cv, rot, val, op);
    const tipos = Object.keys(RD.TIPOS);
    graf($('g1'), ['Quase\nacidente', 'Condição\ninsegura', 'Comportamento\ninseguro'], tipos.map(t => n(r => r.tipo === t)));
    const sits = ['aberto', 'em_tratamento', 'vencido', 'concluido'];
    graf($('g2'), ['Aberto', 'Em\ntratamento', 'Vencido', 'Concluído'], sits.map(s => n(r => sitDe(r) === s)), { cores: sits.map(s => CORES_SIT[s]) });
    $('cardObra').classList.toggle('hide', !!sel.value);
    if (!sel.value) {
      const g = RD.agrupar(lista, r => nomeObra(r.obra_id));
      graf($('g3'), g.map(x => x.chave), g.map(x => x.itens.length));
    }
    // vencidos e a vencer
    const hoje = RD.hojeISO(), lim = RD.hojeISO(new Date(Date.now() + 7 * 864e5));
    const dias = d => Math.round((new Date(d + 'T12:00:00') - new Date(hoje + 'T12:00:00')) / 864e5);
    const prazo = lista.filter(r => r.prazo && sitDe(r) !== 'concluido' && r.prazo <= lim).sort((a, b) => a.prazo.localeCompare(b.prazo));
    const linha = (r, extra) => '<div class="item" data-id="' + r.id + '"><div class="l1"><span>Nº ' + r.num + ' · ' + RD.esc(nomeObra(r.obra_id)) + '</span>' + extra + '</div><div class="l2">' +
      RD.esc((r.descricao || '').slice(0, 90)) + '</div></div>';
    $('listaPrazo').innerHTML = prazo.length ? prazo.slice(0, 8).map(r => {
      const d = dias(r.prazo);
      const t = d < 0 ? 'Vencido há ' + (-d) + (d === -1 ? ' dia' : ' dias') : d === 0 ? 'vence hoje' : 'vence em ' + d + (d === 1 ? ' dia' : ' dias');
      return linha(r, '<span class="sit ' + (d < 0 ? 'vencido' : 'em_tratamento') + '">' + t + '</span>');
    }).join('') : '<div class="muted">Nenhum relato vencido ou vencendo nos próximos 7 dias.</div>';
    const ult = lista.slice().sort((a, b) => String(b.criado_em).localeCompare(String(a.criado_em))).slice(0, 6);
    $('listaUltimos').innerHTML = ult.length ? ult.map(r => linha(r, '<span class="sit ' + sitDe(r) + '">' + RD.SITUACOES[sitDe(r)] + '</span>')).join('') : '<div class="muted">Nenhum relato.</div>';
    document.querySelectorAll('#listaPrazo .item, #listaUltimos .item').forEach(el => el.onclick = () => abrir(el.dataset.id));
    const ga = RD.agrupar(lista, r => r.area).sort((a, b) => b.itens.length - a.itens.length);
    const top = ga.slice(0, 7), resto = ga.slice(7).reduce((s, g) => s + g.itens.length, 0);
    const rotA = top.map(g => g.chave === 'Sem obra' ? 'Sem área' : g.chave), valA = top.map(g => g.itens.length);
    if (resto) { rotA.push('Outras'); valA.push(resto); }
    graf($('g5'), rotA, valA);
    const meses = [];
    const d = new Date();
    for (let i = 11; i >= 0; i--) { const m = new Date(d.getFullYear(), d.getMonth() - i, 1); meses.push(m.getFullYear() + '-' + String(m.getMonth() + 1).padStart(2, '0')); }
    const NM = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    RD.barras($('g4'), meses.map(m => NM[Number(m.slice(5)) - 1] + '\n' + m.slice(2, 4)), meses.map(m => n(r => String(r.data || r.criado_em || '').startsWith(m))));
  }
  $('gObra').onchange = desenharGraficos;
  $('gNome').addEventListener('input', desenharGraficos);
  $('gArea').onchange = desenharGraficos;
  $('gModo').querySelectorAll('button').forEach(b => b.onclick = () => { try { ui.gravar('rd_gmodo', b.dataset.m); } catch (e) {} desenharGraficos(); });

  // ---------- editar formulário: obras e áreas ----------
  let editArea = -1, editObra = null;
  const contaRelatos = id => relatos.filter(r => r.obra_id === id).length;
  function desenharEdit() {
    $('listaObras').innerHTML = obras.length ? obras.map(o => {
      const link = RD.linkObra(location.href, o.codigo);
      if (editObra === o.id) {
        return '<div class="obra" data-id="' + o.id + '"><input class="editar" value="' + RD.esc(o.nome) + '" aria-label="Nome da obra">' +
          '<div class="acoes" style="margin-top:6px"><button class="btn pe" data-a="salvarNome">Salvar</button><button class="btn sec pe" data-a="cancelar">Cancelar</button></div></div>';
      }
      const n = contaRelatos(o.id);
      return '<div class="obra" data-id="' + o.id + '"><b>' + RD.esc(o.nome) + '</b>' + (o.ativo ? '' : ' <span class="sit erro">desativada</span>') +
        ' <span class="muted">· ' + n + (n === 1 ? ' relato' : ' relatos') + '</span>' +
        '<div class="lk">' + RD.esc(link) + '</div><div class="acoes" style="margin-top:6px">' +
        '<button class="btn pe" data-a="copiar">Copiar link</button>' + (navigator.share ? '<button class="btn sec pe" data-a="enviar">Enviar…</button>' : '') +
        '<button class="btn sec pe" data-a="qr">QR code</button>' +
        '<button class="btn sec pe" data-a="editar">Editar nome</button>' +
        '<button class="btn sec pe" data-a="trocar">Trocar link</button>' +
        '<button class="btn sec pe" data-a="ativo">' + (o.ativo ? 'Desativar' : 'Ativar') + '</button>' +
        (n === 0 ? '<button class="btn vm pe" data-a="excluir">Excluir</button>' : '') + '</div></div>';
    }).join('') : '<div class="muted">Nenhuma obra ainda. Crie a primeira abaixo.</div>';
    $('listaObras').querySelectorAll('button').forEach(b => b.onclick = () => acaoObra(Number(b.closest('.obra').dataset.id), b.dataset.a));
    $('listaAreas').innerHTML = areas.length ? areas.map((a, i) => editArea === i
      ? '<div class="item" data-i="' + i + '" style="padding:8px 12px"><input class="editar" value="' + RD.esc(a) + '" aria-label="Nome da área">' +
        '<div class="acoes" style="margin-top:6px"><button class="btn pe" data-a="salvar">Salvar</button><button class="btn sec pe" data-a="cancelar">Cancelar</button></div></div>'
      : '<div class="item" data-i="' + i + '" style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px"><span>' + RD.esc(a) + '</span>' +
        '<span style="display:flex;gap:6px"><button class="btn sec pe" data-a="editar">Editar</button><button class="btn sec pe" data-a="remover" aria-label="Remover ' + RD.esc(a) + '">Remover</button></span></div>'
    ).join('') : '<div class="muted">Nenhuma área cadastrada.</div>';
    $('listaAreas').querySelectorAll('button').forEach(b => b.onclick = () => acaoArea(Number(b.closest('.item').dataset.i), b.dataset.a));
    const ed = document.querySelector('#aEdit input.editar');
    if (ed) { ed.focus(); ed.onkeydown = e => { if (e.key === 'Enter') ed.closest('.obra, .item').querySelector('button').click(); if (e.key === 'Escape') { editArea = -1; editObra = null; desenharEdit(); } }; }
  }

  async function acaoArea(i, a) {
    const antiga = areas[i];
    if (a === 'editar') { editArea = i; editObra = null; desenharEdit(); return; }
    if (a === 'cancelar') { editArea = -1; desenharEdit(); return; }
    if (a === 'remover') { await salvarAreas(areas.filter((_, k) => k !== i)); return; }
    if (a === 'salvar') {
      const nova = document.querySelector('#listaAreas input.editar').value.trim();
      if (!nova) { ui.msg('Digite o nome da área.', 'er'); return; }
      if (nova === antiga) { editArea = -1; desenharEdit(); return; }
      if (areas.some((x, k) => k !== i && x.toLowerCase() === nova.toLowerCase())) { ui.msg('Essa área já existe.', 'er'); return; }
      try {
        await api.gravarCfg('areas', areas.map((x, k) => k === i ? nova : x));
        await api.renomearAreaNosRelatos(antiga, nova);
        areas = areas.map((x, k) => k === i ? nova : x);
        relatos.forEach(r => { if (r.area === antiga) r.area = nova; });
        editArea = -1; desenharEdit(); desenharRelatos(); desenharGraficos();
        ui.msg('Área "' + antiga + '" agora se chama "' + nova + '" (inclusive nos relatos antigos).', 'ok', 6000);
      } catch (e) { if (!falhaSessao(e)) ui.erro('Erro ao editar a área', e); }
    }
  }

  function mostrarQr(o, link) {
    let svg;
    try { svg = RD.qrSvg(link, 260); } catch (e) { ui.erro('Erro no QR code', e); return; }
    $('modalBox').innerHTML = '<div class="top"><b style="color:var(--az);font-size:17px">QR code · Obra ' + RD.esc(o.nome) + '</b></div>' +
      '<div class="card" style="text-align:center">' + svg +
      '<p class="muted" style="margin:10px 0 0">Imprima e cole no canteiro, refeitório ou ônibus. Quem apontar a câmera do celular abre o formulário desta obra, sem login.</p>' +
      '<p class="lk" style="font-size:13px;word-break:break-all;color:var(--mu)">' + RD.esc(link) + '</p></div>' +
      '<div class="acoes"><button class="btn" id="btnCartaz">📄 Baixar cartaz para imprimir (PDF)</button>' +
      '<button class="btn sec" id="btnQrCopiar">Copiar link</button><button class="btn sec" id="btnFechar">Fechar</button></div>' +
      (o.ativo ? '' : '<p class="muted" style="color:var(--vm)">Atenção: esta obra está desativada; o QR code não aceita relatos até você ativar.</p>');
    $('modal').classList.remove('hide');
    $('btnFechar').onclick = fechar;
    $('btnQrCopiar').onclick = async () => { try { await navigator.clipboard.writeText(link); ui.msg('Link copiado.', 'ok'); } catch (e) { window.prompt('Copie o link:', link); } };
    $('btnCartaz').onclick = async () => {
      try { await ui.dl(await RD.pdfCartazObra(o.nome, link), 'QR_Obra_' + o.nome.replace(/[^\w\-]+/g, '_') + '.pdf', 'application/pdf'); }
      catch (e) { ui.erro('Erro ao gerar o cartaz', e); }
    };
  }

  async function acaoObra(id, a) {
    const o = obras.find(x => x.id === id);
    if (!o) return;
    const link = RD.linkObra(location.href, o.codigo);
    if (a === 'editar') { editObra = id; editArea = -1; desenharEdit(); return; }
    if (a === 'qr') { mostrarQr(o, link); return; }
    if (a === 'cancelar') { editObra = null; desenharEdit(); return; }
    try {
      if (a === 'salvarNome') {
        const nome = document.querySelector('#listaObras input.editar').value.trim();
        if (!nome) { ui.msg('Digite o nome da obra.', 'er'); return; }
        if (obras.some(x => x.id !== id && x.nome.toLowerCase() === nome.toLowerCase())) { ui.msg('Já existe uma obra com esse nome.', 'er'); return; }
        Object.assign(o, await api.alterarObra(id, { nome }));
        editObra = null;
        ui.msg('Nome da obra salvo. O link continua o mesmo.', 'ok');
        desenharRelatos();
      } else if (a === 'excluir') {
        if (contaRelatos(id)) { ui.msg('Essa obra tem relatos: use Desativar.', 'er'); return; }
        if (!confirm('Excluir a obra ' + o.nome + '?\nO link dela para de funcionar.')) return;
        await api.apagarObra(id);
        obras = obras.filter(x => x.id !== id);
        ui.msg('Obra ' + o.nome + ' excluída.', 'ok');
      } else if (a === 'copiar') {
        try { await navigator.clipboard.writeText(link); ui.msg('Link da obra ' + o.nome + ' copiado.', 'ok'); }
        catch (e) { window.prompt('Copie o link:', link); }
      } else if (a === 'enviar') {
        await navigator.share({ title: 'Relato de Desvios – ' + o.nome, text: 'Link para relatar desvios na obra ' + o.nome + ':', url: link }).catch(() => {});
      } else if (a === 'trocar') {
        if (!confirm('Trocar o link da obra ' + o.nome + '?\nO link antigo para de funcionar e você precisa mandar o novo para os colaboradores.')) return;
        Object.assign(o, await api.alterarObra(id, { codigo: RD.novoCodigo() }));
        ui.msg('Link novo criado para ' + o.nome + '.', 'ok');
      } else if (a === 'ativo') {
        if (o.ativo && !confirm('Desativar a obra ' + o.nome + '?\nO link para de aceitar relatos. Os relatos já feitos continuam guardados.')) return;
        Object.assign(o, await api.alterarObra(id, { ativo: !o.ativo }));
      }
      desenharEdit(); desenharGraficos();
    } catch (e) { if (!falhaSessao(e)) ui.erro('Erro', e); }
  }

  $('btnNovaObra').onclick = async () => {
    const nome = $('novaObra').value.trim();
    if (!nome) { ui.msg('Digite o nome da obra.', 'er'); return; }
    if (obras.some(o => o.nome.toLowerCase() === nome.toLowerCase())) { ui.msg('Já existe uma obra com esse nome.', 'er'); return; }
    try {
      obras.push(await api.criarObra(nome, RD.novoCodigo()));
      obras.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true }));
      $('novaObra').value = '';
      desenharEdit(); desenharGraficos();
      ui.msg('Obra ' + nome + ' criada. Copie o link e mande para os colaboradores.', 'ok', 7000);
    } catch (e) { if (!falhaSessao(e)) ui.erro('Erro ao criar obra', e); }
  };
  async function salvarAreas(novas) {
    try { await api.gravarCfg('areas', novas); areas = novas; desenharEdit(); }
    catch (e) { if (!falhaSessao(e)) ui.erro('Erro ao salvar áreas', e); }
  }
  $('btnNovaArea').onclick = () => {
    const a = $('novaArea').value.trim();
    if (!a) return;
    if (areas.some(x => x.toLowerCase() === a.toLowerCase())) { ui.msg('Essa área já existe.', 'er'); return; }
    $('novaArea').value = '';
    salvarAreas(areas.concat([a]));
  };

  // ---------- login / sair ----------
  $('btnEntrar').onclick = async () => {
    const u = $('l_usuario').value, s = $('l_senha').value;
    if (!u || !s) { ui.msg('Digite usuário e senha.', 'er'); return; }
    $('btnEntrar').disabled = true;
    try { await api.login(u, s); $('l_senha').value = ''; await ui.mostrarAdmin(); }
    catch (e) {
      let m;
      if (e.tipo === 'rede' || e.tipo === 'instavel') {
        m = navigator.onLine === false ? 'Sem internet: o login precisa de conexão.'
          : 'Não foi possível falar com o servidor' + (e.tipo === 'instavel' ? ' (instável no momento)' : '') + '. Verifique a internet e tente de novo em instantes.';
      } else m = e.status === 403 ? e.message : 'Usuário ou senha incorretos.';
      ui.msg(m, 'er', 9000);
    } finally { $('btnEntrar').disabled = false; }
  };
  $('l_senha').addEventListener('keydown', e => { if (e.key === 'Enter') $('btnEntrar').click(); });
  $('lnkAdmin').addEventListener('click', e => {
    if ($('vAdmin').classList.contains('hide')) return;
    e.stopImmediatePropagation(); e.preventDefault();
    api.sair(); relatos = []; obras = [];
    $('lnkAdmin').textContent = 'Administrador';
    ui.msg('Você saiu da conta de administrador.', 'in');
    ui.mostrarColab();
  }, true);
})();
