/* =====================================================
   GESTORPRO - RELATÓRIOS (js/relatorios.js)
   Exclusivo do administrador.
   - Os cartões de "Equipamentos" mostram a situação ATUAL.
   - Todo o resto respeita os filtros de período (data da manutenção)
     e de situação (status da manutenção).
   - O botão Imprimir usa window.print(); o CSS de impressão
     (@media print no style.css) esconde menu, topo e botões.
===================================================== */

const usuario = Auth.proteger('admin');

if (usuario) {
    montarLayout(usuario, 'relatorios.html', 'Relatórios');

    document.getElementById('f-status').innerHTML = '<option value="">Todas as situações</option>' +
        Object.entries(STATUS_MANUTENCAO).map(([chave, [rotulo]]) => `<option value="${chave}">${rotulo}</option>`).join('');
    ['f-de', 'f-ate', 'f-status'].forEach(id => document.getElementById(id).addEventListener('input', desenhar));
    document.getElementById('btn-limpar-filtros').addEventListener('click', () => {
        ['f-de', 'f-ate', 'f-status'].forEach(id => document.getElementById(id).value = '');
        desenhar();
    });
    document.getElementById('btn-imprimir').addEventListener('click', () => window.print());
    desenhar();
}

function cartao(rotulo, valor, icone, tom) {
    return `<div class="card-ind tom-${tom}" style="animation:none">
        <div class="icone"><i class="fa-solid fa-${icone}"></i></div>
        <div><strong>${valor}</strong><span>${rotulo}</span></div></div>`;
}

function desenhar() {
    const de = document.getElementById('f-de').value;
    const ate = document.getElementById('f-ate').value;
    const status = document.getElementById('f-status').value;

    // Manutenções que passam pelos filtros
    const lista = DB.listar('manutencoes')
        .filter(m => (!de || m.data >= de) && (!ate || m.data <= ate) && (!status || m.status === status))
        .sort((a, b) => b.data.localeCompare(a.data));
    const equipamentos = DB.listar('equipamentos');
    const conta = (itens, condicao) => itens.filter(condicao).length;
    const pedidos = lista.filter(m => m.solicitanteId);

    // Texto que só aparece ao imprimir
    document.getElementById('cabecalho-impressao').textContent =
        `GestorPro · Gerado em ${new Date().toLocaleString('pt-BR')} por ${usuario.nome} · ` +
        `Período: ${de ? formatarData(de) : 'início'} a ${ate ? formatarData(ate) : 'hoje'} · ` +
        `Situação: ${status ? STATUS_MANUTENCAO[status][0] : 'todas'}`;

    // Equipamentos (situação atual)
    document.getElementById('cards-equipamentos').innerHTML =
        cartao('Total de equipamentos', equipamentos.length, 'industry', 'azul') +
        cartao('Em funcionamento', conta(equipamentos, e => e.situacao === 'funcionando'), 'circle-check', 'verde') +
        cartao('Em manutenção', conta(equipamentos, e => e.situacao === 'manutencao'), 'screwdriver-wrench', 'amarelo') +
        cartao('Com problemas', conta(equipamentos, e => e.situacao === 'problema'), 'triangle-exclamation', 'vermelho');

    // Manutenções e solicitações (filtradas)
    document.getElementById('cards-manutencoes').innerHTML =
        cartao('Manutenções', lista.length, 'clipboard-list', 'azul') +
        cartao('Preventivas', conta(lista, m => m.tipo === 'preventiva'), 'calendar-check', 'ciano') +
        cartao('Corretivas', conta(lista, m => m.tipo === 'corretiva'), 'wrench', 'amarelo') +
        cartao('Concluídas', conta(lista, m => m.status === 'concluida'), 'flag-checkered', 'verde') +
        cartao('Solicitações realizadas', pedidos.length, 'paper-plane', 'roxo') +
        cartao('Aguardando aprovação', conta(pedidos, m => m.status === 'solicitada'), 'inbox', 'amarelo') +
        cartao('Solicitações aprovadas', conta(pedidos, m => ['aprovada', 'andamento', 'concluida'].includes(m.status)), 'thumbs-up', 'verde') +
        cartao('Solicitações rejeitadas', conta(pedidos, m => m.status === 'rejeitada'), 'ban', 'vermelho');

    // Equipamentos com mais problemas (manutenções corretivas por equipamento)
    const porEquipamento = {};
    lista.filter(m => m.tipo === 'corretiva').forEach(m => porEquipamento[m.equipamentoId] = (porEquipamento[m.equipamentoId] || 0) + 1);
    const ranking = Object.entries(porEquipamento).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const maior = ranking.length ? ranking[0][1] : 1;
    document.getElementById('top-problemas').innerHTML = ranking.length ? ranking.map(([id, qtd]) => {
        const e = DB.buscar('equipamentos', id);
        return `<div class="barra-h"><span class="nome" title="${esc(e ? e.nome : '')}">${esc(e ? e.nome : 'Removido')}</span>
            <div class="trilho"><div style="width:${(qtd / maior) * 100}%"></div></div><b>${qtd}</b></div>`;
    }).join('') : '<p class="vazio">Nenhuma corretiva neste filtro.</p>';

    // Solicitações por status
    document.getElementById('resumo-solicitacoes').innerHTML = Object.keys(STATUS_MANUTENCAO).map(chave =>
        `<li>${etiquetaHTML(STATUS_MANUTENCAO, chave)}<b>${conta(pedidos, m => m.status === chave)}</b></li>`).join('');

    // Histórico
    document.getElementById('legenda-historico').textContent = `${lista.length} registro${lista.length === 1 ? '' : 's'} encontrado${lista.length === 1 ? '' : 's'}`;
    document.getElementById('historico').innerHTML = lista.length ? lista.map(m => {
        const e = DB.buscar('equipamentos', m.equipamentoId);
        const resp = DB.buscar('usuarios', m.responsavelId);
        return `<tr>
            <td>${formatarData(m.data)}</td>
            <td><strong>${esc(e ? e.nome : 'Removido')}</strong></td>
            <td>${m.tipo === 'preventiva' ? 'Preventiva' : 'Corretiva'}</td>
            <td>${esc(m.problema || m.descricao)}</td>
            <td>${esc(resp ? resp.nome : '—')}</td>
            <td>${etiquetaHTML(STATUS_MANUTENCAO, m.status)}</td></tr>`;
    }).join('') : '<tr><td colspan="6" class="vazio">Nenhuma manutenção encontrada para este filtro.</td></tr>';
}