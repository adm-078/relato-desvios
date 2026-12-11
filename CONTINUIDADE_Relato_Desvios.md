# CONTINUIDADE – Relato de Desvios (Fagundes)

Este arquivo serve para retomar o projeto em outro chat. Envie este arquivo junto com o zip do projeto (`Relato_Desvios.zip`).

## O que é o app
- Versão digital do bloquinho **Relato de Desvios** (R-01/025-01, revisão 00), que tem frente e verso.
  - **Frente (colaborador):** tipo (Quase acidente / Condição insegura / Comportamento inseguro), local da ocorrência, data, hora, descrição, sugestões para melhoria, nome do relator, área e foto (opcional, tirada na hora pela câmera ou escolhida da galeria).
  - **Resposta (só o administrador):** **Medidas tomadas para solução** (no papel fica na frente, mas quem responde é o administrador), Medidas Preventivas / Corretivas, nome do responsável, prazo para solução, assinatura do encarregado (feita com o dedo na tela) e data.
- Foi feito com base no app **Avaliação de Cabinado**, mas existe **só na versão web/iPhone** (GitHub Pages + "Adicionar à Tela de Início"). **Não tem APK.**
- **O colaborador não tem login nem senha.** Ele usa o **link da obra** que o administrador distribui (`https://USUARIO.github.io/relato-desvios/?o=<código>`).
- **Nenhum colaborador vê o relato de outra pessoa**, nem da mesma obra. Cada aparelho vê só os relatos que enviou ("Meus relatos") e a situação de cada um.
- **O administrador** (conta do usuário, login `adm-078`) vê todos os relatos e responde o verso.
- **Situação do relato:**
  - **aberto:** acabou de ser enviado;
  - **em tratamento:** o administrador salvou o verso;
  - **concluído:** o administrador tocou em "Marcar como concluído". Dá para reabrir depois;
  - **vencido:** não é gravado. Aparece quando o prazo passou e o relato não foi concluído (prazo igual a hoje ainda não está vencido).
- **Abas do administrador:**
  - **Relatos:** agrupados por obra, com filtro por situação. Ao tocar num relato, abre a frente, a resposta do verso e o PDF.
  - **Gráficos:** com filtro de obra; mostra totais, relatos por tipo, por situação, por obra e por mês.
  - **Editar formulário:** obras e links (Copiar, Enviar, Trocar link, Desativar/Ativar) e áreas.
  - Botões **Baixar Excel** (abas Relatos e Resumo), **Backup (JSON)** e **Atualizar**.
- **Sem internet:**
  - o `sw.js` guarda a página;
  - os relatos ficam na fila `rd_fila` do aparelho e sobem quando a internet volta (no evento online, ao voltar para o app e a cada 60 s);
  - se o link da obra foi trocado ou desativado, o relato fica na fila como "Não enviado", com o aviso para pedir o link novo.

## Arquivos
| Arquivo | Para que serve |
|---|---|
| `www/index.html` | página única (telas do colaborador e do administrador, CSS) |
| `www/js/config.js` | **URL e chave anon do Supabase** (precisa preencher) |
| `www/js/core.js` | regras puras: situação/vencido, códigos, validação, agrupamento |
| `www/js/api.js` | acesso ao Supabase por fetch (sem supabase-js): RPCs, login, REST |
| `www/js/app.js` | tela do colaborador, fila offline, entrega de arquivos `ui.dl` (iPhone: folha de compartilhar; PC: download + barra azul) |
| `www/js/admin.js` | tela do administrador |
| `www/js/pdf.js` | PDF frente/verso no modelo do papel (pdf-lib) |
| `www/js/xlsx.js` | escritor de Excel próprio (sem SheetJS) |
| `www/js/charts.js` | gráficos de barras próprios (sem Chart.js) |
| `www/lib/pdf-lib.min.js` | pdf-lib 1.17.1 (MIT), já dentro do projeto (o build não usa npm) |
| `www/sw.js`, `www/manifest.json`, `www/icon-180.png`, `www/icon-512.png` | funcionamento offline e ícone (triângulo de alerta + FAGUNDES) |
| `supabase/01_schema.sql` | banco completo (pode rodar 2 vezes) |
| `.github/workflows/pages.yml` | workflow "Publicar versao web" (publica a pasta www) |
| `tests/` | testes (SQL no PostgreSQL 16, Node e Playwright com Supabase simulado) |
| `docs/superpowers/` | desenho e plano |
| `PASSO_A_PASSO.md` | como publicar |

## Banco (Supabase novo, separado do cabinado)
- **Tabelas:**
  - `obras(id, nome, codigo único, ativo)`;
  - `relatos` (frente + verso + `obra_id`, `chave_hash`, `situacao`, `num` sequencial, `concluido_em`, `criado_em`);
  - `config(chave, valor jsonb)` (chave `areas` = lista de áreas);
  - `admins(user_id)`.
- **RLS:** anon não tem nenhuma permissão nas tabelas. O usuário logado só tem acesso se for `is_admin()`.
- **Funções security definer que o colaborador usa:**
  - `obra_do_codigo(codigo)` devolve o nome da obra e as áreas;
  - `enviar_relato(codigo, id, chave, dados)`: valida o código de uma obra ativa e ignora a situação e a obra que vierem nos dados. É idempotente pelo id (reenvio não duplica). Erros: `codigo_invalido` e `dados_invalidos`;
  - `meus_relatos([{id, chave}])` devolve número, situação e prazo só quando o sha256 da chave bate.
- **localStorage:** `rd_obra`, `rd_fila`, `rd_meus`, `rd_relator`, `rd_area`, `rd_sess` (sessão do admin) e `rd_cache` (cópia offline do admin; o "Sair" apaga).
- **Login do admin:** quem digita só "adm-078" entra como `adm-078@relato.app` (`DOMINIO_LOGIN` no config.js). Também aceita o e-mail completo.

## Histórico de versões
### 11/12/2026 – versão 1 (criação)
- **Pedido:** projeto novo baseado no Avaliação de Cabinado, sem APK, só a ideia do iOS/web. O usuário enviou as fotos do formulário em papel (frente = colaborador; verso = administrador).
- **Decisões do usuário:**
  - Supabase novo e repositório novo;
  - manter do Cabinado: admin, PDF/Excel/backup, gráficos e histórico por obra e funcionamento offline;
  - o colaborador **sem login e sem senha**, por **um link por obra** que o admin distribui;
  - ninguém da obra vê o relato de outra pessoa.
- **O zip do Cabinado não foi enviado.** O app foi escrito do zero, repetindo as soluções que deram certo lá:
  - dl() para iPhone/PC;
  - sw.js;
  - mensagens de erro com a causa (9 s);
  - fila offline.
- **Decisões técnicas:**
  - PDF, Excel e gráficos sem bibliotecas baixadas na hora. O pdf-lib fica dentro de `www/lib`. Assim o site não quebra se a pasta lib faltar, como aconteceu no Cabinado;
  - a foto é reduzida no aparelho (até 1280 px, JPEG 0,7) e gravada junto com o relato;
  - o PDF escreve "FAGUNDES" em texto azul, porque o recorte do logo da foto ficou borrado. O `RD.pdfRelato(r, obra, logoBytes)` já aceita um PNG do logo oficial;
  - o manifest não tem `start_url`. Assim, no iPhone, o app da Tela de Início abre com o `?o=` da obra;
  - obras não são apagadas, só desativadas, para não perder os relatos.
- **Testado aqui:**
  - SQL no PostgreSQL 16 simulando o Supabase (23 checagens: anon não lê/altera/apaga, código inválido ou obra inativa recusa, reenvio não duplica, chave errada não vê nada, admin vê e responde);
  - núcleo, Excel (aberto no openpyxl) e PDF (pdftotext);
  - 21 testes de tela (25 depois da atualização da foto) no Chromium (iPhone 390 px) com Supabase simulado: link da obra, obrigatórios, envio, fila offline, link trocado, foto reduzida, login do admin, agrupamento/filtro, verso com assinatura, concluir, PDF/Excel/backup, obras/links/áreas, gráficos, sair e app abrindo offline e foto maliciosa sem efeito na tela do admin.
- **Não testado contra o Supabase real nem no iPhone de verdade.** Conferir depois de publicar: criar uma obra, abrir o link no celular, enviar um relato, responder como admin.

### 11/12/2026 – passo a passo com links
- O `PASSO_A_PASSO.md` foi reescrito em 16 passos com link direto para cada tela:
  - Supabase: novo projeto, SQL Editor, Users, Providers, API;
  - GitHub: novo repositório, upload, novo arquivo, editar o config.js, Pages, Actions.
- O config.js agora é editado direto no GitHub (passo 10), depois de subir os arquivos.
- O conteúdo do pages.yml está no fim do passo a passo, caso a pasta `.github` não apareça no computador.

### 11/12/2026 – foto pela câmera ou galeria; "medidas tomadas" passa para o administrador
- **Foto:** dois botões, **📷 Tirar foto** (abre a câmera traseira, `capture="environment"`) e **🖼️ Escolher da galeria**. Os dois usam a mesma foto: a última escolhida substitui a anterior. Se cancelar, a foto que já estava continua. "Remover foto" limpa tudo. Arquivos: `index.html` (`#f_fotoCam`, `#f_fotoGal`) e `app.js` (`fotoEscolhida`).
- **"Medidas tomadas para solução"** saiu do formulário do colaborador. O administrador preenche esse campo no card "Resposta do administrador" (`#v_tomadas`), junto com as Medidas preventivas/corretivas.
  - No banco, `enviar_relato` não grava mais esse campo vindo do colaborador.
  - No PDF, ele continua na frente, no mesmo lugar do papel.
- Testes: 24 checagens SQL e 25 testes de tela, todos passando.
- Se o SQL já tiver sido rodado no Supabase, basta rodar o `01_schema.sql` de novo (ele pode rodar mais de uma vez).

### 11/12/2026 – relatório geral em PDF, filtro por nome, tudo obrigatório menos a foto
- **Relatório geral (PDF)**: botão na aba Relatos. O PDF tem:
  - cabeçalho FAGUNDES e a data em que foi gerado;
  - os filtros usados;
  - 5 indicadores (total, abertos, em tratamento, vencidos, concluídos);
  - gráficos por tipo e por situação;
  - uma tabela por obra;
  - a lista de relatos (Nº, data, obra, tipo, relator, situação colorida, prazo e 3 linhas de descrição e local). Vira várias páginas quando precisa.
  - Função `RD.pdfGeral(relatos, {filtros, hoje})` em `pdf.js`.
- O **PDF individual** continua no botão "Baixar PDF" de cada relato.
- **Filtro por nome** (relator ou responsável; não diferencia maiúsculas nem acentos):
  - na aba Relatos, o campo `#busca` junta-se ao filtro de situação. O relatório geral e o Excel seguem esses filtros;
  - na aba Gráficos, o campo `#gNome` junta-se ao filtro de obra;
  - função `RD.filtrarNome` em `core.js`.
- **Obrigatórios:** tipo, local, data, hora, descrição, sugestões para melhoria, nome do relator e área (inclusive o texto quando escolhe "Outra…"). **Só a foto é opcional.** O formulário avisa: "Todos os campos são obrigatórios, menos a foto."
- Testes: 20 de Node e 28 de tela, todos passando.

### 11/12/2026 – filtro por área
- **Aba Relatos:** o seletor `#fArea` ("Todas as áreas" mais a lista de áreas) junta-se aos filtros de nome e de situação. O relatório geral (mostra "Área: X" nos filtros) e o Excel seguem esse filtro.
- **Aba Gráficos:** os filtros agora são Obra, Área (`#gArea`) e Nome. Há um gráfico novo, **Relatos por área** (`#g5`), com as 7 áreas que mais têm relatos e o resto em "Outras".
- **Relatório geral em PDF:** ganhou a tabela **Por área**.
- A lista de áreas junta as áreas cadastradas e as que já aparecem nos relatos (por exemplo, as digitadas em "Outra…").
- **Correção:** a barra azul de download ("Baixar"/"Abrir arquivo") foi para a parte de baixo da tela. Antes ela cobria as abas.
- Testes: 21 de Node e 29 de tela, todos passando.

### 11/12/2026 – prévia em HTML
- Prévia clicável publicada como artifact no Claude: https://claude.ai/artifact/5FpDW2EtmhjNuMEgUhuxqR
  - É o app inteiro num arquivo só, com dados de exemplo (3 obras, 7 relatos com foto e assinatura). Nada é salvo.
  - A faixa amarela no topo troca entre **Colaborador** e **Administrador**.
  - PDF e Excel são entregues pelo próprio Claude (capacidade "downloads").
- Como gerar de novo: `python3 tools/build_previa.py`.
  - Gera `previa/previa.html` a partir de `www/`, trocando o Supabase pelos dados de exemplo de `tools/previa_demo.js`.
  - A foto de exemplo vem de `/tmp/foto_prev.jpg`. A prévia não vai para o GitHub Pages.

### 11/12/2026 – apagar relato, gráficos em pizza e painel geral
- **Apagar relato (só o administrador):**
  - botão vermelho **Apagar relato** dentro do relato aberto, com confirmação ("não pode ser desfeito");
  - o relato some da lista, do Excel, dos gráficos e dos relatórios;
  - no aparelho do colaborador, "Meus relatos" mostra **Apagado pelo administrador** (quando `meus_relatos` não devolve mais o id);
  - o colaborador não tem como apagar, e o banco só deixa o admin.
- **Pizza:**
  - na aba Painel, o seletor **📊 Barras / 🥧 Pizza** (guardado em `rd_gmodo`) vale para tipo, situação, obra e área. Por mês continua em barras;
  - `RD.pizza` em `charts.js`: no celular a legenda fica embaixo, com altura automática;
  - o relatório geral em PDF ganhou **Distribuição por tipo** e **Distribuição por situação** em pizza (fatias com `drawSvgPath` do pdf-lib), antes das barras.
- **Painel geral** (a aba Gráficos virou **Painel**):
  - 6 indicadores: total, abertos, em tratamento, vencidos, concluídos e % concluídos;
  - gráficos por tipo, por situação, por obra, por área e por mês;
  - **Vencidos e a vencer (próximos 7 dias)**, com "Vencido há N dias" ou "vence em N dias";
  - **Últimos relatos** (6 mais recentes). Tocar num item abre o relato;
  - filtros de obra, área e nome valem para tudo;
  - no computador (≥ 900 px) os cartões ficam em 2 colunas e a página usa até 1180 px de largura (classe `body.admin`).
- A prévia (mesmo link) foi atualizada.
- Testes: 22 de Node e 35 de tela, todos passando.

### 11/12/2026 – passo a passo com uso no computador e no iPhone
- O `PASSO_A_PASSO.md` ganhou a Parte 4 (computador, iPhone e cuidados), a seção "Para atualizar depois" e o link da prévia.

### 11/12/2026 – conta de administrador: adm-078
- O usuário definiu o nome da conta de administrador: **adm-078**.
  - E-mail no Supabase: `adm-078@relato.app`;
  - no app, o login é só `adm-078` (maiúsculas ou minúsculas tanto faz).
- Atualizados o passo a passo (passos 3, 4 e 13), o comentário do config.js, a prévia e os testes.

### 11/12/2026 – criação do projeto no Supabase (acompanhada)
- O usuário criou a organização `relato-desvios` (plano Free) e o projeto `relato-desvios` na região São Paulo.
- Na criação do projeto, em Data access:
  - **Enable Data API** fica marcado (obrigatório);
  - **Grant API access to new tables automatically** fica **desmarcado**;
  - **Enable RLS automatically** fica marcado (opcional).
- O `01_schema.sql` ganhou `grant usage on schema public to anon, authenticated`. Sem isso, com a opção "Grant API access" desmarcada, o app dava "permission denied".
- O teste SQL agora roda nas duas variantes: `bash tests/sql/test_schema.sh` (desmarcada) e `VARIANTE=padrao bash tests/sql/test_schema.sh` (marcada).

### 11/12/2026 – publicação no Supabase (em andamento)
- Projeto Supabase: **relato-desvios**.
  - ref `gocwxjhlklttmwxmxflb`;
  - URL `https://gocwxjhlklttmwxmxflb.supabase.co`;
  - região São Paulo (sa-east-1), plano Free, organização `relato-desvios`.
- Usuários criados em Authentication. **Os 3 serão administradores** (decisão do usuário: todos veem e fazem tudo):
  - `adm-078@relato.app` (login `adm-078`);
  - `rh@relato.app` (login `rh`);
  - `josineide@relato.app` (login `josineide`).
- SQL para tornar os 3 administradores:
  `insert into public.admins(user_id) select id from auth.users where email in ('adm-078@relato.app','rh@relato.app','josineide@relato.app') on conflict do nothing;`
- Passo 5 feito: "Allow new users to sign up" desligado.
- Passo 6 feito: chave **publishable** (`sb_publishable_...`) colocada no `www/js/config.js` junto com a URL.
- **Correção para as chaves novas:** o `api.js` agora manda a chave pública só no cabeçalho `apikey`. O `Authorization` leva só a sessão do administrador. As chaves `sb_publishable_` não são JWT, e o Supabase recusa essas chaves no `Authorization`. O teste simulado agora recusa isso, como o Supabase faz.
- Novo `supabase/03_conferir.sql`: confere tabelas, funções, RLS e a lista de administradores.
- O Supabase conectado ao Claude é de outra conta (só tem o `server-project-ir`). Por isso a conferência do relato-desvios é feita pelo usuário.
- Falta toda a parte do GitHub (passos 7 a 12).

## Pontos de atenção / pendências
- Preencher `www/js/config.js` com a URL e a chave anon do projeto novo.
- Desligar "Allow new users to sign up" no Supabase.
- Mandar o logo oficial (PNG) para entrar no PDF.
- Cada foto ocupa cerca de 150–300 KB no banco. O plano gratuito do Supabase tem 500 MB de banco, o que dá alguns milhares de relatos com foto.
- Ideias para depois (ainda não pedidas):
  - aviso para o admin quando chegar relato novo;
  - foto também no verso (depois da correção);
  - exportar o PDF de vários relatos de uma vez.

## Como publicar uma atualização
1. Substitua os arquivos alterados no repositório `relato-desvios` (normalmente só os da pasta `www/`).
2. GitHub → aba **Actions** → "Publicar versao web" fica verde.
3. No celular, o app pega a versão nova ao reabrir com internet.
