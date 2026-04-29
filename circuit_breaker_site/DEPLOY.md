# 🚀 Guia de Publicação no GitHub Pages

## Opção 1: Deploy Automático (Recomendado - GitHub Actions)

### Passo 1: Criar Repositório no GitHub
1. Acesse https://github.com/new
2. Nome do repositório: `circuit-breaker-id`
3. Deixe como **Público**
4. **NÃO** marque "Add a README"
5. Clique em **Create repository**

### Passo 2: Fazer Upload dos Arquivos

**Opção A - Via linha de comando (Terminal):**
```bash
# Navegue até a pasta do projeto
cd circuit_breaker_site

# Inicializar git (se ainda não fez)
git init

# Adicionar remote (substitua SEU-USUARIO)
git remote add origin https://github.com/SEU-USUARIO/circuit-breaker-id.git

# Commit e push
git add -A
git commit -m "🚀 Deploy inicial"
git branch -M main
git push -u origin main
```

**Opção B - Via interface web:**
1. No seu repositório GitHub, clique em **"uploading an existing file"**
2. Arraste todos os arquivos da pasta `circuit_breaker_site`
3. Clique em **Commit changes**

### Passo 3: Ativar GitHub Pages
1. No repositório, vá em **Settings** (aba superior)
2. No menu lateral esquerdo, clique em **Pages**
3. Em **Build and deployment** → **Source**, selecione:
   - **GitHub Actions**
4. O workflow já está configurado em `.github/workflows/deploy.yml`

### Passo 4: Aguardar Deploy
- Vá em **Actions** (aba superior do repo)
- Acompanhe o workflow "Deploy to GitHub Pages"
- Quando ficar verde ✅, seu site está no ar!

### Passo 5: Acessar
```
https://SEU-USUARIO.github.io/circuit-breaker-id/
```

---

## Opção 2: Deploy Manual (Branch gh-pages)

Se preferir não usar GitHub Actions:

```bash
cd circuit_breaker_site

# Instalar gh-pages globalmente
npm install -g gh-pages

# Deploy
gh-pages -d . -b gh-pages

# Ou com git subtree
git subtree push --prefix . origin gh-pages
```

Depois configure em **Settings → Pages** → Source: **Deploy from a branch** → Branch: `gh-pages`

---

## 🔧 Solução de Problemas

| Problema | Solução |
|----------|---------|
| "Repository not found" | Verifique se o nome do usuário e repo estão corretos |
| "Permission denied" | Configure token de acesso pessoal (PAT) ou use HTTPS com login |
| Página 404 | Aguarde 1-2 minutos após o deploy. Verifique se a branch está correta em Settings → Pages |
| CSS/JS não carrega | Verifique se o arquivo `.nojekyll` está no repositório |
| Actions falhando | Vá em Actions → clique no workflow → veja o log de erro |

---

## 📝 Comandos Úteis

```bash
# Ver status do git
git status

# Ver histórico de commits
git log --oneline

# Atualizar (após fazer alterações)
git add -A
git commit -m "Descrição da alteração"
git push

# Forçar push (cuidado!)
git push -f origin main
```

---

## 🌐 Domínio Personalizado (Opcional)

1. Crie um arquivo `CNAME` na raiz com seu domínio:
```
www.seusite.com.br
```

2. No seu provedor de DNS, configure:
```
CNAME www SEU-USUARIO.github.io
```

3. Em **Settings → Pages**, configure o domínio customizado.
