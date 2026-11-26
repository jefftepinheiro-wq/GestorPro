/* =====================================================
   GESTORPRO - SOLICITAÇÕES (ADMINISTRADOR) (js/solicitacoes.js)
   Mostra as manutenções que foram pedidas por funcionários
   (solicitanteId preenchido). O administrador pode aprovar, rejeitar,
   alterar o status e encaminhar para manutenção.
===================================================== */

const usuario = Auth.proteger('admin');
let statusAtual = 'solicitada'; // abre mostrando o que aguarda aprovação

if (usuario) {
    montarLayout(usuario, 'solicitacoes.html', 'Solicitações');

    document.getElementById('busca').addEventListener('input', desenhar);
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
        if (botao.dataset.acao === 'aprovar') aprovar(id);
        if (botao.dataset.acao === 'rejeitar') abrirRejeicao(id);
        if (botao.dataset.acao === 'encaminhar') abrirEncaminhamento(id);
    });
    // Alterar o status direto pela tabela
    corpo.addEventListener('change', (e) => {
        if (!e.target.classList.contains('select-status')) return;
        const id = Number(e.target.dataset.id);
        const m = DB.buscar('manutencoes', id);
        if (e.target.value === 'concluida' && !m.solucao) {
            mostrarToast('Para concluir, descreva a solução aplicada na página Manutenções.', 'erro');
            return desenhar();
        }
        alterarStatusManutencao(id, e.target.value, usuario);
        mostrarToast('Status atualizado!', 'sucesso');
        atualizarTudo();
    });

    desenhar();
}

function atualizarTudo() {
    montarLayout(usuario, 'solicitacoes.html', 'Solicitações'); // atualiza sino e contador do menu
    desenhar();
}
function nomeDe(tabela, id) {
    const item = DB.buscar(tabela, id);
    return item ? item.nome : '—';
}

// ---------- TABELA ----------
function desenhar() {
    const texto = document.getElementById('busca').value.trim().toLowerCase();
    const todas = DB.listar('manutencoes').filter(m => m.solicitanteId);

    const base = todas.filter(m => {
        const e = DB.buscar('equipamentos', m.equipamentoId);
        const alvo = `${e ? e.nome + ' ' + e.codigo : ''} ${nomeDe('usuarios', m.solicitanteId)} ${m.problema}`.toLowerCase();
        return !texto || alvo.includes(texto);
    });

    document.getElementById('chips').innerHTML =
        `<button class="chip ${statusAtual === '' ? 'ativo' : ''}" data-status="">Todas <b>${base.length}</b></button>` +
        Object.entries(STATUS_MANUTENCAO).map(([chave, [rotulo, tom]]) => `
            <button class="chip tom-${tom} ${statusAtual === chave ? 'ativo' : ''}" data-status="${chave}">
                <span class="ponto"></span>${rotulo} <b>${base.filter(m => m.status === chave).length}</b>
            </button>`).join('');

    const lista = base.filter(m => !statusAtual || m.status === statusAtual).sort((a, b) => b.id - a.id);
    document.getElementById('tabela-corpo').innerHTML = lista.length ? lista.map(linha).join('')
        : '<tr><td colspan="7" class="vazio">Nenhuma solicitação nesta situação.</td></tr>';
}

function linha(m) {
    const opcoesStatus = Object.entries(STATUS_MANUTENCAO)
        .map(([chave, [rotulo]]) => `<option value="${chave}" ${chave === m.status ? 'selected' : ''}>${rotulo}</option>`).join('');
    const analisar = m.status === 'solicitada' || m.status === 'pendente';
    return `
        <tr>
            <td><strong>${esc(nomeDe('equipamentos', m.equipamentoId))}</strong></td>
            <td>${esc(nomeDe('usuarios', m.solicitanteId))}</td>
            <td><div class="texto-curto" title="${esc(m.problema)}">${esc(m.problema)}</div></td>
            <td>${etiquetaHTML(PRIORIDADES, m.prioridade)}</td>
            <td>${formatarData(m.data)}</td>
            <td><select class="select-status tom-${STATUS_MANUTENCAO[m.status][1]}" data-id="${m.id}" aria-label="Status">${opcoesStatus}</select></td>
            <td><div class="acoes-texto">
                <button class="btn-mini" data-acao="ver" data-id="${m.id}" title="Detalhes"><i class="fa-solid fa-eye"></i></button>
                ${analisar ? `<button class="btn btn-pequeno btn-sucesso" data-acao="aprovar" data-id="${m.id}">Aprovar</button>` : ''}
                ${m.status === 'aprovada' ? `<button class="btn btn-pequeno btn-primary" data-acao="encaminhar" data-id="${m.id}">Encaminhar</button>` : ''}
                ${analisar || m.status === 'aprovada' ? `<button class="btn btn-pequeno btn-rejeitar" data-acao="rejeitar" data-id="${m.id}">Rejeitar</button>` : ''}
            </div></td>
        </tr>`;
}

// ---------- AÇÕES ----------
function aprovar(id) {
    alterarStatusManutencao(id, 'aprovada', usuario); // avisa o funcionário (regras.js)
    mostrarToast('Solicitação aprovada! Agora você pode encaminhá-la para manutenção.', 'sucesso');
    atualizarTudo();
}

function abrirRejeicao(id) {
    abrirModal(`
        <h2>Rejeitar solicitação</h2>
        <p class="modal-texto">Explique o motivo para o funcionário entender a decisão.</p>
        <div class="campo"><label for="f-motivo">Motivo da rejeição</label>
            <textarea id="f-motivo" placeholder="Ex.: Já existe uma manutenção em andamento para esta máquina."></textarea></div>
        <div class="modal-acoes">
            <button class="btn btn-ghost" id="modal-cancelar">Cancelar</button>
            <button class="btn btn-perigo" id="modal-confirmar">Rejeitar</button>
        </div>`, '480px');
    document.getElementById('modal-cancelar').addEventListener('click', fecharModal);
    document.getElementById('modal-confirmar').addEventListener('click', () => {
        DB.atualizar('manutencoes', id, { motivoRejeicao: document.getElementById('f-motivo').value.trim() });
        alterarStatusManutencao(id, 'rejeitada', usuario);
        fecharModal();
        mostrarToast('Solicitação rejeitada.', 'info');
        atualizarTudo();
    });
}

// Encaminhar = escolher quem fará o serviço e colocar a manutenção "Em andamento"
function abrirEncaminhamento(id) {
    const m = DB.buscar('manutencoes', id);
    abrirModal(`
        <h2>Encaminhar para manutenção</h2>
        <p class="modal-texto">Escolha o responsável. A manutenção passa para "Em andamento" e o equipamento fica "Em manutenção".</p>
        <div class="campo"><label for="f-resp">Responsável pela manutenção *</label>
            <select id="f-resp">${DB.listar('usuarios').map(u =>
                `<option value="${u.id}" ${u.id === m.responsavelId ? 'selected' : ''}>${esc(u.nome)} — ${esc(u.cargo)}</option>`).join('')}</select></div>
        <div class="modal-acoes">
            <button class="btn btn-ghost" id="modal-cancelar">Cancelar</button>
            <button class="btn btn-primary" id="modal-confirmar"><i class="fa-solid fa-wrench"></i> Encaminhar</button>
        </div>`, '480px');
    document.getElementById('modal-cancelar').addEventListener('click', fecharModal);
    document.getElementById('modal-confirmar').addEventListener('click', () => {
        const responsavelId = Number(document.getElementById('f-resp').value);
        DB.atualizar('manutencoes', id, { responsavelId });
        alterarStatusManutencao(id, 'andamento', usuario);
        if (responsavelId !== usuario.id) {
            notificar(responsavelId, `Você foi designado(a) para a manutenção de ${nomeDe('equipamentos', m.equipamentoId)}.`, 'info');
        }
        fecharModal();
        mostrarToast('Solicitação encaminhada para manutenção!', 'sucesso');
        atualizarTudo();
    });
}

// ---------- DETALHES ----------
function abrirDetalhes(id) {
    const m = DB.buscar('manutencoes', id);
    const campo = (rotulo, valor, larga) => `<div class="${larga ? 'col-2' : ''}"><span>${rotulo}</span><b>${valor || '—'}</b></div>`;
    const solicitante = DB.buscar('usuarios', m.solicitanteId);
    const setor = solicitante ? nomeDe('setores', solicitante.setorId) : '—';

    abrirModal(`
        <h2>Solicitação #${m.id}</h2>
        ${andamentoHTML(m.status)}
        ${m.status === 'rejeitada' ? `<div class="caixa-motivo"><b>Motivo da rejeição:</b> ${esc(m.motivoRejeicao) || 'Não informado.'}</div>` : ''}
        <div class="detalhes">
            ${campo('Equipamento', esc(nomeDe('equipamentos', m.equipamentoId)))}
            ${campo('Urgência', PRIORIDADES[m.prioridade][0])}
            ${campo('Solicitante', esc(nomeDe('usuarios', m.solicitanteId)))}
            ${campo('Setor do solicitante', esc(setor))}
            ${campo('Problema', esc(m.problema), true)}
            ${campo('Data da ocorrência', formatarData(m.data))}
            ${campo('Responsável pela manutenção', m.responsavelId ? esc(nomeDe('usuarios', m.responsavelId)) : 'Não definido')}
            ${campo('Observações do funcionário', esc(m.observacoes), true)}
        </div>
        <div class="modal-acoes"><button class="btn btn-ghost" id="modal-fechar">Fechar</button></div>`);
    document.getElementById('modal-fechar').addEventListener('click', fecharModal);
}