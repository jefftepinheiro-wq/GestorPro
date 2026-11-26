/* =====================================================
   GESTORPRO - MANUTENÇÕES (js/manutencoes.js)
   Exclusivo do administrador. Duas categorias:
   - preventiva: planejada (usa 'descricao', 'data' prevista e 'proxima')
   - corretiva: conserto de um problema (usa 'problema', 'data' da ocorrência,
     'prioridade', 'solucao' e 'dataConclusao')
===================================================== */

const usuario = Auth.proteger('admin');
let abaAtual = 'todas';   // 'todas' | 'preventiva' | 'corretiva'
let statusAtual = '';     // '' = todos os status

if (usuario) {
    verificarPreventivasProximas(); // gera avisos antes de desenhar o sino
    montarLayout(usuario, 'manutencoes.html', 'Manutenções');
    iniciar();
}

function iniciar() {
    document.getElementById('filtro-equip').innerHTML = '<option value="">Todos os equipamentos</option>' + opcoesEquipamento(null);

    document.querySelectorAll('.aba').forEach(botao => botao.addEventListener('click', () => {
        abaAtual = botao.dataset.aba;
        desenhar();
    }));
    ['busca', 'filtro-equip'].forEach(id => document.getElementById(id).addEventListener('input', desenhar));
    document.getElementById('btn-preventiva').addEventListener('click', () => abrirFormulario('preventiva'));
    document.getElementById('btn-corretiva').addEventListener('click', () => abrirFormulario('corretiva'));

    // Chips de status (criados no desenhar) e botões da tabela
    document.getElementById('chips').addEventListener('click', (e) => {
        const chip = e.target.closest('[data-status]');
        if (chip) { statusAtual = chip.dataset.status; desenhar(); }
    });
    const corpo = document.getElementById('tabela-corpo');
    corpo.addEventListener('click', (e) => {
        const botao = e.target.closest('[data-acao]');
        if (!botao) return;
        const id = Number(botao.dataset.id);
        if (botao.dataset.acao === 'ver') abrirDetalhes(id);
        if (botao.dataset.acao === 'editar') abrirFormulario(null, id);
        if (botao.dataset.acao === 'excluir') excluir(id);
    });
    // Troca rápida de status direto na tabela
    corpo.addEventListener('change', (e) => {
        if (!e.target.classList.contains('select-status')) return;
        const id = Number(e.target.dataset.id);
        const m = DB.buscar('manutencoes', id);
        if (e.target.value === 'concluida' && m.tipo === 'corretiva' && !m.solucao) {
            mostrarToast('Para concluir, edite a manutenção e descreva a solução aplicada.', 'erro');
            return desenhar(); // volta o select ao valor antigo
        }
        alterarStatusManutencao(id, e.target.value, usuario);
        mostrarToast('Status atualizado!', 'sucesso');
        atualizarTudo();
    });

    desenhar();
}

function atualizarTudo() {
    montarLayout(usuario, 'manutencoes.html', 'Manutenções'); // atualiza sino e contador
    desenhar();
}

// ---------- AUXILIARES ----------
function opcoesEquipamento(selecionado) {
    return DB.listar('equipamentos')
        .map(e => `<option value="${e.id}" ${e.id === selecionado ? 'selected' : ''}>${esc(e.nome)} (${esc(e.codigo)})</option>`).join('');
}
function opcoesResponsavel(selecionado) {
    return '<option value="0">Sem responsável</option>' +
        DB.listar('usuarios').map(u => `<option value="${u.id}" ${u.id === selecionado ? 'selected' : ''}>${esc(u.nome)}</option>`).join('');
}
function nomeDe(tabela, id) {
    const item = DB.buscar(tabela, id);
    return item ? item.nome : '—';
}
// Preventiva ainda não feita cuja data já passou
function estaAtrasada(m) {
    return m.tipo === 'preventiva' && m.data < dataRelativa(0) && m.status !== 'concluida' && m.status !== 'rejeitada';
}

// ---------- TABELA ----------
function desenhar() {
    const todas = DB.listar('manutencoes');
    const texto = document.getElementById('busca').value.trim().toLowerCase();
    const equipFiltro = document.getElementById('filtro-equip').value;

    // 1) filtros de busca e equipamento (valem para abas e chips)
    const base = todas.filter(m => {
        const e = DB.buscar('equipamentos', m.equipamentoId);
        const alvo = `${e ? e.nome + ' ' + e.codigo : ''} ${m.descricao} ${m.problema}`.toLowerCase();
        return (!texto || alvo.includes(texto)) && (!equipFiltro || m.equipamentoId === Number(equipFiltro));
    });

    // 2) contadores das abas
    const contar = (lista, tipo) => lista.filter(m => !tipo || m.tipo === tipo).length;
    document.querySelectorAll('.aba').forEach(botao => {
        const tipo = botao.dataset.aba === 'todas' ? null : botao.dataset.aba;
        botao.querySelector('b').textContent = contar(base, tipo);
        botao.classList.toggle('ativa', botao.dataset.aba === abaAtual);
    });

    // 3) chips de status (contam dentro da aba escolhida)
    const daAba = base.filter(m => abaAtual === 'todas' || m.tipo === abaAtual);
    document.getElementById('chips').innerHTML =
        `<button class="chip ${statusAtual === '' ? 'ativo' : ''}" data-status="">Todos <b>${daAba.length}</b></button>` +
        Object.entries(STATUS_MANUTENCAO).map(([chave, [rotulo, tom]]) => `
            <button class="chip tom-${tom} ${statusAtual === chave ? 'ativo' : ''}" data-status="${chave}">
                <span class="ponto"></span>${rotulo} <b>${daAba.filter(m => m.status === chave).length}</b>
            </button>`).join('');

    // 4) tabela
    const lista = daAba.filter(m => !statusAtual || m.status === statusAtual).sort((a, b) => b.id - a.id);
    document.getElementById('tabela-corpo').innerHTML = lista.length ? lista.map(linha).join('')
        : '<tr><td colspan="8" class="vazio">Nenhuma manutenção encontrada.</td></tr>';
}

function linha(m) {
    const e = DB.buscar('equipamentos', m.equipamentoId);
    const preventiva = m.tipo === 'preventiva';
    const opcoesStatus = Object.entries(STATUS_MANUTENCAO)
        .map(([chave, [rotulo]]) => `<option value="${chave}" ${chave === m.status ? 'selected' : ''}>${rotulo}</option>`).join('');
    return `
        <tr>
            <td><strong>${esc(e ? e.nome : 'Removido')}</strong><br><small style="color:var(--muted)">${esc(e ? e.codigo : '')}</small></td>
            <td>${etiquetaHTML({ preventiva: ['Preventiva', 'azul'], corretiva: ['Corretiva', 'amarelo'] }, m.tipo)}</td>
            <td><div class="texto-curto" title="${esc(m.problema || m.descricao)}">${esc(m.problema || m.descricao)}</div></td>
            <td class="linha-data">${formatarData(m.data)}<small>${preventiva ? 'Prevista' : 'Ocorrência'}</small>
                ${estaAtrasada(m) ? '<span class="etiqueta tom-vermelho">Atrasada</span>' : ''}</td>
            <td>${esc(nomeDe('usuarios', m.responsavelId))}</td>
            <td>${preventiva ? '—' : etiquetaHTML(PRIORIDADES, m.prioridade)}</td>
            <td><select class="select-status tom-${STATUS_MANUTENCAO[m.status][1]}" data-id="${m.id}" aria-label="Status">${opcoesStatus}</select></td>
            <td><div class="acoes">
                <button class="btn-mini" data-acao="ver" data-id="${m.id}" title="Detalhes"><i class="fa-solid fa-eye"></i></button>
                <button class="btn-mini" data-acao="editar" data-id="${m.id}" title="Editar"><i class="fa-solid fa-pen"></i></button>
                <button class="btn-mini excluir" data-acao="excluir" data-id="${m.id}" title="Excluir"><i class="fa-solid fa-trash"></i></button>
            </div></td>
        </tr>`;
}

// ---------- DETALHES ----------
function abrirDetalhes(id) {
    const m = DB.buscar('manutencoes', id);
    const e = DB.buscar('equipamentos', m.equipamentoId);
    const preventiva = m.tipo === 'preventiva';
    const campo = (rotulo, valor, larga) => `<div class="${larga ? 'col-2' : ''}"><span>${rotulo}</span><b>${valor || '—'}</b></div>`;

    abrirModal(`
        <h2>${preventiva ? 'Manutenção preventiva' : 'Manutenção corretiva'} #${m.id}</h2>
        <p style="margin-bottom:18px">${etiquetaHTML(STATUS_MANUTENCAO, m.status)}
            ${!preventiva ? etiquetaHTML(PRIORIDADES, m.prioridade) : ''}
            ${estaAtrasada(m) ? '<span class="etiqueta tom-vermelho">Atrasada</span>' : ''}</p>
        <div class="detalhes">
            ${campo('Equipamento', e ? esc(e.nome) + ' (' + esc(e.codigo) + ')' : '')}
            ${campo('Responsável', esc(nomeDe('usuarios', m.responsavelId)))}
            ${preventiva ? campo('Descrição', esc(m.descricao), true) : campo('Problema encontrado', esc(m.problema), true)}
            ${campo(preventiva ? 'Data prevista' : 'Data da ocorrência', formatarData(m.data))}
            ${preventiva ? campo('Próxima manutenção', m.proxima ? formatarData(m.proxima) : '') : campo('Data de conclusão', m.dataConclusao ? formatarData(m.dataConclusao) : '')}
            ${!preventiva ? campo('Solução aplicada', esc(m.solucao), true) : ''}
            ${m.solicitanteId ? campo('Solicitada por', esc(nomeDe('usuarios', m.solicitanteId))) : ''}
            ${campo('Observações', esc(m.observacoes), true)}
        </div>
        <div class="modal-acoes"><button class="btn btn-ghost" id="modal-fechar">Fechar</button></div>`);
    document.getElementById('modal-fechar').addEventListener('click', fecharModal);
}

// ---------- FORMULÁRIO (nova / editar) ----------
// Nova: abrirFormulario('preventiva') ou ('corretiva'). Editar: abrirFormulario(null, id)
function abrirFormulario(tipo, id) {
    const antiga = id ? DB.buscar('manutencoes', id) : null;
    const m = antiga || {
        tipo, equipamentoId: null, descricao: '', problema: '', data: '', responsavelId: null,
        prioridade: 'media', proxima: '', solucao: '', dataConclusao: '', observacoes: '', status: 'pendente'
    };
    const preventiva = m.tipo === 'preventiva';

    abrirModal(`
        <h2>${id ? 'Editar' : 'Nova'} manutenção ${preventiva ? 'preventiva' : 'corretiva'}</h2>
        <form id="form-manut" novalidate>
            <div class="form-grade">
                <div class="campo"><label for="f-equip">${preventiva ? 'Equipamento *' : 'Equipamento afetado *'}</label>
                    <select id="f-equip">${opcoesEquipamento(m.equipamentoId)}</select></div>
                <div class="campo"><label for="f-resp">Responsável</label>
                    <select id="f-resp">${opcoesResponsavel(m.responsavelId)}</select></div>

                ${preventiva ? `
                <div class="campo col-2"><label for="f-desc">Descrição da manutenção *</label>
                    <input id="f-desc" value="${esc(m.descricao)}" placeholder="Ex.: Lubrificação e troca de filtros"></div>
                <div class="campo"><label for="f-data">Data prevista *</label>
                    <input type="date" id="f-data" value="${esc(m.data)}"></div>
                <div class="campo"><label for="f-proxima">Próxima manutenção</label>
                    <input type="date" id="f-proxima" value="${esc(m.proxima)}"></div>` : `
                <div class="campo col-2"><label for="f-problema">Problema encontrado *</label>
                    <input id="f-problema" value="${esc(m.problema)}" placeholder="Ex.: Vazamento de óleo"></div>
                <div class="campo"><label for="f-data">Data da ocorrência *</label>
                    <input type="date" id="f-data" value="${esc(m.data)}"></div>
                <div class="campo"><label for="f-prioridade">Nível de prioridade</label>
                    <select id="f-prioridade">${Object.entries(PRIORIDADES).map(([chave, [rotulo]]) =>
        `<option value="${chave}" ${chave === m.prioridade ? 'selected' : ''}>${rotulo}</option>`).join('')}</select></div>
                <div class="campo col-2"><label for="f-solucao">Solução aplicada</label>
                    <input id="f-solucao" value="${esc(m.solucao)}" placeholder="Preencha ao concluir"></div>
                <div class="campo"><label for="f-conclusao">Data de conclusão</label>
                    <input type="date" id="f-conclusao" value="${esc(m.dataConclusao)}"></div>`}

                <div class="campo"><label for="f-status">Status</label>
                    <select id="f-status">${Object.entries(STATUS_MANUTENCAO).map(([chave, [rotulo]]) =>
            `<option value="${chave}" ${chave === m.status ? 'selected' : ''}>${rotulo}</option>`).join('')}</select></div>
                <div class="campo col-2"><label for="f-obs">Observações</label>
                    <textarea id="f-obs">${esc(m.observacoes)}</textarea></div>
            </div>
            <div class="modal-acoes">
                <button type="button" class="btn btn-ghost" id="modal-cancelar">Cancelar</button>
                <button type="submit" class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i> Salvar</button>
            </div>
        </form>`, '680px');

    document.getElementById('modal-cancelar').addEventListener('click', fecharModal);
    document.getElementById('form-manut').addEventListener('submit', (ev) => {
        ev.preventDefault();
        salvar(m.tipo, antiga);
    });
}

function salvar(tipo, antiga) {
    const valor = (campo) => document.getElementById(campo)?.value.trim() ?? '';
    const preventiva = tipo === 'preventiva';
    const dados = {
        tipo,
        equipamentoId: Number(valor('f-equip')),
        responsavelId: Number(valor('f-resp')) || null,
        status: valor('f-status'),
        observacoes: valor('f-obs'),
        data: valor('f-data'),
        descricao: preventiva ? valor('f-desc') : '',
        problema: preventiva ? '' : valor('f-problema'),
        proxima: preventiva ? valor('f-proxima') : '',
        prioridade: preventiva ? 'media' : valor('f-prioridade'),
        solucao: preventiva ? '' : valor('f-solucao'),
        dataConclusao: preventiva ? '' : valor('f-conclusao')
    };

    // Validações
    if (!dados.equipamentoId) return mostrarToast('Cadastre um equipamento antes de criar manutenções.', 'erro');
    if (preventiva && !dados.descricao) return mostrarToast('Descreva a manutenção.', 'erro');
    if (!preventiva && !dados.problema) return mostrarToast('Descreva o problema encontrado.', 'erro');
    if (!dados.data) return mostrarToast(preventiva ? 'Informe a data prevista.' : 'Informe a data da ocorrência.', 'erro');
    if (preventiva && dados.proxima && dados.proxima <= dados.data) return mostrarToast('A próxima manutenção deve ser depois da data prevista.', 'erro');
    if (!preventiva && dados.status === 'concluida' && !dados.solucao) return mostrarToast('Descreva a solução aplicada para concluir.', 'erro');
    if (!preventiva && dados.dataConclusao && dados.dataConclusao < dados.data) return mostrarToast('A conclusão não pode ser antes da ocorrência.', 'erro');
    if (dados.status === 'concluida' && !dados.dataConclusao) dados.dataConclusao = dataRelativa(0);

    if (antiga) {
        const salva = DB.atualizar('manutencoes', antiga.id, dados);
        if (salva.status !== antiga.status) aplicarEfeitos(salva, usuario);
        else registrarAtividade(`${usuario.nome} editou uma manutenção de ${nomeDe('equipamentos', salva.equipamentoId)}.`, 'pen');
        mostrarToast('Manutenção atualizada!', 'sucesso');
    } else {
        dados.solicitanteId = null; // criada pelo administrador, não por uma solicitação
        aplicarEfeitos(DB.adicionar('manutencoes', dados), usuario);
        mostrarToast('Manutenção cadastrada!', 'sucesso');
    }
    fecharModal();
    atualizarTudo();
}

// ---------- EXCLUIR ----------
function excluir(id) {
    const m = DB.buscar('manutencoes', id);
    confirmarModal('Excluir manutenção',
        `Excluir a manutenção de "${nomeDe('equipamentos', m.equipamentoId)}"? Ela também some do histórico do equipamento.`,
        () => {
            DB.remover('manutencoes', id);
            registrarAtividade(`${usuario.nome} excluiu uma manutenção de ${nomeDe('equipamentos', m.equipamentoId)}.`, 'trash');
            mostrarToast('Manutenção excluída.', 'info');
            atualizarTudo();
        });
}