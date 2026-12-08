# APP Promotor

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

## Estrutura

- `index.html` — interface de cadastro, lista de retirada e leitor de código.
- `styles.css` — estilos mobile-first.
- `app.js` — estado local, persistência, leitura de código e instalação.
- `sw.js` — cache offline.
- `manifest.webmanifest` + `icons/` — configuração e ícones do PWA.

Sem build: os arquivos são servidos diretamente.
