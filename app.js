(() => {
  "use strict";

  const STORAGE_KEY = "promoter.products.v1";
  const MIN_QUANTITY = 0;
  const MAX_QUANTITY = 999;

  const EAN13_LEFT_ODD = [
    "0001101", "0011001", "0010011", "0111101", "0100011",
    "0110001", "0101111", "0111011", "0110111", "0001011",
  ];
  const EAN13_LEFT_EVEN = [
    "0100111", "0110011", "0011011", "0100001", "0011101",
    "0111001", "0000101", "0010001", "0001001", "0010111",
  ];
  const EAN13_RIGHT = [
    "1110010", "1100110", "1101100", "1000010", "1011100",
    "1001110", "1010000", "1000100", "1001000", "1110100",
  ];
  const EAN13_PARITY = [
    "LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG",
    "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL",
  ];
  const EAN13_QUIET_LEFT = 11;
  const EAN13_QUIET_RIGHT = 7;
  const EAN13_BAR_HEIGHT = 52;

  const elements = {
    views: document.querySelectorAll("[data-view]"),
    viewTargets: document.querySelectorAll("[data-view-target]"),
    navButtons: document.querySelectorAll(".nav-button"),
    form: document.querySelector("#product-form"),
    barcode: document.querySelector("#barcode"),
    productName: document.querySelector("#product-name"),
    quantity: document.querySelector("#quantity"),
    quantityDecrease: document.querySelector("#quantity-decrease"),
    quantityIncrease: document.querySelector("#quantity-increase"),
    list: document.querySelector("#product-list"),
    listSearch: document.querySelector("#list-search"),
    searchField: document.querySelector(".search-field"),
    listCount: document.querySelector("#list-count"),
    listSummary: document.querySelector("#list-summary"),
    navBadge: document.querySelector("#nav-badge"),
    emptyState: document.querySelector("#empty-state"),
    searchEmpty: document.querySelector("#search-empty"),
    clearSearch: document.querySelector("#clear-search"),
    clearList: document.querySelector("#clear-list"),
    installButton: document.querySelector("#install-button"),
    scanButton: document.querySelector("#scan-button"),
    scanDialog: document.querySelector("#scan-dialog"),
    scanVideo: document.querySelector("#scan-video"),
    scanStatus: document.querySelector("#scan-status"),
    closeScan: document.querySelector("#close-scan"),
    toast: document.querySelector("#toast"),
  };

  let products = loadProducts();
  let toastTimer = null;
  let deferredInstallPrompt = null;
  let scanStream = null;
  let scanTimer = null;
  let scanDetector = null;
  let scanBusy = false;

  init();

  function init() {
    bindEvents();
    syncQuantityButtons();
    render();
    registerServiceWorker();
  }

  function bindEvents() {
    elements.form.addEventListener("submit", handleFormSubmit);
    elements.viewTargets.forEach((button) => {
      button.addEventListener("click", () => setView(button.dataset.viewTarget));
    });
    elements.list.addEventListener("click", handleListClick);
    elements.listSearch.addEventListener("input", renderList);
    elements.quantityDecrease.addEventListener("click", () => stepFormQuantity(-1));
    elements.quantityIncrease.addEventListener("click", () => stepFormQuantity(1));
    elements.quantity.addEventListener("input", syncQuantityButtons);
    elements.clearSearch.addEventListener("click", clearSearch);
    elements.clearList.addEventListener("click", clearList);
    elements.installButton.addEventListener("click", handleInstallClick);
    elements.scanButton.addEventListener("click", startScan);
    elements.closeScan.addEventListener("click", stopScan);
    elements.scanDialog.addEventListener("close", stopScan);
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
  }

  function setView(view) {
    if (view !== "register" && view !== "list") return;

    elements.views.forEach((section) => {
      section.hidden = section.dataset.view !== view;
    });

    elements.navButtons.forEach((button) => {
      const isActive = button.dataset.viewTarget === view;
      button.classList.toggle("is-active", isActive);
      if (isActive) {
        button.setAttribute("aria-current", "page");
      } else {
        button.removeAttribute("aria-current");
      }
    });

    if (view === "list") renderList();
    window.scrollTo({ top: 0 });
  }

  function handleFormSubmit(event) {
    event.preventDefault();

    if (!elements.form.reportValidity()) return;

    const barcode = elements.barcode.value.trim();
    const name = elements.productName.value.trim();
    const quantity = clampQuantity(Number.parseInt(elements.quantity.value, 10));

    if (!barcode) {
      elements.barcode.setCustomValidity("Informe o código de barras.");
      elements.barcode.reportValidity();
      elements.barcode.setCustomValidity("");
      return;
    }

    const existing = products.find((product) => product.barcode === barcode);

    if (existing) {
      existing.quantity = clampQuantity(existing.quantity + quantity);
      if (name) existing.name = name;
      existing.updatedAt = Date.now();
      saveProducts();
      showToast(`Quantidade de "${existing.name || barcode}" atualizada.`);
    } else {
      products.unshift({
        barcode,
        name,
        quantity,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      saveProducts();
      showToast(`"${name || barcode}" adicionado à lista.`);
    }

    render();
    elements.form.reset();
    syncQuantityButtons();
    elements.barcode.focus({ preventScroll: true });
  }

  function stepFormQuantity(delta) {
    const current = clampQuantity(Number.parseInt(elements.quantity.value, 10));
    elements.quantity.value = String(clampQuantity(current + delta));
    syncQuantityButtons();
  }

  function syncQuantityButtons() {
    const current = Number.parseInt(elements.quantity.value, 10);
    elements.quantityDecrease.disabled = Number.isFinite(current) && current <= MIN_QUANTITY;
    elements.quantityIncrease.disabled = Number.isFinite(current) && current >= MAX_QUANTITY;
  }

  function render() {
    renderList();

    const total = products.length;
    elements.navBadge.hidden = total === 0;
    elements.navBadge.textContent = total > 99 ? "99+" : String(total);
  }

  function renderList() {
    const hasProducts = products.length > 0;
    if (!hasProducts) elements.listSearch.value = "";

    const query = normalize(elements.listSearch.value);
    const visibleProducts = products.filter((product) => {
      if (!query) return true;
      return normalize(product.name).includes(query) || product.barcode.includes(query);
    });
    const totalUnits = products.reduce((sum, product) => sum + product.quantity, 0);

    elements.listCount.textContent = formatCount(products.length, "item", "itens");
    elements.list.replaceChildren();
    visibleProducts.forEach((product) => {
      elements.list.append(createProductItem(product));
    });

    if (!hasProducts) {
      elements.listSummary.textContent = "Os dados ficam salvos neste aparelho.";
    } else if (visibleProducts.length === 0) {
      elements.listSummary.textContent = `${formatCount(products.length, "item", "itens")} · ${formatCount(totalUnits, "unidade", "unidades")} a trazer`;
    } else {
      const resultText =
        query && visibleProducts.length !== products.length
          ? ` · ${formatCount(visibleProducts.length, "resultado", "resultados")}`
          : "";
      elements.listSummary.textContent = `${formatCount(products.length, "item", "itens")} · ${formatCount(totalUnits, "unidade", "unidades")} a trazer${resultText}`;
    }

    elements.emptyState.hidden = hasProducts;
    elements.searchEmpty.hidden = !hasProducts || visibleProducts.length > 0;
    elements.list.hidden = !hasProducts || visibleProducts.length === 0;
    elements.searchField.hidden = !hasProducts;
    elements.clearList.hidden = !hasProducts;
  }

  function createProductItem(product) {
    const item = document.createElement("li");
    item.className = "product-card";
    item.dataset.barcode = product.barcode;

    const top = document.createElement("div");
    top.className = "product-top";

    const copy = document.createElement("div");
    copy.className = "product-copy";

    const title = document.createElement("h3");
    title.className = "product-title";
    title.textContent = product.name || "Produto sem nome";

    const code = document.createElement("p");
    code.className = "product-code";
    code.textContent = product.barcode;

    copy.append(title);

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "icon-button remove-button";
    remove.dataset.action = "remove";
    remove.setAttribute("aria-label", `Remover ${product.name || product.barcode} da lista`);
    remove.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>';

    const barcode = document.createElement("div");
    barcode.className = "product-barcode";

    const ean13Digits = getEan13Digits(product.barcode);
    if (ean13Digits) {
      barcode.classList.add("has-barcode");
      barcode.append(createEan13Barcode(ean13Digits));
    }

    barcode.append(code);

    top.append(copy, remove, barcode);

    const bottom = document.createElement("div");
    bottom.className = "product-bottom";

    const quantityLabel = document.createElement("span");
    quantityLabel.className = "qty-label";
    quantityLabel.textContent = "Quantidade";

    const stepper = document.createElement("div");
    stepper.className = "mini-stepper";

    const decrease = document.createElement("button");
    decrease.type = "button";
    decrease.dataset.action = "decrease";
    decrease.textContent = "−";
    decrease.setAttribute("aria-label", `Diminuir quantidade de ${product.name || product.barcode}`);
    decrease.disabled = product.quantity <= MIN_QUANTITY;

    const output = document.createElement("output");
    output.textContent = String(product.quantity);
    output.setAttribute("aria-label", `Quantidade de ${product.name || product.barcode}`);

    const increase = document.createElement("button");
    increase.type = "button";
    increase.dataset.action = "increase";
    increase.textContent = "+";
    increase.setAttribute("aria-label", `Aumentar quantidade de ${product.name || product.barcode}`);
    increase.disabled = product.quantity >= MAX_QUANTITY;

    stepper.append(decrease, output, increase);
    bottom.append(quantityLabel, stepper);
    item.append(top, bottom);

    return item;
  }

  function getEan13Digits(value) {
    if (!/^\d{13}$/.test(value)) return null;

    const digits = value.split("").map((digit) => Number(digit));
    const sum = digits
      .slice(0, 12)
      .reduce((total, digit, index) => total + digit * (index % 2 === 0 ? 1 : 3), 0);
    const checkDigit = (10 - (sum % 10)) % 10;

    return checkDigit === digits[12] ? digits : null;
  }

  function createEan13Barcode(digits) {
    const parity = EAN13_PARITY[digits[0]];
    let modules = "101";

    for (let index = 1; index <= 6; index += 1) {
      const table = parity[index - 1] === "L" ? EAN13_LEFT_ODD : EAN13_LEFT_EVEN;
      modules += table[digits[index]];
    }

    modules += "01010";

    for (let index = 7; index <= 12; index += 1) {
      modules += EAN13_RIGHT[digits[index]];
    }

    modules += "101";

    let pathData = "";
    let position = 0;

    while (position < modules.length) {
      if (modules[position] === "0") {
        position += 1;
        continue;
      }

      let end = position;
      while (end < modules.length && modules[end] === "1") end += 1;

      pathData += `M${EAN13_QUIET_LEFT + position} 0h${end - position}v${EAN13_BAR_HEIGHT}h${position - end}z`;
      position = end;
    }

    const namespace = "http://www.w3.org/2000/svg";
    const viewWidth = EAN13_QUIET_LEFT + modules.length + EAN13_QUIET_RIGHT;
    const svg = document.createElementNS(namespace, "svg");
    svg.setAttribute("viewBox", `0 0 ${viewWidth} ${EAN13_BAR_HEIGHT}`);
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("shape-rendering", "crispEdges");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");

    const bars = document.createElementNS(namespace, "path");
    bars.setAttribute("d", pathData);
    bars.setAttribute("fill", "#111827");
    svg.append(bars);

    return svg;
  }

  function handleListClick(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const card = button.closest(".product-card");
    if (!card) return;

    const product = products.find((entry) => entry.barcode === card.dataset.barcode);
    if (!product) return;

    switch (button.dataset.action) {
      case "increase":
        product.quantity = clampQuantity(product.quantity + 1);
        product.updatedAt = Date.now();
        saveProducts();
        render();
        break;
      case "decrease":
        product.quantity = clampQuantity(product.quantity - 1);
        product.updatedAt = Date.now();
        saveProducts();
        render();
        break;
      case "remove":
        if (window.confirm(`Remover "${product.name || product.barcode}" da lista?`)) {
          products = products.filter((entry) => entry.barcode !== product.barcode);
          saveProducts();
          render();
          showToast("Produto removido da lista.");
        }
        break;
    }
  }

  function clearSearch() {
    elements.listSearch.value = "";
    renderList();
    elements.listSearch.focus();
  }

  function clearList() {
    if (products.length === 0) return;
    if (!window.confirm("Remover todos os produtos da lista?")) return;

    products = [];
    saveProducts();
    render();
    showToast("Lista limpa.");
  }

  function clampQuantity(value) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return MIN_QUANTITY;
    return Math.min(MAX_QUANTITY, Math.max(MIN_QUANTITY, Math.round(numeric)));
  }

  function normalize(value) {
    return value
      .toLocaleLowerCase("pt-BR")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();
  }

  function formatCount(value, singular, plural) {
    return `${value} ${value === 1 ? singular : plural}`;
  }

  function loadProducts() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (!Array.isArray(raw)) return [];

      return raw
        .filter(
          (item) =>
            item &&
            typeof item.barcode === "string" &&
            item.barcode.trim() !== "" &&
            Number.isFinite(Number(item.quantity)),
        )
        .map((item) => ({
          barcode: item.barcode.trim(),
          name: typeof item.name === "string" ? item.name.trim() : "",
          quantity: clampQuantity(Number(item.quantity)),
          createdAt: Number(item.createdAt) || Date.now(),
          updatedAt: Number(item.updatedAt) || Number(item.createdAt) || Date.now(),
        }));
    } catch (error) {
      console.warn("Não foi possível carregar os produtos salvos.", error);
      return [];
    }
  }

  function saveProducts() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
      return true;
    } catch (error) {
      console.warn("Não foi possível salvar os produtos.", error);
      showToast("Não foi possível salvar os dados neste aparelho.");
      return false;
    }
  }

  function showToast(message) {
    window.clearTimeout(toastTimer);
    elements.toast.textContent = message;
    elements.toast.hidden = false;
    elements.toast.classList.add("is-visible");

    toastTimer = window.setTimeout(() => {
      elements.toast.classList.remove("is-visible");
      toastTimer = window.setTimeout(() => {
        elements.toast.hidden = true;
      }, 200);
    }, 2600);
  }

  function handleBeforeInstallPrompt(event) {
    event.preventDefault();
    deferredInstallPrompt = event;
    elements.installButton.hidden = false;
  }

  async function handleInstallClick() {
    if (!deferredInstallPrompt) {
      showToast("Use o menu do navegador para instalar o app.");
      return;
    }

    deferredInstallPrompt.prompt();
    const choice = await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    elements.installButton.hidden = true;

    if (choice.outcome === "accepted") showToast("Instalação iniciada.");
  }

  function handleAppInstalled() {
    deferredInstallPrompt = null;
    elements.installButton.hidden = true;
    showToast("APP Promotor instalado.");
  }

  async function startScan() {
    if (!("BarcodeDetector" in window)) {
      showToast("Leitura pela câmera não é suportada neste navegador. Digite o código.");
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      showToast("Câmera indisponível neste navegador. Digite o código.");
      return;
    }

    elements.scanStatus.textContent = "Abrindo câmera...";
    if (!elements.scanDialog.open) elements.scanDialog.showModal();

    try {
      scanStream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" } },
      });
      elements.scanVideo.srcObject = scanStream;
      await elements.scanVideo.play();

      const formats = await getBarcodeFormats();
      scanDetector = formats.length > 0 ? new BarcodeDetector({ formats }) : new BarcodeDetector();
      elements.scanStatus.textContent = "Posicione o código dentro da moldura.";
      scanTimer = window.setInterval(detectBarcode, 300);
    } catch (error) {
      console.warn("Não foi possível iniciar a leitura pela câmera.", error);
      stopScan();
      showToast("Não foi possível acessar a câmera. Verifique a permissão.");
    }
  }

  async function getBarcodeFormats() {
    const preferred = ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "itf"];

    try {
      if (typeof BarcodeDetector.getSupportedFormats !== "function") return [];
      const supported = await BarcodeDetector.getSupportedFormats();
      return preferred.filter((format) => supported.includes(format));
    } catch {
      return [];
    }
  }

  async function detectBarcode() {
    if (!scanDetector || !scanStream || !elements.scanDialog.open || scanBusy) return;
    if (elements.scanVideo.readyState < 2) return;

    scanBusy = true;
    try {
      const codes = await scanDetector.detect(elements.scanVideo);
      const value = codes[0]?.rawValue?.trim();
      if (value) handleScanResult(value);
    } catch {
      // Falhas de leitura por frame são esperadas; tenta novamente no próximo ciclo.
    } finally {
      scanBusy = false;
    }
  }

  function handleScanResult(value) {
    stopScan();
    elements.barcode.value = value;

    const existing = products.find((product) => product.barcode === value);
    if (existing && existing.name) elements.productName.value = existing.name;

    showToast(existing ? `Código já cadastrado: ${existing.name || value}.` : `Código lido: ${value}`);
    elements.productName.focus({ preventScroll: true });
  }

  function stopScan() {
    if (scanTimer !== null) {
      window.clearInterval(scanTimer);
      scanTimer = null;
    }

    scanBusy = false;
    scanDetector = null;

    if (scanStream) {
      scanStream.getTracks().forEach((track) => track.stop());
      scanStream = null;
    }

    elements.scanVideo.srcObject = null;
    if (elements.scanDialog.open) elements.scanDialog.close();
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;

    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("./sw.js")
        .catch((error) => console.warn("Falha ao registrar o service worker.", error));
    });
  }
})();
