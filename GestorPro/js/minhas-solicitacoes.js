/* =====================================================
   GESTORPRO - MINHAS SOLICITAÇÕES (js/minhas-solicitacoes.js)
   O funcionário vê SOMENTE as solicitações feitas por ele
   (solicitanteId igual ao id dele) e acompanha o andamento.
===================================================== */

const usuario = Auth.proteger('funcionario');
let statusAtual = '';

if (usuario) {
    montarLayout(usuario, 'minhas-solicitacoes.html', 'Minhas solicitações');

    document.getElementById('chips').addEventListener('click', (e) => {
        const chip = e.target.closest('[data-status]');
        if (chip) { statusAtual = chip.dataset.status; desenhar(); }
    });
    document.getElementById('tabela-corpo').addEventListener('click', (e) => {
        const botao = e.target.closest('[data-id]');
        if (botao) abrirDetalhes(Number(botao.dataset.id));
    });
    desenhar();
}

function minhas() {
    return DB.listar('manutencoes').filter(m => m.solicitanteId === usuario.id).sort((a, b) => b.id - a.id);
}
function nomeDe(tabela, id) {
    const item = DB.buscar(tabela, id);
    return item ? item.nome : '—';
}

function desenhar() {
    const todas = minhas();
    document.getElementById('chips').innerHTML =
        `<button class="chip ${statusAtual === '' ? 'ativo' : ''}" data-status="">Todas <b>${todas.length}</b></button>` +
        Object.entries(STATUS_MANUTENCAO).map(([chave, [rotulo, tom]]) => `
            <button class="chip tom-${tom} ${statusAtual === chave ? 'ativo' : ''}" data-status="${chave}">
                <span class="ponto"></span>${rotulo} <b>${todas.filter(m => m.status === chave).length}</b>
            </button>`).join('');

    const lista = todas.filter(m => !statusAtual || m.status === statusAtual);
    document.getElementById('tabela-corpo').innerHTML = lista.length ? lista.map(m => `
        <tr>
            <td><strong>${esc(nomeDe('equipamentos', m.equipamentoId))}</strong></td>
            <td><div class="texto-curto" title="${esc(m.problema)}">${esc(m.problema)}</div></td>
            <td>${etiquetaHTML(PRIORIDADES, m.prioridade)}</td>
            <td>${formatarData(m.data)}</td>
            <td>${etiquetaHTML(STATUS_MANUTENCAO, m.status)}</td>
            <td><div class="acoes"><button class="btn-mini" data-id="${m.id}" title="Acompanhar"><i class="fa-solid fa-eye"></i></button></div></td>
        </tr>`).join('')
        : `<tr><td colspan="6" class="vazio">Nenhuma solicitação encontrada.<br>
            <a href="solicitar.html" style="color:var(--primary);font-weight:600">Fazer uma solicitação</a></td></tr>`;
}

function abrirDetalhes(id) {
    const m = DB.buscar('manutencoes', id);
    const campo = (rotulo, valor, larga) => `<div class="${larga ? 'col-2' : ''}"><span>${rotulo}</span><b>${valor || '—'}</b></div>`;

    abrirModal(`
        <h2>Solicitação #${m.id}</h2>
        ${andamentoHTML(m.status)}
        ${m.status === 'rejeitada' ? `<div class="caixa-motivo"><b>Motivo da rejeição:</b> ${esc(m.motivoRejeicao) || 'Não informado.'}</div>` : ''}
        <div class="detalhes">
            ${campo('Equipamento', esc(nomeDe('equipamentos', m.equipamentoId)))}
            ${campo('Urgência', PRIORIDADES[m.prioridade][0])}
            ${campo('Descrição do problema', esc(m.problema), true)}
            ${campo('Data da ocorrência', formatarData(m.data))}
            ${campo('Responsável pela manutenção', m.responsavelId ? esc(nomeDe('usuarios', m.responsavelId)) : 'Ainda não definido')}
            ${m.status === 'concluida' ? campo('Solução aplicada', esc(m.solucao), true) : ''}
            ${campo('Minhas observações', esc(m.observacoes), true)}
        </div>
        <div class="modal-acoes"><button class="btn btn-ghost" id="modal-fechar">Fechar</button></div>`);
    document.getElementById('modal-fechar').addEventListener('click', fecharModal);
}