// Números INVENTADOS, só pra mostrar como o painel fica. Nada aqui veio do app.
import { LANCAMENTO } from './config.js'

const HORA = 3600000, DIA = 24 * HORA, MIN = 60000, DIA1 = '2026-12-15'
const meiaNoite = iso => Date.parse(`${iso}T03:00:00Z`)          // meia-noite de Brasília
const iso = ms => new Date(ms - 3 * HORA).toISOString().slice(0, 10)
const onda = i => .75 + .25 * Math.sin(i * 1.7)
const cai = (topo, i, f) => Math.round(topo * Math.exp(-i / f) * onda(i) + 6)
const pares = (nomes, linhas) => linhas.map(l => Object.fromEntries(nomes.map((n, i) => [n, l[i]])))
const soma = (c, k) => c.reduce((s, x) => s + (x[k] ?? 0), 0)
const dias = (a, b) => Math.round((meiaNoite(b) - meiaNoite(a)) / DIA)
const DIAS = [1, 2, 3, 7, 14, 30]

/** Um dia do lançamento que começou em `ini`: i = 0 é o dia 1. `agora` reduz o dia que ainda não acabou. */
function umDia(ini, i, topo, f, parte = 1) {
  const c = Math.round(cai(topo, i, f) * parte)
  return {
    dia: i + 1, data: iso(meiaNoite(ini) + i * DIA), cadastros: c, mister: Math.round(c * .84), times: Math.round(c * .58), ligas: Math.round(c / 7),
    convites: Math.round(c / 3.2), ativos: Math.round(cai(topo * 1.5, i, f * 2.4) * parte), visitantes: cai(topo * 4, i, f),
  }
}
const trecho = (ini, de, n, topo, f, parteDoUltimo = 1) => Array.from({ length: n }, (_, k) => umDia(ini, dias(ini, de) + k, topo, f, k === n - 1 ? parteDoUltimo : 1))
const volta = (c, fechados) => c.map((x, k) => ({
  dia: x.dia, data: x.data, cadastros: x.cadastros,
  voltaram: Object.fromEntries(DIAS.map(n => [n, k + n < fechados ? Math.round(x.cadastros * .42 / (1 + n * .16) * onda(x.dia + n)) : null])),
}))
const taxa = (linhas, n) => {
  const usa = linhas.filter(l => l.voltaram[n] != null), base = soma(usa, 'cadastros')
  return base ? Math.round(1000 * usa.reduce((s, l) => s + l.voltaram[n], 0) / base) / 10 : null
}

const lancado = hoje => !!LANCAMENTO && LANCAMENTO <= hoje
/** Um dia de agora: antes do lançamento oficial pouca gente e sem pico; dele em diante, a curva de um lançamento. */
function diaDeAgora(data, hoje, parte) {
  if (lancado(hoje) && data >= LANCAMENTO) return umDia(LANCAMENTO, dias(LANCAMENTO, data), 420, 7, parte)
  const i = dias(DIA1, data)
  return { ...umDia(DIA1, 0, 44 * onda(i + 2), 1e9, parte), data, dia: lancado(hoje) ? dias(LANCAMENTO, data) + 1 : null }
}
const agostoNoDia = data => umDia('2026-08-18', dias(LANCAMENTO, data), 300, 5)

/** O período pedido, com o mesmo trecho de agosto quando ele começa no lançamento oficial ou depois. */
function periodo(f) {
  const n = dias(f.de, f.ate) + 1, hojeParte = f.ate === f.hoje ? Math.max(.08, (Date.now() - meiaNoite(f.hoje)) / DIA) : 1
  const mais = f.todos ? 1.35 : 1
  const atual = Array.from({ length: n }, (_, k) => diaDeAgora(iso(meiaNoite(f.de) + k * DIA), f.hoje, k === n - 1 ? hojeParte : 1))
    .map(x => ({ ...x, ativos: Math.round(x.ativos * mais), ligas: Math.round(x.ligas * mais) }))
  const antes = lancado(f.hoje) && f.de >= LANCAMENTO ? trecho('2026-08-18', iso(meiaNoite('2026-08-18') + dias(LANCAMENTO, f.de) * DIA), n, 300, 5, hojeParte) : null
  const fechados = dias(f.de, f.hoje)
  const ret = volta(atual, fechados), retAntes = antes ? volta(antes, 99) : []
  const lado = (c, r, convite, comp) => {
    const cad = soma(c, 'cadastros')
    return {
      cadastros: cad, inicios: Math.round(cad * 1.31), mister: soma(c, 'mister'), times: soma(c, 'times'), ligas: soma(c, 'ligas'), convites: soma(c, 'convites'),
      ativos: Math.round(Math.max(...c.map(x => x.ativos)) * (1 + .35 * Math.log(c.length))), pct_mister: cad ? 84.1 : null, pct_time: cad ? 58.3 : null,
      pct_convite: cad ? convite : null, pct_volta_d1: comp ? taxa(comp, 1) && taxa(r, 1) : taxa(r, 1), pct_volta_d7: comp ? taxa(comp, 7) && taxa(r, 7) : taxa(r, 7),
      cadastros_ate_ontem: fechados > 0 ? soma(c.slice(0, Math.min(c.length, fechados)), 'cadastros') : null,
    }
  }
  return { n, atual, antes, ret, retAntes, a: lado(atual, ret, 31.4), b: antes ? lado(antes, retAntes, 21.7, ret) : null, hojeParte }
}
const publico = f => ({ de: f.de, ate: f.ate, base: f.todos ? 'todos' : 'novos', dia1: DIA1, hoje: f.hoje, dias: dias(f.de, f.ate) + 1, lancamento: LANCAMENTO, lancado: lancado(f.hoje), espelho: lancado(f.hoje) && f.de >= LANCAMENTO })
const perfil = h => Math.max(.2, Math.sin((h - 5) / 24 * Math.PI) ** 2 * 2.2)   // a forma de um dia: fraco de madrugada, forte à noite
const hoje = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' })
const padrao = () => ({ de: DIA1, ate: hoje(), todos: false, hoje: hoje(), dia1: DIA1 })
const diaDoLancamento = () => lancado(hoje()) ? dias(LANCAMENTO, hoje()) + 1 : null

export const exemplo = {
  resumo(f) {
    const p = periodo(f), h0 = Math.floor(Date.now() / HORA) * HORA, mais = f.todos ? 1.35 : 1
    const umSo = f.de === f.ate, ate = umSo && f.ate === f.hoje ? Math.floor((Date.now() - meiaNoite(f.de)) / HORA) : 23
    const horas = Array.from({ length: 24 }, (_, h) => {
      const parte = h <= ate ? perfil(h) / 24 : 0, c = Math.round(p.atual[0].cadastros / p.hojeParte * parte)
      return { hora: new Date(meiaNoite(f.de) + h * HORA).toISOString(), cadastros: c, mister: Math.round(c * .84), times: Math.round(c * .58), ativos: Math.round(p.atual[0].ativos / p.hojeParte * parte * 2.4) }
    })
    return {
      dia: diaDoLancamento(), filtro: publico(f),
      agora: {
        online: Math.round(143 * mais), ativos_hoje: Math.round(618 * mais), cadastros_hoje: periodo({ ...f, de: f.hoje, ate: f.hoje }).a.cadastros, cadastros_ontem_ate_agora: Math.round(periodo({ ...f, de: f.hoje, ate: f.hoje }).a.cadastros * 1.18), jogo_ao_vivo: false,
        por_hora: Array.from({ length: 24 }, (_, i) => ({ hora: new Date(h0 - (23 - i) * HORA).toISOString(), ativos: Math.round((70 + 60 * Math.sin(i / 3.5) + 3 * i) * mais), cadastros: Math.round(4 + 3 * Math.sin(i / 3.5)) })),
      },
      periodo: p.a, anterior: p.b,
      serie: { por: umSo ? 'hora' : 'dia', pontos: umSo ? horas : p.atual, anterior: umSo || !lancado(f.hoje) || f.ate < LANCAMENTO ? [] : p.atual.map(x => x.data < LANCAMENTO ? null : agostoNoDia(x.data).cadastros) },
    }
  },
  eventos(f) {
    const { a } = periodo(f), q = x => Math.round(a.cadastros * x)
    const ev = (grupo, nome, vezes, pessoas, nota = '') => ({ grupo, nome, vezes, pessoas, nota })
    return {
      filtro: publico(f),
      eventos: [
        ev('Cadastro', 'Começaram o cadastro', a.inicios, null, 'Voltaram do Google ou da Apple ainda sem conta. Conta vezes: a mesma pessoa pode começar mais de uma vez.'),
        ev('Cadastro', 'Concluíram o cadastro', a.cadastros, a.cadastros, 'A conta só nasce no último passo.'),
        ev('Cadastro', 'Escolheram o time do coração', null, q(.74), 'Entre os cadastros do período.'),
        ev('Cadastro', 'Inscreveram-se no PS5', q(.41), q(.41)),
        ev('Jogo', 'Entraram na Liga do Mister', a.mister, a.mister),
        ev('Jogo', 'Fecharam o elenco de 16', Math.round(a.times * 1.12), a.times, 'Vezes são times: uma pessoa pode ter mais de um.'),
        ev('Jogo', 'Contrataram montando o elenco', q(11.8), q(.79)),
        ev('Jogo', 'Trocaram atleta no mercado', q(.92), q(.33), 'Com o elenco já fechado.'),
        ev('Jogo', 'Venderam atleta', q(.38), q(.17)),
        ev('Amigos', 'Criaram liga com amigos', a.ligas, Math.round(a.ligas * .93)),
        ev('Amigos', 'Entraram em liga por convite', a.convites, Math.round(a.convites * .9)),
        ev('Volta', 'Usaram o app', null, a.ativos, 'Pessoas diferentes com o app aberto no período.'),
        ev('Volta', 'Entraram de novo (login)', q(.52), q(.3), 'Quem já estava logado não faz login outra vez.'),
        ev('Volta', 'Ligaram os avisos no celular', q(.37), q(.34), 'Vezes são aparelhos.'),
      ],
      plataformas: pares(['chave', 'nome', 'pessoas', 'novas'], [['app_ios', 'App do iPhone', Math.round(a.ativos * .34), Math.round(a.ativos * .29)], ['app_android', 'App do Android', Math.round(a.ativos * .27), Math.round(a.ativos * .23)],
        ['site_celular', 'Site no celular', Math.round(a.ativos * .41), Math.round(a.ativos * .38)], ['site_computador', 'Site no computador', Math.round(a.ativos * .09), Math.round(a.ativos * .07)]]),
      plataformas_desde: new Date(meiaNoite(DIA1) + 9 * HORA).toISOString(),
      entrada: pares(['nome', 'n'], [['Google', q(.71)], ['Apple', q(.27)], ['E-mail e senha', a.cadastros - q(.71) - q(.27)]]),
    }
  },
  detalhe(f) {
    const p = periodo(f), c = p.a.cadastros, q = x => Math.round(c * x)
    return {
      dia: diaDoLancamento(), filtro: publico(f),
      funil: pares(['nome', 'n'], [['Criou a conta', c], ['Entrou na Liga do Mister', p.a.mister], ['Fechou o elenco de 16', p.a.times], ['Voltou em outro dia', q(.36)]]),
      retorno: { dias: DIAS, atual: p.ret.slice(-30), anterior: p.retAntes.slice(-30) },
      ligas: {
        criadas: p.a.ligas, criaram: Math.round(p.a.ligas * .93), entraram_por_convite: p.a.convites, convidados_por_criador: p.a.ligas ? Math.round(10 * p.a.convites / (p.a.ligas * .93)) / 10 : null,
        media_pessoas: p.a.ligas ? 3.4 : null, tamanhos: pares(['nome', 'n'], [['Só quem criou', .3], ['2 a 3 pessoas', .34], ['4 a 7 pessoas', .25], ['8 ou mais', .11]]).map(t => ({ nome: t.nome, n: Math.round(p.a.ligas * t.n) })),
      },
    }
  },
  comparacao() {
    const base = { dia: diaDoLancamento(), lancado: lancado(hoje()), lancamento: LANCAMENTO, dia1: DIA1 }, agosto = trecho('2026-08-18', '2026-08-18', 30, 300, 5)
    if (!base.lancado) return { ...base, atual: null, anterior: null, curvas: { atual: [], anterior: agosto } }
    const p = periodo({ ...padrao(), de: LANCAMENTO })
    return { ...base, atual: p.a, anterior: p.b, curvas: { atual: p.atual.slice(-30), anterior: agosto } }
  },
  servidor() {
    const m0 = Math.floor(Date.now() / MIN) * MIN - 2 * MIN, h0 = Math.floor(Date.now() / HORA) * HORA
    const minutos = Array.from({ length: 120 }, (_, i) => {
      const pedidos = Math.round(260 + 90 * Math.sin(i / 9) + 40 * Math.sin(i * 1.3) + (i > 70 && i < 82 ? 240 : 0))
      return { min: new Date(m0 - (119 - i) * MIN).toISOString(), pedidos, p95_ms: Math.round(380 + 120 * Math.sin(i / 7) + (i > 70 && i < 82 ? 700 : 0)), erros: i % 41 ? 0 : 2, recusados: 0, c4xx: Math.round(pedidos * .02),
        nucleos: Math.round((1.1 + pedidos / 420) * 100) / 100, memoria_mb: 1480 + Math.round(30 * Math.sin(i / 20)) }
    })
    return {
      atraso_min: 2, minuto_ligado: true,
      agora: { processos: 8, copias: 2, nucleos_em_uso: 1.74, nucleos_limite: 5.6, memoria_mb: 2960, memoria_limite_mb: 8192, versao: 'exemplo', no_ar_desde: new Date(h0 - 31 * HORA).toISOString(), online: 193, jogo_ao_vivo: false },
      minutos,
      horas: Array.from({ length: 24 }, (_, i) => ({ hora: new Date(h0 - (23 - i) * HORA).toISOString(), pedidos: Math.round(9000 + 7000 * Math.sin(i / 3.5) + 200 * i), p95_ms: Math.round(420 + 260 * Math.sin(i / 3.5)), recusados: 0, erros: i % 7 ? 0 : 3, c4xx: 140 + 9 * i })),
      banco: { tamanho_mb: 1843.2, conexoes: 46, max_conexoes: 200, cache_pct: 99.62 },
      tarefas: pares(['nome', 'ha_s', 'ok'], [['Coleta dos jogos', 140, true], ['Placar ao vivo', 5400, null], ['Projeções e ranking', 21600, null], ['Calendário de jogos', 43200, null]]),
      rotas_lentas: pares(['rota', 'n', 'p95_ms', 'ms_medio'], [['GET /api/leagues/:id/ranking', 812, 940, 310], ['POST /api/leagues/:id/mercado/comprar', 344, 720, 260], ['GET /api/robozao/rodada', 2210, 510, 140], ['GET /api/players', 1630, 430, 120]]),
      rotas_erro: [{ rota: 'GET /api/leagues/preview/:x', codigo: 500, n: 3, ultima: new Date(h0 - 5 * HORA).toISOString() }],
      limites: { p95_ms: 1500, pct_recusados: 1, pct_nucleos: 70 },
    }
  },
  visitantes(f = padrao()) {
    const p = periodo(f), fechados = Math.min(p.n, dias(f.de, f.hoje))
    if (fechados < 1) return { ligado: true, no_site_30min: 212, filtro: publico(f), dias_fechados: 0, de: null, ate: null, total: { atual: null, anterior: null }, curvas: { atual: [], anterior: [] }, canais: [], aparelhos: [], campanhas: [], plataformas: [], telas: [], eventos: [], downloads: [] }
    const at = p.atual.slice(0, fechados), an = p.antes?.slice(0, fechados), v = soma(at, 'visitantes'), w = an ? soma(an, 'visitantes') : 0, q = x => Math.round(v * x), r = x => Math.round(w * x)
    const c = soma(at, 'cadastros'), e = (evento, vezes, pessoas) => ({ evento, vezes: Math.round(c * vezes), pessoas: Math.round(c * pessoas), plataformas: { app_ios: Math.round(c * vezes * .33), app_android: Math.round(c * vezes * .25), atalho_instalado: Math.round(c * vezes * .04), site_celular: Math.round(c * vezes * .31), site_computador: Math.round(c * vezes * .07) } })
    return {
      ligado: true, no_site_30min: 212, filtro: publico(f), dias_fechados: fechados, de: at[0].data, ate: at.at(-1).data,
      total: { atual: { visitantes: v, novos: q(.91), visitas: q(1.58) }, anterior: an ? { visitantes: w, novos: r(.89), visitas: r(1.44) } : null },
      curvas: { atual: at, anterior: an ? (f.de === LANCAMENTO ? trecho('2026-08-18', '2026-08-18', 30, 300, 5) : an) : [] },
      canais: pares(['nome', 'atual', 'anterior'], [['Paid Social', q(.54), r(.76)], ['Direct', q(.2), r(.12)], ['Organic Social', q(.16), r(.05)], ['Organic Search', q(.07), r(.05)], ['Organic Video', q(.03), r(.02)]]),
      aparelhos: pares(['nome', 'atual', 'anterior'], [['mobile', q(.87), r(.9)], ['desktop', q(.12), r(.09)], ['tablet', q(.01), r(.01)]]),
      campanhas: pares(['origem', 'campanha', 'visitas', 'visitantes'], [['instagram / paid', 'exemplo-lancamento', q(.46), q(.37)], ['(direct) / (none)', '(direct)', q(.3), q(.2)], ['instagram / social', 'exemplo-bio', q(.18), q(.14)], ['google / organic', '(organic)', q(.1), q(.07)]]),
      plataformas: pares(['nome', 'n'], [['site_celular', q(.48)], ['app_ios', q(.21)], ['app_android', q(.16)], ['site_computador', q(.11)], ['atalho_instalado', q(.04)]]),
      telas: pares(['nome', 'n'], [['Início', q(1.46)], ['Mercado', q(1.15)], ['Meu time', q(.98)], ['Tabela da liga', q(.62)], ['Perfil do atleta', q(.43)]]),
      eventos: [e('mercado_contratou', 9.4, .62), e('perfil_jogador_visto', 6.1, .55), e('login', 1.9, .7), e('escalacao_salva', 1.2, .44), e('sign_up', .8, .8), e('liga_entrou', .78, .66), e('tutorial_complete', .59, .59),
        e('elenco_fechado', .5, .46), e('convite_compartilhado', .31, .2), e('notificacao_ativada', .29, .27), e('ps5_inscrito', .28, .28), e('app_baixar', .22, .19), e('liga_criada', .12, .11), e('resultado_compartilhado', .06, .05), e('erro_visto', .03, .03)],
      downloads: pares(['canal', 'vezes', 'pessoas'], [['app_store', Math.round(c * .11), Math.round(c * .1)], ['google_play', Math.round(c * .08), Math.round(c * .07)], ['atalho', Math.round(c * .03), Math.round(c * .02)]]),
    }
  },
}
