/**
 * Sistema de Autenticação - Circuit Breaker ID
 * Fluxo: Cadastro -> Geração de Código -> Validação -> Acesso
 */

class AuthSystem {
    constructor() {
        this.currentStep = 'register';
        this.generatedCode = null;
        this.tempUser = null;
        this.resendTimer = null;
        this.resendCountdown = 60;
        this.init();
    }

    init() {
        this.bindEvents();
        this.checkExistingSession();
        this.setupCodeInputs();
    }

    // ========== EVENT BINDING ==========
    bindEvents() {
        // Formulário de cadastro
        document.getElementById('register-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleRegister();
        });

        // Formulário de verificação
        document.getElementById('verify-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleVerify();
        });

        // Formulário de login
        document.getElementById('login-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLoginSend();
        });

        // Navegação entre passos
        document.getElementById('link-login')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.showStep('login');
        });

        document.getElementById('link-register')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.showStep('register');
        });

        document.getElementById('btn-back-register')?.addEventListener('click', () => {
            this.showStep('register');
            this.clearCodeInputs();
        });

        // Reenviar código
        document.getElementById('btn-resend')?.addEventListener('click', () => {
            this.resendCode();
        });

        // Fechar simulador de e-mail
        document.getElementById('btn-close-sim')?.addEventListener('click', () => {
            document.getElementById('email-simulator').classList.add('hidden');
        });
    }

    // ========== CODE INPUTS SETUP ==========
    setupCodeInputs() {
        const inputs = document.querySelectorAll('.code-digit');

        inputs.forEach((input, index) => {
            input.addEventListener('keydown', (e) => {
                if (e.key >= '0' && e.key <= '9') {
                    input.value = '';
                    setTimeout(() => {
                        if (index < inputs.length - 1) {
                            inputs[index + 1].focus();
                        }
                        this.updateFullCode();
                    }, 10);
                } else if (e.key === 'Backspace') {
                    if (input.value === '' && index > 0) {
                        inputs[index - 1].focus();
                    }
                    setTimeout(() => this.updateFullCode(), 10);
                } else if (e.key === 'ArrowLeft' && index > 0) {
                    inputs[index - 1].focus();
                } else if (e.key === 'ArrowRight' && index < inputs.length - 1) {
                    inputs[index + 1].focus();
                } else if (e.key === 'Enter') {
                    document.getElementById('verify-form').dispatchEvent(new Event('submit'));
                }
            });

            input.addEventListener('paste', (e) => {
                e.preventDefault();
                const pasteData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
                pasteData.split('').forEach((char, i) => {
                    if (inputs[i]) inputs[i].value = char;
                });
                this.updateFullCode();
                if (pasteData.length === 6) {
                    document.getElementById('verify-form').dispatchEvent(new Event('submit'));
                } else if (inputs[pasteData.length]) {
                    inputs[pasteData.length].focus();
                }
            });

            input.addEventListener('input', () => {
                input.value = input.value.replace(/\D/g, '');
                this.updateFullCode();
            });
        });
    }

    updateFullCode() {
        const digits = document.querySelectorAll('.code-digit');
        const code = Array.from(digits).map(d => d.value).join('');
        document.getElementById('full-code').value = code;
    }

    clearCodeInputs() {
        document.querySelectorAll('.code-digit').forEach(input => {
            input.value = '';
        });
        document.getElementById('full-code').value = '';
        document.getElementById('code-error').textContent = '';
    }

    // ========== STEP NAVIGATION ==========
    showStep(step) {
        document.querySelectorAll('.auth-step').forEach(el => el.classList.remove('active'));
        document.getElementById(`step-${step}`)?.classList.add('active');
        this.currentStep = step;

        // Limpar erros
        document.querySelectorAll('.error-msg').forEach(el => el.textContent = '');
    }

    // ========== REGISTRATION ==========
    async handleRegister() {
        const nameInput = document.getElementById('user-name');
        const emailInput = document.getElementById('user-email');
        const nameError = document.getElementById('name-error');
        const emailError = document.getElementById('email-error');
        const btn = document.getElementById('btn-send-code');

        // Validação
        nameError.textContent = '';
        emailError.textContent = '';

        if (!nameInput.value.trim()) {
            nameError.textContent = 'Nome é obrigatório';
            nameInput.parentElement.classList.add('shake');
            setTimeout(() => nameInput.parentElement.classList.remove('shake'), 400);
            return;
        }

        if (nameInput.value.trim().length < 3) {
            nameError.textContent = 'Nome deve ter pelo menos 3 caracteres';
            nameInput.parentElement.classList.add('shake');
            setTimeout(() => nameInput.parentElement.classList.remove('shake'), 400);
            return;
        }

        if (!this.validateEmail(emailInput.value)) {
            emailError.textContent = 'E-mail inválido';
            emailInput.parentElement.classList.add('shake');
            setTimeout(() => emailInput.parentElement.classList.remove('shake'), 400);
            return;
        }

        // Verificar se e-mail já existe
        const users = this.getUsers();
        if (users.find(u => u.email === emailInput.value.toLowerCase())) {
            emailError.textContent = 'Este e-mail já está cadastrado. Use "Fazer Login".';
            return;
        }

        // Gerar código e enviar
        this.setLoading(btn, true);

        await this.simulateDelay(800);

        this.tempUser = {
            name: nameInput.value.trim(),
            email: emailInput.value.toLowerCase().trim(),
            id: this.generateId(),
            createdAt: new Date().toISOString()
        };

        this.generatedCode = this.generateCode();
        this.sendCodeEmail(this.tempUser, this.generatedCode);

        this.setLoading(btn, false);

        // Mostrar passo de verificação
        document.getElementById('verify-email').textContent = this.tempUser.email;
        this.showStep('verify');
        this.startResendTimer();

        // Focar no primeiro input
        setTimeout(() => document.querySelector('.code-digit')?.focus(), 300);
    }

    // ========== LOGIN ==========
    async handleLoginSend() {
        const emailInput = document.getElementById('login-email');
        const emailError = document.getElementById('login-email-error');
        const btn = document.getElementById('btn-login-send');

        emailError.textContent = '';

        if (!this.validateEmail(emailInput.value)) {
            emailError.textContent = 'E-mail inválido';
            return;
        }

        const users = this.getUsers();
        const user = users.find(u => u.email === emailInput.value.toLowerCase().trim());

        if (!user) {
            emailError.textContent = 'E-mail não encontrado. Crie uma conta primeiro.';
            return;
        }

        this.setLoading(btn, true);
        await this.simulateDelay(800);

        this.tempUser = user;
        this.generatedCode = this.generateCode();
        this.sendCodeEmail(user, this.generatedCode);

        this.setLoading(btn, false);

        document.getElementById('verify-email').textContent = user.email;
        this.showStep('verify');
        this.startResendTimer();

        setTimeout(() => document.querySelector('.code-digit')?.focus(), 300);
    }

    // ========== VERIFICATION ==========
    async handleVerify() {
        const code = document.getElementById('full-code').value;
        const codeError = document.getElementById('code-error');
        const btn = document.getElementById('btn-verify-code');

        codeError.textContent = '';

        if (code.length !== 6) {
            codeError.textContent = 'Digite o código completo de 6 dígitos';
            document.querySelector('.code-inputs').classList.add('shake');
            setTimeout(() => document.querySelector('.code-inputs').classList.remove('shake'), 400);
            return;
        }

        this.setLoading(btn, true);
        await this.simulateDelay(600);

        if (code !== this.generatedCode) {
            codeError.textContent = 'Código inválido. Verifique e tente novamente.';
            this.setLoading(btn, false);
            document.querySelector('.code-inputs').classList.add('shake');
            setTimeout(() => document.querySelector('.code-inputs').classList.remove('shake'), 400);
            return;
        }

        // Código válido - salvar usuário e criar sessão
        this.saveUser(this.tempUser);
        this.createSession(this.tempUser);

        this.setLoading(btn, false);
        this.showToast('Login realizado com sucesso!', 'success');

        // Redirecionar para dashboard
        setTimeout(() => {
            this.showDashboard();
        }, 500);
    }

    // ========== RESEND CODE ==========
    async resendCode() {
        if (this.resendCountdown > 0) return;

        this.generatedCode = this.generateCode();
        this.sendCodeEmail(this.tempUser, this.generatedCode);
        this.startResendTimer();

        this.showToast('Novo código enviado!', 'success');
        this.clearCodeInputs();
        document.querySelector('.code-digit')?.focus();
    }

    startResendTimer() {
        this.resendCountdown = 60;
        const btn = document.getElementById('btn-resend');
        const timerEl = document.getElementById('resend-timer');

        btn.disabled = true;
        timerEl.textContent = `Aguarde ${this.resendCountdown}s`;
        timerEl.style.display = 'block';

        if (this.resendTimer) clearInterval(this.resendTimer);

        this.resendTimer = setInterval(() => {
            this.resendCountdown--;
            timerEl.textContent = `Aguarde ${this.resendCountdown}s`;

            if (this.resendCountdown <= 0) {
                clearInterval(this.resendTimer);
                btn.disabled = false;
                timerEl.style.display = 'none';
            }
        }, 1000);
    }

    // ========== EMAIL SIMULATION ==========
    sendCodeEmail(user, code) {
        // Em produção, aqui você faria uma chamada API para enviar o e-mail
        // Para demonstração, mostramos um simulador de e-mail na tela

        const simulator = document.getElementById('email-simulator');
        document.getElementById('sim-user-name').textContent = user.name;
        document.getElementById('sim-code').textContent = code;

        simulator.classList.remove('hidden');

        // Também log no console para desenvolvimento
        console.log('%c🔐 Código de Validação', 'font-size: 16px; font-weight: bold; color: #ffa000;');
        console.log(`Para: ${user.email}`);
        console.log(`Código: ${code}`);
        console.log('Em produção, este código seria enviado via SMTP/API de e-mail.');
    }

    // ========== SESSION MANAGEMENT ==========
    createSession(user) {
        const session = {
            userId: user.id,
            email: user.email,
            name: user.name,
            loginAt: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24h
        };
        localStorage.setItem('cb_session', JSON.stringify(session));
    }

    getSession() {
        try {
            const session = JSON.parse(localStorage.getItem('cb_session'));
            if (!session) return null;

            // Verificar expiração
            if (new Date(session.expiresAt) < new Date()) {
                this.clearSession();
                return null;
            }
            return session;
        } catch {
            return null;
        }
    }

    clearSession() {
        localStorage.removeItem('cb_session');
    }

    checkExistingSession() {
        const session = this.getSession();
        if (session) {
            this.tempUser = {
                id: session.userId,
                email: session.email,
                name: session.name
            };
            this.showDashboard();
        }
    }

    // ========== USER STORAGE ==========
    getUsers() {
        try {
            return JSON.parse(localStorage.getItem('cb_users')) || [];
        } catch {
            return [];
        }
    }

    saveUser(user) {
        const users = this.getUsers();
        const existingIndex = users.findIndex(u => u.email === user.email);

        if (existingIndex >= 0) {
            users[existingIndex] = { ...users[existingIndex], ...user };
        } else {
            users.push(user);
        }

        localStorage.setItem('cb_users', JSON.stringify(users));
    }

    // ========== UI TRANSITIONS ==========
    showDashboard() {
        document.getElementById('auth-screen').classList.add('hidden');
        document.getElementById('dashboard').classList.remove('hidden');

        // Atualizar informações do usuário
        document.getElementById('dash-user-name').textContent = this.tempUser.name;
        document.getElementById('dash-user-email').textContent = this.tempUser.email;
        document.getElementById('user-initial').textContent = this.tempUser.name.charAt(0).toUpperCase();

        // Inicializar dashboard
        if (window.dashboardApp) {
            window.dashboardApp.init();
        }
    }

    logout() {
        this.clearSession();
        this.tempUser = null;
        this.generatedCode = null;

        document.getElementById('dashboard').classList.add('hidden');
        document.getElementById('auth-screen').classList.remove('hidden');
        document.getElementById('email-simulator').classList.add('hidden');

        // Limpar formulários
        document.getElementById('register-form').reset();
        document.getElementById('login-form').reset();
        this.clearCodeInputs();
        this.showStep('register');

        this.showToast('Sessão encerrada', 'success');
    }

    // ========== UTILITIES ==========
    validateEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    generateCode() {
        return Math.floor(100000 + Math.random() * 900000).toString();
    }

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    simulateDelay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    setLoading(btn, loading) {
        const text = btn.querySelector('.btn-text');
        const spinner = btn.querySelector('.btn-loading');

        if (loading) {
            text.classList.add('hidden');
            spinner.classList.remove('hidden');
            btn.disabled = true;
        } else {
            text.classList.remove('hidden');
            spinner.classList.add('hidden');
            btn.disabled = false;
        }
    }

    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        const msgEl = document.getElementById('toast-message');

        toast.className = `toast ${type}`;
        msgEl.textContent = message;
        toast.classList.remove('hidden');

        setTimeout(() => {
            toast.classList.add('hidden');
        }, 4000);
    }
}

// Inicializar sistema de autenticação
window.authSystem = new AuthSystem();
