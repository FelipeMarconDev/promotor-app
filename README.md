# Promotor APP

App mobile (PWA) para cadastrar códigos de barras dos produtos e organizar as quantidades que precisam ser trazidas do depósito. Funciona offline depois da primeira visita e pode ser instalado no Android.

## Rodar localmente

```bash
python3 -m http.server 8080
```

Abra `http://localhost:8080` no navegador. Não abra o `index.html` diretamente: o service worker e a câmera exigem `localhost` ou HTTPS.

## Instalar no Android

1. Abra o endereço no Chrome.
2. Abra **Menu** e toque em **Instalar app** (ou use o menu do navegador).
3. Depois da primeira visita, o app continua abrindo sem conexão.

## Dados

Os produtos ficam salvos apenas no aparelho, em `localStorage` (`promoter.products.v1`). As categorias dos produtos ficam em `promoter.categories.v1`. Não há backend nem sincronização entre dispositivos; limpar os dados do site apaga a lista.

O cadastro guarda código, nome, uma única categoria e uma marcação opcional. Cada palavra da categoria é salva com a inicial maiúscula, independentemente de como foi digitada, e aparece na lateral da lista; não há gerenciamento separado de categorias. Produtos sem categoria recebem **Não Definido** por padrão, substituída quando uma categoria é adicionada ou editada. Não há mais contadores de quantidade na interface; o campo `quantity` continua nos dados antigos por compatibilidade. O botão **Editar** do card superior abre um diálogo para alterar nome e categoria; quando a categoria é a padrão **Não Definido**, o campo aparece vazio.

A lista é exibida de baixo para cima e a ordem é personalizada no **Menu** pela opção **Reordenar items**, desativada por padrão. Quando ativada, cada item e cada variante exibem uma alça de arrastar; arrastar pela alça (`≡`) à direita do nome reordena itens, e arrastar pelo ícone de setas duplas cruzadas no canto superior direito reordena as variantes. A ordem fica salva no aparelho junto com os produtos; alterar validade ou editar um item não muda mais a posição na lista. Produtos novos entram na parte de baixo.

## Interface

- **Topo (mínimo 25–30% da altura):** card do item selecionado, com nome completo (sem limite de linhas), validade em pílula quando definida, a categoria em pílula depois da validade, código de barras e os botões **Deletar**, **Editar** e **Validade**. O card cresce verticalmente quando o nome ocupa duas ou mais linhas, mantendo o código de barras sem ser comprimido. O rótulo superior mostra **Selecionado** ou **Marcado** em amarelo quando o item está marcado. Fica oculto quando nenhum item está selecionado ou quando **Lista** é tocada no modo **Lista** para recolher o card e a faixa de variantes.
- **Meio:** lista filtrada de produtos agrupados pelo nome base (sem tipo/volume), de baixo para cima, sem pílulas de categoria. Cada item tem uma alça de arrastar para reordenar a lista quando **Reordenar items** está ativo; a ordem é persistida. A data de validade só aparece nas linhas da lista no modo **Validade** e no card do item selecionado. Ao selecionar um item, a lista rola para mantê-lo visível entre o card superior e a faixa de variantes.
- **Direita (10–15% da largura):** a barra lateral permanece visível em todos os modos, mas muda de conteúdo. No modo **Lista**, mostra as categorias definidas nos produtos em botões circulares com borda, empilhados de baixo para cima e ordenados da mais comum para a menos comum. Cada círculo mostra duas letras maiúsculas: categoria de uma palavra usa as duas primeiras letras; categoria de duas ou mais palavras usa as iniciais das duas primeiras palavras. Em caso de repetição, a categoria com mais produtos mantém a combinação padrão e as demais usam alternativas (primeira e terceira letra da palavra, avançando conforme necessário; ou primeira e segunda letra da primeira palavra em categorias com duas ou mais palavras). O nome completo fica no `title`. A lista sempre usa uma categoria ativa: ao abrir, a primeira categoria (a mais comum) fica selecionada; tocar em outra troca a categoria ativa e tocar na ativa mantém a seleção, sem nunca exibir todas as categorias juntas.
  - No modo **Validades**, as categorias dão lugar a cinco círculos com as cores de validade (vencidos, até 6 dias, 7 a 13 dias, 14 a 30 dias e mais de 30 dias), com filtro aditivo: tocar em um ou mais círculos mostra os itens de qualquer uma das faixas ativas. Abaixo de todos fica um sexto círculo com um SVG azul de placa de proibido, que limpa as faixas ativas e mostra todos os produtos com validade. Acima dos círculos fica um botão com ícone de copiar, que copia os itens de validade atualmente visíveis conforme as faixas ativas com o cabeçalho `Produto, Código de Barras, Data de Validade, Quantidade` e uma linha por produto no mesmo formato.
  - No modo **Marcados**, as categorias dão lugar ao mesmo círculo de proibido, que desmarca todos os itens, e ao botão de copiar acima dele, que copia todos os itens marcados com o cabeçalho `Produto, Código de Barras, Informação` e a terceira coluna vazia por enquanto.

  No modo canhoto, a barra lateral e a barra inferior são espelhadas para a esquerda.
- **Faixa de variantes:** o nome é separado em nome base + tipo de embalagem (`Long Neck`, `Lata`, `Garrafa` etc., por lista de recipientes conhecidos) + peso/volume final (`269ml`, `500ml`, `1,5L` etc.). Ao selecionar um item, a faixa desliza entre a lista e a barra inferior com itens altos em grade de 3 por linha, preenchendo da direita para a esquerda e de baixo para cima; a 4ª variante aparece na linha de cima, à direita. Cada item mostra o tipo em maiúsculas/apagado e o volume maior abaixo. Tocar numa variante a seleciona; tocar de novo na variante já selecionada marca ou desmarca o produto. Variantes marcadas continuam destacadas com borda amarela e fundo azul-amarelado mesmo quando outra variante está selecionada; a variante ativa marcada ganha um contorno extra. O marcador de item marcado também aparece no nome base na lista principal e nas listas de validade e marcados. Com **Reordenar items** ativo, cada variante recebe uma alça com setas duplas cruzadas em X no canto superior direito para reordenar as variantes; a ordem é persistida. A faixa fica oculta quando o card superior é recolhido pelo botão **Lista**.
- **Barra inferior:** quatro botões de mesma largura e aparência: **Menu** (ícone de +; abre um overlay sobre o conteúdo sem focar automaticamente nenhum campo, mantendo a barra inferior visível, dividido em três seções: topo com a marca Promotor APP e o link para Promotor-App.FelipeMarcon.dev; meio com modo canhoto, reordenar items (desativado por padrão), tema, instalar e importar/exportar CSV, além de limpar lista; base com **Cadastrar Produto** — código de barras e escanear, nome, uma única categoria com cada palavra capitalizada e **Adicionar à lista**), **Lista** (ícone de lista; volta à lista padrão, sempre filtrada pela categoria ativa, e mostra no contador o total de itens cadastrados, equivalente às linhas de dados do CSV; quando já está no modo **Lista**, recolhe o card superior e a faixa de variantes como o antigo botão de seta), **Validades** (lista todos os itens com validade definida, de todas as categorias, ordenados da validade mais próxima para a mais distante, pelo nome completo) e **Marcados** (mostra apenas itens marcados, de todas as categorias, pelo nome completo; tocar no item já selecionado desmarca-o; o círculo de proibido na barra lateral desmarca todos os itens). Tocar em qualquer botão da barra inferior fecha o **Menu** e executa a ação do botão. Cada uma dessas abas mostra um contador de itens sempre global, independente da categoria selecionada: o de **Lista** usa as cores do tema e conta todos os produtos; o de **Marcados** é amarelo e conta todos os produtos marcados; o de **Validades** é branco sobre vermelho com borda escura e conta todos os produtos vencidos ou com validade em até 30 dias. **Lista**, **Validades** e **Marcados** são modos exclusivos: tocar novamente em **Validades** ou **Marcados** ativos volta à lista padrão, e ativar um troca o outro; **Lista** também volta à lista padrão. Nos modos **Validades** e **Marcados**, a faixa de variantes não aparece, itens com o mesmo nome base não são agrupados e o filtro de categoria não é aplicado: todos os produtos do modo aparecem.

## Filtros

No modo **Lista**, a categoria selecionada na lateral é exclusiva e sempre existe quando há produtos; não há opção de exibir todas as categorias juntas. Nos modos **Validades** e **Marcados** o filtro de categoria é ignorado e todos os produtos do modo aparecem, mesmo que pertençam a outras categorias; a categoria ativa continua guardada para quando **Lista** for reaberta. Os modos **Lista**, **Marcados** e **Validades** não se acumulam: são exclusivos entre si. Os contadores da barra inferior são sempre globais e nunca dependem da categoria selecionada: **Lista** mostra o total de produtos cadastrados (como as linhas de dados do CSV), **Marcados** mostra todos os produtos marcados e **Validades** mostra todos os produtos vencidos ou com validade em até 30 dias, embora a lista mostre todas as validades definidas. Em **Validades**, o filtro de faixas de validade é aditivo (E com o modo, OU entre as faixas ativas). A interface não tem filtros de validade no menu, barra de busca nem contador na área da lista; os contadores ficam na barra inferior e a lista mostra apenas os produtos filtrados.

## Código de barras

Itens com um código EAN-13 válido (13 dígitos com dígito verificador correto) mostram o código de barras gerado localmente em SVG, sem bibliotecas externas. Códigos de outros formatos continuam aparecendo apenas como texto.

## Importar e exportar

No **Menu**, **Importar CSV** e **Exportar CSV** trocam a lista em formato CSV com as colunas `Product,Barcode,Category,Notes`. A importação exige `Product` e `Barcode`, aceita a terceira coluna como categoria (normalizada com iniciais maiúsculas; quando não existe ou está vazia, usa **Não Definido**) e trata a quarta coluna e as seguintes como notas, vazias quando não há dados. Notas com vírgula são exportadas entre aspas. A importação adiciona apenas os códigos que ainda não estão na lista, com 0 unidades. Os códigos já cadastrados são ignorados. As marcações não entram no CSV. A exportação gera o arquivo `promotor-lista.csv` para a pasta de downloads do navegador com os quatro campos.

## Estrutura

- `index.html` — shell da lista, card superior, lateral, barra inferior, overlay do menu com cadastro e diálogos.
- `styles.css` — estilos mobile-first, temas claro/escuro e modo canhoto.
- `app.js` — estado local, persistência, categorias, marcação, variantes, leitura de código, código de barras EAN-13 e instalação.
- `sw.js` — cache offline.
- `manifest.webmanifest` + `icons/` — configuração e ícones do PWA.

Sem build: os arquivos são servidos diretamente.
