/* =====================================================
   GESTORPRO - EQUIPAMENTOS (js/equipamentos.js)
   Administrador: cadastra, edita, exclui, vê detalhes e histórico.
   Funcionário: só consulta (pesquisa, filtra e vê detalhes).
===================================================== */

const usuario = Auth.proteger(); // qualquer usuário logado pode abrir
const ehAdmin = usuario && usuario.perfil === 'admin';
let imagemAtual = ''; // imagem escolhida no formulário (texto base64)

if (usuario) {
    montarLayout(usuario, 'equipamentos.html', 'Equipamentos');
    iniciar();
}

function iniciar() {
    // Funcionário não vê o botão de cadastrar
    if (!ehAdmin) document.getElementById('btn-novo').style.display = 'none';

    // Preenche os filtros
    document.getElementById('filtro-setor').innerHTML =
        '<option value="">Todos os setores</option>' + opcoes(DB.listar('setores'), null);
    document.getElementById('filtro-situacao').innerHTML =
        '<option value="">Todas as situações</option>' +
        Object.entries(SITUACAO_EQUIPAMENTO).map(([chave, [texto]]) => `<option value="${chave}">${texto}</option>`).join('');

    // Filtros e busca redesenham a tabela
    ['busca', 'filtro-setor', 'filtro-situacao'].forEach(id => {
        document.getElementById(id).addEventListener('input', desenharTabela);
    });
    document.getElementById('btn-novo').addEventListener('click', () => abrirFormulario());

    // Botões da tabela (um único "ouvinte" para todas as linhas)
    document.getElementById('tabela-corpo').addEventListener('click', (e) => {
        const botao = e.target.closest('[data-acao]');
        if (!botao) return;
        const id = Number(botao.dataset.id);
        if (botao.dataset.acao === 'ver') abrirDetalhes(id);
        if (botao.dataset.acao === 'editar') abrirFormulario(id);
        if (botao.dataset.acao === 'excluir') excluirEquipamento(id);
    });

    desenharTabela();
}

// Cria as <option> de um <select>. 'selecionado' é o id que já vem marcado.
function opcoes(lista, selecionado) {
    return lista.map(i => `<option value="${i.id}" ${i.id === selecionado ? 'selected' : ''}>${esc(i.nome)}</option>`).join('');
}
function nomeDe(tabela, id) {
    const item = DB.buscar(tabela, id);
    return item ? item.nome : '—';
}

// ---------- TABELA ----------
function desenharTabela() {
    const texto = document.getElementById('busca').value.trim().toLowerCase();
    const setor = document.getElementById('filtro-setor').value;
    const situacao = document.getElementById('filtro-situacao').value;

    const lista = DB.listar('equipamentos').filter(e =>
        (!texto || e.nome.toLowerCase().includes(texto) || e.codigo.toLowerCase().includes(texto)) &&
        (!setor || e.setorId === Number(setor)) &&
        (!situacao || e.situacao === situacao));

    document.getElementById('contagem').textContent =
        `${lista.length} equipamento${lista.length === 1 ? '' : 's'} encontrado${lista.length === 1 ? '' : 's'}`;

    document.getElementById('tabela-corpo').innerHTML = lista.length ? lista.map(e => `
        <tr>
            <td>
                <div class="celula-equip">
                    ${e.imagem ? `<img class="miniatura" src="${e.imagem}" alt="">` : '<div class="miniatura"><i class="fa-solid fa-gear"></i></div>'}
                    <div><strong>${esc(e.nome)}</strong><small>${esc(e.marca)} ${esc(e.modelo)}</small></div>
                </div>
            </td>
            <td>${esc(e.codigo)}</td>
            <td>${esc(nomeDe('setores', e.setorId))}</td>
            <td>${esc(nomeDe('usuarios', e.responsavelId))}</td>
            <td>${etiquetaHTML(SITUACAO_EQUIPAMENTO, e.situacao)}</td>
            <td>
                <div class="acoes">
                    <button class="btn-mini" data-acao="ver" data-id="${e.id}" title="Detalhes"><i class="fa-solid fa-eye"></i></button>
                    ${ehAdmin ? `
                    <button class="btn-mini" data-acao="editar" data-id="${e.id}" title="Editar"><i class="fa-solid fa-pen"></i></button>
                    <button class="btn-mini excluir" data-acao="excluir" data-id="${e.id}" title="Excluir"><i class="fa-solid fa-trash"></i></button>` : ''}
                </div>
            </td>
        </tr>`).join('')
        : '<tr><td colspan="6" class="vazio">Nenhum equipamento encontrado.</td></tr>';
}

// ---------- DETALHES + HISTÓRICO DE MANUTENÇÃO ----------
function abrirDetalhes(id) {
    const e = DB.buscar('equipamentos', id);
    const historico = DB.listar('manutencoes')
        .filter(m => m.equipamentoId === id)
        .sort((a, b) => new Date(b.data) - new Date(a.data));

    abrirModal(`
        <div class="detalhe-topo">
            ${e.imagem ? `<img src="${e.imagem}" alt="">` : '<div class="miniatura"><i class="fa-solid fa-gear"></i></div>'}
            <div><h2>${esc(e.nome)}</h2>${etiquetaHTML(SITUACAO_EQUIPAMENTO, e.situacao)}</div>
        </div>
        <div class="detalhes">
            <div><span>Código</span><b>${esc(e.codigo)}</b></div>
            <div><span>Categoria</span><b>${esc(e.categoria)}</b></div>
            <div><span>Marca</span><b>${esc(e.marca)}</b></div>
            <div><span>Modelo</span><b>${esc(e.modelo)}</b></div>
            <div><span>Número de série</span><b>${esc(e.serie)}</b></div>
            <div><span>Data de aquisição</span><b>${formatarData(e.aquisicao)}</b></div>
            <div><span>Setor</span><b>${esc(nomeDe('setores', e.setorId))}</b></div>
            <div><span>Responsável</span><b>${esc(nomeDe('usuarios', e.responsavelId))}</b></div>
            <div class="col-2"><span>Descrição</span><b>${esc(e.descricao) || '—'}</b></div>
        </div>
        <h3 class="historico-titulo">Histórico de manutenção (${historico.length})</h3>
        <div class="tabela-wrap">
            <table>
                <thead><tr><th>Data</th><th>Tipo</th><th>Descrição</th><th>Status</th></tr></thead>
                <tbody>
                    ${historico.length ? historico.map(m => `
                        <tr>
                            <td>${formatarData(m.data)}</td>
                            <td>${m.tipo === 'preventiva' ? 'Preventiva' : 'Corretiva'}</td>
                            <td>${esc(m.problema || m.descricao)}</td>
                            <td>${etiquetaHTML(STATUS_MANUTENCAO, m.status)}</td>
                        </tr>`).join('') : '<tr><td colspan="4" class="vazio">Nenhuma manutenção registrada.</td></tr>'}
                </tbody>
            </table>
        </div>
        <div class="modal-acoes"><button class="btn btn-ghost" id="modal-fechar">Fechar</button></div>`, '720px');
    document.getElementById('modal-fechar').addEventListener('click', fecharModal);
}

// ---------- FORMULÁRIO (cadastrar / editar) ----------
// Sem id = cadastrar. Com id = editar.
function abrirFormulario(id) {
    const e = id ? DB.buscar('equipamentos', id) : {
        nome: '', codigo: '', categoria: '', marca: '', modelo: '', serie: '', setorId: null,
        aquisicao: '', responsavelId: null, descricao: '', imagem: '', situacao: 'funcionando'
    };
    imagemAtual = e.imagem;

    abrirModal(`
        <h2>${id ? 'Editar equipamento' : 'Novo equipamento'}</h2>
        <form id="form-equip" novalidate>
            <div class="form-grade">
                <div class="campo"><label for="f-nome">Nome da máquina *</label>
                    <input id="f-nome" value="${esc(e.nome)}" placeholder="Ex.: Torno CNC"></div>
                <div class="campo"><label for="f-codigo">Código de identificação *</label>
                    <input id="f-codigo" value="${esc(e.codigo)}" placeholder="Ex.: EQ-009"></div>
                <div class="campo"><label for="f-categoria">Categoria</label>
                    <input id="f-categoria" value="${esc(e.categoria)}" placeholder="Ex.: Usinagem"></div>
                <div class="campo"><label for="f-marca">Marca</label>
                    <input id="f-marca" value="${esc(e.marca)}"></div>
                <div class="campo"><label for="f-modelo">Modelo</label>
                    <input id="f-modelo" value="${esc(e.modelo)}"></div>
                <div class="campo"><label for="f-serie">Número de série</label>
                    <input id="f-serie" value="${esc(e.serie)}"></div>
                <div class="campo"><label for="f-setor">Setor *</label>
                    <select id="f-setor">${opcoes(DB.listar('setores'), e.setorId)}</select></div>
                <div class="campo"><label for="f-aquisicao">Data de aquisição</label>
                    <input type="date" id="f-aquisicao" value="${esc(e.aquisicao)}"></div>
                <div class="campo"><label for="f-responsavel">Responsável</label>
                    <select id="f-responsavel"><option value="0">Sem responsável</option>${opcoes(DB.listar('usuarios'), e.responsavelId)}</select></div>
                <div class="campo"><label for="f-situacao">Situação atual</label>
                    <select id="f-situacao">
                        ${Object.entries(SITUACAO_EQUIPAMENTO).map(([chave, [texto]]) =>
        `<option value="${chave}" ${chave === e.situacao ? 'selected' : ''}>${texto}</option>`).join('')}
                    </select></div>
                <div class="campo col-2"><label for="f-descricao">Descrição</label>
                    <textarea id="f-descricao">${esc(e.descricao)}</textarea></div>
                <div class="campo col-2"><label for="f-imagem">Imagem (opcional)</label>
                    <div class="previa-imagem">
                        <img id="previa" src="${imagemAtual}" alt="" style="${imagemAtual ? '' : 'display:none'}">
                        <input type="file" id="f-imagem" accept="image/*">
                    </div></div>
            </div>
            <div class="modal-acoes">
                <button type="button" class="btn btn-ghost" id="modal-cancelar">Cancelar</button>
                <button type="submit" class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i> Salvar</button>
            </div>
        </form>`);

    document.getElementById('modal-cancelar').addEventListener('click', fecharModal);
    document.getElementById('f-imagem').addEventListener('change', escolherImagem);
    document.getElementById('form-equip').addEventListener('submit', (ev) => {
        ev.preventDefault();
        salvarEquipamento(id);
    });
}

// Lê a imagem e diminui para no máximo 480 px, para não lotar o armazenamento do navegador
function escolherImagem(ev) {
    const arquivo = ev.target.files[0];
    if (!arquivo) return;
    if (!arquivo.type.startsWith('image/')) return mostrarToast('Escolha um arquivo de imagem.', 'erro');

    const leitor = new FileReader();
    leitor.onload = () => {
        const img = new Image();
        img.onload = () => {
            const escala = Math.min(1, 480 / Math.max(img.width, img.height));
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(img.width * escala);
            canvas.height = Math.round(img.height * escala);
            canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
            imagemAtual = canvas.toDataURL('image/jpeg', 0.75);
            const previa = document.getElementById('previa');
            previa.src = imagemAtual;
            previa.style.display = 'block';
        };
        img.src = leitor.result;
    };
    leitor.readAsDataURL(arquivo);
}

function salvarEquipamento(id) {
    const valor = (campo) => document.getElementById(campo).value.trim();
    const dados = {
        nome: valor('f-nome'),
        codigo: valor('f-codigo').toUpperCase(),
        categoria: valor('f-categoria'),
        marca: valor('f-marca'),
        modelo: valor('f-modelo'),
        serie: valor('f-serie'),
        setorId: Number(valor('f-setor')),
        aquisicao: valor('f-aquisicao'),
        responsavelId: Number(valor('f-responsavel')) || null,
        descricao: valor('f-descricao'),
        imagem: imagemAtual,
        situacao: valor('f-situacao')
    };

    // Validações
    if (!dados.nome) return mostrarToast('Informe o nome da máquina.', 'erro');
    if (!dados.codigo) return mostrarToast('Informe o código de identificação.', 'erro');
    const repetido = DB.listar('equipamentos').some(e => e.codigo === dados.codigo && e.id !== id);
    if (repetido) return mostrarToast(`O código ${dados.codigo} já está em uso.`, 'erro');

    if (id) {
        const anterior = DB.buscar('equipamentos', id);
        DB.atualizar('equipamentos', id, dados);
        registrarAtividade(`${usuario.nome} editou o equipamento ${dados.nome}.`, 'pen');
        if (dados.situacao === 'problema' && anterior.situacao !== 'problema') {
            notificar('admin', `${dados.nome} (${dados.codigo}) está apresentando problemas.`, 'alerta');
        }
        mostrarToast('Equipamento atualizado!', 'sucesso');
    } else {
        DB.adicionar('equipamentos', dados);
        registrarAtividade(`${usuario.nome} cadastrou o equipamento ${dados.nome}.`, 'plus');
        if (dados.situacao === 'problema') {
            notificar('admin', `${dados.nome} (${dados.codigo}) está apresentando problemas.`, 'alerta');
        }
        mostrarToast('Equipamento cadastrado!', 'sucesso');
    }
    fecharModal();
    montarLayout(usuario, 'equipamentos.html', 'Equipamentos'); // atualiza o sino
    desenharTabela();
}

// ---------- EXCLUIR ----------
function excluirEquipamento(id) {
    const e = DB.buscar('equipamentos', id);
    const ligadas = DB.listar('manutencoes').filter(m => m.equipamentoId === id);
    confirmarModal(
        'Excluir equipamento',
        `Excluir "${e.nome}" (${e.codigo})? ${ligadas.length ? `As ${ligadas.length} manutenções ligadas a ele também serão removidas. ` : ''}Esta ação não pode ser desfeita.`,
        () => {
            ligadas.forEach(m => DB.remover('manutencoes', m.id));
            DB.remover('equipamentos', id);
            registrarAtividade(`${usuario.nome} excluiu o equipamento ${e.nome}.`, 'trash');
            mostrarToast('Equipamento excluído.', 'info');
            montarLayout(usuario, 'equipamentos.html', 'Equipamentos');
            desenharTabela();
        });
}