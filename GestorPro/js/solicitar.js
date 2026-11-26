/* =====================================================
   GESTORPRO - SOLICITAR MANUTENÇÃO (js/solicitar.js)
   O funcionário cria uma manutenção corretiva com status "solicitada".
   A função aplicarEfeitos() (regras.js) avisa o administrador e marca o
   equipamento como "Com problema".
===================================================== */

const usuario = Auth.proteger('funcionario');

if (usuario) {
    montarLayout(usuario, 'solicitar.html', 'Solicitar manutenção');

    // Equipamentos inativos não aparecem na lista
    const setores = DB.listar('setores');
    document.getElementById('f-equip').innerHTML = DB.listar('equipamentos')
        .filter(e => e.situacao !== 'inativo')
        .map(e => {
            const setor = setores.find(s => s.id === e.setorId);
            return `<option value="${e.id}">${esc(e.nome)} (${esc(e.codigo)}) — ${esc(setor ? setor.nome : '')}</option>`;
        }).join('');

    const campoData = document.getElementById('f-data');
    campoData.value = dataRelativa(0);
    campoData.max = dataRelativa(0); // não aceita data no futuro

    document.getElementById('form-solicitacao').addEventListener('submit', enviar);
}

function enviar(e) {
    e.preventDefault();
    const valor = (id) => document.getElementById(id).value.trim();
    const equipamentoId = Number(valor('f-equip'));
    const problema = valor('f-problema');
    const data = valor('f-data');

    if (!equipamentoId) return mostrarToast('Escolha o equipamento.', 'erro');
    if (problema.length < 10) return mostrarToast('Descreva o problema com mais detalhes (mínimo de 10 caracteres).', 'erro');
    if (!data) return mostrarToast('Informe a data da ocorrência.', 'erro');
    if (data > dataRelativa(0)) return mostrarToast('A data da ocorrência não pode ser no futuro.', 'erro');

    const nova = DB.adicionar('manutencoes', {
        tipo: 'corretiva', equipamentoId, descricao: '', problema, data,
        responsavelId: null, prioridade: valor('f-urgencia'), proxima: '',
        solucao: '', dataConclusao: '', observacoes: valor('f-obs'),
        solicitanteId: usuario.id, status: 'solicitada'
    });
    aplicarEfeitos(nova, usuario); // avisa o admin, registra atividade, marca equipamento
    const equip = DB.buscar('equipamentos', equipamentoId);
    notificar(usuario.id, `Sua solicitação para ${equip.nome} foi enviada.`, 'info');

    mostrarToast('Solicitação enviada! Você pode acompanhá-la em "Minhas solicitações".', 'sucesso');
    setTimeout(() => location.href = 'minhas-solicitacoes.html', 1200);
}