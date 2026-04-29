# Script de deploy para GitHub Pages (Windows)
# Uso: .\deploy.ps1 -Username "nome-do-seu-usuario"

param(
    [string]$Username = "seu-usuario",
    [string]$RepoName = "circuit-breaker-id",
    [string]$Email = "seu-email@exemplo.com"
)

Write-Host "🚀 Publicando Circuit Breaker ID no GitHub Pages..." -ForegroundColor Cyan
Write-Host "Usuário: $Username" -ForegroundColor Gray
Write-Host "Repositório: $RepoName" -ForegroundColor Gray
Write-Host ""

# Verificar se git está instalado
try {
    $gitVersion = git --version
    Write-Host "✅ Git encontrado: $gitVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Git não encontrado. Instale o Git primeiro:" -ForegroundColor Red
    Write-Host "   https://git-scm.com/downloads" -ForegroundColor Yellow
    exit 1
}

# Configurar git
git config user.email "$Email"
git config user.name "Circuit Breaker Deploy"

# Inicializar repositório
if (-not (Test-Path .git)) {
    git init
    Write-Host "✅ Repositório Git inicializado" -ForegroundColor Green
}

# Adicionar remote
git remote remove origin 2>$null
git remote add origin "https://github.com/$Username/$RepoName.git"

# Criar branch main
$currentBranch = git branch --show-current 2>$null
if ($currentBranch -ne "main") {
    git checkout -b main 2>$null
    if ($LASTEXITCODE -ne 0) {
        git checkout main 2>$null
    }
}

# Commit
git add -A
git commit -m "🚀 Deploy inicial - Circuit Breaker ID v1.0"

Write-Host ""
Write-Host "📤 Enviando para GitHub..." -ForegroundColor Cyan
Write-Host ""

git push -u origin main --force

Write-Host ""
Write-Host "✅ Código enviado!" -ForegroundColor Green
Write-Host ""
Write-Host "⚠️  ATENÇÃO: Agora você precisa:" -ForegroundColor Yellow
Write-Host ""
Write-Host "1. Acesse: https://github.com/$Username/$RepoName" -ForegroundColor White
Write-Host "2. Vá em Settings → Pages (menu lateral)" -ForegroundColor White
Write-Host "3. Em 'Source', selecione: Deploy from a branch" -ForegroundColor White
Write-Host "4. Selecione a branch: main" -ForegroundColor White
Write-Host "5. Clique em SAVE" -ForegroundColor White
Write-Host ""
Write-Host "⏳ Em 1-2 minutos seu site estará disponível em:" -ForegroundColor Cyan
Write-Host "   🌐 https://$Username.github.io/$RepoName" -ForegroundColor Green
