/* =====================================================
   GESTORPRO - PAINEL DO ADMINISTRADOR (js/admin.js)
   Todos os números e gráficos são calculados a partir dos dados
   salvos (DB). Se você cadastrar uma máquina ou mudar o status de uma
   manutenção, o painel muda sozinho na próxima vez que abrir.
   Os gráficos são desenhados à mão (HTML/CSS e SVG), sem bibliotecas.
===================================================== */

const usuario = Auth.proteger('admin'); // funcionário não entra aqui
if (usuario) {
    verificarPreventivasProximas(); // gera avisos de preventivas dos próximos 7 dias
    montarLayout(usuario, 'admin.html', 'Dashboard');
    desenharPainel();
}

function contar(lista, condicao) {
    return lista.filter(condicao).length;
}

function desenharPainel() {
    const equipamentos = DB.listar('equipamentos');
    const manutencoes = DB.listar('manutencoes');
    const funcionarios = DB.listar('usuarios').filter(u => u.perfil === 'funcionario');

    // ----- Boas-vindas -----
    document.getElementById('boas-vindas').textContent = `Olá, ${usuario.nome.split(' ')[0]} 👋`;
    document.getElementById('data-hoje').textContent =
        new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

    // ----- 8 indicadores -----
    const indicadores = [
        { rotulo: 'Máquinas cadastradas', valor: equipamentos.length, icone: 'industry', tom: 'azul', link: 'equipamentos.html' },
        { rotulo: 'Em funcionamento', valor: contar(equipamentos, e => e.situacao === 'funcionando'), icone: 'circle-check', tom: 'verde', link: 'equipamentos.html' },
        { rotulo: 'Em manutenção', valor: contar(equipamentos, e => e.situacao === 'manutencao'), icone: 'screwdriver-wrench', tom: 'amarelo', link: 'equipamentos.html' },
        { rotulo: 'Com problemas', valor: contar(equipamentos, e => e.situacao === 'problema'), icone: 'triangle-exclamation', tom: 'vermelho', link: 'equipamentos.html' },
        { rotulo: 'Funcionários', valor: funcionarios.length, icone: 'users', tom: 'ciano', link: 'funcionarios.html' },
        { rotulo: 'Manutenções pendentes', valor: contar(manutencoes, m => m.status === 'pendente'), icone: 'clock', tom: 'amarelo', link: 'manutencoes.html' },
        { rotulo: 'Manutenções concluídas', valor: contar(manutencoes, m => m.status === 'concluida'), icone: 'clipboard-check', tom: 'verde', link: 'manutencoes.html' },
        { rotulo: 'Aguardando aprovação', valor: contar(manutencoes, m => m.status === 'solicitada'), icone: 'inbox', tom: 'roxo', link: 'solicitacoes.html' }
    ];
    document.getElementById('indicadores').innerHTML = indicadores.map((i, posicao) => `
        <a href="${i.link}" class="card-ind tom-${i.tom}" style="animation-delay:${posicao * 50}ms">
            <div class="icone"><i class="fa-solid fa-${i.icone}"></i></div>
            <div><strong>${i.valor}</strong><span>${i.rotulo}</span></div>
        </a>`).join('');

    // ----- Gráfico 1: manutenções por mês (últimos 6 meses) -----
    const meses = [];
    for (let i = 5; i >= 0; i--) {
        const d = new Date();
        d.setDate(1);                      // vai para o dia 1 antes de mudar o mês
        d.setMonth(d.getMonth() - i);
        const chave = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;   // ex.: "2026-11"
        meses.push({
            rotulo: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
            valor: contar(manutencoes, m => m.data.slice(0, 7) === chave)
        });
    }
    desenharBarras('grafico-meses', meses);

    // ----- Gráfico 2: situação dos equipamentos -----
    document.getElementById('grafico-situacao').innerHTML = rosca([
        { rotulo: 'Em funcionamento', valor: contar(equipamentos, e => e.situacao === 'funcionando'), cor: '#22c55e' },
        { rotulo: 'Em manutenção', valor: contar(equipamentos, e => e.situacao === 'manutencao'), cor: '#f59e0b' },
        { rotulo: 'Com problema', valor: contar(equipamentos, e => e.situacao === 'problema'), cor: '#ef4444' },
        { rotulo: 'Inativo', valor: contar(equipamentos, e => e.situacao === 'inativo'), cor: '#64748b' }
    ]);

    // ----- Gráfico 3: preventivas x corretivas -----
    document.getElementById('grafico-tipos').innerHTML = rosca([
        { rotulo: 'Preventivas', valor: contar(manutencoes, m => m.tipo === 'preventiva'), cor: '#2f7bff' },
        { rotulo: 'Corretivas', valor: contar(manutencoes, m => m.tipo === 'corretiva'), cor: '#f59e0b' }
    ]);

    // ----- Atividades recentes (as 6 mais novas) -----
    const atividades = DB.listar('atividades')
        .sort((a, b) => new Date(b.data) - new Date(a.data))
        .slice(0, 6);
    document.getElementById('atividades').innerHTML = atividades.length
        ? atividades.map(a => `
            <li>
                <span class="atv-icone"><i class="fa-solid fa-${esc(a.icone)}"></i></span>
                <div><p>${esc(a.texto)}</p><small>${tempoRelativo(a.data)}</small></div>
            </li>`).join('')
        : '<li class="vazio">Nenhuma atividade registrada ainda.</li>';
}

// Gráfico de barras feito com <div>. A altura é definida depois para animar o crescimento.
function desenharBarras(idElemento, itens) {
    const maior = Math.max(...itens.map(i => i.valor), 1);
    document.getElementById(idElemento).innerHTML = itens.map(i => `
        <div class="barra-col">
            <div class="barra-trilho">
                <span class="barra-valor">${i.valor}</span>
                <div class="barra" data-altura="${(i.valor / maior) * 100}"></div>
            </div>
            <span class="barra-rotulo">${esc(i.rotulo)}</span>
        </div>`).join('');

    requestAnimationFrame(() => requestAnimationFrame(() => {
        document.querySelectorAll(`#${idElemento} .barra`).forEach(b => b.style.height = b.dataset.altura + '%');
    }));
}

// Gráfico de rosca (donut) feito com SVG.
// Truque: um círculo de raio 15.9155 tem perímetro 100, então cada fatia
// vale exatamente a sua porcentagem no stroke-dasharray.
function rosca(itens) {
    const total = itens.reduce((soma, i) => soma + i.valor, 0);
    let acumulado = 0;
    const fatias = itens.filter(i => i.valor > 0).map(i => {
        const pct = (i.valor / total) * 100;
        const fatia = `<circle cx="21" cy="21" r="15.9155" fill="none" stroke="${i.cor}" stroke-width="5"
            stroke-dasharray="${pct} ${100 - pct}" stroke-dashoffset="${25 - acumulado}"></circle>`;
        acumulado += pct;
        return fatia;
    }).join('');

    return `
        <div class="rosca-area">
            <svg viewBox="0 0 42 42" class="rosca" role="img" aria-label="Gráfico de rosca">
                <circle cx="21" cy="21" r="15.9155" fill="none" stroke="var(--line)" stroke-width="5"></circle>
                ${fatias}
                <text x="21" y="23.6" text-anchor="middle" class="rosca-total">${total}</text>
            </svg>
            <ul class="rosca-legenda">
                ${itens.map(i => `<li><span class="ponto" style="background:${i.cor}"></span>${i.rotulo}<b>${i.valor}</b></li>`).join('')}
            </ul>
        </div>`;
}