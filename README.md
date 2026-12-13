# Promotor APP

App mobile (PWA) para cadastrar códigos de barras dos produtos e organizar as quantidades que precisam ser trazidas do depósito. Funciona offline depois da primeira visita e pode ser instalado no Android.

## Rodar localmente

```bash
python3 -m http.server 8080
```

Abra `http://localhost:8080` no navegador. Não abra o `index.html` diretamente: o service worker e a câmera exigem `localhost` ou HTTPS.

## Instalar no Android

1. Abra o endereço no Chrome.
2. Toque em **Instalar** (ou use o menu → **Instalar app** / **Adicionar à tela inicial**).
3. Depois da primeira visita, o app continua abrindo sem conexão.

## Dados

Os produtos ficam salvos apenas no aparelho, em `localStorage` (`promoter.products.v1`). Não há backend nem sincronização entre dispositivos; limpar os dados do site apaga a lista.

O cadastro guarda código, nome e categorias. As categorias são tags separadas por vírgula, salvas em minúsculas e usadas também na busca da lista. Cada produto entra na lista com 0 unidades, e a quantidade é ajustada pelos botões da própria lista. O botão de editar (lápis) abre um diálogo para alterar nome e categorias.

A lista é exibida por quantidade, da maior para a menor. Em caso de empate, aparece primeiro o item alterado mais recentemente. Depois de mudar a quantidade, a reordenação só acontece 1,5 s após o último clique, para o item não mudar de lugar enquanto o usuário ajusta.

## Filtros

A barra inferior tem três abas: **Cadastrar**, **Lista** e **Filtrar**. A aba **Filtrar** abre um painel à direita, acima da barra, com até 66% da largura e até 66% da altura da tela, com todas as categorias (da menor para a maior frequência) e quatro círculos de validade: amarelo (14–30 dias), laranja (7–13), vermelho (até 6) e vinho (vencidos). Os filtros de categoria e de validade podem ser combinados e também valem junto com a busca por texto. O botão **Limpar** no painel remove os filtros; tocar fora fecha o painel sem limpar a seleção, e o botão **Limpar filtros** aparece quando o resultado fica vazio. Um selo na aba **Filtrar** mostra quantos filtros estão ativos. O contador ao lado de **Lista de Produtos** mostra quantos produtos estão visíveis, e o selo da aba **Lista** (`#qty-badge`) mostra a soma das quantidades, sempre considerando busca e filtros. Os três indicadores numéricos limitam a exibição em `999+`.

## Código de barras

Itens com um código EAN-13 válido (13 dígitos com dígito verificador correto) mostram o código de barras gerado localmente em SVG, sem bibliotecas externas. Códigos de outros formatos continuam aparecendo apenas como texto.

## Importar e exportar

Na aba Lista, os botões **Importar CSV** e **Exportar CSV** trocam a lista em formato CSV com as colunas `product,barcode`. A importação adiciona apenas os códigos que ainda não estão na lista, com 0 unidades; os códigos já cadastrados são ignorados. As categorias não entram no CSV. A exportação gera o arquivo `promotor-lista.csv` para a pasta de downloads do navegador.

## Estrutura

- `index.html` — interface de cadastro, lista de retirada e leitor de código.
- `styles.css` — estilos mobile-first.
- `app.js` — estado local, persistência, leitura de código, renderização de código de barras EAN-13 e instalação.
- `sw.js` — cache offline.
- `manifest.webmanifest` + `icons/` — configuração e ícones do PWA.

Sem build: os arquivos são servidos diretamente.
