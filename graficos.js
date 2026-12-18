// Desenhos do painel: SVG e HTML escritos à mão, sem biblioteca. Todo texto que vem de fora passa pelo esc().
export const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const nf = new Intl.NumberFormat('pt-BR')
const nf1 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })
export const num = n => n == null ? '–' : nf.format(n)
export const dec = n => n == null ? '–' : nf1.format(n)
export const pct = n => n == null ? '–' : `${nf1.format(n)}%`
export const razao = (a, b) => a == null || !b ? null : Math.round(1000 * a / b) / 10
const curto = n => n >= 10000 ? `${nf1.format(n / 1000)} mil` : nf.format(n)
const horaBR = h => new Date(h).toLocaleTimeString('pt-BR', { hour: '2-digit', timeZone: 'America/Sao_Paulo' }).slice(0, 2) + 'h'
/** 14h32, no horário de Brasília. */
export const minutoBR = h => new Date(h).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }).replace(':', 'h')
export { horaBR }

// largura do desenho perto da largura na tela: assim a letra não encolhe no celular
const largura = largo => innerWidth <= 480 ? 320 : innerWidth <= 860 ? innerWidth - 80 : largo ? Math.min(1040, innerWidth - 80) : 500

function teto(max) {
  if (max <= 4) return { topo: 4, passo: 1 }
  const base = 10 ** Math.floor(Math.log10(max / 4))
  const passo = [1, 2, 2.5, 5, 10].map(m => m * base).find(p => p >= 1 && Number.isInteger(p) && p * 4 >= max) ?? Math.ceil(max / 4)
  return { topo: passo * Math.ceil(max / passo), passo }
}

/** `textos` = quantas das primeiras colunas são texto (alinham à esquerda e quebram linha). */
export const tabela = (cab, linhas, textos = 1) => `<div class="rola"><table${textos > 1 ? ' class="textos"' : ''}><thead><tr>${cab.map(c => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${linhas.map(l => `<tr>${l.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
export const verTabela = (cab, linhas) => `<details><summary>Ver em tabela</summary>${tabela(cab, linhas)}</details>`

/** Duas linhas dia a dia: o lançamento de agora (marca) e agosto (cinza). series: [{nome, cor, pontos: [{dia, v}]}] */
export function linhas(titulo, texto, series, dias, rotulo = num) {
  const L = largura(), A = 220, e = 46, d = 48, t = 12, b = 28
  const { topo, passo } = teto(Math.max(0, ...series.flatMap(s => s.pontos.map(p => p.v))))
  const x = dia => e + (L - e - d) * (dias > 1 ? (dia - 1) / (dias - 1) : 0)
  const y = v => t + (A - t - b) * (1 - v / topo)
  let g = ''
  for (let v = 0; v <= topo; v += passo) g += `<line x1="${e}" x2="${L - d}" y1="${y(v)}" y2="${y(v)}" stroke="var(--linha)"/><text x="${e - 8}" y="${y(v) + 4}" text-anchor="end">${curto(v)}</text>`
  for (const dia of [1, 5, 10, 15, 20, 25, 30].filter(n => n <= dias)) g += `<text x="${x(dia)}" y="${A - 6}" text-anchor="middle">${dia === 1 ? 'dia 1' : dia}</text>`
  const fins = []
  for (const s of [...series].reverse()) {
    if (!s.pontos.length) continue
    const u = s.pontos.at(-1)
    g += `<polyline points="${s.pontos.map(p => `${x(p.dia)},${y(p.v)}`).join(' ')}" fill="none" stroke="${s.cor}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(u.dia)}" cy="${y(u.v)}" r="5" fill="${s.cor}" stroke="var(--cartao)" stroke-width="2"/>`
    fins.push({ x: x(u.dia) + 9, y: y(u.v) + 4, v: u.v })
  }
  if (fins.length === 2 && Math.abs(fins[0].x - fins[1].x) < 50 && Math.abs(fins[0].y - fins[1].y) < 14) fins.shift()
  g += fins.map(f => `<text class="fim" x="${f.x}" y="${f.y}">${rotulo(f.v)}</text>`).join('')
  const porDia = Array.from({ length: dias }, (_, i) => series.map(s => s.pontos.find(p => p.dia === i + 1)?.v))
  const dicas = porDia.map((vs, i) => `Dia ${i + 1}\n` + series.map((s, k) => `${s.nome}: ${vs[k] == null ? '–' : rotulo(vs[k])}`).join('\n'))
  g += `<line class="mira" y1="${t}" y2="${A - b}" stroke="var(--mudo)" visibility="hidden"/>`
  const larg = (L - e - d) / Math.max(1, dias - 1)
  g += dicas.map((dc, i) => `<rect x="${x(i + 1) - larg / 2}" y="0" width="${larg}" height="${A - b}" fill="transparent" data-mira="${x(i + 1)}" data-dica="${esc(dc)}"/>`).join('')
  return `<div class="cartao"><h3>${esc(titulo)}</h3>${texto ? `<p>${esc(texto)}</p>` : ''}${legenda(series)}<svg viewBox="0 0 ${L} ${A}" role="img" aria-label="${esc(titulo)}">${g}</svg>${verTabela(['Dia', ...series.map(s => s.nome)], porDia.map((v, i) => [i + 1, ...v.map(n => n == null ? '–' : rotulo(n))]))}</div>`
}

export const legenda = series => series.length < 2 ? '' : `<div class="legenda">${series.map(s => `<span><i style="background:${s.cor}"></i>${esc(s.nome)}</span>`).join('')}</div>`

/** Colunas no tempo (por hora ou por dia). pontos: [{x: rótulo do eixo, titulo: cabeça da dica, v, ref, extra}].
 *  `ref` é o mesmo ponto em agosto: vira um traço cinza atravessando a coluna. */
export function colunas(pontos, { nome, cor = 'var(--atual)', tinta = '', altura = 200, limite = null, rotulo = num, noEixo = curto, eixo = true, largo = false, refNome = 'Agosto' }) {
  const L = largura(largo), e = eixo ? 46 : 0, t = 14, b = 22, A = altura, n = pontos.length
  const { topo, passo } = teto(Math.max(limite ?? 0, ...pontos.flatMap(p => [p.v ?? 0, p.ref ?? 0])))
  const faixa = (L - e) / n, larg = Math.max(1, Math.min(28, faixa - (faixa > 8 ? 4 : 1)))
  const y = v => t + (A - t - b) * (1 - v / topo)
  const cinza = tinta ? ` style="fill:${tinta}"` : ''
  const cada = Math.max(1, Math.ceil(n / Math.max(1, Math.floor((L - e) / 46))))
  let g = '', marcas = ''
  if (eixo) for (let v = 0; v <= topo; v += passo) g += `<line x1="${e}" x2="${L}" y1="${y(v)}" y2="${y(v)}" stroke="var(--linha)"/><text x="${e - 8}" y="${y(v) + 4}" text-anchor="end">${noEixo(v)}</text>`
  pontos.forEach((p, i) => {
    const cx = e + faixa * i + faixa / 2, h = Math.max(0, y(0) - y(p.v ?? 0)), r = Math.min(4, h, larg / 2)
    if (h > 0) g += `<path d="M${cx - larg / 2},${y(0)} v${-(h - r)} q0,${-r} ${r},${-r} h${larg - 2 * r} q${r},0 ${r},${r} v${h - r} z" fill="${cor}"/>`
    if (p.ref != null) marcas += `<line x1="${cx - larg / 2 - 2}" x2="${cx + larg / 2 + 2}" y1="${y(p.ref)}" y2="${y(p.ref)}" stroke="var(--cartao)" stroke-width="6" stroke-linecap="round"/><line x1="${cx - larg / 2 - 2}" x2="${cx + larg / 2 + 2}" y1="${y(p.ref)}" y2="${y(p.ref)}" stroke="var(--agosto)" stroke-width="3" stroke-linecap="round"/>`
    if ((n - 1 - i) % cada === 0) g += `<text x="${cx}" y="${A - 5}" text-anchor="middle"${cinza}>${esc(p.x)}</text>`
  })
  g += marcas
  if (limite != null) g += `<line x1="${e}" x2="${L}" y1="${y(limite)}" y2="${y(limite)}" stroke="var(--mudo)" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${L}" y="${y(limite) - 6}" text-anchor="end">limite ${rotulo(limite)}</text>`
  g += pontos.map((p, i) => `<rect x="${e + faixa * i}" y="0" width="${faixa}" height="${A - b}" fill="transparent" data-dica="${esc(`${p.titulo}\n${nome}: ${p.v == null ? '–' : rotulo(p.v)}${p.ref != null ? `\n${refNome}: ${rotulo(p.ref)}` : ''}${p.extra ? `\n${p.extra}` : ''}`)}"/>`).join('')
  return `<svg viewBox="0 0 ${L} ${A}" role="img" aria-label="${esc(nome)}">${g}</svg>`
}

/** Uma medida minuto a minuto. pontos: [{t: hora ISO, v (null = sem leitura), extra}]. A linha quebra onde não há leitura. */
export function tempo(pontos, { nome, limite = null, rotulo = num, noEixo = curto, altura = 170 }) {
  const L = largura(), e = 46, d = 10, t = 14, b = 22, A = altura, n = pontos.length
  const { topo, passo } = teto(Math.max(limite ?? 0, ...pontos.map(p => p.v ?? 0)))
  const x = i => e + (L - e - d) * (n > 1 ? i / (n - 1) : 0)
  const y = v => t + (A - t - b) * (1 - v / topo)
  let g = ''
  for (let v = 0; v <= topo; v += passo) g += `<line x1="${e}" x2="${L - d}" y1="${y(v)}" y2="${y(v)}" stroke="var(--linha)"/><text x="${e - 8}" y="${y(v) + 4}" text-anchor="end">${noEixo(v)}</text>`
  pontos.forEach((p, i) => { if (new Date(p.t).getUTCMinutes() % 30 === 0 && x(i) > e + 18 && x(i) < L - d - 18) g += `<text x="${x(i)}" y="${A - 5}" text-anchor="middle">${minutoBR(p.t)}</text>` })
  let trecho = []
  const fecha = () => {
    if (trecho.length === 1) g += `<circle cx="${trecho[0][0]}" cy="${trecho[0][1]}" r="2" fill="var(--atual)"/>`
    else if (trecho.length) g += `<polyline points="${trecho.map(q => q.join(',')).join(' ')}" fill="none" stroke="var(--atual)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`
    trecho = []
  }
  pontos.forEach((p, i) => p.v == null ? fecha() : trecho.push([x(i), y(p.v)]))
  fecha()
  if (limite != null) g += `<line x1="${e}" x2="${L - d}" y1="${y(limite)}" y2="${y(limite)}" stroke="var(--mudo)" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${L - d}" y="${y(limite) - 6}" text-anchor="end">limite ${rotulo(limite)}</text>`
  g += `<line class="mira" y1="${t}" y2="${A - b}" stroke="var(--mudo)" visibility="hidden"/>`
  const larg = (L - e - d) / Math.max(1, n - 1)
  g += pontos.map((p, i) => `<rect x="${x(i) - larg / 2}" y="0" width="${larg}" height="${A - b}" fill="transparent" data-mira="${x(i)}" data-dica="${esc(`${minutoBR(p.t)}\n${nome}: ${p.v == null ? 'sem leitura' : rotulo(p.v)}${p.extra ? `\n${p.extra}` : ''}`)}"/>`).join('')
  return `<svg viewBox="0 0 ${L} ${A}" role="img" aria-label="${esc(nome)}, minuto a minuto">${g}</svg>`
}

/** Barras deitadas; com `anterior`, cada linha leva a barra fina de agosto embaixo. itens: [{nome, atual, anterior}] */
export function barras(itens, { rotulo = num, comparar = false, medida = '' } = {}) {
  const max = Math.max(1e-9, ...itens.flatMap(i => [i.atual ?? 0, comparar ? i.anterior ?? 0 : 0]))
  const um = (v, cor, ref, nome) => `<div class="barra${ref ? ' ref' : ''}" data-dica="${esc(`${nome}\n${ref ? 'Agosto' : 'Agora'}: ${rotulo(v)}`)}"><i style="width:${Math.max(0, 78 * (v ?? 0) / max)}%;background:${cor}"></i><span>${rotulo(v)}</span></div>`
  return `<div class="barras"${medida ? ` role="group" aria-label="${esc(medida)}"` : ''}>${itens.map(i => `<div class="nome">${esc(i.nome)}</div><div class="par">${um(i.atual, 'var(--atual)', false, i.nome)}${comparar ? um(i.anterior, 'var(--agosto)', true, i.nome) : ''}</div>`).join('')}</div>`
}

/** Retorno por dia de cadastro: quanto mais forte o roxo, mais gente voltou. */
export function calor(linhasDados, dias) {
  const usa = linhasDados.filter(l => l.cadastros > 0)
  if (!usa.length) return '<p class="nota">Ainda não há cadastros neste período.</p>'
  const cel = (l, n) => {
    const v = l.voltaram[n]
    if (v == null) return '<td class="seco">–</td>'
    const p = razao(v, l.cadastros), f = Math.min(1, p / 60)
    return `<td style="background:color-mix(in oklab, var(--atual) ${Math.round(f * 85)}%, var(--cartao));color:${f > .75 ? '#fff' : 'var(--tinta)'}" data-dica="${esc(`Cadastros de ${dataBR(l.data)}\n${num(v)} de ${num(l.cadastros)} voltaram ${n} ${n === 1 ? 'dia' : 'dias'} depois`)}">${pct(p)}</td>`
  }
  return `<div class="rola"><table class="calor"><thead><tr><th scope="col">Dia do cadastro</th><th scope="col">Cadastros</th>${dias.map(n => `<th scope="col">${n} ${n === 1 ? 'dia' : 'dias'} depois</th>`).join('')}</tr></thead><tbody>${usa.map(l => `<tr><td>${l.dia >= 1 ? `Dia ${l.dia}, ` : ''}${dataBR(l.data)}</td><td class="seco">${num(l.cadastros)}</td>${dias.map(n => cel(l, n)).join('')}</tr>`).join('')}</tbody></table></div>`
}

export const dataBR = iso => iso.slice(8, 10) + '/' + iso.slice(5, 7)

/** Uma dica só pra página inteira: mouse, toque e a mira das linhas. */
export function ligarDicas(dica) {
  const some = () => { dica.hidden = true; document.querySelectorAll('.mira').forEach(m => m.setAttribute('visibility', 'hidden')) }
  const mostra = ev => {
    const alvo = ev.target.closest?.('[data-dica]')
    some()
    if (!alvo) return
    dica.textContent = alvo.dataset.dica
    dica.hidden = false
    const r = dica.getBoundingClientRect()
    dica.style.left = `${Math.max(8, Math.min(innerWidth - r.width - 8, ev.clientX + 14))}px`
    dica.style.top = `${ev.clientY - r.height - 12 < 8 ? ev.clientY + 18 : ev.clientY - r.height - 12}px`
    if (alvo.dataset.mira) {
      const m = alvo.ownerSVGElement.querySelector('.mira')
      m.setAttribute('x1', alvo.dataset.mira); m.setAttribute('x2', alvo.dataset.mira); m.setAttribute('visibility', 'visible')
    }
  }
  document.addEventListener('pointermove', mostra)
  document.addEventListener('pointerdown', mostra)
  document.addEventListener('scroll', some, true)
  document.documentElement.addEventListener('pointerleave', some)
}
