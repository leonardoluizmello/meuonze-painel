// Números INVENTADOS, só pra mostrar como o painel fica. Nada aqui veio do app.
const HORA = 3600000, DIA = 24 * HORA, D1 = Date.UTC(2026, 11, 15, 3), A1 = Date.UTC(2026, 7, 18, 3)
const onda = i => .75 + .25 * Math.sin(i * 1.7)
const cai = (topo, i, f) => Math.round(topo * Math.exp(-i / f) * onda(i) + 6)
const hora = i => new Date(Math.floor(Date.now() / HORA) * HORA - (23 - i) * HORA).toISOString()
const vinteQuatro = f => Array.from({ length: 24 }, (_, i) => ({ hora: hora(i), ...f(i) }))
const pares = (nomes, linhas) => linhas.map(l => Object.fromEntries(nomes.map((n, i) => [n, l[i]])))
const soma = (c, k) => c.reduce((s, x) => s + x[k], 0)

const curva = (ini, n, topo, f) => Array.from({ length: n }, (_, i) => ({
  dia: i + 1, data: new Date(ini + i * DIA).toISOString().slice(0, 10), cadastros: cai(topo, i, f), ligas: cai(topo / 6, i, f),
  ativos: cai(topo * 1.4, i, f * 2), visitantes: cai(topo * 4, i, f),
}))
const DIAS = [1, 2, 3, 7, 14, 30]
const volta = (c, ate) => c.map(x => ({
  dia: x.dia, data: x.data, cadastros: x.cadastros,
  voltaram: Object.fromEntries(DIAS.map(n => [n, x.dia + n < ate ? Math.round(x.cadastros * .42 / (1 + n * .16) * onda(x.dia + n)) : null])),
}))
const agora = curva(D1, 9, 420, 7), antes = curva(A1, 30, 300, 5)
const lado = (c, convite, d1, d7) => ({
  cadastros: soma(c, 'cadastros'), cadastros_dias_fechados: soma(c.slice(0, 8), 'cadastros'), ligas: soma(c, 'ligas'),
  convite: Math.round(soma(c, 'cadastros') * convite / 100), pct_convite: convite, pct_volta_d1: d1, pct_volta_d7: d7,
})
const A = lado(agora, 34.2, 38.4, 19.1), B = lado(antes.slice(0, 9), 21.7, 29.6, 11.3)
const parte = f => Math.round(A.cadastros * f)

export const exemplo = {
  resumo: () => ({
    dia: 9,
    agora: {
      online: 143, ativos_hoje: 618, cadastros_hoje: agora[8].cadastros, cadastros_ontem_ate_agora: 81, jogo_ao_vivo: true,
      por_hora: vinteQuatro(i => ({ ativos: Math.round(70 + 60 * Math.sin(i / 3.5) + 3 * i), cadastros: Math.round(4 + 3 * Math.sin(i / 3.5)) })),
    },
    atual: { ...A, times_montados: parte(.61), pct_time_montado: 61 }, anterior: B, total: { contas: 5210, ligas: 742 },
  }),
  detalhe: () => ({
    dia: 9, curvas: { atual: agora, anterior: antes },
    funil: pares(['nome', 'n'], [['Criou a conta', parte(1)], ['Criou um time', parte(.82)], ['Fechou o elenco de 16', parte(.61)], ['Voltou em outro dia', parte(.37)]]),
    entrada: pares(['nome', 'n'], [['Google', parte(.71)], ['Apple', parte(.27)], ['E-mail e senha', parte(.02)]]),
    retorno: { dias: DIAS, atual: volta(agora, 9), anterior: volta(antes, 99) },
    ligas: {
      criadas: A.ligas, criaram: 260, entraram_por_convite: 702, convidados_por_criador: 2.7, media_pessoas: 3.4,
      tamanhos: pares(['nome', 'n'], [['Só quem criou', 89], ['2 a 3 pessoas', 101], ['4 a 7 pessoas', 74], ['8 ou mais', 33]]),
    },
  }),
  saude: () => ({
    processos: 4, copias: 1, coletor_s: 22, limite_p95_ms: 1500,
    horas: vinteQuatro(i => ({ pedidos: Math.round(9000 + 7000 * Math.sin(i / 3.5) + 200 * i), p95_ms: Math.round(420 + 260 * Math.sin(i / 3.5)), recusados: 0, erros: i % 7 ? 0 : 3 })),
  }),
  visitantes: () => ({
    ligado: true, no_site_30min: 212, dias_fechados: 8,
    total: { atual: { visitantes: 6240, novos: 5710, visitas: 9830 }, anterior: { visitantes: 4980, novos: 4420, visitas: 7150 } },
    curvas: { atual: agora.slice(0, 8), anterior: antes },
    canais: pares(['nome', 'atual', 'anterior'], [['Paid Social', 3380, 3790], ['Direct', 1240, 580], ['Organic Social', 990, 230], ['Organic Search', 420, 290], ['Organic Video', 210, 90]]),
    aparelhos: pares(['nome', 'atual', 'anterior'], [['mobile', 5420, 4510], ['desktop', 760, 440], ['tablet', 60, 30]]),
    campanhas: pares(['origem', 'campanha', 'visitas', 'visitantes'], [['instagram / paid', 'exemplo-lancamento', 2900, 2310], ['(direct) / (none)', '(direct)', 1900, 1240], ['instagram / social', 'exemplo-bio', 1120, 880], ['google / organic', '(organic)', 640, 420]]),
    plataformas: pares(['nome', 'n'], [['web', 4100], ['app_ios', 1320], ['app_android', 820]]),
    telas: pares(['nome', 'n'], [['Início', 9100], ['Mercado', 7200], ['Meu time', 6100], ['Tabela da liga', 3900], ['Perfil do atleta', 2700]]),
  }),
}
