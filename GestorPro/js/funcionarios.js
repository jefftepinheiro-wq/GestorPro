/* =====================================================
   GESTORPRO - FUNCIONÁRIOS (js/funcionarios.js)
   Exclusivo do administrador. Cada funcionário também é um
   "usuário" do sistema (tem e-mail, senha e tipo de acesso).
===================================================== */

const usuario = Auth.proteger('admin');
// Declarado ANTES do código que desenha a tabela (const só existe depois da linha em que é declarada)
const ACESSO = { admin: ['Administrador', 'azul'], funcionario: ['Funcionário', 'cinza'] };

if (usuario) {
    montarLayout(usuario, 'funcionarios.html', 'Funcionários');
    document.getElementById('filtro-setor').innerHTML = '<option value="">Todos os setores</option>' + opcoesSetor(null, false);
    ['busca', 'filtro-setor'].forEach(id => document.getElementById(id).addEventListener('input', desenhar));
    document.getElementById('btn-novo').addEventListener('click', () => abrirFormulario());
    document.getElementById('tabela-corpo').addEventListener('click', (e) => {
        const botao = e.target.closest('[data-acao]');
        if (!botao) return;
        const id = Number(botao.dataset.id);
        if (botao.dataset.acao === 'ver') abrirDetalhes(id);
        if (botao.dataset.acao === 'editar') abrirFormulario(id);
        if (botao.dataset.acao === 'excluir') excluir(id);
    });
    desenhar();
}

function opcoesSetor(selecionado) {
    return DB.listar('setores').map(s => `<option value="${s.id}" ${s.id === selecionado ? 'selected' : ''}>${esc(s.nome)}</option>`).join('');
}
function nomeDe(tabela, id) {
    const item = DB.buscar(tabela, id);
    return item ? item.nome : '—';
}
function iniciais(nome) {
    return nome.split(' ').map(p => p[0]).join('').substring(0, 2).toUpperCase();
}

// ---------- TABELA ----------
function desenhar() {
    const texto = document.getElementById('busca').value.trim().toLowerCase();
    const setor = document.getElementById('filtro-setor').value;
    const lista = DB.listar('usuarios').filter(u =>
        (!texto || `${u.nome} ${u.email} ${u.cargo}`.toLowerCase().includes(texto)) &&
        (!setor || u.setorId === Number(setor)));

    document.getElementById('contagem').textContent = `${lista.length} pessoa${lista.length === 1 ? '' : 's'} encontrada${lista.length === 1 ? '' : 's'}`;
    document.getElementById('tabela-corpo').innerHTML = lista.length ? lista.map(u => {
        const eu = u.id === usuario.id;
        return `
        <tr>
            <td><div class="celula-equip"><div class="avatar avatar-pequeno">${esc(iniciais(u.nome))}</div>
                <div><strong>${esc(u.nome)}${eu ? ' (você)' : ''}</strong><small>${esc(u.email)}</small></div></div></td>
            <td>${esc(u.cargo)}</td>
            <td>${esc(nomeDe('setores', u.setorId))}</td>
            <td>${etiquetaHTML(ACESSO, u.perfil)}</td>
            <td>${formatarData(u.criadoEm)}</td>
            <td><div class="acoes">
                <button class="btn-mini" data-acao="ver" data-id="${u.id}" title="Consultar"><i class="fa-solid fa-eye"></i></button>
                <button class="btn-mini" data-acao="editar" data-id="${u.id}" title="Editar"><i class="fa-solid fa-pen"></i></button>
                <button class="btn-mini excluir" data-acao="excluir" data-id="${u.id}" title="Excluir" ${eu ? 'disabled style="opacity:.35;cursor:not-allowed"' : ''}><i class="fa-solid fa-trash"></i></button>
            </div></td>
        </tr>`;
    }).join('') : '<tr><td colspan="6" class="vazio">Nenhum funcionário encontrado.</td></tr>';
}

// ---------- CONSULTAR ----------
function abrirDetalhes(id) {
    const u = DB.buscar('usuarios', id);
    const equipamentos = DB.listar('equipamentos').filter(e => e.responsavelId === id);
    const solicitacoes = DB.listar('manutencoes').filter(m => m.solicitanteId === id).length;
    const campo = (rotulo, valor) => `<div><span>${rotulo}</span><b>${valor || '—'}</b></div>`;

    abrirModal(`
        <div class="detalhe-topo"><div class="avatar avatar-grande">${esc(iniciais(u.nome))}</div>
            <div><h2>${esc(u.nome)}</h2>${etiquetaHTML(ACESSO, u.perfil)}</div></div>
        <div class="detalhes">
            ${campo('E-mail', esc(u.email))}
            ${campo('Telefone', esc(u.telefone))}
            ${campo('Cargo', esc(u.cargo))}
            ${campo('Setor', esc(nomeDe('setores', u.setorId)))}
            ${campo('Data de cadastro', formatarData(u.criadoEm))}
            ${campo('Solicitações feitas', solicitacoes)}
        </div>
        <h3 class="historico-titulo">Equipamentos sob responsabilidade (${equipamentos.length})</h3>
        <ul class="lista-simples">
            ${equipamentos.length ? equipamentos.map(e => `<li>${esc(e.nome)} <small>${esc(e.codigo)}</small></li>`).join('') : '<li><small>Nenhum equipamento.</small></li>'}
        </ul>
        <div class="modal-acoes"><button class="btn btn-ghost" id="modal-fechar">Fechar</button></div>`, '560px');
    document.getElementById('modal-fechar').addEventListener('click', fecharModal);
}

// ---------- CADASTRAR / EDITAR ----------
function abrirFormulario(id) {
    const u = id ? DB.buscar('usuarios', id) : { nome: '', email: '', telefone: '', cargo: '', setorId: null, perfil: 'funcionario' };
    const eu = id === usuario.id; // o admin não pode tirar o próprio acesso de administrador

    abrirModal(`
        <h2>${id ? 'Editar funcionário' : 'Novo funcionário'}</h2>
        <form id="form-func" novalidate>
            <div class="form-grade">
                <div class="campo col-2"><label for="f-nome">Nome completo *</label><input id="f-nome" value="${esc(u.nome)}"></div>
                <div class="campo"><label for="f-email">E-mail *</label><input type="email" id="f-email" value="${esc(u.email)}"></div>
                <div class="campo"><label for="f-tel">Telefone</label><input id="f-tel" value="${esc(u.telefone)}" placeholder="(00) 00000-0000"></div>
                <div class="campo"><label for="f-cargo">Cargo *</label><input id="f-cargo" value="${esc(u.cargo)}"></div>
                <div class="campo"><label for="f-setor">Setor *</label><select id="f-setor">${opcoesSetor(u.setorId)}</select></div>
                <div class="campo"><label for="f-perfil">Tipo de acesso</label>
                    <select id="f-perfil" ${eu ? 'disabled' : ''}>
                        <option value="funcionario" ${u.perfil === 'funcionario' ? 'selected' : ''}>Funcionário</option>
                        <option value="admin" ${u.perfil === 'admin' ? 'selected' : ''}>Administrador</option>
                    </select></div>
                <div class="campo"><label for="f-senha">${id ? 'Nova senha' : 'Senha *'}</label>
                    <input type="password" id="f-senha" placeholder="${id ? 'Deixe em branco para manter' : 'Mínimo de 4 caracteres'}"></div>
            </div>
            <div class="modal-acoes">
                <button type="button" class="btn btn-ghost" id="modal-cancelar">Cancelar</button>
                <button type="submit" class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i> Salvar</button>
            </div>
        </form>`);
    document.getElementById('modal-cancelar').addEventListener('click', fecharModal);
    document.getElementById('form-func').addEventListener('submit', (ev) => { ev.preventDefault(); salvar(id); });
}

function salvar(id) {
    const valor = (campo) => document.getElementById(campo).value.trim();
    const dados = {
        nome: valor('f-nome'), email: valor('f-email').toLowerCase(), telefone: valor('f-tel'),
        cargo: valor('f-cargo'), setorId: Number(valor('f-setor'))
    };
    const senha = document.getElementById('f-senha').value;

    if (!dados.nome) return mostrarToast('Informe o nome completo.', 'erro');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email)) return mostrarToast('Digite um e-mail válido.', 'erro');
    if (DB.listar('usuarios').some(u => u.email === dados.email && u.id !== id)) return mostrarToast('Este e-mail já está cadastrado.', 'erro');
    if (!dados.cargo) return mostrarToast('Informe o cargo.', 'erro');
    if (!dados.setorId) return mostrarToast('Cadastre um setor antes de adicionar funcionários.', 'erro');
    if (!id && senha.length < 4) return mostrarToast('A senha precisa ter pelo menos 4 caracteres.', 'erro');
    if (id && senha && senha.length < 4) return mostrarToast('A nova senha precisa ter pelo menos 4 caracteres.', 'erro');

    if (id) {
        if (senha) dados.senha = senha;
        if (id !== usuario.id) dados.perfil = valor('f-perfil');
        DB.atualizar('usuarios', id, dados);
        registrarAtividade(`${usuario.nome} editou os dados de ${dados.nome}.`, 'user-pen');
        mostrarToast('Funcionário atualizado!', 'sucesso');
    } else {
        DB.adicionar('usuarios', { ...dados, senha, perfil: valor('f-perfil'), criadoEm: dataRelativa(0) });
        registrarAtividade(`${usuario.nome} cadastrou o funcionário ${dados.nome}.`, 'user-plus');
        mostrarToast('Funcionário cadastrado!', 'sucesso');
    }
    fecharModal();
    desenhar();
}

// ---------- EXCLUIR ----------
function excluir(id) {
    if (id === usuario.id) return mostrarToast('Você não pode excluir a sua própria conta.', 'erro');
    const u = DB.buscar('usuarios', id);
    const equipamentos = DB.listar('equipamentos').filter(e => e.responsavelId === id);
    confirmarModal('Excluir funcionário',
        `Excluir ${u.nome}? ${equipamentos.length ? `Os ${equipamentos.length} equipamentos dele ficarão sem responsável. ` : ''}As solicitações já feitas continuam no histórico.`,
        () => {
            equipamentos.forEach(e => DB.atualizar('equipamentos', e.id, { responsavelId: null }));
            DB.listar('manutencoes').filter(m => m.responsavelId === id).forEach(m => DB.atualizar('manutencoes', m.id, { responsavelId: null }));
            DB.listar('notificacoes').filter(n => n.destino === id).forEach(n => DB.remover('notificacoes', n.id));
            DB.remover('usuarios', id);
            registrarAtividade(`${usuario.nome} excluiu o funcionário ${u.nome}.`, 'user-minus');
            mostrarToast('Funcionário excluído.', 'info');
            desenhar();
        });
}