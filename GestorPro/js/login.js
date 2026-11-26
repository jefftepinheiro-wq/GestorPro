/* =====================================================
   GESTORPRO - TELA DE LOGIN (js/login.js)
   Usado somente pela página login.html
===================================================== */

// Se a pessoa já está logada, vai direto para o painel dela
const usuarioLogado = Auth.usuarioAtual();
if (usuarioLogado) location.replace(Auth.paginaInicial(usuarioLogado));

const form = document.getElementById('form-login');
const inputEmail = document.getElementById('email');
const inputSenha = document.getElementById('senha');
const alertaErro = document.getElementById('alerta-erro');
let tipoEscolhido = 'admin';

// ---------- Escolha do tipo de acesso ----------
function escolherTipo(tipo) {
    tipoEscolhido = tipo;
    document.querySelectorAll('.tipo-acesso button').forEach(botao => {
        botao.classList.toggle('ativo', botao.dataset.tipo === tipo);
    });
}
document.querySelectorAll('.tipo-acesso button').forEach(botao => {
    botao.addEventListener('click', () => escolherTipo(botao.dataset.tipo));
});

// ---------- Mostrar / ocultar senha ----------
document.getElementById('btn-olho').addEventListener('click', (e) => {
    const mostrar = inputSenha.type === 'password';
    inputSenha.type = mostrar ? 'text' : 'password';
    e.currentTarget.innerHTML = `<i class="fa-solid ${mostrar ? 'fa-eye-slash' : 'fa-eye'}"></i>`;
    e.currentTarget.setAttribute('aria-label', mostrar ? 'Ocultar senha' : 'Mostrar senha');
});

// ---------- Contas de demonstração: preenche o formulário ----------
document.querySelectorAll('[data-demo]').forEach(botao => {
    botao.addEventListener('click', () => {
        escolherTipo(botao.dataset.demo);
        inputEmail.value = botao.dataset.email;
        inputSenha.value = botao.dataset.senha;
        limparErros();
    });
});

// ---------- Mensagens de erro ----------
function mostrarErroCampo(idCampo, idErro, mensagem) {
    document.getElementById(idCampo).classList.add('invalido');
    document.getElementById(idErro).textContent = mensagem;
}
function limparErros() {
    document.querySelectorAll('.campo').forEach(c => c.classList.remove('invalido'));
    document.querySelectorAll('.erro-campo').forEach(e => e.textContent = '');
    alertaErro.classList.remove('visivel');
}

// ---------- Envio do formulário ----------
form.addEventListener('submit', (e) => {
    e.preventDefault();
    limparErros();

    const email = inputEmail.value.trim();
    const senha = inputSenha.value;
    let valido = true;

    // Validação dos campos
    if (!email) {
        mostrarErroCampo('campo-email', 'erro-email', 'Informe o seu e-mail.');
        valido = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        mostrarErroCampo('campo-email', 'erro-email', 'Digite um e-mail válido.');
        valido = false;
    }
    if (!senha) {
        mostrarErroCampo('campo-senha', 'erro-senha', 'Informe a sua senha.');
        valido = false;
    }
    if (!valido) return;

    // Tentativa de login
    const resultado = Auth.entrar(email, senha, tipoEscolhido);
    if (!resultado.ok) {
        document.getElementById('alerta-texto').textContent = resultado.erro;
        alertaErro.classList.add('visivel');
        return;
    }

    location.href = Auth.paginaInicial(resultado.usuario);
});