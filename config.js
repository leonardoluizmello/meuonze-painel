// O DIA DO LANÇAMENTO OFICIAL (AAAA-MM-DD). Enquanto for null, o painel fica em pré-lançamento: conta as contas criadas
// desde o corte (15/12) e não compara com agosto. No dia do lançamento, troque o null pela data, entre aspas.
const OFICIAL = '2026-12-20'

// ?lancamento=2026-12-19 no endereço mostra como o painel fica com essa data, sem mudar nada pra mais ninguém
const teste = new URLSearchParams(location.search).get('lancamento') ?? ''
export const LANCAMENTO = /^\d{4}-\d{2}-\d{2}$/.test(teste) ? teste : OFICIAL
