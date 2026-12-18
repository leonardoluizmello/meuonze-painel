# Painel do Meu Onze

Página estática de acompanhamento, publicada no GitHub Pages. Ela não guarda número nenhum: depois da senha, lê os totais direto do app. Sem a senha, só abre com dados de exemplo.

## Páginas

- **Início**: quem está online, cadastros, Liga do Mister, times montados e as taxas principais
- **Eventos**: o que as pessoas fizeram (cadastro, Liga do Mister, elenco, mercado, ligas com amigos) e por onde entram (app do iPhone, app do Android, site)
- **Funil**, **Retorno**, **Ligas e convites**: o detalhe de cada etapa
- **Servidor**: minuto a minuto das últimas 2 horas, hora a hora das últimas 24, banco e tarefas automáticas
- **Aquisição**: de onde vem o público, pelo Google Analytics
- **Agosto x agora**: os dois lançamentos lado a lado

## Filtro

No alto de cada página: Hoje, Ontem, 7 dias, Desde o lançamento ou duas datas. A caixa "Só contas criadas desde o dia 1" vem marcada e deixa de fora as contas antigas; agosto aparece só como comparação. O filtro fica no endereço, então o link copiado abre no mesmo recorte.

## Lançamento oficial

As contas contam desde o corte (15/12). A comparação com agosto só começa no dia do lançamento oficial, que fica em `config.js`: enquanto estiver `null`, o painel mostra "Pré-lançamento" e não compara. No dia, troque o `null` pela data (`'2026-12-19'`). Para ver antes como fica, abra a página com `?lancamento=2026-12-19` no endereço.

## Arquivos

- `config.js`: o dia do lançamento oficial

- `paginas.js`: o conteúdo de cada página
- `graficos.js`: os gráficos
- `app.js`: senha, filtro, navegação e atualização automática
- `exemplo.js`: números inventados, para ver o painel sem senha
- `?ambiente=homolog` no endereço lê o ambiente de homologação
