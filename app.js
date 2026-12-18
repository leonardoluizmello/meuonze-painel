// Painel de acompanhamento do Meu Onze. Página estática: os números vêm do app a cada abertura e não ficam guardados aqui.
import { esc, dataBR, ligarDicas } from './graficos.js'
import { PAGINAS, alerta } from './paginas.js'
import { LANCAMENTO } from './config.js'

const ENDERECOS = { producao: 'https://www.meuonze.app.br', homolog: 'https://meuonze-homolog.up.railway.app', local: 'http://127.0.0.1:8931' }
const pedido = new URLSearchParams(location.search).get('ambiente')
const ambiente = pedido === 'homolog' ? 'homolog' : pedido === 'local' && location.hostname === '127.0.0.1' ? 'local' : 'producao'
const API = `${ENDERECOS[ambiente]}/api/painel-externo`
const GUARDA = `painel-passe-${ambiente}`
const PRIMEIRO_DIA = '2026-07-01', MAX_DIAS = 120

const $ = s => document.querySelector(s)
const tela = $('#tela'), barra = $('#barra')
let passe = null, exemplo = null, aberta = null, naBarra = null, vez = 0, lido = 0
let dia1 = '2026-12-15'   // o corte: só contas criadas deste dia em diante; o app confirma a cada leitura
try { passe = localStorage.getItem(GUARDA) } catch { /* navegador sem armazenamento: pede a senha a cada visita */ }

class Saiu extends Error {}

// ---------------------------------------------------------------- o filtro mora no endereço: #/pagina?p=7d&base=todos

const DATA = /^\d{4}-\d{2}-\d{2}$/
const hojeBR = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' })
const somaDias = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
const entre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000)

function lerEndereco() {
  const [caminho, q = ''] = location.hash.slice(2).split('?')
  const s = new URLSearchParams(q)
  const hoje = hojeBR(), todos = s.get('base') === 'todos', lancado = !!LANCAMENTO && LANCAMENTO <= hoje
  let p = s.get('p'), de, ate = hoje
  if (p === 'hoje') de = hoje
  else if (p === 'ontem') de = ate = somaDias(hoje, -1)
  else if (p === '7d') de = somaDias(hoje, -6)
  else if (DATA.test(s.get('de') ?? '') && DATA.test(s.get('ate') ?? '') && s.get('de') <= s.get('ate') && s.get('ate') <= hoje
    && s.get('de') >= PRIMEIRO_DIA && entre(s.get('de'), s.get('ate')) < MAX_DIAS) { p = null; de = s.get('de'); ate = s.get('ate') }
  else if (p === 'oficial' && lancado) de = LANCAMENTO
  else { p = 'lanc'; de = dia1 <= hoje ? dia1 : hoje }
  // contas novas não existem antes do corte
  if (!todos && de < dia1 && dia1 <= ate) de = dia1
  if (entre(de, ate) >= MAX_DIAS) de = somaDias(ate, -(MAX_DIAS - 1))
  return { pagina: Object.hasOwn(PAGINAS, caminho) ? caminho : 'inicio', f: { p, de, ate, todos, hoje, dia1, lanc: LANCAMENTO, lancado } }
}

function endereco(pagina, { p, de, ate, todos }) {
  const s = new URLSearchParams()
  if (p && p !== 'lanc') s.set('p', p)
  else if (!p) { s.set('de', de); s.set('ate', ate) }
  if (todos) s.set('base', 'todos')
  return `#/${pagina}${s.size ? `?${s}` : ''}`
}

function desenharBarra(pagina, f) {
  const chave = `${pagina}|${f.p}|${f.de}|${f.ate}|${f.todos}|${f.dia1}`
  barra.hidden = !PAGINAS[pagina].filtro
  if (barra.hidden || chave === naBarra) return
  naBarra = chave
  const preset = (p, nome) => `<a href="${endereco(pagina, { ...f, p })}"${f.p === p ? ' aria-current="true"' : ''}>${nome}</a>`
  barra.innerHTML = `<div class="presets" role="group" aria-label="Período">${preset('hoje', 'Hoje')}${preset('ontem', 'Ontem')}${preset('7d', '7 dias')}${preset('lanc', `Desde ${dataBR(f.dia1)}`)}${f.lancado && f.lanc !== f.dia1 ? preset('oficial', 'Desde o lançamento') : ''}</div>
    <label>De <input type="date" name="de" value="${f.de}" min="${f.todos ? PRIMEIRO_DIA : f.dia1}" max="${f.hoje}"></label>
    <label>Até <input type="date" name="ate" value="${f.ate}" min="${f.todos ? PRIMEIRO_DIA : f.dia1}" max="${f.hoje}"></label>
    <label class="chave"><input type="checkbox" name="novos"${f.todos ? '' : ' checked'}> Só contas criadas desde ${dataBR(f.dia1)}</label>`
}

barra.addEventListener('change', ev => {
  const { pagina, f } = lerEndereco(), alvo = ev.target
  if (alvo.name === 'novos') { location.hash = endereco(pagina, { ...f, todos: !alvo.checked }); return }
  let de = barra.querySelector('[name=de]').value, ate = barra.querySelector('[name=ate]').value
  if (!DATA.test(de) || !DATA.test(ate)) return
  if (de > ate) alvo.name === 'de' ? ate = de : de = ate
  if (entre(de, ate) >= MAX_DIAS) de = somaDias(ate, -(MAX_DIAS - 1))
  location.hash = endereco(pagina, { p: null, de, ate, todos: f.todos })
})

// ---------------------------------------------------------------- leitura

async function ler(rota, f) {
  if (exemplo) return exemplo[rota](f ?? undefined)
  const q = new URLSearchParams(f ? { de: f.de, ate: f.ate, base: f.todos ? 'todos' : 'novos' } : {})
  if (LANCAMENTO) q.set('lanc', LANCAMENTO)   // o dia do lançamento oficial: é dele que sai a comparação com agosto
  const r = await fetch(`${API}/${rota}${q.size ? `?${q}` : ''}`, { headers: { 'X-Painel-Token': passe }, cache: 'no-store', signal: AbortSignal.timeout(25000) })
  if (r.status === 401) throw new Saiu()
  if (!r.ok) throw new Error(`resposta ${r.status}`)
  return r.json()
}

const estado = t => { $('#estado').textContent = t }

async function abrir() {
  if (!passe && !exemplo) return pedirSenha()
  const { pagina, f } = lerEndereco(), p = PAGINAS[pagina], minha = ++vez
  const chave = p.filtro ? `${pagina}|${f.de}|${f.ate}|${f.todos}` : pagina
  const trocouPagina = aberta?.split('|')[0] !== pagina, trocou = aberta !== chave
  $('#topo').hidden = false
  $('#aviso-exemplo').hidden = !exemplo
  $('#sair').textContent = exemplo ? 'Sair do exemplo' : 'Sair'
  $('#abas').innerHTML = Object.entries(PAGINAS).map(([k, x]) => `<a href="${endereco(k, f)}"${k === pagina ? ' aria-current="page"' : ''}>${esc(x.nome)}</a>`).join('')
  desenharBarra(pagina, f)
  if (trocouPagina) {
    document.title = `${p.nome} | Painel do Meu Onze`
    tela.innerHTML = '<p class="nota">Carregando os números…</p>'
    scrollTo(0, 0)
    $('#abas [aria-current]').scrollIntoView({ inline: 'center', block: 'nearest' })
  } else if (trocou) estado('Carregando o período…')
  tela.classList.toggle('esperando', trocou && !trocouPagina)
  try {
    // página sem filtro: depois do lançamento oficial lê desde ele (é o que alinha as curvas com agosto)
    const semFiltro = f.lancado ? { ...f, de: f.lanc, ate: f.hoje, todos: false } : null
    const dados = await Promise.all(p.rotas.map(r => ler(r, p.filtro ? f : semFiltro)))
    if (minha !== vez) return
    const novoDia1 = dados.find(d => d?.filtro?.dia1)?.filtro.dia1
    const abertos = trocou ? [] : [...tela.querySelectorAll('details')].map(d => d.open)
    tela.innerHTML = p.tela(dados, f)
    tela.classList.remove('esperando')
    tela.querySelectorAll('details').forEach((d, i) => { d.open = !!abertos[i] })
    aberta = chave
    lido = Date.now()
    const hora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' })
    estado(`${ambiente === 'homolog' ? 'Homologação. ' : ''}Atualizado às ${hora}`)
    if (novoDia1 && novoDia1 !== dia1) { dia1 = novoDia1; abrir() }   // o app usa outro dia 1: refaz o período com ele
  } catch (e) {
    if (minha !== vez) return
    tela.classList.remove('esperando')
    lido = Date.now()
    if (e instanceof Saiu) return sair('A sessão terminou. Digite a senha de novo.')
    if (trocou) tela.innerHTML = alerta('<b>O app não respondeu.</b> A página tenta de novo em 1 minuto.')
    estado(trocou ? 'Sem resposta do app' : 'Sem resposta do app. Os números na tela são da última leitura.')
    aberta = trocou ? null : aberta
    console.error(e)
  }
}

function sair(recado = '') {
  passe = exemplo = aberta = naBarra = null
  vez++
  try { localStorage.removeItem(GUARDA) } catch { /* nada guardado */ }
  pedirSenha(recado)
}

const RECADOS = {
  401: 'Senha incorreta.', 404: 'Esta versão do app ainda não tem o painel.', 429: 'Muitas tentativas. Espere alguns minutos.',
  503: 'O painel ainda não tem senha no servidor.',
}

function pedirSenha(recado = '') {
  $('#topo').hidden = true
  $('#aviso-exemplo').hidden = true
  barra.hidden = true
  document.title = 'Painel do Meu Onze'
  tela.innerHTML = `<form class="entrada"><div class="marca"><img src="logo.png" alt="Meu Onze"></div><h1>Painel de acompanhamento</h1>
    <label for="senha">Senha${ambiente === 'homolog' ? ' da homologação' : ''}</label><input id="senha" type="password" autocomplete="current-password" required aria-describedby="erro">
    <p class="erro" id="erro" role="alert">${esc(recado)}</p><button type="submit">Entrar</button><button type="button" class="segundo">Ver com dados de exemplo</button></form>`
  const form = $('.entrada'), erro = $('#erro'), botao = form.querySelector('[type=submit]')
  form.addEventListener('submit', async ev => {
    ev.preventDefault()
    botao.disabled = true
    erro.textContent = ''
    try {
      const r = await fetch(`${API}/entrar`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ senha: $('#senha').value }), signal: AbortSignal.timeout(20000) })
      if (r.ok) {
        passe = (await r.json()).token
        try { localStorage.setItem(GUARDA, passe) } catch { /* vale só até fechar */ }
        return abrir()
      }
      erro.textContent = RECADOS[r.status] ?? 'O app não respondeu. Tente de novo.'
    } catch {
      // sem a liberação do servidor o navegador esconde o motivo: é o que acontece antes da publicação
      erro.textContent = 'O app não respondeu, ou esta versão dele ainda não tem o painel.'
    }
    botao.disabled = false
  })
  form.querySelector('.segundo').addEventListener('click', async () => {
    exemplo = (await import('./exemplo.js')).exemplo
    abrir()
  })
  $('#senha').focus()
}

$('#sair').addEventListener('click', () => sair())
addEventListener('hashchange', abrir)
// só com a página à vista: a maioria das páginas relê a cada minuto, o servidor a cada 30 segundos
const naHora = () => !document.hidden && (passe || exemplo) && Date.now() - lido >= (PAGINAS[lerEndereco().pagina].cada ?? 60) * 1000 - 500
setInterval(() => { if (naHora()) abrir() }, 15000)
document.addEventListener('visibilitychange', () => { if (naHora()) abrir() })
ligarDicas($('#dica'))
abrir()
