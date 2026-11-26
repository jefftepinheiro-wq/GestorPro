/* =====================================================
   GESTORPRO - PAINEL DO FUNCIONÁRIO (js/funcionario.js)
   Mostra só informações do próprio funcionário logado.
   Lembrete: uma "solicitação" é uma manutenção com solicitanteId
   igual ao id de quem pediu.
===================================================== */

const usuario = Auth.proteger('funcionario'); // administrador é redirecionado
if (usuario) {
    montarLayout(usuario, 'funcionario.html', 'Meu painel');
    desenharPainel();
}

function desenharPainel() {
    const equipamentos = DB.listar('equipamentos');
    // Somente as solicitações feitas por ESTE funcionário, da mais nova para a mais antiga
    const minhas = DB.listar('manutencoes')
        .filter(m => m.solicitanteId === usuario.id)
        .sort((a, b) => b.id - a.id);

    // "Pendentes" = ainda em aberto (nem concluída, nem rejeitada)
    const pendentes = minhas.filter(m => m.status !== 'concluida' && m.status !== 'rejeitada').length;
    const concluidas = minhas.filter(m => m.status === 'concluida').length;
    const disponiveis = equipamentos.filter(e => e.situacao === 'funcionando').length;

    // ----- Boas-vindas -----
    const setor = DB.buscar('setores', usuario.setorId);
    document.getElementById('boas-vindas').textContent = `Bem-vindo(a), ${usuario.nome.split(' ')[0]} 👋`;
    document.getElementById('info-usuario').textContent = `${usuario.cargo} · Setor ${setor ? setor.nome : '—'}`;

    // ----- 4 indicadores -----
    const indicadores = [
        { rotulo: 'Equipamentos disponíveis', valor: disponiveis, icone: 'industry', tom: 'azul', link: 'equipamentos.html' },
        { rotulo: 'Solicitações realizadas', valor: minhas.length, icone: 'paper-plane', tom: 'ciano', link: 'minhas-solicitacoes.html' },
        { rotulo: 'Solicitações pendentes', valor: pendentes, icone: 'clock', tom: 'amarelo', link: 'minhas-solicitacoes.html' },
        { rotulo: 'Solicitações concluídas', valor: concluidas, icone: 'circle-check', tom: 'verde', link: 'minhas-solicitacoes.html' }
    ];
    document.getElementById('indicadores').innerHTML = indicadores.map((i, posicao) => `
        <a href="${i.link}" class="card-ind tom-${i.tom}" style="animation-delay:${posicao * 50}ms">
            <div class="icone"><i class="fa-solid fa-${i.icone}"></i></div>
            <div><strong>${i.valor}</strong><span>${i.rotulo}</span></div>
        </a>`).join('');

    // ----- Minhas últimas solicitações (as 4 mais novas) -----
    document.getElementById('ultimas-solicitacoes').innerHTML = minhas.length
        ? minhas.slice(0, 4).map(m => {
            const equipamento = DB.buscar('equipamentos', m.equipamentoId);
            const texto = m.problema || m.descricao;
            return `
                <div class="item-solic">
                    <div>
                        <p>${esc(equipamento ? equipamento.nome : 'Equipamento removido')}</p>
                        <small>${esc(texto.length > 46 ? texto.slice(0, 46) + '…' : texto)} · ${formatarData(m.data)}</small>
                    </div>
                    ${etiquetaHTML(STATUS_MANUTENCAO, m.status)}
                </div>`;
        }).join('')
        : `<p class="vazio">Você ainda não fez nenhuma solicitação.<br>
           <a href="solicitar.html" style="color:var(--primary);font-weight:600">Solicitar manutenção</a></p>`;

    // ----- Últimas notificações (as 5 mais novas) -----
    const notificacoes = minhasNotificacoes(usuario).slice(0, 5);
    document.getElementById('ultimas-notificacoes').innerHTML = notificacoes.length
        ? notificacoes.map(n => `
            <li class="${n.lida ? '' : 'nao-lida'}">
                <span class="atv-icone"><i class="fa-solid fa-${ICONES_NOTIFICACAO[n.tipo] || 'bell'}"></i></span>
                <div><p>${esc(n.texto)}</p><small>${tempoRelativo(n.data)}</small></div>
            </li>`).join('')
        : '<li class="vazio">Nenhuma notificação por enquanto.</li>';
}