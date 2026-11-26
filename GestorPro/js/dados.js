/* =====================================================
   GESTORPRO - DADOS (js/dados.js)
   Aqui fica o "banco de dados" do sistema. Ele usa o localStorage,
   um espaço do navegador que guarda informações mesmo depois de
   fechar a página. Todas as outras páginas usam as funções daqui.
===================================================== */

const CHAVE_DADOS = 'gestorpro_dados';

// Gera uma data (AAAA-MM-DD) a partir de hoje. Ex.: dataRelativa(-10) = 10 dias atrás
function dataRelativa(dias) {
    const d = new Date();
    d.setDate(d.getDate() + dias);
    // Monta AAAA-MM-DD com a data LOCAL (toISOString usaria UTC e erraria o dia à noite)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function agoraRelativo(horasAtras) {
    return new Date(Date.now() - horasAtras * 3600000).toISOString();
}

// ---------- DADOS FICTÍCIOS (usados só na primeira vez) ----------
function dadosIniciais() {
    return {
        setores: [
            { id: 1, nome: 'Produção', descricao: 'Linha de produção e operação de máquinas.' },
            { id: 2, nome: 'Manutenção', descricao: 'Equipe técnica responsável pelos reparos.' },
            { id: 3, nome: 'Administrativo', descricao: 'Gestão, finanças e recursos humanos.' },
            { id: 4, nome: 'Estoque', descricao: 'Controle de materiais e peças.' },
            { id: 5, nome: 'Logística', descricao: 'Transporte e movimentação de cargas.' }
        ],

        // perfil: 'admin' ou 'funcionario'
        usuarios: [
            { id: 1, nome: 'Carlos Mendes', email: 'admin@gestorpro.com', senha: 'admin123', telefone: '(41) 99999-0001', cargo: 'Gerente de Operações', setorId: 3, perfil: 'admin', criadoEm: dataRelativa(-200) },
            { id: 2, nome: 'Ana Souza', email: 'funcionario@gestorpro.com', senha: 'func123', telefone: '(41) 99999-0002', cargo: 'Operadora de Máquinas', setorId: 1, perfil: 'funcionario', criadoEm: dataRelativa(-150) },
            { id: 3, nome: 'Rafael Lima', email: 'rafael@gestorpro.com', senha: 'func123', telefone: '(41) 99999-0003', cargo: 'Técnico de Manutenção', setorId: 2, perfil: 'funcionario', criadoEm: dataRelativa(-120) },
            { id: 4, nome: 'Juliana Prado', email: 'juliana@gestorpro.com', senha: 'func123', telefone: '(41) 99999-0004', cargo: 'Auxiliar de Estoque', setorId: 4, perfil: 'funcionario', criadoEm: dataRelativa(-90) },
            { id: 5, nome: 'Pedro Alves', email: 'pedro@gestorpro.com', senha: 'func123', telefone: '(41) 99999-0005', cargo: 'Motorista', setorId: 5, perfil: 'funcionario', criadoEm: dataRelativa(-60) }
        ],

        // situacao: 'funcionando' | 'manutencao' | 'problema' | 'inativo'
        equipamentos: [
            { id: 1, nome: 'Torno CNC', codigo: 'EQ-001', categoria: 'Usinagem', marca: 'Romi', modelo: 'Centur 30D', serie: 'RM30D-8841', setorId: 1, aquisicao: dataRelativa(-900), responsavelId: 2, descricao: 'Torno CNC de alta precisão para peças metálicas.', imagem: '', situacao: 'funcionando' },
            { id: 2, nome: 'Prensa Hidráulica', codigo: 'EQ-002', categoria: 'Conformação', marca: 'Schuler', modelo: 'PH-200', serie: 'SC200-1120', setorId: 1, aquisicao: dataRelativa(-1400), responsavelId: 2, descricao: 'Prensa de 200 toneladas.', imagem: '', situacao: 'problema' },
            { id: 3, nome: 'Compressor de Ar', codigo: 'EQ-003', categoria: 'Utilidades', marca: 'Schulz', modelo: 'CSL 20', serie: 'SZ20-5567', setorId: 2, aquisicao: dataRelativa(-700), responsavelId: 3, descricao: 'Fornece ar comprimido para a fábrica.', imagem: '', situacao: 'manutencao' },
            { id: 4, nome: 'Empilhadeira E-07', codigo: 'EQ-004', categoria: 'Movimentação', marca: 'Toyota', modelo: '8FGU25', serie: 'TY25-3309', setorId: 4, aquisicao: dataRelativa(-500), responsavelId: 4, descricao: 'Empilhadeira a gás com capacidade de 2,5 t.', imagem: '', situacao: 'funcionando' },
            { id: 5, nome: 'Furadeira de Bancada', codigo: 'EQ-005', categoria: 'Usinagem', marca: 'Bosch', modelo: 'PBD 40', serie: 'BS40-7712', setorId: 1, aquisicao: dataRelativa(-300), responsavelId: 2, descricao: 'Furadeira de bancada para uso geral.', imagem: '', situacao: 'funcionando' },
            { id: 6, nome: 'Caminhão Baú', codigo: 'EQ-006', categoria: 'Veículo', marca: 'Mercedes-Benz', modelo: 'Accelo 1016', serie: 'MB1016-4490', setorId: 5, aquisicao: dataRelativa(-1100), responsavelId: 5, descricao: 'Caminhão para entregas regionais.', imagem: '', situacao: 'funcionando' },
            { id: 7, nome: 'Serra de Fita', codigo: 'EQ-007', categoria: 'Corte', marca: 'Franho', modelo: 'FM-250', serie: 'FR250-2201', setorId: 1, aquisicao: dataRelativa(-2000), responsavelId: 2, descricao: 'Serra de fita para corte de barras.', imagem: '', situacao: 'inativo' },
            { id: 8, nome: 'Gerador Diesel', codigo: 'EQ-008', categoria: 'Energia', marca: 'Cummins', modelo: 'C150D5', serie: 'CM150-9018', setorId: 2, aquisicao: dataRelativa(-800), responsavelId: 3, descricao: 'Gerador de emergência de 150 kVA.', imagem: '', situacao: 'funcionando' }
        ],

        // tipo: 'preventiva' | 'corretiva'
        // status: 'solicitada' | 'pendente' | 'aprovada' | 'andamento' | 'concluida' | 'rejeitada'
        // prioridade: 'baixa' | 'media' | 'alta' | 'critica'
        // Uma SOLICITAÇÃO de funcionário é uma manutenção com solicitanteId preenchido.
        manutencoes: [
            { id: 1, tipo: 'preventiva', equipamentoId: 1, descricao: 'Lubrificação e troca de filtros', problema: '', data: dataRelativa(-100), responsavelId: 3, prioridade: 'media', proxima: dataRelativa(-10), solucao: 'Filtros trocados.', dataConclusao: dataRelativa(-100), observacoes: '', solicitanteId: null, status: 'concluida' },
            { id: 2, tipo: 'preventiva', equipamentoId: 4, descricao: 'Revisão geral da empilhadeira', problema: '', data: dataRelativa(-70), responsavelId: 3, prioridade: 'media', proxima: dataRelativa(20), solucao: 'Revisão concluída sem falhas.', dataConclusao: dataRelativa(-70), observacoes: '', solicitanteId: null, status: 'concluida' },
            { id: 3, tipo: 'corretiva', equipamentoId: 6, descricao: '', problema: 'Freio com ruído ao frear.', data: dataRelativa(-45), responsavelId: 3, prioridade: 'alta', proxima: '', solucao: 'Pastilhas substituídas.', dataConclusao: dataRelativa(-43), observacoes: '', solicitanteId: 5, status: 'concluida' },
            { id: 4, tipo: 'corretiva', equipamentoId: 5, descricao: '', problema: 'Broca travando durante o uso.', data: dataRelativa(-30), responsavelId: 3, prioridade: 'baixa', proxima: '', solucao: 'Mandril ajustado.', dataConclusao: dataRelativa(-29), observacoes: '', solicitanteId: 2, status: 'concluida' },
            { id: 5, tipo: 'preventiva', equipamentoId: 8, descricao: 'Teste de carga do gerador', problema: '', data: dataRelativa(-15), responsavelId: 3, prioridade: 'media', proxima: dataRelativa(75), solucao: 'Teste aprovado.', dataConclusao: dataRelativa(-15), observacoes: '', solicitanteId: null, status: 'concluida' },
            { id: 6, tipo: 'corretiva', equipamentoId: 3, descricao: '', problema: 'Compressor não atinge a pressão ideal.', data: dataRelativa(-3), responsavelId: 3, prioridade: 'alta', proxima: '', solucao: '', dataConclusao: '', observacoes: 'Aguardando peça de reposição.', solicitanteId: 4, status: 'andamento' },
            { id: 7, tipo: 'corretiva', equipamentoId: 2, descricao: '', problema: 'Vazamento de óleo no cilindro principal.', data: dataRelativa(-1), responsavelId: null, prioridade: 'critica', proxima: '', solucao: '', dataConclusao: '', observacoes: 'Máquina parada por segurança.', solicitanteId: 2, status: 'solicitada' },
            { id: 8, tipo: 'preventiva', equipamentoId: 1, descricao: 'Calibração dos eixos', problema: '', data: dataRelativa(6), responsavelId: 3, prioridade: 'media', proxima: dataRelativa(96), solucao: '', dataConclusao: '', observacoes: '', solicitanteId: null, status: 'aprovada' },
            { id: 9, tipo: 'preventiva', equipamentoId: 6, descricao: 'Troca de óleo e filtros', problema: '', data: dataRelativa(12), responsavelId: 3, prioridade: 'baixa', proxima: dataRelativa(102), solucao: '', dataConclusao: '', observacoes: '', solicitanteId: null, status: 'pendente' },
            { id: 10, tipo: 'corretiva', equipamentoId: 7, descricao: '', problema: 'Lâmina quebrando com frequência.', data: dataRelativa(-20), responsavelId: null, prioridade: 'media', proxima: '', solucao: '', dataConclusao: '', observacoes: 'Sem verba para reparo no momento.', solicitanteId: 2, status: 'rejeitada' }
        ],

        // destino: 'admin' (todos os administradores) ou o id de um funcionário
        notificacoes: [
            { id: 1, destino: 'admin', texto: 'Nova solicitação: vazamento de óleo na Prensa Hidráulica.', tipo: 'alerta', lida: false, data: agoraRelativo(2) },
            { id: 2, destino: 'admin', texto: 'Prensa Hidráulica (EQ-002) está com problema.', tipo: 'alerta', lida: false, data: agoraRelativo(3) },
            { id: 3, destino: 'admin', texto: 'Manutenção preventiva do Torno CNC em 6 dias.', tipo: 'info', lida: true, data: agoraRelativo(30) },
            { id: 4, destino: 2, texto: 'Sua solicitação para a Prensa Hidráulica foi enviada.', tipo: 'info', lida: false, data: agoraRelativo(2) },
            { id: 5, destino: 2, texto: 'Sua solicitação para a Serra de Fita foi rejeitada.', tipo: 'erro', lida: true, data: agoraRelativo(400) }
        ],

        atividades: [
            { id: 1, texto: 'Carlos Mendes aprovou a manutenção do Torno CNC.', icone: 'circle-check', data: agoraRelativo(20) },
            { id: 2, texto: 'Rafael Lima iniciou a manutenção do Compressor de Ar.', icone: 'wrench', data: agoraRelativo(48) },
            { id: 3, texto: 'Ana Souza solicitou manutenção da Prensa Hidráulica.', icone: 'paper-plane', data: agoraRelativo(2) },
            { id: 4, texto: 'Carlos Mendes rejeitou a solicitação da Serra de Fita.', icone: 'ban', data: agoraRelativo(400) },
            { id: 5, texto: 'Rafael Lima concluiu o teste de carga do Gerador Diesel.', icone: 'check', data: agoraRelativo(360) }
        ]
    };
}

// ---------- FUNÇÕES DO "BANCO DE DADOS" ----------
// tabela = 'equipamentos', 'usuarios', 'manutencoes', 'setores', 'notificacoes' ou 'atividades'
const DB = {
    _ler() {
        let dados = null;
        try { dados = JSON.parse(localStorage.getItem(CHAVE_DADOS)); } catch (e) { dados = null; }
        if (!dados) { dados = dadosIniciais(); this._gravar(dados); }
        return dados;
    },
    _gravar(dados) { localStorage.setItem(CHAVE_DADOS, JSON.stringify(dados)); },

    listar(tabela) { return this._ler()[tabela]; },
    buscar(tabela, id) { return this.listar(tabela).find(item => item.id === Number(id)); },

    adicionar(tabela, item) {
        const dados = this._ler();
        item.id = dados[tabela].reduce((maior, i) => Math.max(maior, i.id), 0) + 1;
        dados[tabela].push(item);
        this._gravar(dados);
        return item;
    },
    atualizar(tabela, id, mudancas) {
        const dados = this._ler();
        const item = dados[tabela].find(i => i.id === Number(id));
        if (item) Object.assign(item, mudancas);
        this._gravar(dados);
        return item;
    },
    remover(tabela, id) {
        const dados = this._ler();
        dados[tabela] = dados[tabela].filter(i => i.id !== Number(id));
        this._gravar(dados);
    },
    // Apaga tudo e volta aos dados fictícios (útil antes da apresentação)
    restaurar() {
        localStorage.removeItem(CHAVE_DADOS);
        sessionStorage.removeItem('gestorpro_sessao');
        location.href = 'login.html';
    }
};

// ---------- ATALHOS ÚTEIS ----------
function registrarAtividade(texto, icone = 'circle') {
    DB.adicionar('atividades', { texto, icone, data: new Date().toISOString() });
}
function notificar(destino, texto, tipo = 'info') {
    DB.adicionar('notificacoes', { destino, texto, tipo, lida: false, data: new Date().toISOString() });
}
function formatarData(valor) {
    if (!valor) return '—';
    const d = new Date(valor.length === 10 ? valor + 'T00:00:00' : valor);
    return d.toLocaleDateString('pt-BR');
}
function formatarDataHora(iso) {
    return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}
// Impede que textos digitados quebrem o HTML da página
function esc(texto) {
    return String(texto ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}