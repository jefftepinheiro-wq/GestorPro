/* =====================================================
   GESTORPRO - LAYOUT COMPARTILHADO (js/layout.js)
   Monta o menu lateral e o topo (com o sino de notificações) em
   todas as páginas internas. Assim, o menu é escrito uma única vez.
   O menu muda conforme o tipo de usuário (admin ou funcionário).
===================================================== */

// [arquivo da página, texto do menu, ícone do Font Awesome]
const MENUS = {
    admin: [
        ['admin.html', 'Dashboard', 'gauge-high'],
        ['equipamentos.html', 'Equipamentos', 'industry'],
        ['manutencoes.html', 'Manutenções', 'screwdriver-wrench'],
        ['solicitacoes.html', 'Solicitações', 'inbox'],
        ['funcionarios.html', 'Funcionários', 'users'],
        ['setores.html', 'Setores', 'sitemap'],
        ['relatorios.html', 'Relatórios', 'chart-column'],
        ['notificacoes.html', 'Notificações', 'bell'],
        ['perfil.html', 'Meu perfil', 'user']
    ],
    funcionario: [
        ['funcionario.html', 'Meu painel', 'house'],
        ['equipamentos.html', 'Equipamentos', 'industry'],
        ['solicitar.html', 'Solicitar manutenção', 'paper-plane'],
        ['minhas-solicitacoes.html', 'Minhas solicitações', 'list-check'],
        ['notificacoes.html', 'Notificações', 'bell'],
        ['perfil.html', 'Meu perfil', 'user']
    ]
};

const ICONES_NOTIFICACAO = { alerta: 'triangle-exclamation', info: 'circle-info', erro: 'circle-xmark', sucesso: 'circle-check' };

// Notificações de cada tipo de usuário: o admin recebe as destinadas a 'admin';
// o funcionário recebe só as que têm o id dele como destino.
function minhasNotificacoes(usuario) {
    return DB.listar('notificacoes')
        .filter(n => n.destino === usuario.id || (usuario.perfil === 'admin' && n.destino === 'admin'))
        .sort((a, b) => new Date(b.data) - new Date(a.data));
}

// "há 5 min", "há 2 h", "há 3 dias"
function tempoRelativo(iso) {
    const min = Math.round((Date.now() - new Date(iso)) / 60000);
    if (min < 1) return 'agora';
    if (min < 60) return `há ${min} min`;
    const horas = Math.round(min / 60);
    if (horas < 24) return `há ${horas} h`;
    const dias = Math.round(horas / 24);
    return `há ${dias} dia${dias > 1 ? 's' : ''}`;
}

// Aviso rápido no canto da tela. tipo: 'info' | 'sucesso' | 'erro'
function mostrarToast(mensagem, tipo = 'info') {
    let area = document.getElementById('toast-area');
    if (!area) {
        area = document.createElement('div');
        area.id = 'toast-area';
        area.className = 'toast-area';
        document.body.appendChild(area);
    }
    const icone = tipo === 'sucesso' ? 'circle-check' : tipo === 'erro' ? 'circle-xmark' : 'circle-info';
    const toast = document.createElement('div');
    toast.className = `toast ${tipo}`;
    toast.innerHTML = `<i class="fa-solid fa-${icone}"></i><span>${esc(mensagem)}</span>`;
    area.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; setTimeout(() => toast.remove(), 300); }, 3500);
}

// Monta menu + topo. Chame no começo de cada página interna.
function montarLayout(usuario, paginaAtual, titulo) {
    const ehAdmin = usuario.perfil === 'admin';
    const iniciais = usuario.nome.split(' ').map(p => p[0]).join('').substring(0, 2).toUpperCase();
    const solicitacoesNovas = ehAdmin ? DB.listar('manutencoes').filter(m => m.status === 'solicitada').length : 0;
    const notificacoes = minhasNotificacoes(usuario);
    const naoLidas = notificacoes.filter(n => !n.lida).length;

    // ----- Menu lateral -----
    const links = MENUS[usuario.perfil].map(([arquivo, texto, icone]) => `
        <a href="${arquivo}" class="menu-link ${arquivo === paginaAtual ? 'ativo' : ''}">
            <i class="fa-solid fa-${icone}"></i> ${texto}
            ${arquivo === 'solicitacoes.html' && solicitacoesNovas ? `<span class="menu-badge">${solicitacoesNovas}</span>` : ''}
        </a>`).join('');

    document.getElementById('sidebar').innerHTML = `
        <div class="sidebar-logo">
            <div class="logo-icone"><i class="fa-solid fa-gears"></i></div> GestorPro
        </div>
        <nav>${links}</nav>
        <div class="sidebar-rodape">
            <button class="btn btn-ghost" id="btn-sair"><i class="fa-solid fa-right-from-bracket"></i> Sair</button>
        </div>`;

    // ----- Topo com sino -----
    const itensSino = notificacoes.slice(0, 5).map(n => `
        <div class="sino-item ${n.lida ? '' : 'nao-lida'}">
            <i class="fa-solid fa-${ICONES_NOTIFICACAO[n.tipo] || 'bell'}"></i>
            <div>${esc(n.texto)}<br><small>${tempoRelativo(n.data)}</small></div>
        </div>`).join('');

    document.getElementById('topo').innerHTML = `
        <button class="btn-icone btn-menu" id="btn-menu" aria-label="Abrir menu"><i class="fa-solid fa-bars"></i></button>
        <span class="topo-titulo">${esc(titulo)}</span>
        <div class="topo-direita">
            <div class="sino-area">
                <button class="btn-icone" id="btn-sino" aria-label="Notificações">
                    <i class="fa-regular fa-bell"></i>
                    ${naoLidas ? `<span class="sino-ponto">${naoLidas}</span>` : ''}
                </button>
                <div class="sino-menu" id="sino-menu">
                    <div class="sino-cabecalho">Notificações
                        ${naoLidas ? '<button id="btn-marcar-lidas">Marcar como lidas</button>' : ''}
                    </div>
                    ${itensSino || '<p class="sino-vazio">Nenhuma notificação.</p>'}
                    <a href="notificacoes.html" class="sino-rodape">Ver todas</a>
                </div>
            </div>
            <div class="top-usuario">
                <div class="avatar">${esc(iniciais)}</div>
                <div><strong>${esc(usuario.nome)}</strong><small>${ehAdmin ? 'Administrador' : 'Funcionário'}</small></div>
            </div>
        </div>`;

    // ----- Eventos -----
    document.getElementById('btn-sair').addEventListener('click', () => Auth.sair());
    document.getElementById('btn-menu').addEventListener('click', () => {
        document.getElementById('sidebar').classList.toggle('aberta');
    });
    document.getElementById('btn-sino').addEventListener('click', (e) => {
        e.stopPropagation();
        document.getElementById('sino-menu').classList.toggle('aberto');
    });
    document.getElementById('btn-marcar-lidas')?.addEventListener('click', (e) => {
        e.stopPropagation();
        notificacoes.filter(n => !n.lida).forEach(n => DB.atualizar('notificacoes', n.id, { lida: true }));
        montarLayout(usuario, paginaAtual, titulo); // desenha de novo sem o contador
    });
    // Clicar fora fecha o sino e o menu do celular
    if (!window.cliqueForaAtivo) {
        window.cliqueForaAtivo = true; // evita registrar o mesmo evento várias vezes
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.sino-menu')) document.getElementById('sino-menu')?.classList.remove('aberto');
            if (!e.target.closest('.sidebar') && !e.target.closest('#btn-menu')) document.getElementById('sidebar')?.classList.remove('aberta');
        });
    }
}

// ---------- TEXTOS E CORES DOS STATUS (usados em várias páginas) ----------
// [texto que aparece na tela, cor da etiqueta]
const STATUS_MANUTENCAO = {
    solicitada: ['Solicitada', 'roxo'],
    pendente: ['Pendente', 'amarelo'],
    aprovada: ['Aprovada', 'azul'],
    andamento: ['Em andamento', 'ciano'],
    concluida: ['Concluída', 'verde'],
    rejeitada: ['Rejeitada', 'vermelho']
};
const SITUACAO_EQUIPAMENTO = {
    funcionando: ['Em funcionamento', 'verde'],
    manutencao: ['Em manutenção', 'amarelo'],
    problema: ['Com problema', 'vermelho'],
    inativo: ['Inativo', 'cinza']
};
const PRIORIDADES = {
    baixa: ['Baixa', 'verde'],
    media: ['Média', 'amarelo'],
    alta: ['Alta', 'vermelho'],
    critica: ['Crítica', 'vermelho']
};
// Cria a etiqueta colorida. Ex.: etiquetaHTML(STATUS_MANUTENCAO, 'concluida')
function etiquetaHTML(tabela, chave) {
    const [texto, tom] = tabela[chave] || [chave, 'cinza'];
    return `<span class="etiqueta tom-${tom}">${texto}</span>`;
}

// ---------- JANELAS (MODAL) REUTILIZÁVEIS ----------
// abrirModal('<h2>Título</h2>...') mostra uma janela por cima da página.
function abrirModal(conteudoHTML, largura = '640px') {
    fecharModal();
    const fundo = document.createElement('div');
    fundo.className = 'modal-fundo';
    fundo.id = 'modal-fundo';
    fundo.innerHTML = `<div class="modal" style="max-width:${largura}" role="dialog" aria-modal="true">${conteudoHTML}</div>`;
    fundo.addEventListener('mousedown', (e) => { if (e.target === fundo) fecharModal(); }); // clicar fora fecha
    document.body.appendChild(fundo);
    document.addEventListener('keydown', fecharComEsc);
}
function fecharComEsc(e) { if (e.key === 'Escape') fecharModal(); }
function fecharModal() {
    document.getElementById('modal-fundo')?.remove();
    document.removeEventListener('keydown', fecharComEsc);
}
// Pergunta antes de uma ação perigosa (ex.: excluir). aoConfirmar roda se a pessoa clicar no botão.
function confirmarModal(titulo, texto, aoConfirmar, textoBotao = 'Excluir') {
    abrirModal(`
        <h2>${esc(titulo)}</h2>
        <p class="modal-texto">${esc(texto)}</p>
        <div class="modal-acoes">
            <button class="btn btn-ghost" id="modal-cancelar">Cancelar</button>
            <button class="btn btn-perigo" id="modal-confirmar">${esc(textoBotao)}</button>
        </div>`, '440px');
    document.getElementById('modal-cancelar').addEventListener('click', fecharModal);
    document.getElementById('modal-confirmar').addEventListener('click', () => { fecharModal(); aoConfirmar(); });
}