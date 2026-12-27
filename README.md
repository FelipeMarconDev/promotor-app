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

A lista é exibida de baixo para cima, com o item alterado mais recentemente primeiro. Depois de alterar validade ou edição, a reordenação só acontece 1,5 s após a última ação.

## Interface

- **Topo (25–30% da altura):** card do item selecionado, com nome, validade (quando definida), código de barras e os botões **Deletar**, **Editar**, **Validade** e **Marcar**. Fica oculto quando nenhum item está selecionado ou quando a seta para baixo é tocada.
- **Meio:** lista filtrada de produtos, de baixo para cima.
- **Direita (10–15% da largura):** categorias definidas no cadastro, empilhadas de baixo para cima e ordenadas da mais comum para a menos comum; cada botão mostra a primeira letra maiúscula (ou o próximo prefixo quando houver repetição) e o nome completo fica no `title`. Tocar em uma categoria filtra a lista. No modo canhoto, a barra lateral e a barra inferior são espelhadas para a esquerda.
- **Faixa de variantes:** ao selecionar um produto que tenha outras variantes (mesmo nome, códigos diferentes), uma faixa desliza entre a lista e a barra inferior para trocar de variante.
- **Barra inferior:** **Menu** (pop-up com validade, modo canhoto, tema, instalar, importar/exportar CSV, limpar filtros e limpar lista), **Cadastrar** (pop-up), seta para baixo (recolhe o card superior) e **Marcado** (mostra apenas itens marcados, sobrepondo a lateral; segurar ou tocar duas vezes desmarca todos os itens).

## Filtros

As categorias selecionadas na lateral combinam com os quatro filtros de validade do menu (amarelo 14–30 dias, laranja 7–13, vermelho até 6 e vinho vencidos) e com o botão **Marcado**. Os filtros de categoria e validade combinam entre si com OU; o modo marcado combina com E. A interface não tem barra de busca nem contador de itens; a lista mostra apenas os produtos filtrados.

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
