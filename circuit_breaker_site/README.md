# Circuit Breaker ID - Web

Sistema web para gerenciamento de disjuntores industriais com autenticação por código de validação via e-mail.

## 🚀 Funcionalidades

### Autenticação
- **Cadastro** com nome e e-mail
- **Geração de código** de 6 dígitos enviado por e-mail
- **Validação** do código para acesso
- **Login** com reenvio de código
- **Sessão persistente** (24h)
- **Proteção de rotas** - dashboard só acessível após validação

### Dashboard
- **Estatísticas** em tempo real
- **Cadastro de disjuntores** com todas as informações
- **Listagem** com filtros e busca
- **Quadros de Força** - agrupamento por painel
- **Localizações** - agrupamento por endereço
- **Tipos de imóvel**: Casa ou Apartamento (com bloco e número do apto)

## 📁 Estrutura

```
circuit_breaker_site/
├── index.html          # Página única (SPA)
├── css/
│   └── style.css       # Estilos completos
├── js/
│   ├── auth.js         # Sistema de autenticação
│   ├── dashboard.js    # Lógica do dashboard
│   └── app.js          # Entry point
└── README.md
```

## 🔧 Como Usar

### 1. Deploy Simples (GitHub Pages / Netlify / Vercel)
Basta fazer upload dos arquivos para qualquer serviço de hospedagem estática.

### 2. Teste Local
```bash
# Navegar até a pasta
cd circuit_breaker_site

# Servir com Python
python -m http.server 8000

# Ou com Node.js
npx serve .

# Acessar
http://localhost:8000
```

### 3. Fluxo de Autenticação
1. Preencha **Nome** e **E-mail**
2. Clique em "Enviar Código de Validação"
3. O código aparecerá no **simulador de e-mail** (canto superior direito)
4. Digite os 6 dígitos nos campos
5. Clique em "Validar e Acessar"

> **Nota**: Em produção, substitua o simulador por uma API real de envio de e-mail (SendGrid, AWS SES, etc.)

## 🔐 Segurança

O sistema atual usa **LocalStorage** para demonstração. Para produção:

1. **Backend necessário** para:
   - Gerar e validar códigos no servidor
   - Enviar e-mails reais via SMTP/API
   - Armazenar dados em banco de dados
   - Gerenciar sessões com JWT

2. **Integração sugerida**:
```javascript
// Substitua no auth.js:
async sendCodeEmail(user, code) {
    // Em vez do simulador, chame sua API:
    await fetch('/api/send-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, code, name: user.name })
    });
}
```

## 📱 Responsivo

- Desktop: Sidebar fixa + conteúdo principal
- Tablet: Layout adaptativo
- Mobile: Menu hamburguer (a implementar) + cards empilhados

## 🎨 Cores

| Elemento | Cor |
|----------|-----|
| Primária | `#263238` (Azul industrial) |
| Secundária | `#FFA000` (Âmbar) |
| Sucesso | `#4CAF50` |
| Erro | `#F44336` |
| Fundo | `#F5F7FA` |

## 📄 Licença

MIT - Projeto educacional.
