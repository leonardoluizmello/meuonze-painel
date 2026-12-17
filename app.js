// Painel de acompanhamento do Meu Onze. Página estática: os números vêm do app a cada abertura e não ficam guardados aqui.
import { esc, ligarDicas } from './graficos.js'
import { PAGINAS, alerta } from './paginas.js'

const ENDERECOS = { producao: 'https://www.meuonze.app.br', homolog: 'https://meuonze-homolog.up.railway.app', local: 'http://127.0.0.1:8931' }
const pedido = new URLSearchParams(location.search).get('ambiente')
const ambiente = pedido === 'homolog' ? 'homolog' : pedido === 'local' && location.hostname === '127.0.0.1' ? 'local' : 'producao'
const API = `${ENDERECOS[ambiente]}/api/painel-externo`
const GUARDA = `painel-passe-${ambiente}`

const $ = s => document.querySelector(s)
const tela = $('#tela')
let passe = null, exemplo = null, aberta = null, vez = 0
try { passe = localStorage.getItem(GUARDA) } catch { /* navegador sem armazenamento: pede a senha a cada visita */ }

class Saiu extends Error {}

async function ler(rota) {
  if (exemplo) return exemplo[rota]()
  const r = await fetch(`${API}/${rota}`, { headers: { 'X-Painel-Token': passe }, cache: 'no-store', signal: AbortSignal.timeout(20000) })
  if (r.status === 401) throw new Saiu()
  if (!r.ok) throw new Error(`resposta ${r.status}`)
  return r.json()
}

const atual = () => Object.hasOwn(PAGINAS, location.hash.slice(2)) ? location.hash.slice(2) : 'inicio'
const estado = t => { $('#estado').textContent = t }

async function abrir() {
  if (!passe && !exemplo) return pedirSenha()
  const qual = atual(), p = PAGINAS[qual], minha = ++vez, trocou = aberta !== qual
  $('#topo').hidden = false
  $('#aviso-exemplo').hidden = !exemplo
  $('#sair').textContent = exemplo ? 'Sair do exemplo' : 'Sair'
  if (trocou) {
    $('#abas').innerHTML = Object.entries(PAGINAS).map(([k, x]) => `<a href="#/${k}"${k === qual ? ' aria-current="page"' : ''}>${esc(x.nome)}</a>`).join('')
    document.title = `${p.nome} | Painel do Meu Onze`
    tela.innerHTML = '<p class="nota">Carregando os números…</p>'
    scrollTo(0, 0)
    $('#abas [aria-current]').scrollIntoView({ inline: 'center', block: 'nearest' })
  }
  try {
    const dados = await Promise.all(p.rotas.map(ler))
    if (minha !== vez) return
    const abertos = trocou ? [] : [...tela.querySelectorAll('details')].map(d => d.open)
    tela.innerHTML = p.tela(dados)
    tela.querySelectorAll('details').forEach((d, i) => { d.open = !!abertos[i] })
    aberta = qual
    const hora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' })
    estado(`${ambiente === 'homolog' ? 'Homologação. ' : ''}Atualizado às ${hora}`)
  } catch (e) {
    if (minha !== vez) return
    if (e instanceof Saiu) return sair('A sessão terminou. Digite a senha de novo.')
    if (aberta !== qual) tela.innerHTML = alerta('<b>O app não respondeu.</b> A página tenta de novo em 1 minuto.')
    estado(aberta === qual ? 'Sem resposta do app. Os números na tela são da última leitura.' : 'Sem resposta do app')
    console.error(e)
  }
}

function sair(recado = '') {
  passe = exemplo = aberta = null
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
// a cada minuto, e só com a página à vista
setInterval(() => { if (!document.hidden && (passe || exemplo)) abrir() }, 60000)
document.addEventListener('visibilitychange', () => { if (!document.hidden && (passe || exemplo)) abrir() })
ligarDicas($('#dica'))
abrir()
