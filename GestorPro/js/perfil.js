/* =====================================================
   GESTORPRO - PERFIL (js/perfil.js)
   Qualquer usuário logado edita o próprio nome, telefone e senha.
   E-mail, cargo, setor e tipo de acesso só o administrador altera.
===================================================== */

const usuario = Auth.proteger();

if (usuario) {
    montarLayout(usuario, 'perfil.html', 'Meu perfil');
    preencher();
    document.getElementById('form-perfil').addEventListener('submit', salvarDados);
    document.getElementById('form-senha').addEventListener('submit', alterarSenha);
}

function preencher() {
    const atual = Auth.usuarioAtual(); // pega os dados mais novos
    const setor = DB.buscar('setores', atual.setorId);
    const acesso = atual.perfil === 'admin' ? 'Administrador' : 'Funcionário';

    document.getElementById('perfil-avatar').textContent = atual.nome.split(' ').map(p => p[0]).join('').substring(0, 2).toUpperCase();
    document.getElementById('perfil-nome').textContent = atual.nome;
    document.getElementById('perfil-resumo').textContent = `${atual.cargo} · ${setor ? setor.nome : 'Sem setor'}`;
    document.getElementById('perfil-etiqueta').innerHTML = etiquetaHTML({ a: [acesso, atual.perfil === 'admin' ? 'azul' : 'cinza'] }, 'a');

    document.getElementById('p-nome').value = atual.nome;
    document.getElementById('p-tel').value = atual.telefone;
    document.getElementById('p-email').value = atual.email;
    document.getElementById('p-cargo').value = atual.cargo;
    document.getElementById('p-setor').value = setor ? setor.nome : '—';
    document.getElementById('p-acesso').value = acesso;
}

function salvarDados(e) {
    e.preventDefault();
    const nome = document.getElementById('p-nome').value.trim();
    const telefone = document.getElementById('p-tel').value.trim();
    if (!nome) return mostrarToast('O nome não pode ficar vazio.', 'erro');

    DB.atualizar('usuarios', usuario.id, { nome, telefone });
    registrarAtividade(`${nome} atualizou o próprio perfil.`, 'user-pen');
    montarLayout(Auth.usuarioAtual(), 'perfil.html', 'Meu perfil'); // atualiza o nome no topo
    preencher();
    mostrarToast('Perfil atualizado!', 'sucesso');
}

function alterarSenha(e) {
    e.preventDefault();
    const atual = document.getElementById('s-atual').value;
    const nova = document.getElementById('s-nova').value;
    const confirma = document.getElementById('s-confirma').value;

    if (atual !== Auth.usuarioAtual().senha) return mostrarToast('A senha atual está incorreta.', 'erro');
    if (nova.length < 4) return mostrarToast('A nova senha precisa ter pelo menos 4 caracteres.', 'erro');
    if (nova !== confirma) return mostrarToast('A confirmação não é igual à nova senha.', 'erro');

    DB.atualizar('usuarios', usuario.id, { senha: nova });
    e.target.reset();
    mostrarToast('Senha alterada com sucesso!', 'sucesso');
}