#!/bin/bash
# Script de deploy para GitHub Pages
# Uso: ./deploy.sh nome-do-seu-usuario

USERNAME=${1:-"seu-usuario"}
REPO_NAME="circuit-breaker-id"
EMAIL=${2:-"seu-email@exemplo.com"}

echo "🚀 Publicando Circuit Breaker ID no GitHub Pages..."
echo "Usuário: $USERNAME"
echo "Repositório: $REPO_NAME"
echo ""

# Verificar se git está instalado
if ! command -v git &> /dev/null; then
    echo "❌ Git não encontrado. Instale o Git primeiro:"
    echo "   https://git-scm.com/downloads"
    exit 1
fi

# Configurar git (apenas localmente para este repo)
git config user.email "$EMAIL"
git config user.name "Circuit Breaker Deploy"

# Inicializar repositório se necessário
if [ ! -d .git ]; then
    git init
    echo "✅ Repositório Git inicializado"
fi

# Adicionar remote
git remote remove origin 2>/dev/null
git remote add origin "https://github.com/$USERNAME/$REPO_NAME.git"

# Criar branch main se não existir
CURRENT_BRANCH=$(git branch --show-current 2>/dev/null || echo "")
if [ "$CURRENT_BRANCH" != "main" ]; then
    git checkout -b main 2>/dev/null || git checkout main 2>/dev/null || true
fi

# Adicionar todos os arquivos
git add -A
git commit -m "🚀 Deploy inicial - Circuit Breaker ID v1.0"

echo ""
echo "📤 Enviando para GitHub..."
echo ""

# Push (vai pedir autenticação se não tiver SSH configurado)
git push -u origin main --force

echo ""
echo "✅ Código enviado!"
echo ""
echo "⚠️  ATENÇÃO: Agora você precisa:"
echo ""
echo "1. Acesse: https://github.com/$USERNAME/$REPO_NAME"
echo "2. Vá em Settings → Pages (no menu lateral esquerdo)"
echo "3. Em 'Source', selecione: Deploy from a branch"
echo "4. Selecione a branch: main"
echo "5. Clique em SAVE"
echo ""
echo "⏳ Em 1-2 minutos seu site estará disponível em:"
echo "   🌐 https://$USERNAME.github.io/$REPO_NAME"
echo ""
echo "💡 Dica: Para não precisar configurar toda vez, use o GitHub CLI:"
echo "   gh repo create $REPO_NAME --public --source=. --push"
echo "   gh repo view $REPO_NAME --web"
