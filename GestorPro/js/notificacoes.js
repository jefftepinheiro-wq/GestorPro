/* =====================================================
   GESTORPRO - NOTIFICAÇÕES (js/notificacoes.js)
   Usado por administrador e funcionário. Cada um vê só as suas
   (minhasNotificacoes() está no layout.js).
===================================================== */

const usuario = Auth.proteger();
let filtro = 'todas'; // 'todas' | 'nao-lidas'

if (usuario) {
    if (usuario.perfil === 'admin') verificarPreventivasProximas(); // gera avisos antes de desenhar
    iniciar();
}

function iniciar() {
    montarLayout(usuario, 'notificacoes.html', 'Notificações');

    document.getElementById('btn-ler-todas').addEventListener('click', () => {
        minhasNotificacoes(usuario).filter(n => !n.lida).forEach(n => DB.atualizar('notificacoes', n.id, { lida: true }));
        atualizar();
    });
    document.getElementById('btn-limpar').addEventListener('click', () => {
        const lidas = minhasNotificacoes(usuario).filter(n => n.lida);
        if (!lidas.length) return mostrarToast('Não há notificações lidas para limpar.', 'info');
        confirmarModal('Limpar notificações', `Apagar as ${lidas.length} notificações já lidas?`, () => {
            lidas.forEach(n => DB.remover('notificacoes', n.id));
            atualizar();
        }, 'Limpar');
    });
    document.getElementById('chips').addEventListener('click', (e) => {
        const chip = e.target.closest('[data-filtro]');
        if (chip) { filtro = chip.dataset.filtro; desenhar(); }
    });
    document.getElementById('lista').addEventListener('click', (e) => {
        const botao = e.target.closest('[data-acao]');
        if (!botao) return;
        const id = Number(botao.dataset.id);
        if (botao.dataset.acao === 'lida') {
            const n = DB.buscar('notificacoes', id);
            DB.atualizar('notificacoes', id, { lida: !n.lida }); // alterna lida / não lida
        }
        if (botao.dataset.acao === 'excluir') DB.remover('notificacoes', id);
        atualizar();
    });
    desenhar();
}

function atualizar() {
    montarLayout(usuario, 'notificacoes.html', 'Notificações'); // atualiza o sino
    desenhar();
}

function desenhar() {
    const todas = minhasNotificacoes(usuario);
    const naoLidas = todas.filter(n => !n.lida);

    document.getElementById('chips').innerHTML = `
        <button class="chip ${filtro === 'todas' ? 'ativo' : ''}" data-filtro="todas">Todas <b>${todas.length}</b></button>
        <button class="chip ${filtro === 'nao-lidas' ? 'ativo' : ''}" data-filtro="nao-lidas">Não lidas <b>${naoLidas.length}</b></button>`;

    const lista = filtro === 'nao-lidas' ? naoLidas : todas;
    document.getElementById('lista').innerHTML = lista.length ? lista.map(n => `
        <li class="${n.lida ? '' : 'nao-lida'}">
            <span class="atv-icone"><i class="fa-solid fa-${ICONES_NOTIFICACAO[n.tipo] || 'bell'}"></i></span>
            <div><p>${esc(n.texto)}</p><small>${formatarDataHora(n.data)} · ${tempoRelativo(n.data)}</small></div>
            <div class="notif-acoes">
                <button class="btn-mini" data-acao="lida" data-id="${n.id}" title="${n.lida ? 'Marcar como não lida' : 'Marcar como lida'}">
                    <i class="fa-solid fa-${n.lida ? 'envelope' : 'envelope-open'}"></i></button>
                <button class="btn-mini excluir" data-acao="excluir" data-id="${n.id}" title="Excluir"><i class="fa-solid fa-trash"></i></button>
            </div>
        </li>`).join('')
        : `<li class="vazio" style="display:block;width:100%">${filtro === 'nao-lidas' ? 'Você não tem notificações novas.' : 'Nenhuma notificação por enquanto.'}</li>`;
}