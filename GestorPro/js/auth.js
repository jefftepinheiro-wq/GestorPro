/* =====================================================
   GESTORPRO - LOGIN E CONTROLE DE ACESSO (js/auth.js)
   ATENÇÃO: este controle é DEMONSTRATIVO. Como o site não tem servidor,
   tudo roda no navegador e pode ser burlado por quem conhece o código.
   Um sistema real validaria login e permissões em um servidor.
===================================================== */

const Auth = {
    // Tenta entrar. Retorna { ok: true } ou { ok: false, erro: '...' }
    entrar(email, senha, tipoEscolhido) {
        const usuario = DB.listar('usuarios').find(u => u.email === email.trim().toLowerCase());
        if (!usuario || usuario.senha !== senha) {
            return { ok: false, erro: 'E-mail ou senha incorretos.' };
        }
        if (usuario.perfil !== tipoEscolhido) {
            const nome = usuario.perfil === 'admin' ? 'administrador' : 'funcionário';
            return { ok: false, erro: `Esta conta é de ${nome}. Selecione o tipo de acesso correto.` };
        }
        // sessionStorage: o login termina quando a aba é fechada
        sessionStorage.setItem('gestorpro_sessao', usuario.id);
        return { ok: true, usuario };
    },

    usuarioAtual() {
        const id = sessionStorage.getItem('gestorpro_sessao');
        return id ? DB.buscar('usuarios', id) || null : null;
    },

    paginaInicial(usuario) {
        return usuario.perfil === 'admin' ? 'admin.html' : 'funcionario.html';
    },

    sair() {
        sessionStorage.removeItem('gestorpro_sessao');
        location.href = 'login.html';
    },

    // Chame no começo de cada página: Auth.proteger() ou Auth.proteger('admin')
    // - sem login        -> volta para o login
    // - funcionário em página de admin -> vai para o painel do funcionário
    proteger(perfilExigido) {
        const usuario = this.usuarioAtual();
        if (!usuario) { location.replace('login.html'); return null; }
        if (perfilExigido && usuario.perfil !== perfilExigido) {
            location.replace(this.paginaInicial(usuario));
            return null;
        }
        return usuario;
    }
};