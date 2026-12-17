// O conteúdo de cada página: recebe os dados das rotas pedidas e devolve o HTML. Texto de fora sempre passa pelo esc().
import { esc, num, dec, pct, razao, horaBR, linhas, colunas, barras, calor, tabela, legenda } from './graficos.js'

const CANAIS = {
  'Paid Social': 'Anúncio em rede social', 'Organic Social': 'Rede social, sem anúncio', 'Direct': 'Direto (digitou ou abriu o link)',
  'Organic Search': 'Busca no Google', 'Paid Search': 'Anúncio no Google', 'Organic Video': 'Vídeo', 'Paid Video': 'Anúncio em vídeo',
  'Referral': 'Link em outro site', 'Unassigned': 'Origem não informada', 'Email': 'E-mail', 'Cross-network': 'Anúncio em várias redes',
  'Paid Other': 'Outros anúncios', 'Display': 'Anúncio em sites', 'Organic Shopping': 'Busca de compras',
}
const APARELHOS = { mobile: 'Celular', desktop: 'Computador', tablet: 'Tablet', 'smart tv': 'TV' }
const PLATAFORMAS = { web: 'Site', app_ios: 'App no iPhone', app_android: 'App no Android', '(not set)': 'Antes da marcação' }
const traduz = (m, itens) => itens.map(i => ({ ...i, nome: m[i.nome] ?? i.nome }))

const AGOSTO = { nome: 'Agosto', cor: 'var(--agosto)' }, AGORA = { nome: 'Agora', cor: 'var(--atual)' }
const NOTA_COOKIES = 'Os visitantes de agora aparecem a menos. Desde 16/12, o Google Analytics só conta quem aceita os cookies; em agosto contava todo mundo. Por isso a taxa de visitantes que se cadastram também sai mais alta do que é.'

// ---------------------------------------------------------------- pedaços

export const alerta = html => `<p class="alerta">${html}</p>`
const cabeca = (titulo, texto) => `<div class="titulo"><h1>${esc(titulo)}</h1>${texto ? `<p>${esc(texto)}</p>` : ''}</div>`
const grade = (itens, classe = '') => `<dl class="grade ${classe}">${itens.join('')}</dl>`
const lado = itens => `<div class="grade duas">${itens.filter(Boolean).join('')}</div>`
const secao = (titulo, texto, corpo) => `<section>${titulo ? `<h2>${esc(titulo)}</h2>` : ''}${texto ? `<p>${esc(texto)}</p>` : ''}<div>${corpo}</div></section>`
const cartao = (titulo, texto, corpo) => `<div class="cartao"><h3>${esc(titulo)}</h3>${texto ? `<p>${esc(texto)}</p>` : ''}${corpo}</div>`
const nota = t => `<p class="nota">${esc(t)}</p>`

/** Cartão de número já formatado. */
const ficha = (nome, valor, sub, vazio = 'Ainda sem dado') => `<div class="cartao numero"><dt>${esc(nome)}</dt><dd${valor == null ? ' class="vazio"' : ''}>${esc(valor ?? vazio)}</dd>${sub ? `<dd class="ref">${sub}</dd>` : ''}</div>`

/** Cartão comparado com agosto no mesmo momento; em taxa, a diferença sai em pontos. */
function numero(nome, valor, { ref, taxa = false, sub = '', vazio } = {}) {
  const mostra = taxa ? pct : num
  const linhasRef = []
  if (valor != null && ref != null) {
    const dif = taxa ? Math.round((valor - ref) * 10) / 10 : razao(valor - ref, ref)
    const quanto = taxa ? `${dec(Math.abs(dif))} ${Math.abs(dif) === 1 ? 'ponto' : 'pontos'}` : pct(Math.abs(dif))
    const seta = !dif ? '' : `<b class="${dif > 0 ? 'sobe">▲' : 'desce">▼'} ${quanto}</b> `
    linhasRef.push(`${seta}Agosto: ${mostra(ref)}`)
  }
  if (sub) linhasRef.push(esc(sub))
  return ficha(nome, valor == null ? null : mostra(valor), linhasRef.join('<br>'), vazio)
}

function semVisitas(v) {
  if (!v.ligado) return alerta('<b>O Google Analytics ainda não está ligado a este painel.</b> Falta criar a conta de leitura e colar a chave na Railway. Os números do app não dependem disso.')
  if (v.erro) return alerta(`<b>Visitantes indisponíveis agora.</b> ${esc(v.erro)}`)
  return ''
}

const pontos = (curva, campo, dias) => curva.filter(c => c.dia <= dias).map(c => ({ dia: c.dia, v: c[campo] }))
const dupla = (titulo, texto, c, campo, dias) => linhas(titulo, texto, [{ ...AGORA, pontos: pontos(c.atual, campo, dias) }, { ...AGOSTO, pontos: pontos(c.anterior, campo, dias) }], dias)
const janela = dia => dia <= 8 ? 10 : dia <= 16 ? 20 : 30
const voltaD1 = r => numero('Voltam no dia seguinte', r.atual.pct_volta_d1, { taxa: true, ref: r.anterior.pct_volta_d1, vazio: 'Disponível a partir do dia 3' })

// ---------------------------------------------------------------- páginas

function inicio([r, v]) {
  const a = r.atual, b = r.anterior, ag = r.agora, t = v.total?.atual, u = v.total?.anterior
  const horas = colunas(ag.por_hora.map(h => ({ hora: h.hora, v: h.ativos, extra: `Cadastros: ${num(h.cadastros)}` })), { nome: 'Pessoas', cor: '#c6f136', tinta: '#e6d9ff', altura: 130, eixo: false })
  return cabeca(`Dia ${r.dia} do lançamento`, 'Cada número é comparado com agosto no mesmo dia e na mesma hora do lançamento. O dia 1 foi 18/08 em agosto e 15/12 agora.') +
    `<div class="agora"><dl>
      <div class="principal"><dt>Pessoas online agora</dt><dd>${num(ag.online)}</dd><dd class="sub">${ag.jogo_ao_vivo ? 'Tem jogo ao vivo' : 'Com conta, nos últimos 5 minutos'}</dd></div>
      <div><dt>Cadastros hoje</dt><dd>${num(ag.cadastros_hoje)}</dd><dd class="sub">Ontem, até esta hora: ${num(ag.cadastros_ontem_ate_agora)}</dd></div>
      <div><dt>Usaram hoje</dt><dd>${num(ag.ativos_hoje)}</dd><dd class="sub">Contas que abriram o app</dd></div></dl>
      <figure><figcaption>Pessoas por hora, últimas 24 horas</figcaption>${horas}</figure></div>` +
    secao('Acumulado do lançamento', '', grade([
      numero('Visitantes', t?.visitantes, { ref: u?.visitantes, sub: t ? 'Até ontem' : '', vazio: v.ligado ? 'Ainda sem leitura' : 'Falta ligar o Google Analytics' }),
      numero('Cadastros', a.cadastros, { ref: b.cadastros }),
      numero('Times montados', a.times_montados, { sub: 'Sem comparação: em agosto era draft' }),
      numero('Ligas com amigos', a.ligas, { ref: b.ligas })])) +
    secao('Taxas', '', grade([
      numero('Visitantes que se cadastram', t ? razao(a.cadastros_dias_fechados, t.visitantes) : null, { taxa: true, ref: u ? razao(b.cadastros_dias_fechados, u.visitantes) : null, vazio: 'Depende do Google Analytics' }),
      numero('Cadastros que montam o time', a.pct_time_montado, { taxa: true, sub: 'Fecharam os 16 atletas' }),
      voltaD1(r),
      numero('Entram por convite', a.pct_convite, { taxa: true, ref: b.pct_convite, sub: 'Estão na liga de outra pessoa' })])) +
    (t ? nota(NOTA_COOKIES) : semVisitas(v)) +
    nota(`Somando tudo desde o começo, o app tem ${num(r.total.contas)} contas e ${num(r.total.ligas)} ligas com amigos.`)
}

function aquisicao([v, d]) {
  const topo = cabeca('De onde vem o público', 'Origem, anúncios e aparelho de quem visita o site e o app.')
  const entrada = secao('Como as pessoas entram', 'Forma de login de quem se cadastrou neste lançamento.', cartao('Cadastros por forma de login', '', barras(d.entrada.map(e => ({ nome: e.nome, atual: e.n })))))
  if (!v.ligado || v.erro) return topo + semVisitas(v) + entrada
  const t = v.total.atual, u = v.total.anterior
  if (!t) return topo + alerta('O Google Analytics fecha os números no fim de cada dia. A primeira leitura aparece no dia 2.') + entrada
  const emParte = itens => {
    const soma = k => itens.reduce((s, i) => s + i[k], 0), sa = soma('atual'), sb = soma('anterior')
    return itens.map(i => ({ nome: i.nome, atual: razao(i.atual, sa) ?? 0, anterior: razao(i.anterior, sb) ?? 0 })).filter(i => i.atual >= .5 || i.anterior >= .5)
  }
  const partes = (titulo, itens) => cartao(titulo, '', legenda([AGORA, AGOSTO]) + barras(emParte(itens), { rotulo: pct, comparar: true }))
  const semNome = c => /^\((not set|direct|referral|organic)\)$/.test(c)
  return topo + grade([
    numero('No site ou no app agora', v.no_site_30min, { sub: 'Últimos 30 minutos, com ou sem conta' }),
    numero('Visitantes', t.visitantes, { ref: u?.visitantes, sub: 'Até ontem' }),
    numero('Visitas', t.visitas, { ref: u?.visitas, sub: 'Até ontem. A mesma pessoa pode visitar várias vezes' })], 'tres') + nota(NOTA_COOKIES) +
    secao('Origem e aparelho', 'Parte do público de cada lançamento, nos mesmos dias. Em porcentagem, porque o aviso de cookies mudou o total.',
      lado([partes('Por onde chegaram', traduz(CANAIS, v.canais)), partes('Aparelho', traduz(APARELHOS, v.aparelhos))])) +
    secao('Anúncios e links', 'As 15 origens com mais visitas neste lançamento. "Sem campanha" é link sem a marcação de campanha.',
      cartao('Visitas por campanha', '', tabela(['Origem', 'Campanha', 'Visitas', 'Visitantes'], v.campanhas.map(c => [c.origem, semNome(c.campanha) ? 'Sem campanha' : c.campanha, num(c.visitas), num(c.visitantes)]), 2))) +
    (v.plataformas.length || v.telas.length ? secao('', '', lado([
      v.plataformas.length && cartao('Site ou app', 'Visitantes deste lançamento', barras(traduz(PLATAFORMAS, v.plataformas).map(p => ({ nome: p.nome, atual: p.n })))),
      v.telas.length && cartao('Telas mais vistas', 'Vezes que cada tela foi aberta', barras(v.telas.slice(0, 10).map(p => ({ nome: p.nome, atual: p.n }))))])) : '') + entrada
}

function funil([d, v]) {
  const f = d.funil, base = f[0].n
  const perdas = f.slice(1).map((p, i) => ({ de: f[i], para: p, saiu: f[i].n - p.n }))
  const maior = perdas.filter(p => p.saiu > 0).sort((x, y) => y.saiu - x.saiu)[0]
  return cabeca('Onde as pessoas param', 'Contas criadas neste lançamento. Cada passo conta só quem fez todos os anteriores.') +
    (maior ? `<p><strong>A maior perda está entre "${esc(maior.de.nome)}" e "${esc(maior.para.nome)}": ${num(maior.saiu)} de ${num(maior.de.n)} pessoas pararam aí.</strong></p>` : '') +
    secao('', '', cartao('Do cadastro à volta', `${num(base)} contas criadas`, barras(f.map(p => ({ nome: p.nome, atual: p.n })), { rotulo: n => `${num(n)} (${pct(razao(n, base) ?? 0)})` }))) +
    secao('', '', cartao('Quanto passa de cada etapa', '', tabela(['Etapa', 'Pessoas', 'Passaram da anterior', 'Pararam'], f.map((p, i) => [p.nome, num(p.n), i ? pct(razao(p.n, f[i - 1].n)) : '–', i ? num(f[i - 1].n - p.n) : '–'])))) +
    (v.total?.atual ? nota(`Antes do cadastro, ${num(v.total.atual.visitantes)} visitantes passaram pelo site ou app até ontem. Esse número vem do Google Analytics, que só conta quem aceita os cookies, por isso não entra no funil.`) : '') +
    nota('Quem se cadastrou hoje ainda não teve chance de voltar em outro dia. Sem comparação com agosto: lá o time vinha do draft, com outros passos.')
}

function retorno([d, r]) {
  const { dias, atual, anterior } = d.retorno
  return cabeca('Quem volta', 'Uma pessoa voltou quando abriu o app naquele dia, contado a partir do dia do cadastro.') +
    grade([voltaD1(r), numero('Voltam 7 dias depois', r.atual.pct_volta_d7, { taxa: true, ref: r.anterior.pct_volta_d7, vazio: 'Disponível a partir do dia 9' })], 'duas') +
    secao('', '', cartao('Este lançamento', 'Uma linha por dia de cadastro. O traço marca dia que ainda não acabou.', calor([...atual].reverse(), dias))) +
    secao('', '', cartao('Agosto', 'A mesma conta para os 30 primeiros dias.', calor(anterior, dias)))
}

function ligas([d, r]) {
  const l = d.ligas
  return cabeca('Ligas e convites', 'Só ligas com amigos. A liga própria de cada pessoa no Mister e as ligas de treino ficam de fora.') +
    grade([numero('Ligas com amigos', r.atual.ligas, { ref: r.anterior.ligas }),
      numero('Entram por convite', r.atual.pct_convite, { taxa: true, ref: r.anterior.pct_convite, sub: `${num(r.atual.convite)} dos cadastros novos` }),
      numero('Aceitaram um convite', l.entraram_por_convite, { sub: 'Contas novas e antigas' }),
      ficha('Aceites por criador de liga', l.convidados_por_criador == null ? null : dec(l.convidados_por_criador), 'Acima de 1, cada criador traz mais de uma pessoa')]) +
    secao('', '', lado([
      cartao('Tamanho das ligas novas', l.media_pessoas == null ? '' : `Média de ${dec(l.media_pessoas)} pessoas por liga`, l.criadas ? barras(l.tamanhos.map(t => ({ nome: t.nome, atual: t.n }))) : nota('Nenhuma liga com amigos criada ainda.')),
      dupla('Ligas criadas por dia', '', d.curvas, 'ligas', janela(d.dia))]))
}

function comparacao([d, v, r]) {
  const dias = janela(d.dia)
  const soma = c => c.map(x => ({ dia: x.dia, cadastros: c.filter(y => y.dia <= x.dia).reduce((s, y) => s + y.cadastros, 0) }))
  const temVisitas = !!v.curvas?.atual.length
  return cabeca('Agosto x agora', `Os dois lançamentos dia a dia, alinhados pelo dia 1. Hoje é o dia ${d.dia} e ainda não acabou: o último ponto de agora vai crescer.`) +
    lado([dupla('Cadastros por dia', '', d.curvas, 'cadastros', dias),
      dupla('Cadastros somados', 'Total desde o dia 1', { atual: soma(d.curvas.atual), anterior: soma(d.curvas.anterior) }, 'cadastros', dias),
      dupla('Pessoas que usaram por dia', 'Inclui contas antigas', d.curvas, 'ativos', dias),
      temVisitas && dupla('Visitantes por dia', 'Até ontem', v.curvas, 'visitantes', dias)]) +
    (temVisitas ? nota(NOTA_COOKIES) : semVisitas(v)) +
    secao('', '', cartao('Lado a lado', `Até o mesmo momento do dia ${d.dia}`, tabela(['', 'Agosto', 'Agora'], [
      ['Cadastros', num(r.anterior.cadastros), num(r.atual.cadastros)], ['Ligas com amigos', num(r.anterior.ligas), num(r.atual.ligas)],
      ['Entram por convite', pct(r.anterior.pct_convite), pct(r.atual.pct_convite)], ['Voltam no dia seguinte', pct(r.anterior.pct_volta_d1), pct(r.atual.pct_volta_d1)]]))) +
    nota('Em agosto o time vinha do draft; agora é por orçamento, no Brasileirão. Contas excluídas depois não entram em nenhum dos dois.')
}

function saude([s]) {
  const soma = k => s.horas.reduce((t, h) => t + h[k], 0), erros = soma('erros'), recusados = soma('recusados'), pedidos = soma('pedidos')
  const ultima = s.horas.findLast(h => h.pedidos > 0), lentas = s.horas.filter(h => h.p95_ms > s.limite_p95_ms).length
  const seg = ms => ms == null ? '–' : `${dec(ms / 1000)} s`
  const frase = !pedidos ? 'Sem pedidos nas últimas 24 horas.'
    : lentas ? `O app ficou lento em ${lentas} das últimas 24 horas.`
      : erros + recusados > pedidos * .01 ? 'O app respondeu rápido, mas mais de 1% dos pedidos falhou.'
        : 'O app respondeu dentro do limite nas últimas 24 horas.'
  const emDia = s.coletor_s != null && s.coletor_s < 120
  return cabeca('Saúde do app', frase) + grade([
    ficha('Tempo de resposta', ultima?.p95_ms == null ? null : seg(ultima.p95_ms), '95% dos pedidos da última hora responderam em até esse tempo'),
    numero('Erros em 24 horas', erros, { sub: `${erros && erros / pedidos < .001 ? 'Menos de 0,1%' : pct(razao(erros, pedidos) ?? 0)} de ${num(pedidos)} pedidos` }),
    numero('Recusados por lotação', recusados, { sub: 'Pedidos, em 24 horas' }),
    ficha('Dados dos jogos', s.coletor_s == null ? null : emDia ? 'Em dia' : `Há ${num(Math.round(s.coletor_s / 60))} min`, emDia ? 'Atualizados há menos de 2 minutos' : 'Tempo desde a última atualização', 'Sem sinal')]) +
    secao('', '', lado([
      cartao('Tempo de resposta por hora', '95% dos pedidos responderam em até', colunas(s.horas.map(h => ({ hora: h.hora, v: h.p95_ms ?? 0 })), { nome: 'Tempo', limite: s.limite_p95_ms, rotulo: seg, noEixo: seg })),
      cartao('Pedidos por hora', 'Cada tela aberta faz alguns pedidos ao servidor', colunas(s.horas.map(h => ({ hora: h.hora, v: h.pedidos, extra: `Erros: ${num(h.erros)}` })), { nome: 'Pedidos' }))])) +
    secao('', '', cartao('Servidor', `${num(s.copias)} ${s.copias === 1 ? 'cópia' : 'cópias'} do app no ar, com ${num(s.processos)} ${s.processos === 1 ? 'processo' : 'processos'}`,
      `<details><summary>Ver hora a hora</summary>${tabela(['Hora', 'Pedidos', 'Tempo (95%)', 'Erros', 'Recusados'], s.horas.map(h => [horaBR(h.hora), num(h.pedidos), seg(h.p95_ms), num(h.erros), num(h.recusados)]))}</details>`))
}

export const PAGINAS = {
  inicio: { nome: 'Início', rotas: ['resumo', 'visitantes'], tela: inicio },
  aquisicao: { nome: 'Aquisição', rotas: ['visitantes', 'detalhe'], tela: aquisicao },
  funil: { nome: 'Funil', rotas: ['detalhe', 'visitantes'], tela: funil },
  retorno: { nome: 'Retorno', rotas: ['detalhe', 'resumo'], tela: retorno },
  ligas: { nome: 'Ligas e convites', rotas: ['detalhe', 'resumo'], tela: ligas },
  comparacao: { nome: 'Agosto x agora', rotas: ['detalhe', 'visitantes', 'resumo'], tela: comparacao },
  saude: { nome: 'Saúde do app', rotas: ['saude'], tela: saude },
}
