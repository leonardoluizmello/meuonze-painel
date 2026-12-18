// O conteúdo de cada página: recebe os dados das rotas pedidas e o filtro, e devolve o HTML. Texto de fora sempre passa pelo esc().
import { esc, num, dec, pct, razao, horaBR, minutoBR, dataBR, linhas, colunas, tempo, barras, calor, tabela, legenda, verTabela } from './graficos.js'

const CANAIS = {
  'Paid Social': 'Anúncio em rede social', 'Organic Social': 'Rede social, sem anúncio', 'Direct': 'Direto (digitou ou abriu o link)',
  'Organic Search': 'Busca no Google', 'Paid Search': 'Anúncio no Google', 'Organic Video': 'Vídeo', 'Paid Video': 'Anúncio em vídeo',
  'Referral': 'Link em outro site', 'Unassigned': 'Origem não informada', 'Email': 'E-mail', 'Cross-network': 'Anúncio em várias redes',
  'Paid Other': 'Outros anúncios', 'Display': 'Anúncio em sites', 'Organic Shopping': 'Busca de compras',
}
const APARELHOS = { mobile: 'Celular', desktop: 'Computador', tablet: 'Tablet', 'smart tv': 'TV' }
const PLAT_GA = { app_ios: 'App do iPhone', app_android: 'App do Android', atalho_instalado: 'Atalho na tela inicial', site_celular: 'Site no celular', site_computador: 'Site no computador', web: 'Site', '(not set)': 'Sem marcação' }
const CANAL_BAIXAR = { app_store: 'App Store (iPhone)', google_play: 'Google Play (Android)', atalho: 'Atalho na tela inicial', '(not set)': 'Sem marcação' }
const EVENTOS_GA = {
  login: 'Entrou na conta', sign_up: 'Concluiu o cadastro', tutorial_complete: 'Terminou o tutorial', liga_entrou: 'Entrou em uma liga', liga_criada: 'Criou uma liga',
  elenco_fechado: 'Fechou o elenco', mercado_contratou: 'Contratou atleta', mercado_vendeu: 'Vendeu atleta', escalacao_salva: 'Salvou a escalação',
  perfil_jogador_visto: 'Abriu o perfil de um atleta', convite_compartilhado: 'Compartilhou convite', resultado_compartilhado: 'Compartilhou resultado',
  notificacao_ativada: 'Ligou os avisos', notificacao_desativada: 'Desligou os avisos', notificacao_clicada: 'Tocou em um aviso', ps5_inscrito: 'Inscreveu-se no PS5',
  app_baixar: 'Clicou em baixar o app', liga_saiu: 'Saiu de uma liga', conta_excluida: 'Excluiu a conta', erro_visto: 'Viu uma tela de erro',
}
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
/** O dia de Brasília (AAAA-MM-DD) de um instante. */
const diaBR = iso => new Date(new Date(iso).getTime() - 3 * 3600000).toISOString().slice(0, 10)
const sinal = (ok, texto) => ok == null ? esc(texto) : `<span class="sinal ${ok ? 'bom">●' : 'ruim">▲'}</span> ${esc(texto)}`

/** Cartão de número já formatado. */
const ficha = (nome, valor, sub, vazio = 'Ainda sem dado') => `<div class="cartao numero"><dt>${esc(nome)}</dt><dd${valor == null ? ' class="vazio"' : ''}>${esc(valor ?? vazio)}</dd>${sub ? `<dd class="ref">${sub}</dd>` : ''}</div>`

/** Cartão comparado com agosto no mesmo trecho do lançamento; em taxa, a diferença sai em pontos. */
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
  if (!v.ligado) return alerta('<b>O Google Analytics ainda não está ligado a este painel.</b> Falta criar a conta de leitura e colar a chave na Railway. Os números que vêm do app não dependem disso.')
  if (v.erro) return alerta(`<b>Google Analytics indisponível agora.</b> ${esc(v.erro)}`)
  return ''
}

/** "15/12 a 18/12, só contas criadas desde 15/12" */
const quando = f => `${f.de === f.ate ? dataBR(f.de) : `${dataBR(f.de)} a ${dataBR(f.ate)}`}, ${f.todos ? 'todas as contas' : `só contas criadas desde ${dataBR(f.dia1)}`}`
const semAgosto = f => !f.lancado ? nota('Sem comparação com agosto por enquanto: ela começa no dia do lançamento oficial.')
  : f.de < f.lanc ? nota(`Os totais deste período não têm comparação com agosto porque ele começa antes do lançamento oficial (${dataBR(f.lanc)}). Para comparar, escolha "Desde o lançamento".`) : ''

/** A série do período (por dia ou por hora) em colunas, com a marca de agosto quando houver. */
function serie(titulo, texto, s, campo, nome, { largo = false, comRef = false } = {}) {
  const porHora = s.por === 'hora'
  const pts = s.pontos.map((p, i) => ({
    x: porHora ? horaBR(p.hora) : dataBR(p.data), titulo: porHora ? horaBR(p.hora) : `${dataBR(p.data)}${p.dia >= 1 ? ` (dia ${p.dia} do lançamento)` : ''}`,
    v: p[campo], ref: comRef ? s.anterior[i] : undefined,
  }))
  const temRef = comRef && s.anterior.some(x => x != null)
  const chave = temRef ? `<div class="legenda"><span><i style="background:var(--atual)"></i>Agora</span><span><i style="background:var(--agosto)"></i>Agosto, no mesmo dia do lançamento</span></div>` : ''
  return cartao(titulo, texto, chave + colunas(pts, { nome, largo, altura: largo ? 240 : 200 }) +
    verTabela([porHora ? 'Hora' : 'Dia', nome, ...(temRef ? ['Agosto'] : [])], pts.map(p => [p.x, num(p.v), ...(temRef ? [p.ref == null ? '–' : num(p.ref)] : [])])))
}

const voltaD1 = r => numero('Voltam no dia seguinte', r.periodo.pct_volta_d1, { taxa: true, ref: r.anterior?.pct_volta_d1, vazio: 'Precisa de um dia fechado depois do cadastro' })

// ---------------------------------------------------------------- início

function inicio([r, v], f) {
  const p = r.periodo, b = r.anterior, ag = r.agora, t = v.total?.atual
  const horas = colunas(ag.por_hora.map(h => ({ x: horaBR(h.hora), titulo: horaBR(h.hora), v: h.ativos, extra: `Cadastros: ${num(h.cadastros)}` })), { nome: 'Pessoas', cor: '#c6f136', tinta: '#e6d9ff', altura: 130, eixo: false })
  const conta = f.todos ? 'Com conta' : 'Com conta nova'
  const umDia = r.serie.por === 'hora'
  const topo = r.dia ? cabeca(`Dia ${r.dia} do lançamento`, `Período: ${quando(f)}. ${f.de < f.lanc ? `O lançamento oficial foi em ${dataBR(f.lanc)}: a marca de agosto no gráfico vale do dia dele em diante.` : `A comparação é com agosto no mesmo trecho do lançamento (dia 1 em 18/08 lá e em ${dataBR(f.lanc)} agora).`}`)
    : cabeca('Pré-lançamento', `Período: ${quando(f)}. O lançamento oficial ${f.lanc ? `está marcado para ${dataBR(f.lanc)}` : 'ainda não aconteceu'}; a comparação com agosto começa no dia dele.`)
  return topo +
    `<div class="agora"><dl>
      <div class="principal"><dt>Pessoas online agora</dt><dd>${num(ag.online)}</dd><dd class="sub">${ag.jogo_ao_vivo ? 'Tem jogo ao vivo' : `${conta}, nos últimos 5 minutos`}</dd></div>
      <div><dt>Cadastros hoje</dt><dd>${num(ag.cadastros_hoje)}</dd><dd class="sub">Ontem, até esta hora: ${num(ag.cadastros_ontem_ate_agora)}</dd></div>
      <div><dt>Usaram hoje</dt><dd>${num(ag.ativos_hoje)}</dd><dd class="sub">${f.todos ? 'Contas' : 'Contas novas'} que abriram o app</dd></div></dl>
      <figure><figcaption>Pessoas por hora, últimas 24 horas</figcaption>${horas}</figure></div>` +
    secao('No período', '', grade([
      numero('Cadastros', p.cadastros, { ref: b?.cadastros }),
      numero('Entraram na Liga do Mister', p.mister, { sub: p.pct_mister == null ? '' : `${pct(p.pct_mister)} dos cadastros do período` }),
      numero('Times montados', p.times, { sub: 'Fecharam os 16 atletas' }),
      numero('Ligas com amigos', p.ligas, { ref: b?.ligas })])) +
    secao('', '', serie(umDia ? 'Cadastros por hora' : 'Cadastros por dia', umDia ? '' : 'O dia de hoje ainda está em andamento.', r.serie, 'cadastros', 'Cadastros', { largo: true, comRef: true })) +
    secao('', '', lado([
      serie(umDia ? 'Entraram na Liga do Mister, por hora' : 'Entraram na Liga do Mister, por dia', '', r.serie, 'mister', 'Pessoas'),
      serie(umDia ? 'Times montados, por hora' : 'Times montados, por dia', 'Pessoas que fecharam os 16 atletas', r.serie, 'times', 'Pessoas')])) +
    secao('Taxas', 'Das contas criadas no período, quantas chegaram a cada ponto até agora.', grade([
      numero('Entram na Liga do Mister', p.pct_mister, { taxa: true }),
      numero('Montam o time', p.pct_time, { taxa: true, sub: 'Fecharam os 16 atletas' }),
      voltaD1(r),
      numero('Entram por convite', p.pct_convite, { taxa: true, ref: b?.pct_convite, sub: 'Estão na liga de outra pessoa' })])) +
    (t ? nota(`No site e no app, ${num(t.visitantes)} visitantes até ontem, segundo o Google Analytics${p.cadastros_ate_ontem != null ? `; ${pct(razao(p.cadastros_ate_ontem, t.visitantes))} viraram cadastro` : ''}. O detalhe está em Aquisição.`) : '') +
    semAgosto(f)
}

// ---------------------------------------------------------------- eventos

function eventos([e, v], f) {
  const ev = Object.fromEntries(e.eventos.map(x => [x.nome, x]))
  const ini = ev['Começaram o cadastro'].vezes, fim = ev['Concluíram o cadastro'].vezes
  const grupos = [...new Set(e.eventos.map(x => x.grupo))]
  const linhasEv = grupos.map(g => `<tr class="grupo"><th colspan="3" scope="colgroup">${esc(g)}</th></tr>` + e.eventos.filter(x => x.grupo === g).map(x =>
    `<tr><td class="nome">${esc(x.nome)}${x.nota ? `<small>${esc(x.nota)}</small>` : ''}</td><td>${num(x.pessoas)}</td><td>${num(x.vezes)}</td></tr>`).join('')).join('')
  const usou = e.plataformas.some(p => p.pessoas > 0)
  const desde = e.plataformas_desde ? `Contado desde ${dataBR(diaBR(e.plataformas_desde))} às ${horaBR(e.plataformas_desde)}, quando esse registro entrou no ar.` : ''
  const plataformas = !e.plataformas_desde
    ? alerta('<b>Ainda sem registro de plataforma.</b> O app passa a anotar por onde cada conta entra quando esta versão for publicada. Nada do que aconteceu antes pode ser recuperado.')
    : lado([
      cartao('Contas que usaram cada plataforma', 'Uma conta que usa o app e o site conta nos dois', usou ? barras(e.plataformas.map(p => ({ nome: p.nome, atual: p.pessoas }))) : nota('Ninguém no período.')),
      cartao('Usaram pela primeira vez', 'Primeiro acesso da conta naquela plataforma, dentro do período', usou ? barras(e.plataformas.map(p => ({ nome: p.nome, atual: p.novas }))) : nota('Ninguém no período.'))])

  let ga = semVisitas(v)
  if (!ga && !v.total?.atual) ga = alerta('O Google Analytics fecha os números no fim de cada dia. Este período ainda não tem um dia fechado.')
  else if (!ga) {
    const cols = ['app_ios', 'app_android', 'atalho_instalado', 'site_celular', 'site_computador']
    const baixar = v.downloads.length
      ? cartao('Cliques em baixar o app', 'Quem tocou no botão, por destino. Não é o número de instalações.', barras(v.downloads.map(d => ({ nome: CANAL_BAIXAR[d.canal] ?? d.canal, atual: d.vezes })), { rotulo: n => `${num(n)} ${n === 1 ? 'clique' : 'cliques'}` }))
      : cartao('Cliques em baixar o app', '', nota('Nenhum clique no período.'))
    ga = lado([baixar, v.plataformas.length ? cartao('Visitantes por plataforma', 'Com ou sem conta', barras(traduz(PLAT_GA, v.plataformas).map(p => ({ nome: p.nome, atual: p.n })))) : '']) +
      `<div class="cartao espaco"><h3>Eventos marcados no site e no app</h3><p>Vezes que cada evento aconteceu, até ontem (${dataBR(v.de)} a ${dataBR(v.ate)}), e em qual plataforma.</p>${v.eventos.length
        ? tabela(['Evento', 'Pessoas', 'Vezes', ...cols.map(c => PLAT_GA[c])], v.eventos.map(x => [EVENTOS_GA[x.evento] ?? x.evento, num(x.pessoas), num(x.vezes), ...cols.map(c => num(x.plataformas[c] ?? 0))]))
        : nota('Nenhum evento no período.')}</div>` +
      nota('O Google Analytics só conta quem aceita os cookies e inclui contas antigas, então estes números ficam abaixo dos do app e não seguem o filtro de contas novas.')
  }

  return cabeca('Eventos', `O que as pessoas fizeram no período: ${quando(f)}.`) +
    grade([
      numero('Concluíram o cadastro', fim, { sub: ini >= fim && ini > 0 ? `${pct(razao(fim, ini))} de ${num(ini)} que começaram` : '' }),
      numero('Entraram na Liga do Mister', ev['Entraram na Liga do Mister'].pessoas),
      numero('Fecharam o elenco', ev['Fecharam o elenco de 16'].pessoas),
      numero('Usaram o app', ev['Usaram o app'].pessoas, { sub: 'Pessoas diferentes' })]) +
    secao('Por onde entram', `App das lojas ou site, lido do aparelho de cada conta. ${desde}`, plataformas +
      nota('Downloads: o número de instalações fica na App Store e no Google Play, e o painel não tem acesso a ele. O que dá para ver daqui é quem abriu o app das lojas pela primeira vez (acima) e os cliques nos botões de baixar (mais abaixo). O atalho instalado na tela inicial aparece junto com o site.')) +
    secao('O que fizeram', 'Contado no banco do app. "Pessoas" são contas diferentes; "vezes" é o total de ações.',
      `<div class="cartao"><div class="rola"><table class="eventos"><thead><tr><th scope="col">Evento</th><th scope="col">Pessoas</th><th scope="col">Vezes</th></tr></thead><tbody>${linhasEv}</tbody></table></div></div>` +
      (ini < fim ? nota('"Começaram o cadastro" passou a ser contado quando esta versão entrou no ar, por isso ainda está abaixo dos concluídos.') : '')) +
    secao('Como se cadastraram', '', cartao('Cadastros por forma de login', '', fim ? barras(e.entrada.map(x => ({ nome: x.nome, atual: x.n }))) : nota('Nenhum cadastro no período.'))) +
    secao('Site e app, pelo Google Analytics', 'Eventos que o site e o app marcam, incluindo os que o banco não guarda (tutorial, compartilhamentos, cliques em baixar).', ga)
}

// ---------------------------------------------------------------- funil, retorno, ligas

function funil([d], f) {
  const p = d.funil, base = p[0].n
  if (!base) return cabeca('Onde as pessoas param', `Contas criadas no período: ${quando(f)}.`) + alerta('Nenhuma conta criada neste período.')
  const perdas = p.slice(1).map((x, i) => ({ de: p[i], para: x, saiu: p[i].n - x.n }))
  const maior = perdas.filter(x => x.saiu > 0).sort((x, y) => y.saiu - x.saiu)[0]
  return cabeca('Onde as pessoas param', `Contas criadas no período: ${quando(f)}. Cada passo conta só quem fez todos os anteriores.`) +
    (maior ? `<p><strong>A maior perda está entre "${esc(maior.de.nome)}" e "${esc(maior.para.nome)}": ${num(maior.saiu)} de ${num(maior.de.n)} pessoas pararam aí.</strong></p>` : '') +
    secao('', '', cartao('Do cadastro à volta', `${num(base)} contas criadas`, barras(p.map(x => ({ nome: x.nome, atual: x.n })), { rotulo: n => `${num(n)} (${pct(razao(n, base) ?? 0)})` }))) +
    secao('', '', cartao('Quanto passa de cada etapa', '', tabela(['Etapa', 'Pessoas', 'Passaram da anterior', 'Pararam'], p.map((x, i) => [x.nome, num(x.n), i ? pct(razao(x.n, p[i - 1].n)) : '–', i ? num(p[i - 1].n - x.n) : '–'])))) +
    nota('Quem se cadastrou hoje ainda não teve chance de voltar em outro dia. Sem comparação com agosto: lá o time vinha do draft, com outros passos.')
}

function retorno([d, r], f) {
  const { dias, atual, anterior } = d.retorno
  return cabeca('Quem volta', `Uma pessoa voltou quando abriu o app naquele dia, contado a partir do dia do cadastro. Período: ${quando(f)}.`) +
    grade([voltaD1(r), numero('Voltam 7 dias depois', r.periodo.pct_volta_d7, { taxa: true, ref: r.anterior?.pct_volta_d7, vazio: 'Precisa de 7 dias fechados depois do cadastro' }),
      numero('Usaram o app no período', r.periodo.ativos, { sub: 'Pessoas diferentes' })], 'tres') +
    secao('', '', serie(r.serie.por === 'hora' ? 'Pessoas que usaram o app, por hora' : 'Pessoas que usaram o app, por dia', '', r.serie, 'ativos', 'Pessoas', { largo: true })) +
    secao('', '', cartao('Cadastros do período', 'Uma linha por dia de cadastro. O traço marca dia que ainda não acabou.', calor([...atual].reverse(), dias))) +
    (anterior.length ? secao('', '', cartao('Agosto', 'A mesma conta para o mesmo trecho do lançamento de agosto.', calor(anterior, dias))) : semAgosto(f))
}

function ligas([d, r], f) {
  const l = d.ligas, p = r.periodo, b = r.anterior
  return cabeca('Ligas e convites', `Só ligas com amigos. A liga própria de cada pessoa no Mister e as ligas de treino ficam de fora. Período: ${quando(f)}.`) +
    grade([numero('Ligas com amigos criadas', p.ligas, { ref: b?.ligas }),
      numero('Aceitaram um convite', p.convites, { ref: b?.convites, sub: 'Entraram na liga de outra pessoa' }),
      numero('Cadastros que entram por convite', p.pct_convite, { taxa: true, ref: b?.pct_convite }),
      ficha('Aceites por criador de liga', l.convidados_por_criador == null ? null : dec(l.convidados_por_criador), 'Acima de 1, cada criador traz mais de uma pessoa')]) +
    secao('', '', lado([
      cartao('Tamanho das ligas criadas', l.media_pessoas == null ? '' : `Média de ${dec(l.media_pessoas)} pessoas por liga`, l.criadas ? barras(l.tamanhos.map(t => ({ nome: t.nome, atual: t.n }))) : nota('Nenhuma liga com amigos criada no período.')),
      r.serie.por === 'dia' && serie('Ligas criadas por dia', '', r.serie, 'ligas', 'Ligas')]))
}

// ---------------------------------------------------------------- servidor

function servidor([s]) {
  const a = s.agora, lim = s.limites, m = s.minutos
  const seg = ms => ms == null ? '–' : `${dec(ms / 1000)} s`
  const mb = n => n == null ? '–' : n >= 1024 ? `${dec(n / 1024)} GB` : `${num(n)} MB`
  const ha = t => t == null ? 'Sem sinal' : t < 90 ? 'Há menos de 2 min' : t < 5400 ? `Há ${num(Math.round(t / 60))} min` : t < 172800 ? `Há ${num(Math.round(t / 3600))} h` : `Há ${num(Math.round(t / 86400))} dias`
  const quandoBR = iso => `${dataBR(diaBR(iso))} às ${minutoBR(iso)}`
  const u15 = m.slice(-15), soma = (l, k) => l.reduce((t, x) => t + (x[k] ?? 0), 0)
  const ped15 = soma(u15, 'pedidos'), err15 = soma(u15, 'erros'), rec15 = soma(u15, 'recusados')
  const p95s = m.slice(-5).map(x => x.p95_ms).filter(x => x != null), p95 = p95s.length ? Math.max(...p95s) : null
  const ultimo = m.findLast(x => x.pedidos > 0), pico = m.reduce((t, x) => Math.max(t, x.pedidos), 0)
  const atrasadas = s.tarefas.filter(t => t.ok === false)
  const cheio = a.nucleos_limite ? a.nucleos_em_uso / a.nucleos_limite : 0
  const problemas = [
    !a.processos && 'nenhum processo do app respondeu nos últimos minutos',
    p95 != null && p95 > lim.p95_ms && `o tempo de resposta passou do limite (${seg(p95)})`,
    ped15 > 0 && rec15 / ped15 > lim.pct_recusados / 100 && `${num(rec15)} pedidos foram recusados por lotação`,
    ped15 > 0 && err15 / ped15 > .01 && `${num(err15)} pedidos deram erro`,
    cheio > 1 && 'o processador passou do limite de uso',
    atrasadas.length && `${atrasadas.map(t => t.nome.toLowerCase()).join(' e ')} com atraso`,
  ].filter(Boolean)
  const frase = problemas.length ? `Atenção nos últimos 15 minutos: ${problemas.join('; ')}.` : s.minuto_ligado ? 'Tudo dentro do limite nos últimos 15 minutos.' : 'Sem alerta agora. O minuto a minuto ainda não começou a ser gravado.'
  const minuto = (titulo, texto, campo, nome, opt = {}) => cartao(titulo, texto, tempo(m.map(x => ({ t: x.min, v: opt.valor ? opt.valor(x) : x[campo], extra: opt.extra?.(x) })), { nome, ...opt }))
  const b = s.banco

  return cabeca('Servidor', frase) +
    grade([
      ficha('Pedidos por minuto', ultimo ? num(ultimo.pedidos) : null, ultimo ? `Às ${minutoBR(ultimo.min)}. Pico em 2 horas: ${num(pico)}` : '', s.minuto_ligado ? 'Sem pedidos em 2 horas' : 'Começa após a publicação'),
      ficha('Tempo de resposta', p95 == null ? null : seg(p95), `${sinal(p95 == null ? null : p95 <= lim.p95_ms, `Limite: ${seg(lim.p95_ms)}`)}<br>95% dos pedidos, últimos 5 minutos`, 'Sem pedidos agora'),
      ficha('Erros', num(err15), `${sinal(ped15 ? err15 / ped15 <= .01 : null, ped15 ? `${err15 && err15 / ped15 < .001 ? 'Menos de 0,1%' : pct(razao(err15, ped15))} de ${num(ped15)} pedidos` : 'Sem pedidos')}<br>Últimos 15 minutos`),
      ficha('Recusados por lotação', num(rec15), `${sinal(ped15 ? rec15 / ped15 <= lim.pct_recusados / 100 : null, `Limite: ${pct(lim.pct_recusados)} dos pedidos`)}<br>Últimos 15 minutos`),
      ficha('Processador', a.processos ? pct(Math.round(cheio * lim.pct_nucleos)) : null, `${sinal(a.processos ? cheio <= 1 : null, `Limite: ${pct(lim.pct_nucleos)}`)}<br>${dec(a.nucleos_em_uso)} de ${num(a.processos)} núcleos em uso`, 'Sem sinal'),
      ficha('Memória', a.memoria_mb ? mb(a.memoria_mb) : null, a.memoria_limite_mb ? `${pct(razao(a.memoria_mb, a.memoria_limite_mb))} de ${mb(a.memoria_limite_mb)}` : 'Em uso pelo app', 'Sem sinal'),
      ficha('Pessoas online', num(a.online), a.jogo_ao_vivo ? 'Tem jogo ao vivo' : 'Todas as contas, últimos 5 minutos'),
      ficha('Conexões com o banco', b.conexoes == null ? null : num(b.conexoes), b.max_conexoes ? `${sinal(b.conexoes / b.max_conexoes < .8, `${pct(razao(b.conexoes, b.max_conexoes))} de ${num(b.max_conexoes)}`)}` : '', 'Sem leitura')]) +
    secao('Minuto a minuto', `Últimas 2 horas. Cada minuto aparece ${s.atraso_min} minutos depois de acabar, quando todos os processos já entregaram a contagem.`,
      (s.minuto_ligado ? '' : alerta('<b>O minuto a minuto ainda não tem dados.</b> Ele começa a ser gravado quando esta versão for publicada. Até lá, use a hora a hora, mais abaixo.')) +
      lado([
        minuto('Pedidos por minuto', 'Cada tela aberta faz alguns pedidos ao servidor', 'pedidos', 'Pedidos'),
        minuto('Tempo de resposta', '95% dos pedidos responderam em até', 'p95_ms', 'Tempo', { limite: lim.p95_ms, rotulo: seg, noEixo: seg }),
        minuto('Falhas por minuto', 'Erros do servidor mais pedidos recusados por lotação', '', 'Falhas', { valor: x => x.pedidos || x.erros || x.recusados ? x.erros + x.recusados : s.minuto_ligado ? 0 : null, extra: x => `Erros: ${num(x.erros)}\nRecusados: ${num(x.recusados)}` }),
        minuto('Processador', 'Núcleos em uso, somando todos os processos', 'nucleos', 'Núcleos', { limite: a.nucleos_limite || null, rotulo: dec, noEixo: dec })]) +
      `<details><summary>Ver minuto a minuto em tabela</summary>${tabela(['Minuto', 'Pedidos', 'Tempo (95%)', 'Erros', 'Recusados', 'Núcleos', 'Memória'], [...m].reverse().map(x => [minutoBR(x.min), num(x.pedidos), seg(x.p95_ms), num(x.erros), num(x.recusados), dec(x.nucleos), mb(x.memoria_mb)]))}</details>`) +
    secao('Últimas 24 horas', '', lado([
      cartao('Tempo de resposta por hora', '95% dos pedidos responderam em até', colunas(s.horas.map(h => ({ x: horaBR(h.hora), titulo: horaBR(h.hora), v: h.p95_ms ?? 0 })), { nome: 'Tempo', limite: lim.p95_ms, rotulo: seg, noEixo: seg })),
      cartao('Pedidos por hora', '', colunas(s.horas.map(h => ({ x: horaBR(h.hora), titulo: horaBR(h.hora), v: h.pedidos, extra: `Erros: ${num(h.erros)}\nRecusados: ${num(h.recusados)}` })), { nome: 'Pedidos' }))]) +
      `<details><summary>Ver hora a hora em tabela</summary>${tabela(['Hora', 'Pedidos', 'Tempo (95%)', 'Erros', 'Recusados', 'Pedidos inválidos'], [...s.horas].reverse().map(h => [horaBR(h.hora), num(h.pedidos), seg(h.p95_ms), num(h.erros), num(h.recusados), num(h.c4xx)]))}</details>`) +
    secao('Tarefas automáticas e banco', '', lado([
      cartao('Tarefas automáticas', 'Quando cada uma rodou pela última vez', `<div class="rola"><table><thead><tr><th scope="col">Tarefa</th><th scope="col">Última vez</th><th scope="col">Situação</th></tr></thead><tbody>${s.tarefas.map(t =>
        `<tr><td>${esc(t.nome)}</td><td>${esc(ha(t.ha_s))}</td><td>${t.ok == null ? '–' : sinal(t.ok, t.ok ? 'Em dia' : 'Atrasada')}</td></tr>`).join('')}</tbody></table></div>`),
      cartao('Banco de dados', '', tabela(['Medida', 'Agora'], [['Tamanho', mb(b.tamanho_mb == null ? null : Math.round(b.tamanho_mb))], ['Conexões abertas', b.conexoes == null ? '–' : `${num(b.conexoes)} de ${num(b.max_conexoes)}`],
        ['Leituras atendidas pela memória', b.cache_pct == null ? '–' : pct(b.cache_pct)]]) + nota('Quanto mais perto de 100% nas leituras pela memória, menos o banco precisa ir ao disco.'))])) +
    secao('Rotas', 'Cada rota é um tipo de pedido ao servidor. Códigos e nomes de pessoas no endereço aparecem como ":x".', lado([
      cartao('Mais lentas na última hora', 'Com pelo menos 20 pedidos', s.rotas_lentas.length ? tabela(['Rota', 'Pedidos', 'Tempo (95%)', 'Média'], s.rotas_lentas.map(x => [x.rota, num(x.n), seg(x.p95_ms), seg(x.ms_medio)])) : nota('Sem medida na última hora.')),
      cartao('Com erro em 24 horas', '', s.rotas_erro.length ? tabela(['Rota', 'Código', 'Vezes', 'Última'], s.rotas_erro.map(x => [x.rota, x.codigo, num(x.n), quandoBR(x.ultima)])) : nota('Nenhum erro do servidor em 24 horas.'))])) +
    nota(`${num(a.copias)} ${a.copias === 1 ? 'cópia' : 'cópias'} do app no ar, com ${num(a.processos)} ${a.processos === 1 ? 'processo' : 'processos'}${a.versao ? `. Versão ${a.versao}` : ''}${a.no_ar_desde ? `, no ar desde ${quandoBR(a.no_ar_desde)}` : ''}. Esta página não usa o filtro de período e atualiza a cada 30 segundos.`)
}

// ---------------------------------------------------------------- aquisição e agosto x agora

function aquisicao([v, e], f) {
  const topo = cabeca('De onde vem o público', `Origem, anúncios e aparelho de quem visita o site e o app. Período: ${quando(f).split(',')[0]}, sempre até ontem.`)
  const entrada = secao('Como as pessoas entram', 'Forma de login de quem se cadastrou no período.', cartao('Cadastros por forma de login', '', barras(e.entrada.map(x => ({ nome: x.nome, atual: x.n })))))
  if (!v.ligado || v.erro) return topo + semVisitas(v) + entrada
  const t = v.total.atual, u = v.total.anterior
  if (!t) return topo + alerta('O Google Analytics fecha os números no fim de cada dia. Este período ainda não tem um dia fechado.') + entrada
  const emParte = itens => {
    const soma = k => itens.reduce((s, i) => s + i[k], 0), sa = soma('atual'), sb = soma('anterior')
    return itens.map(i => ({ nome: i.nome, atual: razao(i.atual, sa) ?? 0, anterior: razao(i.anterior, sb) ?? 0 })).filter(i => i.atual >= .5 || i.anterior >= .5)
  }
  const partes = (titulo, itens) => cartao(titulo, '', (u ? legenda([AGORA, AGOSTO]) : '') + barras(emParte(itens), { rotulo: pct, comparar: !!u }))
  const semNome = c => /^\((not set|direct|referral|organic)\)$/.test(c)
  return topo + grade([
    numero('No site ou no app agora', v.no_site_30min, { sub: 'Últimos 30 minutos, com ou sem conta' }),
    numero('Visitantes', t.visitantes, { ref: u?.visitantes, sub: 'Até ontem' }),
    numero('Visitas', t.visitas, { ref: u?.visitas, sub: 'Até ontem. A mesma pessoa pode visitar várias vezes' })], 'tres') + nota(NOTA_COOKIES) +
    secao('Origem e aparelho', 'Parte do público, em porcentagem, porque o aviso de cookies mudou o total.',
      lado([partes('Por onde chegaram', traduz(CANAIS, v.canais)), partes('Aparelho', traduz(APARELHOS, v.aparelhos))])) +
    secao('Anúncios e links', 'As 15 origens com mais visitas no período. "Sem campanha" é link sem a marcação de campanha.',
      cartao('Visitas por campanha', '', tabela(['Origem', 'Campanha', 'Visitas', 'Visitantes'], v.campanhas.map(c => [c.origem, semNome(c.campanha) ? 'Sem campanha' : c.campanha, num(c.visitas), num(c.visitantes)]), 2))) +
    (v.telas.length ? secao('', '', cartao('Telas mais vistas', 'Vezes que cada tela foi aberta', barras(v.telas.slice(0, 10).map(p => ({ nome: p.nome, atual: p.n }))))) : '') + entrada
}

const pontos = (curva, campo, dias) => curva.filter(c => c.dia <= dias).map(c => ({ dia: c.dia, v: c[campo] }))
const dupla = (titulo, texto, c, campo, dias) => linhas(titulo, texto, [{ ...AGORA, pontos: pontos(c.atual, campo, dias) }, { ...AGOSTO, pontos: pontos(c.anterior, campo, dias) }], dias)
const janela = dia => dia <= 8 ? 10 : dia <= 16 ? 20 : 30

function comparacao([c, v]) {
  if (!c.lancado) {
    const agosto = (titulo, texto, campo) => linhas(titulo, texto, [{ ...AGOSTO, pontos: pontos(c.curvas.anterior, campo, 30) }], 30)
    return cabeca('Agosto x agora', `O lançamento oficial ${c.lancamento ? `está marcado para ${dataBR(c.lancamento)}` : 'ainda não aconteceu'}. A comparação dia a dia começa nele, alinhada pelo dia 1 de cada lançamento. Até lá, as contas criadas desde ${dataBR(c.dia1)} aparecem nas outras páginas.`) +
      secao('O que agosto fez nos primeiros 30 dias', 'A referência para quando o lançamento começar. Dia 1 = 18/08.', lado([
        agosto('Cadastros por dia em agosto', '', 'cadastros'), agosto('Pessoas que usaram por dia em agosto', 'Só contas criadas desde 18/08', 'ativos')])) +
      nota('Em agosto o time vinha do draft; agora é por orçamento, no Brasileirão.')
  }
  const dias = janela(c.dia), a = c.atual, b = c.anterior
  const soma = l => l.map(x => ({ dia: x.dia, cadastros: l.filter(y => y.dia <= x.dia).reduce((s, y) => s + y.cadastros, 0) }))
  const temVisitas = !!v.curvas?.atual.length
  return cabeca('Agosto x agora', `Os dois lançamentos dia a dia, alinhados pelo dia 1 (18/08 e ${dataBR(c.lancamento)}). Hoje é o dia ${c.dia} e ainda não acabou: o último ponto de agora vai crescer. Esta página é só comparação e não usa o filtro de período.`) +
    lado([dupla('Cadastros por dia', '', c.curvas, 'cadastros', dias),
      dupla('Cadastros somados', 'Total desde o dia 1', { atual: soma(c.curvas.atual), anterior: soma(c.curvas.anterior) }, 'cadastros', dias),
      dupla('Pessoas que usaram por dia', 'Só contas de cada lançamento', c.curvas, 'ativos', dias),
      temVisitas && dupla('Visitantes por dia', 'Até ontem', v.curvas, 'visitantes', dias)]) +
    (temVisitas ? nota(NOTA_COOKIES) : semVisitas(v)) +
    secao('', '', cartao('Lado a lado', `Até o mesmo momento do dia ${c.dia}`, tabela(['', 'Agosto', 'Agora'], [
      ['Cadastros', num(b.cadastros), num(a.cadastros)], ['Ligas com amigos', num(b.ligas), num(a.ligas)], ['Convites aceitos', num(b.convites), num(a.convites)],
      ['Entram por convite', pct(b.pct_convite), pct(a.pct_convite)], ['Voltam no dia seguinte', pct(b.pct_volta_d1), pct(a.pct_volta_d1)]]))) +
    nota(`Em agosto o time vinha do draft; agora é por orçamento, no Brasileirão. Contas excluídas depois não entram em nenhum dos dois.${c.dia1 < c.lancamento ? ` Em "agora", quem criou a conta entre ${dataBR(c.dia1)} e o lançamento conta no que fez depois dele, mas não nos cadastros.` : ''}`)
}

// `filtro: false` = a página ignora o período escolhido; `cada` = segundos entre uma leitura e outra
export const PAGINAS = {
  inicio: { nome: 'Início', rotas: ['resumo', 'visitantes'], tela: inicio, filtro: true },
  eventos: { nome: 'Eventos', rotas: ['eventos', 'visitantes'], tela: eventos, filtro: true },
  funil: { nome: 'Funil', rotas: ['detalhe'], tela: funil, filtro: true },
  retorno: { nome: 'Retorno', rotas: ['detalhe', 'resumo'], tela: retorno, filtro: true },
  ligas: { nome: 'Ligas e convites', rotas: ['detalhe', 'resumo'], tela: ligas, filtro: true },
  servidor: { nome: 'Servidor', rotas: ['servidor'], tela: servidor, filtro: false, cada: 30 },
  aquisicao: { nome: 'Aquisição', rotas: ['visitantes', 'eventos'], tela: aquisicao, filtro: true },
  comparacao: { nome: 'Agosto x agora', rotas: ['comparacao', 'visitantes'], tela: comparacao, filtro: false },
}
