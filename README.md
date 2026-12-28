# Promotor APP

App mobile (PWA) para cadastrar códigos de barras dos produtos e organizar as quantidades que precisam ser trazidas do depósito. Funciona offline depois da primeira visita e pode ser instalado no Android.

## Rodar localmente

```bash
python3 -m http.server 8080
```

Abra `http://localhost:8080` no navegador. Não abra o `index.html` diretamente: o service worker e a câmera exigem `localhost` ou HTTPS.

## Instalar no Android

1. Abra o endereço no Chrome.
2. Toque em **Instalar app** dentro do menu (ou use o menu do navegador).
3. Depois da primeira visita, o app continua abrindo sem conexão.

## Dados

Os produtos ficam salvos apenas no aparelho, em `localStorage` (`promoter.products.v1`). As categorias definidas pelo usuário ficam em `promoter.categories.v1`. Não há backend nem sincronização entre dispositivos; limpar os dados do site apaga a lista.

O cadastro guarda código, nome, categorias e uma marcação opcional. As categorias são tags separadas por vírgula, salvas em minúsculas, e também podem ser criadas/removidas no diálogo **Cadastrar**. Não há mais contadores de quantidade na interface; o campo `quantity` continua nos dados antigos por compatibilidade. O botão **Editar** do card superior abre um diálogo para alterar nome e categorias.

A lista é exibida de baixo para cima e a ordem é personalizada arrastando cada item pela alça de arrastar (`≡`) à direita do nome. A ordem fica salva no aparelho junto com os produtos; alterar validade ou editar um item não muda mais a posição na lista. Produtos novos entram na parte de baixo.

## Interface

- **Topo (25–30% da altura):** card do item selecionado, com nome, validade (quando definida), código de barras e os botões **Deletar**, **Editar** e **Validade**. Fica oculto quando nenhum item está selecionado ou quando o botão central de triângulo para baixo é tocado.
- **Meio:** lista filtrada de produtos agrupados pelo nome base (sem tipo/volume), de baixo para cima. Cada item tem uma alça de arrastar para reordenar a lista; a ordem é persistida. A data de validade só aparece nas linhas da lista no modo **Validade** e no card do item selecionado.
- **Direita (10–15% da largura):** categorias definidas no cadastro, empilhadas de baixo para cima e ordenadas da mais comum para a menos comum; cada botão mostra a primeira letra maiúscula (ou o próximo prefixo quando houver repetição) e o nome completo fica no `title`. Tocar em uma categoria filtra a lista. No modo canhoto, a barra lateral e a barra inferior são espelhadas para a esquerda.
- **Faixa de variantes:** o nome é separado em nome base + tipo de embalagem (`Long Neck`, `Lata`, `Garrafa` etc., por lista de recipientes conhecidos) + peso/volume final (`269ml`, `500ml`, `1,5L` etc.). Ao selecionar um item, a faixa desliza entre a lista e a barra inferior com itens altos em grade de 3 por linha, preenchendo da direita para a esquerda e de baixo para cima; a 4ª variante aparece na linha de cima, à direita. Cada item mostra o tipo em maiúsculas/apagado e o volume maior abaixo. Tocar numa variante a seleciona; tocar de novo na variante já selecionada marca ou desmarca o produto. Variantes marcadas continuam destacadas com borda amarela e fundo azul-amarelado mesmo quando outra variante está selecionada; a variante ativa marcada ganha um contorno extra. O marcador de item marcado também aparece no nome base na lista principal e nas listas de validade e marcados.
- **Barra inferior:** **Menu** (pop-up com validade, modo canhoto, tema, instalar, importar/exportar CSV, limpar filtros e limpar lista), **Cadastrar** (pop-up), botão central com triângulo para baixo e rastros (recolhe o card superior), **Validade** (lista apenas itens com validade definida, ordenados da validade mais próxima para a mais distante, pelo nome completo) e **Marcado** (mostra apenas itens marcados pelo nome completo, sobrepondo a lateral; segurar ou tocar duas vezes desmarca todos os itens). Nos modos **Validade** e **Marcado**, a faixa de variantes não aparece e itens com o mesmo nome base não são agrupados.

## Filtros

As categorias selecionadas na lateral combinam com os quatro filtros de validade do menu (amarelo 14–30 dias, laranja 7–13, vermelho até 6 e vinho vencidos), com o botão **Marcado** e com o botão **Validade**. Os filtros de categoria e os pontos de validade combinam entre si com OU; os modos marcado e validade combinam com E. A interface não tem barra de busca nem contador de itens; a lista mostra apenas os produtos filtrados.

## Código de barras

Itens com um código EAN-13 válido (13 dígitos com dígito verificador correto) mostram o código de barras gerado localmente em SVG, sem bibliotecas externas. Códigos de outros formatos continuam aparecendo apenas como texto.

## Importar e exportar

No menu, **Importar CSV** e **Exportar CSV** trocam a lista em formato CSV com as colunas `product,barcode`. A importação adiciona apenas os códigos que ainda não estão na lista, com 0 unidades; os códigos já cadastrados são ignorados. As categorias e marcações não entram no CSV. A exportação gera o arquivo `promotor-lista.csv` para a pasta de downloads do navegador.

## Estrutura

- `index.html` — shell da lista, card superior, lateral, barra inferior, menu, cadastro e diálogos.
- `styles.css` — estilos mobile-first, temas claro/escuro e modo canhoto.
- `app.js` — estado local, persistência, categorias, marcação, variantes, leitura de código, código de barras EAN-13 e instalação.
- `sw.js` — cache offline.
- `manifest.webmanifest` + `icons/` — configuração e ícones do PWA.

Sem build: os arquivos são servidos diretamente.
