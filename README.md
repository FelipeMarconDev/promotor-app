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

A lista é exibida de baixo para cima e a ordem é personalizada arrastando cada item pela alça de arrastar (`≡`) à direita do nome. A ordem fica salva no aparelho junto com os produtos; alterar validade ou editar um item não muda mais a posição na lista. Produtos novos entram na parte de baixo.

## Interface

- **Topo (25–30% da altura):** card do item selecionado, com nome, validade (quando definida), a categoria em pílula depois da validade, código de barras e os botões **Deletar**, **Editar** e **Validade**. O rótulo superior mostra **Selecionado** ou **Marcado** em amarelo quando o item está marcado. Fica oculto quando nenhum item está selecionado.
- **Meio:** lista filtrada de produtos agrupados pelo nome base (sem tipo/volume), de baixo para cima, sem pílulas de categoria. Cada item tem uma alça de arrastar para reordenar a lista; a ordem é persistida. A data de validade só aparece nas linhas da lista no modo **Validade** e no card do item selecionado. Ao selecionar um item, a lista rola para mantê-lo visível entre o card superior e a faixa de variantes.
- **Direita (10–15% da largura):** categorias definidas nos produtos em botões circulares com borda, empilhados de baixo para cima e ordenados da mais comum para a menos comum. Cada círculo mostra duas letras maiúsculas: categoria de uma palavra usa as duas primeiras letras; categoria de duas ou mais palavras usa as iniciais das duas primeiras palavras. Em caso de repetição, a categoria com mais produtos mantém a combinação padrão e as demais usam alternativas (primeira e terceira letra da palavra, avançando conforme necessário; ou primeira e segunda letra da primeira palavra em categorias com duas ou mais palavras). O nome completo fica no `title`. A lista sempre usa uma categoria ativa: ao abrir, a primeira categoria (a mais comum) fica selecionada; tocar em outra troca a categoria ativa e tocar na ativa mantém a seleção, sem nunca exibir todas as categorias juntas. No modo canhoto, a barra lateral e a barra inferior são espelhadas para a esquerda.
- **Faixa de variantes:** o nome é separado em nome base + tipo de embalagem (`Long Neck`, `Lata`, `Garrafa` etc., por lista de recipientes conhecidos) + peso/volume final (`269ml`, `500ml`, `1,5L` etc.). Ao selecionar um item, a faixa desliza entre a lista e a barra inferior com itens altos em grade de 3 por linha, preenchendo da direita para a esquerda e de baixo para cima; a 4ª variante aparece na linha de cima, à direita. Cada item mostra o tipo em maiúsculas/apagado e o volume maior abaixo. Tocar numa variante a seleciona; tocar de novo na variante já selecionada marca ou desmarca o produto. Variantes marcadas continuam destacadas com borda amarela e fundo azul-amarelado mesmo quando outra variante está selecionada; a variante ativa marcada ganha um contorno extra. O marcador de item marcado também aparece no nome base na lista principal e nas listas de validade e marcados.
- **Barra inferior:** quatro botões de mesma largura e aparência: **Menu** (abre um overlay sobre o conteúdo, mantendo a barra inferior visível, dividido em três seções: topo com a marca Promotor APP e o link para Promotor-App.FelipeMarcon.dev; meio com modo canhoto, tema, instalar e importar/exportar CSV, além de limpar lista; base com **Cadastrar Produto** — código de barras e escanear, nome, uma única categoria com cada palavra capitalizada e **Adicionar à lista**), **Lista** (ícone de lista; volta à lista padrão, sempre filtrada pela categoria ativa, e mostra no contador o total de itens cadastrados, equivalente às linhas de dados do CSV), **Validades** (lista todos os itens com validade definida da categoria ativa, ordenados da validade mais próxima para a mais distante, pelo nome completo) e **Marcados** (mostra apenas itens marcados da categoria ativa pelo nome completo; segurar ou tocar duas vezes desmarca todos os itens). Tocar em qualquer botão da barra inferior fecha o **Menu** e executa a ação do botão. Cada uma dessas abas mostra um contador de itens: o de **Lista** usa as cores do tema e conta todos os produtos, não apenas os da categoria; o de **Marcados** é amarelo e o de **Validades** é branco sobre vermelho com borda escura, contando os itens da categoria ativa. **Lista**, **Validades** e **Marcados** são modos exclusivos: tocar novamente em **Validades** ou **Marcados** ativos volta à lista padrão, e ativar um troca o outro; **Lista** também volta à lista padrão. Nos modos **Validades** e **Marcados**, a faixa de variantes não aparece e itens com o mesmo nome base não são agrupados.

## Filtros

A categoria selecionada na lateral é exclusiva, sempre existe quando há produtos e combina com o modo de listagem ativo (**Lista**, **Marcados** ou **Validades**) usando E; não há opção de exibir todas as categorias juntas. Os modos **Lista**, **Marcados** e **Validades** não se acumulam: são exclusivos entre si. O contador de **Lista** mostra o total geral de produtos cadastrados, como as linhas de dados do CSV; os contadores de **Marcados** e **Validades** refletem os itens da categoria ativa que apareceriam em cada lista, e o contador de **Validades** considera apenas vencidos e itens com validade em até 30 dias, embora a lista mostre todas as validades definidas. A interface não tem filtros de validade no menu, barra de busca nem contador na área da lista; os contadores ficam na barra inferior e a lista mostra apenas os produtos filtrados.

## Código de barras

Itens com um código EAN-13 válido (13 dígitos com dígito verificador correto) mostram o código de barras gerado localmente em SVG, sem bibliotecas externas. Códigos de outros formatos continuam aparecendo apenas como texto.

## Importar e exportar

No **Menu**, **Importar CSV** e **Exportar CSV** trocam a lista em formato CSV com as colunas `Product,Barcode,Category`. A importação adiciona apenas os códigos que ainda não estão na lista, com 0 unidades e a categoria normalizada com iniciais maiúsculas; quando a terceira coluna não existe ou está vazia, usa **Não Definido**. Os códigos já cadastrados são ignorados. As marcações não entram no CSV. A exportação gera o arquivo `promotor-lista.csv` para a pasta de downloads do navegador.

## Estrutura

- `index.html` — shell da lista, card superior, lateral, barra inferior, overlay do menu com cadastro e diálogos.
- `styles.css` — estilos mobile-first, temas claro/escuro e modo canhoto.
- `app.js` — estado local, persistência, categorias, marcação, variantes, leitura de código, código de barras EAN-13 e instalação.
- `sw.js` — cache offline.
- `manifest.webmanifest` + `icons/` — configuração e ícones do PWA.

Sem build: os arquivos são servidos diretamente.
