# Relato de Desvios – passo a passo com links

Nos links abaixo, troque:
- **SEU-USUARIO** pelo seu usuário do GitHub;
- **SEU-REF** pelo código do projeto no Supabase. Ele aparece no endereço da página depois de criar o projeto: `supabase.com/dashboard/project/`**`abcd1234`**.

---

## PARTE 1 – SUPABASE (banco de dados)

**1. Criar o projeto**
- Link: https://supabase.com/dashboard/projects
- Clique em **New project** e preencha:
  - Name: `relato-desvios`;
  - Database Password: clique em **Generate a password** e **guarde a senha**;
  - Region: **South America (São Paulo)**.
  - Data access:
    - deixe **Enable Data API** marcado;
    - deixe **Grant API access to new tables automatically** desmarcado;
    - **Enable RLS on new tables automatically** pode ficar marcado.
- Clique em **Create new project** e espere 1 a 2 minutos.

**2. Criar as tabelas e as regras**
- Link: https://supabase.com/dashboard/project/SEU-REF/sql/new
- Abra o arquivo `supabase/01_schema.sql` do zip, copie tudo, cole no quadro e clique em **Run**.
- Deve aparecer "Success. No rows returned".

**3. Criar o seu usuário de administrador**
- Link: https://supabase.com/dashboard/project/SEU-REF/auth/users
- Clique em **Add user → Create new user** e preencha:
  - Email: `adm-078@relato.app`;
  - Password: a sua senha;
  - marque **Auto Confirm User**.
- Clique em **Create user**.

**4. Dar poder de administrador ao seu usuário**
- Link: https://supabase.com/dashboard/project/SEU-REF/sql/new
- Cole a linha abaixo e clique em **Run**:
```sql
insert into public.admins(user_id) select id from auth.users where email = 'adm-078@relato.app' on conflict do nothing;
```

**5. Bloquear cadastro de estranhos**
- Link: https://supabase.com/dashboard/project/SEU-REF/auth/providers
- Desligue **Allow new users to sign up** e clique em **Save**.

**6. Copiar os 2 dados do app**
- Link: https://supabase.com/dashboard/project/SEU-REF/settings/api
- Copie e guarde no bloco de notas:
  - **Project URL** (ex.: `https://abcd1234.supabase.co`);
  - a chave **anon public** (um texto grande que começa com `eyJ...`).

---

## PARTE 2 – GITHUB (site)

**7. Criar o repositório**
- Link: https://github.com/new
- Repository name: `relato-desvios`. Marque **Public** e clique em **Create repository**.

**8. Subir os arquivos**
- Link: https://github.com/SEU-USUARIO/relato-desvios/upload/main
- Descompacte o zip. Abra a pasta `relato-desvios` e arraste para a página:
  - a pasta **www**;
  - a pasta **supabase**;
  - os arquivos `PASSO_A_PASSO.md` e `CONTINUIDADE_Relato_Desvios.md`.
- Clique em **Commit changes**.

**9. Criar o robô de publicação**
- Link: https://github.com/SEU-USUARIO/relato-desvios/new/main
- No nome do arquivo, digite exatamente: `.github/workflows/pages.yml`
- Cole o conteúdo do arquivo `.github/workflows/pages.yml` do zip.
  - Se a pasta `.github` não aparecer no computador, o conteúdo está no fim deste passo a passo.
- Clique em **Commit changes**.

**10. Colocar os dados do Supabase no app**
- Link: https://github.com/SEU-USUARIO/relato-desvios/edit/main/www/js/config.js
- Troque `https://SEU-PROJETO.supabase.co` pela **Project URL** do passo 6.
- Troque `COLE_AQUI_A_CHAVE_ANON_PUBLIC` pela chave **anon public** do passo 6.
- Deixe as aspas simples em volta. Clique em **Commit changes**.

**11. Ligar o GitHub Pages**
- Link: https://github.com/SEU-USUARIO/relato-desvios/settings/pages
- Em **Source**, escolha **GitHub Actions**.

**12. Conferir a publicação**
- Link: https://github.com/SEU-USUARIO/relato-desvios/actions
- Espere o **Publicar versao web** ficar verde.
  - Se ele não rodou sozinho, clique em **Publicar versao web → Run workflow**.

---

## PARTE 3 – USAR O APP

**13. Entrar como administrador**
- Link: https://SEU-USUARIO.github.io/relato-desvios/
- Toque em **Administrador** (no rodapé). Usuário: `adm-078`. Senha: a do passo 3.

**14. Cadastrar obras e áreas**
- No app, abra **Editar formulário**:
  - em **Obras e links**, crie cada obra;
  - em **Áreas**, cadastre as áreas.

**15. Mandar o link para os colaboradores**
- Em cada obra, toque em **Copiar link** (ou **Enviar…** no iPhone) e mande no WhatsApp da obra.
- O colaborador faz assim:
  - abre o link no **Safari**, com internet;
  - toca em **Compartilhar → Adicionar à Tela de Início**;
  - pronto: o app funciona até sem internet.

**16. Teste final**
- Abra o link de uma obra e envie um relato de teste.
- Entre como administrador e confira se o relato chegou. Responda o verso e baixe o PDF.

## PARTE 4 – COMPUTADOR E IPHONE

**No computador** (Chrome, Edge ou Safari)
- Abra https://SEU-USUARIO.github.io/relato-desvios/ e entre como **Administrador**.
- É o melhor lugar para o **Painel** (em 2 colunas), o **Relatório geral (PDF)** e o **Excel**. Os arquivos vão para a pasta Downloads.
- Para deixar à mão: salve nos favoritos ou instale como app pelo ícone na barra de endereço (Chrome/Edge).

**No iPhone**
- Abra o link no **Safari** e toque em **Compartilhar → Adicionar à Tela de Início**.
- O PDF e o Excel abrem a folha de compartilhar, de onde dá para salvar em Arquivos ou mandar no WhatsApp.

**Cuidados**
- O colaborador deve usar sempre pelo ícone da Tela de Início, porque a lista "Meus relatos" fica guardada só naquele aparelho e naquele ícone.
- Em cada aparelho, abra o app uma vez com internet. Depois disso, ele funciona offline.
- O administrador pode entrar em vários aparelhos com o mesmo usuário e senha.

## PARA ATUALIZAR DEPOIS
1. Suba a pasta `www` nova em https://github.com/SEU-USUARIO/relato-desvios/upload/main
2. Confira se o **Publicar versao web** ficou verde em https://github.com/SEU-USUARIO/relato-desvios/actions
3. Se o `01_schema.sql` mudou, rode ele de novo em https://supabase.com/dashboard/project/SEU-REF/sql/new

**Prévia** (só para ver, com dados de exemplo): https://claude.ai/artifact/5FpDW2EtmhjNuMEgUhuxqR

---

## Usar no computador e no iPhone
- **Computador** (Chrome, Edge ou Safari): abra `https://SEU-USUARIO.github.io/relato-desvios/` e entre como Administrador.
  - O Painel fica em duas colunas.
  - O PDF e o Excel vão para a pasta Downloads.
- **iPhone:** abra o link no Safari e toque em **Compartilhar → Adicionar à Tela de Início**.
  - O PDF e o Excel abrem a tela de compartilhar (Salvar em Arquivos, WhatsApp).
- O login de administrador funciona em vários aparelhos ao mesmo tempo, e os dados são os mesmos em todos.
- O colaborador deve usar sempre pelo ícone da Tela de Início: a lista "Meus relatos" fica guardada no aparelho.
- **Publicar uma atualização:** suba a pasta `www` nova em https://github.com/SEU-USUARIO/relato-desvios/upload/main e confira em https://github.com/SEU-USUARIO/relato-desvios/actions.
- **Prévia** com dados de exemplo: https://claude.ai/artifact/5FpDW2EtmhjNuMEgUhuxqR

### Conteúdo do `.github/workflows/pages.yml` (para o passo 9)
```yaml
name: Publicar versao web

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  publicar:
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deploy.outputs.page_url }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: www
      - id: deploy
        uses: actions/deploy-pages@v4
```

### Se o link de uma obra vazar
No app, abra **Editar formulário** e toque em **Trocar link** na obra. O link antigo para de funcionar na hora. Mande o novo para os colaboradores.

### Obra encerrada
Use **Desativar**. O link para de aceitar relatos, mas os relatos antigos continuam guardados.
