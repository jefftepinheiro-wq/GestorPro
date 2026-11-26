/* =====================================================
   GESTORPRO - SETORES (js/setores.js)
   Exclusivo do administrador. Funcionários e equipamentos guardam
   o id do setor (setorId). Um setor em uso NÃO pode ser excluído,
   para ninguém ficar "sem setor".
===================================================== */

const usuario = Auth.proteger('admin');

if (usuario) {
    montarLayout(usuario, 'setores.html', 'Setores');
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

function funcionariosDo(id) { return DB.listar('usuarios').filter(u => u.setorId === id); }
function equipamentosDo(id) { return DB.listar('equipamentos').filter(e => e.setorId === id); }

function desenhar() {
    const setores = DB.listar('setores');
    document.getElementById('tabela-corpo').innerHTML = setores.length ? setores.map(s => `
        <tr>
            <td><strong>${esc(s.nome)}</strong></td>
            <td><div class="texto-curto" title="${esc(s.descricao)}">${esc(s.descricao) || '—'}</div></td>
            <td>${funcionariosDo(s.id).length}</td>
            <td>${equipamentosDo(s.id).length}</td>
            <td><div class="acoes">
                <button class="btn-mini" data-acao="ver" data-id="${s.id}" title="Consultar"><i class="fa-solid fa-eye"></i></button>
                <button class="btn-mini" data-acao="editar" data-id="${s.id}" title="Editar"><i class="fa-solid fa-pen"></i></button>
                <button class="btn-mini excluir" data-acao="excluir" data-id="${s.id}" title="Excluir"><i class="fa-solid fa-trash"></i></button>
            </div></td>
        </tr>`).join('')
        : '<tr><td colspan="5" class="vazio">Nenhum setor cadastrado.</td></tr>';
}

// ---------- CONSULTAR ----------
function abrirDetalhes(id) {
    const s = DB.buscar('setores', id);
    const pessoas = funcionariosDo(id), maquinas = equipamentosDo(id);
    abrirModal(`
        <h2>${esc(s.nome)}</h2>
        <p class="modal-texto">${esc(s.descricao) || 'Sem descrição.'}</p>
        <h3 class="secao-titulo">Funcionários (${pessoas.length})</h3>
        <ul class="lista-simples">${pessoas.length ? pessoas.map(u => `<li>${esc(u.nome)} <small>${esc(u.cargo)}</small></li>`).join('') : '<li><small>Nenhum funcionário.</small></li>'}</ul>
        <h3 class="secao-titulo" style="margin-top:18px">Equipamentos (${maquinas.length})</h3>
        <ul class="lista-simples">${maquinas.length ? maquinas.map(e => `<li>${esc(e.nome)} <small>${esc(e.codigo)}</small></li>`).join('') : '<li><small>Nenhum equipamento.</small></li>'}</ul>
        <div class="modal-acoes"><button class="btn btn-ghost" id="modal-fechar">Fechar</button></div>`, '520px');
    document.getElementById('modal-fechar').addEventListener('click', fecharModal);
}

// ---------- CADASTRAR / EDITAR ----------
function abrirFormulario(id) {
    const s = id ? DB.buscar('setores', id) : { nome: '', descricao: '' };
    abrirModal(`
        <h2>${id ? 'Editar setor' : 'Novo setor'}</h2>
        <form id="form-setor" novalidate>
            <div class="form-grade">
                <div class="campo col-2"><label for="f-nome">Nome do setor *</label>
                    <input id="f-nome" value="${esc(s.nome)}" placeholder="Ex.: Qualidade"></div>
                <div class="campo col-2"><label for="f-desc">Descrição</label>
                    <textarea id="f-desc" placeholder="O que este setor faz?">${esc(s.descricao)}</textarea></div>
            </div>
            <div class="modal-acoes">
                <button type="button" class="btn btn-ghost" id="modal-cancelar">Cancelar</button>
                <button type="submit" class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i> Salvar</button>
            </div>
        </form>`, '480px');
    document.getElementById('modal-cancelar').addEventListener('click', fecharModal);
    document.getElementById('form-setor').addEventListener('submit', (ev) => { ev.preventDefault(); salvar(id); });
}

function salvar(id) {
    const nome = document.getElementById('f-nome').value.trim();
    const descricao = document.getElementById('f-desc').value.trim();
    if (!nome) return mostrarToast('Informe o nome do setor.', 'erro');
    if (DB.listar('setores').some(s => s.nome.toLowerCase() === nome.toLowerCase() && s.id !== id)) {
        return mostrarToast('Já existe um setor com esse nome.', 'erro');
    }
    if (id) {
        DB.atualizar('setores', id, { nome, descricao });
        registrarAtividade(`${usuario.nome} editou o setor ${nome}.`, 'pen');
        mostrarToast('Setor atualizado!', 'sucesso');
    } else {
        DB.adicionar('setores', { nome, descricao });
        registrarAtividade(`${usuario.nome} cadastrou o setor ${nome}.`, 'sitemap');
        mostrarToast('Setor cadastrado!', 'sucesso');
    }
    fecharModal();
    desenhar();
}

// ---------- EXCLUIR ----------
function excluir(id) {
    const s = DB.buscar('setores', id);
    const pessoas = funcionariosDo(id).length, maquinas = equipamentosDo(id).length;
    if (pessoas || maquinas) {
        return mostrarToast(`"${s.nome}" está em uso (${pessoas} funcionários, ${maquinas} equipamentos). Mude-os de setor antes de excluir.`, 'erro');
    }
    confirmarModal('Excluir setor', `Excluir o setor "${s.nome}"?`, () => {
        DB.remover('setores', id);
        registrarAtividade(`${usuario.nome} excluiu o setor ${s.nome}.`, 'trash');
        mostrarToast('Setor excluído.', 'info');
        desenhar();
    });
}