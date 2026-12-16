/* Relato de Desvios – funções puras (sem tela, sem rede). */
(function (root) {
  const RD = root.RD || {};

  RD.TIPOS = {
    quase_acidente: 'Quase acidente',
    condicao_insegura: 'Condição insegura',
    comportamento_inseguro: 'Comportamento inseguro'
  };
  RD.SITUACOES = {
    aberto: 'Aberto',
    em_tratamento: 'Em tratamento',
    concluido: 'Concluído',
    vencido: 'Vencido'
  };

  RD.hojeISO = function (d) {
    d = d || new Date();
    const p = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  };
  RD.horaAgora = function (d) {
    d = d || new Date();
    const p = n => String(n).padStart(2, '0');
    return p(d.getHours()) + ':' + p(d.getMinutes());
  };

  RD.situacaoReal = function (r, hoje) {
    const s = (r && r.situacao) || 'aberto';
    if (s === 'concluido') return s;
    if (r.prazo && r.prazo < (hoje || RD.hojeISO())) return 'vencido';
    return s;
  };

  function aleatorio(n) {
    const a = new Uint8Array(n);
    const c = (typeof crypto !== 'undefined' && crypto.getRandomValues) ? crypto : require('crypto').webcrypto;
    c.getRandomValues(a);
    return a;
  }
  const ALFA = 'abcdefghjkmnpqrstuvwxyz23456789';
  RD.novoCodigo = function () {
    // 31 símbolos; rejeição para não enviesar
    let s = '';
    while (s.length < 10) {
      for (const b of aleatorio(16)) {
        if (b < 248 && s.length < 10) s += ALFA[b % 31];
      }
    }
    return s;
  };
  RD.uuid = function () {
    const b = aleatorio(16);
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    const h = Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  };
  RD.novaChave = function () {
    return Array.from(aleatorio(16), x => x.toString(16).padStart(2, '0')).join('');
  };

  const vazio = v => v == null || String(v).trim() === '';
  RD.validarFrente = function (d) {
    const f = [];
    d = d || {};
    if (!RD.TIPOS[d.tipo]) f.push('Tipo');
    if (vazio(d.local)) f.push('Local da ocorrência');
    if (vazio(d.data)) f.push('Data');
    if (vazio(d.hora)) f.push('Hora');
    if (vazio(d.descricao)) f.push('Descrição');
    if (vazio(d.sugestoes)) f.push('Sugestões para melhoria');
    if (vazio(d.area)) f.push('Área');
    return f;
  };

  // nome é opcional: em branco o relato vai como anônimo
  RD.nomeRelator = n => (n == null || String(n).trim() === '') ? 'Anônimo' : String(n).trim();

  const semAcento = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  RD.filtrarNome = function (lista, termo) {
    const t = semAcento(termo).trim();
    if (!t) return lista.slice();
    return lista.filter(r => semAcento(r.relator).includes(t) || semAcento(r.responsavel).includes(t));
  };

  RD.agrupar = function (lista, chaveFn) {
    const m = new Map();
    for (const r of lista || []) {
      const k = String(chaveFn(r) || '').trim() || 'Sem obra';
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(r);
    }
    return Array.from(m, ([chave, itens]) => ({ chave, itens })).sort((a, b) => {
      if (a.chave === 'Sem obra') return 1;
      if (b.chave === 'Sem obra') return -1;
      return a.chave.localeCompare(b.chave, 'pt-BR', { numeric: true });
    });
  };

  RD.fmtData = function (iso) {
    if (!iso) return '';
    const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? m[3] + '/' + m[2] + '/' + m[1] : String(iso);
  };

  RD.semEmoji = function (s) {
    if (s == null) return '';
    return String(s).replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{1F1E6}-\u{1F1FF}]/gu, '');
  };

  RD.linkObra = function (base, codigo) {
    const u = new URL(base);
    u.search = ''; u.hash = '';
    u.pathname = u.pathname.replace(/index\.html$/, '');
    return u.origin + u.pathname + '?o=' + encodeURIComponent(codigo);
  };

  RD.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  };

  root.RD = RD;
  if (typeof module !== 'undefined') module.exports = RD;
})(typeof window !== 'undefined' ? window : globalThis);
