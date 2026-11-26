/* =====================================================
   GESTORPRO - REGRAS DAS MANUTENÇÕES (js/regras.js)
   Tudo o que acontece quando uma manutenção muda de status fica
   aqui, num lugar só. As páginas de Manutenções e de Solicitações
   usam estas mesmas funções, então o sistema se comporta igual nas duas.
   Precisa ser carregado DEPOIS de dados.js e layout.js.
===================================================== */

const ATIVIDADE_POR_STATUS = {
    solicitada: ['solicitou manutenção de', 'paper-plane'],
    pendente: ['registrou manutenção pendente de', 'clock'],
    aprovada: ['aprovou a manutenção de', 'circle-check'],
    andamento: ['iniciou a manutenção de', 'wrench'],
    concluida: ['concluiu a manutenção de', 'check'],
    rejeitada: ['rejeitou a manutenção de', 'ban']
};
const STATUS_EM_ABERTO_CORRETIVA = ['solicitada', 'pendente', 'aprovada'];

// Muda o status de uma manutenção e dispara todos os efeitos.
function alterarStatusManutencao(id, novoStatus, autor) {
    const m = DB.buscar('manutencoes', id);
    if (!m || m.status === novoStatus) return;
    const mudancas = { status: novoStatus };
    if (novoStatus === 'concluida' && !m.dataConclusao) mudancas.dataConclusao = dataRelativa(0);
    aplicarEfeitos(DB.atualizar('manutencoes', id, mudancas), autor);
}

// Efeitos do status atual: atividade recente, notificações e situação do equipamento.
// Chame sempre que uma manutenção for CRIADA ou tiver o status alterado.
function aplicarEfeitos(m, autor) {
    const equip = DB.buscar('equipamentos', m.equipamentoId);
    const nome = equip ? equip.nome : 'equipamento';
    const [verbo, icone] = ATIVIDADE_POR_STATUS[m.status];
    registrarAtividade(`${autor.nome} ${verbo} ${nome}.`, icone);

    const solicitante = m.solicitanteId; // quem pediu (funcionário), se houver

    if (m.status === 'solicitada') {
        notificar('admin', `Nova solicitação de manutenção: ${nome}.`, 'alerta');
    }
    if (m.status === 'aprovada' && solicitante) {
        notificar(solicitante, `Sua solicitação para ${nome} foi aprovada.`, 'sucesso');
    }
    if (m.status === 'rejeitada' && solicitante) {
        notificar(solicitante, `Sua solicitação para ${nome} foi rejeitada.`, 'erro');
    }
    if (m.status === 'andamento') {
        if (equip && equip.situacao !== 'inativo') DB.atualizar('equipamentos', equip.id, { situacao: 'manutencao' });
        if (solicitante) notificar(solicitante, `A manutenção de ${nome} foi iniciada.`, 'info');
    }
    if (m.status === 'concluida') {
        if (solicitante) notificar(solicitante, `A manutenção de ${nome} foi concluída.`, 'sucesso');
        // O equipamento volta a funcionar se não houver mais nada em aberto para ele
        const outras = DB.listar('manutencoes').filter(x => x.id !== m.id && x.equipamentoId === m.equipamentoId);
        const emAberto = outras.some(x => x.status === 'andamento' ||
            (x.tipo === 'corretiva' && STATUS_EM_ABERTO_CORRETIVA.includes(x.status)));
        if (equip && !emAberto && (equip.situacao === 'manutencao' || equip.situacao === 'problema')) {
            DB.atualizar('equipamentos', equip.id, { situacao: 'funcionando' });
        }
    }
    // Corretiva em aberto: equipamento passa a "Com problema"
    if (m.tipo === 'corretiva' && STATUS_EM_ABERTO_CORRETIVA.includes(m.status) && equip && equip.situacao === 'funcionando') {
        DB.atualizar('equipamentos', equip.id, { situacao: 'problema' });
        notificar('admin', `${equip.nome} (${equip.codigo}) está apresentando problemas.`, 'alerta');
    }
}

// Avisa sobre preventivas que acontecem nos próximos 7 dias (uma única vez por manutenção).
function verificarPreventivasProximas() {
    const hoje = dataRelativa(0), limite = dataRelativa(7);
    DB.listar('manutencoes')
        .filter(m => m.tipo === 'preventiva' && !m.avisada && ['pendente', 'aprovada'].includes(m.status) && m.data >= hoje && m.data <= limite)
        .forEach(m => {
            const equip = DB.buscar('equipamentos', m.equipamentoId);
            const texto = `Manutenção preventiva próxima: ${equip ? equip.nome : 'equipamento'} em ${formatarData(m.data)}.`;
            notificar('admin', texto, 'info');
            if (m.responsavelId) notificar(m.responsavelId, texto, 'info');
            DB.atualizar('manutencoes', m.id, { avisada: true });
        });
}

// Barra de andamento de uma solicitação: Solicitada -> Aprovada -> Em andamento -> Concluída
// (usada para o funcionário acompanhar o pedido). Rejeitada mostra um aviso vermelho.
function andamentoHTML(status) {
    if (status === 'rejeitada') {
        return `<div class="passos rejeitada"><div class="passo erro"><span class="passo-bola"><i class="fa-solid fa-ban"></i></span><small>Solicitação rejeitada</small></div></div>`;
    }
    const etapas = [['Solicitada', 'paper-plane'], ['Aprovada', 'circle-check'], ['Em andamento', 'wrench'], ['Concluída', 'flag-checkered']];
    const atual = { solicitada: 0, pendente: 0, aprovada: 1, andamento: 2, concluida: 3 }[status];
    return `<div class="passos">${etapas.map(([texto, icone], i) => `
        <div class="passo ${i < atual || status === 'concluida' ? 'feito' : i === atual ? 'atual' : ''}">
            <span class="passo-bola"><i class="fa-solid fa-${icone}"></i></span><small>${texto}</small>
        </div>`).join('')}</div>`;
}