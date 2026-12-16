/* Acesso ao Supabase por fetch (sem supabase-js). */
(function (root) {
  const RD = root.RD;
  const C = () => root.RD_CONFIG;
  const LS = root.localStorage;

  class ErroApi extends Error {
    constructor(msg, tipo, status) { super(msg); this.tipo = tipo; this.status = status; }
  }
  RD.ErroApi = ErroApi;

  async function req(path, opt, token) {
    opt = opt || {};
    // chave pública só no apikey (as chaves novas sb_publishable_ não são JWT);
    // Authorization só leva a sessão do administrador
    const h = Object.assign({ apikey: C().SUPA_KEY }, token ? { Authorization: 'Bearer ' + token } : {}, opt.headers || {});
    if (opt.body !== undefined && !h['Content-Type']) h['Content-Type'] = 'application/json';
    let res;
    try {
      res = await fetch(C().SUPA_URL + path, {
        method: opt.method || 'GET', headers: h,
        body: opt.body === undefined ? undefined : (typeof opt.body === 'string' ? opt.body : JSON.stringify(opt.body))
      });
    } catch (e) {
      throw new ErroApi('Não foi possível falar com o servidor', 'rede', 0);
    }
    const txt = await res.text();
    let js = null;
    try { js = txt ? JSON.parse(txt) : null; } catch (e) { js = txt; }
    if (!res.ok) {
      const m = (js && (js.message || js.error_description || js.msg || js.error)) || ('Erro ' + res.status);
      let tipo = 'servidor';
      if (res.status >= 500) {
        // Supabase instável ou em manutenção: é passageiro, tenta de novo depois
        throw new ErroApi('O servidor está instável no momento (erro ' + res.status + ')', 'instavel', res.status);
      }
      if (/codigo_invalido/.test(m)) tipo = 'codigo_invalido';
      else if (/dados_invalidos/.test(m)) tipo = 'dados_invalidos';
      else if (res.status === 401 || /JWT|jwt/.test(m)) tipo = 'sessao';
      else if (res.status === 400 && /invalid_grant|Invalid login/i.test(txt)) tipo = 'login';
      throw new ErroApi(m, tipo, res.status);
    }
    return js;
  }

  const api = {};
  // ---------- colaborador ----------
  api.obraDoCodigo = codigo => req('/rest/v1/rpc/obra_do_codigo', { method: 'POST', body: { p_codigo: codigo } });
  api.enviar = item => req('/rest/v1/rpc/enviar_relato', {
    method: 'POST', body: { p_codigo: item.codigo, p_id: item.id, p_chave: item.chave, p_dados: item.dados }
  });
  api.meuRelato = (id, chave) => req('/rest/v1/rpc/meu_relato', { method: 'POST', body: { p_id: id, p_chave: chave } });
  api.meus = itens => req('/rest/v1/rpc/meus_relatos', { method: 'POST', body: { p_itens: itens } });

  // ---------- sessão do administrador ----------
  api.sessao = () => { try { return JSON.parse(LS.getItem('rd_sess') || 'null'); } catch (e) { return null; } };
  function guarda(s) {
    const v = { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at || (Math.floor(Date.now() / 1000) + (s.expires_in || 3600)), email: (s.user && s.user.email) || s.email };
    LS.setItem('rd_sess', JSON.stringify(v));
    return v;
  }
  api.login = async (usuario, senha) => {
    usuario = String(usuario || '').trim().toLowerCase();
    const email = usuario.includes('@') ? usuario : usuario + '@' + C().DOMINIO_LOGIN;
    const s = await req('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password: senha } });
    const v = guarda(s);
    const adm = await req('/rest/v1/rpc/is_admin', { method: 'POST', body: {} }, v.access_token);
    if (adm !== true) { LS.removeItem('rd_sess'); throw new ErroApi('Este usuário não é administrador', 'login', 403); }
    return v;
  };
  api.sair = () => { LS.removeItem('rd_sess'); LS.removeItem('rd_cache'); };
  async function token() {
    let s = api.sessao();
    if (!s) throw new ErroApi('Faça login novamente', 'sessao', 401);
    if (s.expires_at - 60 < Date.now() / 1000) {
      try {
        s = guarda(await req('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: s.refresh_token } }));
      } catch (e) {
        if (e.tipo !== 'rede') { LS.removeItem('rd_sess'); throw new ErroApi('Faça login novamente', 'sessao', 401); }
        throw e;
      }
    }
    return s.access_token;
  }
  const adm = async (path, opt) => req(path, opt, await token());

  // ---------- administrador ----------
  const CAMPOS_LISTA = 'id,num,obra_id,tipo,local,data,hora,descricao,medidas_tomadas,sugestoes,relator,area,medidas_prev,responsavel,prazo,data_verso,situacao,concluido_em,criado_em';
  api.listar = () => adm('/rest/v1/relatos?select=' + CAMPOS_LISTA + '&order=criado_em.desc');
  api.backup = () => adm('/rest/v1/relatos?select=*&order=num');
  api.relato = async id => (await adm('/rest/v1/relatos?select=*&id=eq.' + encodeURIComponent(id)))[0] || null;
  api.salvarVerso = async (id, campos) => {
    const r = await adm('/rest/v1/relatos?id=eq.' + encodeURIComponent(id), {
      method: 'PATCH', headers: { Prefer: 'return=representation' },
      body: Object.assign({}, campos, { atualizado_em: new Date().toISOString() })
    });
    if (!r || !r.length) throw new ErroApi('Relato não encontrado', 'servidor', 404);
    return r[0];
  };
  api.relatosCompletos = obraId => adm('/rest/v1/relatos?select=*&order=num' + (obraId ? '&obra_id=eq.' + encodeURIComponent(obraId) : ''));
  api.obras = () => adm('/rest/v1/obras?select=*&order=nome');
  api.criarObra = (nome, codigo) => adm('/rest/v1/obras', { method: 'POST', headers: { Prefer: 'return=representation' }, body: { nome, codigo } }).then(r => r[0]);
  api.alterarObra = (id, campos) => adm('/rest/v1/obras?id=eq.' + id, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: campos }).then(r => r[0]);
  api.apagarObra = id => adm('/rest/v1/obras?id=eq.' + id, { method: 'DELETE' });
  api.renomearAreaNosRelatos = (antiga, nova) => adm('/rest/v1/relatos?area=eq.' + encodeURIComponent(antiga), { method: 'PATCH', body: { area: nova } });
  api.lerCfg = async chave => {
    const r = await adm('/rest/v1/config?select=valor&chave=eq.' + encodeURIComponent(chave));
    return r && r[0] ? r[0].valor : null;
  };
  api.gravarCfg = (chave, valor) => adm('/rest/v1/config', {
    method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: { chave, valor }
  });

  RD.api = api;
})(window);
