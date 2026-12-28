(() => {
    "use strict";

    const STORAGE_KEY = "promoter.products.v1";
    const CATEGORY_KEY = "promoter.categories.v1";
    const THEME_KEY = "promoter.theme.v1";
    const HAND_KEY = "promoter.hand.v1";
    const MIN_QUANTITY = 0;
    const MAX_QUANTITY = 999;
    const SIZE_PATTERN = /(?:^|\s)(\d+(?:[.,]\d+)?\s?[a-zA-Zµ]+)\.?$/;
    const CONTAINER_VARIANTS = [
        "garrafa de vidro",
        "long neck",
        "garrafa pet",
        "meia garrafa",
        "tetra pack",
        "garrafinha",
        "garrafão",
        "garrafao",
        "latinha",
        "garrafa",
        "bombona",
        "squeeze",
        "growler",
        "unidade",
        "caixa",
        "fardo",
        "barril",
        "tijolo",
        "balde",
        "vidro",
        "lata",
        "pack",
        "pote",
        "saco",
        "copo",
        "pet",
    ];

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
        form: document.querySelector("#product-form"),
        barcode: document.querySelector("#barcode"),
        productName: document.querySelector("#product-name"),
        productTags: document.querySelector("#product-tags"),
        categoryInput: document.querySelector("#category-input"),
        addCategory: document.querySelector("#add-category"),
        categoryManager: document.querySelector("#category-manager"),
        productList: document.querySelector("#product-list"),
        emptyState: document.querySelector("#empty-state"),
        searchEmpty: document.querySelector("#search-empty"),
        clearSearch: document.querySelector("#clear-search"),
        highlightCard: document.querySelector("#highlight-card"),
        highlightName: document.querySelector("#highlight-name"),
        highlightMeta: document.querySelector("#highlight-meta"),
        highlightBarcode: document.querySelector("#highlight-barcode"),
        highlightActions: document.querySelector("#highlight-actions"),
        categoryList: document.querySelector("#category-list"),
        variantStrip: document.querySelector("#variant-strip"),
        variantList: document.querySelector("#variant-list"),
        menuPanel: document.querySelector("#menu-panel"),
        closeMenu: document.querySelector("#close-menu"),
        registerButton: document.querySelector("#register-button"),
        openRegisterTriggers: document.querySelectorAll("[data-open-register]"),
        registerDialog: document.querySelector("#register-dialog"),
        registerMenuButton: document.querySelector("#register-menu-button"),
        closeRegister: document.querySelector("#close-register"),
        collapseHighlight: document.querySelector("#collapse-highlight"),
        expiryListToggle: document.querySelector("#expiry-list-toggle"),
        expiryBadge: document.querySelector("#expiry-badge"),
        markedToggle: document.querySelector("#marked-toggle"),
        markedBadge: document.querySelector("#marked-badge"),
        handToggle: document.querySelector("#hand-toggle"),
        themeToggle: document.querySelector("#theme-toggle"),
        themeToggleLabel: document.querySelector("#theme-toggle-label"),
        themeColor: document.querySelector('meta[name="theme-color"]'),
        installButton: document.querySelector("#install-button"),
        clearFilters: document.querySelector("#clear-filters"),
        clearList: document.querySelector("#clear-list"),
        importButton: document.querySelector("#import-button"),
        exportButton: document.querySelector("#export-button"),
        importInput: document.querySelector("#import-input"),
        filterDots: document.querySelectorAll("[data-expiry-filter]"),
        scanButton: document.querySelector("#scan-button"),
        scanDialog: document.querySelector("#scan-dialog"),
        scanVideo: document.querySelector("#scan-video"),
        scanStatus: document.querySelector("#scan-status"),
        closeScan: document.querySelector("#close-scan"),
        expiryDialog: document.querySelector("#expiry-dialog"),
        expiryForm: document.querySelector("#expiry-form"),
        expiryDate: document.querySelector("#expiry-date"),
        expiryProduct: document.querySelector("#expiry-product"),
        closeExpiry: document.querySelector("#close-expiry"),
        cancelExpiry: document.querySelector("#cancel-expiry"),
        editDialog: document.querySelector("#edit-dialog"),
        editForm: document.querySelector("#edit-form"),
        editBarcode: document.querySelector("#edit-barcode"),
        editName: document.querySelector("#edit-name"),
        editTags: document.querySelector("#edit-tags"),
        closeEdit: document.querySelector("#close-edit"),
        cancelEdit: document.querySelector("#cancel-edit"),
        toast: document.querySelector("#toast"),
    };

    let products = loadProducts();
    let categories = loadCategories(products);
    let toastTimer = null;
    let dragState = null;
    let dragAutoScrollFrame = null;
    let dragPointerY = 0;
    let deferredInstallPrompt = null;
    let pendingExpiryBarcode = null;
    let pendingEditBarcode = null;
    let selectedBarcode = null;
    let highlightCollapsed = false;
    let revealSelectedPending = false;
    let markedOnly = false;
    let expiryListOnly = false;
    const activeTags = new Set();
    const activeExpiryFilters = new Set();
    let scanStream = null;
    let scanTimer = null;
    let scanDetector = null;
    let scanBusy = false;
    let markPressTimer = null;
    let markLongPressTriggered = false;
    let lastMarkedToggleClick = 0;

    init();

    function init() {
        applyTheme(loadTheme());
        applyHand(loadHand());
        bindEvents();
        render();
        registerServiceWorker();
    }

    function loadTheme() {
        try {
            return localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark";
        } catch (error) {
            return "dark";
        }
    }

    function applyTheme(theme) {
        const resolved = theme === "light" ? "light" : "dark";
        const isLight = resolved === "light";

        document.documentElement.dataset.theme = resolved;

        if (elements.themeToggle) {
            const label = isLight ? "Usar tema escuro" : "Usar tema claro";
            elements.themeToggle.setAttribute("aria-label", label);
        }
        if (elements.themeToggleLabel) {
            elements.themeToggleLabel.textContent = isLight ? "Usar tema escuro" : "Usar tema claro";
        }
        if (elements.themeColor) {
            elements.themeColor.content = isLight ? "#f6f8fb" : "#0b1119";
        }

        try {
            localStorage.setItem(THEME_KEY, resolved);
        } catch (error) {
            // Theme still applies for this session when storage is unavailable.
        }
    }

    function toggleTheme() {
        applyTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light");
    }

    function loadHand() {
        try {
            return localStorage.getItem(HAND_KEY) === "left" ? "left" : "right";
        } catch (error) {
            return "right";
        }
    }

    function applyHand(hand) {
        const resolved = hand === "left" ? "left" : "right";
        const isLeft = resolved === "left";
        document.documentElement.dataset.hand = resolved;

        if (elements.handToggle) {
            elements.handToggle.setAttribute("aria-pressed", String(isLeft));
            elements.handToggle.classList.toggle("is-active", isLeft);
            const state = elements.handToggle.querySelector(".menu-item-state");
            if (state) state.textContent = isLeft ? "Ativado" : "Desativado";
        }

        try {
            localStorage.setItem(HAND_KEY, resolved);
        } catch (error) {
            // Mode still applies for this session when storage is unavailable.
        }
    }

    function toggleHand() {
        applyHand(document.documentElement.dataset.hand === "left" ? "right" : "left");
    }

    function bindEvents() {
        elements.form.addEventListener("submit", handleFormSubmit);
        elements.themeToggle.addEventListener("click", toggleTheme);
        elements.handToggle.addEventListener("click", toggleHand);
        elements.openRegisterTriggers.forEach((button) => {
            button.addEventListener("click", openRegisterDialog);
        });
        elements.registerButton.addEventListener("click", openRegisterDialog);
        elements.closeRegister.addEventListener("click", closeRegisterDialog);
        elements.collapseHighlight.addEventListener("click", collapseHighlight);
        elements.highlightActions.addEventListener("click", handleHighlightClick);
        elements.productList.addEventListener("click", handleListClick);
        elements.productList.addEventListener("keydown", handleListKeydown);
        elements.productList.addEventListener("pointerdown", handleListPointerDown);
        window.addEventListener("pointermove", handleListPointerMove, { passive: false });
        window.addEventListener("pointerup", handleListPointerUp);
        window.addEventListener("pointercancel", handleListPointerCancel);
        elements.clearSearch.addEventListener("click", handleClearSearch);
        elements.categoryList.addEventListener("click", handleCategoryClick);
        elements.variantList.addEventListener("click", handleVariantClick);
        elements.registerMenuButton.addEventListener("click", toggleMenu);
        elements.closeMenu.addEventListener("click", closeMenu);
        elements.expiryListToggle.addEventListener("click", toggleExpiryList);
        elements.markedToggle.addEventListener("click", handleMarkedToggleClick);
        elements.markedToggle.addEventListener("pointerdown", handleMarkedPointerDown);
        elements.markedToggle.addEventListener("pointerup", clearMarkPressTimer);
        elements.markedToggle.addEventListener("pointercancel", clearMarkPressTimer);
        elements.markedToggle.addEventListener("pointerleave", clearMarkPressTimer);
        elements.markedToggle.addEventListener("contextmenu", (event) => event.preventDefault());
        elements.filterDots.forEach((button) => {
            button.addEventListener("click", () => toggleExpiryFilter(button));
        });
        elements.clearFilters.addEventListener("click", clearAllFilters);
        elements.clearList.addEventListener("click", clearList);
        elements.importButton.addEventListener("click", openImportPicker);
        elements.importInput.addEventListener("change", handleImportFile);
        elements.exportButton.addEventListener("click", exportCsv);
        elements.installButton.addEventListener("click", handleInstallClick);
        elements.addCategory.addEventListener("click", addCategoryFromInput);
        elements.categoryInput.addEventListener("keydown", (event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            addCategoryFromInput();
        });
        elements.categoryManager.addEventListener("click", handleCategoryManagerClick);
        elements.scanButton.addEventListener("click", startScan);
        elements.closeScan.addEventListener("click", stopScan);
        elements.scanDialog.addEventListener("close", stopScan);
        elements.expiryForm.addEventListener("submit", handleExpirySubmit);
        elements.closeExpiry.addEventListener("click", closeExpiryPicker);
        elements.cancelExpiry.addEventListener("click", handleExpirySecondary);
        elements.expiryDialog.addEventListener("close", () => {
            pendingExpiryBarcode = null;
        });
        elements.editForm.addEventListener("submit", handleEditSubmit);
        elements.closeEdit.addEventListener("click", closeEditDialog);
        elements.cancelEdit.addEventListener("click", closeEditDialog);
        elements.editDialog.addEventListener("close", () => {
            pendingEditBarcode = null;
        });
        document.addEventListener("pointerdown", handleDocumentPointerDown);
        document.addEventListener("keydown", (event) => {
            if (event.key !== "Escape" || elements.menuPanel.hidden) return;
            event.preventDefault();
            closeMenu();
        });
        window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
        window.addEventListener("appinstalled", handleAppInstalled);
    }

    function openRegisterDialog() {
        if (!elements.menuPanel.hidden) closeMenu();
        if (!elements.registerDialog.open) elements.registerDialog.showModal();
        renderCategoryManager();
        elements.barcode.focus({ preventScroll: true });
    }

    function closeRegisterDialog() {
        if (!elements.menuPanel.hidden) closeMenu();
        if (elements.registerDialog.open) elements.registerDialog.close();
    }

    function handleFormSubmit(event) {
        event.preventDefault();

        if (!elements.form.reportValidity()) return;

        const barcode = elements.barcode.value.trim();
        const name = elements.productName.value.trim();
        const tags = parseTags(elements.productTags.value);

        if (!barcode) {
            elements.barcode.setCustomValidity("Informe o código de barras.");
            elements.barcode.reportValidity();
            elements.barcode.setCustomValidity("");
            return;
        }

        ensureCategories(tags);
        const existing = products.find((product) => product.barcode === barcode);

        if (existing) {
            if (name) existing.name = name;
            if (tags.length > 0) existing.tags = tags;
            existing.updatedAt = Date.now();
            saveProducts();
            showToast(`"${existing.name || barcode}" já está na lista.`);
        } else {
            products.unshift({
                barcode,
                name,
                tags,
                quantity: MIN_QUANTITY,
                createdAt: Date.now(),
                updatedAt: Date.now(),
                expiresAt: "",
                marked: false,
            });
            saveProducts();
            showToast(`"${name || barcode}" adicionado à lista.`);
        }

        selectedBarcode = barcode;
        highlightCollapsed = false;
        elements.form.reset();
        closeRegisterDialog();
        render();
    }

    function ensureCategories(tags) {
        let changed = false;
        tags.forEach((tag) => {
            if (!categories.includes(tag)) {
                categories.push(tag);
                changed = true;
            }
        });
        if (changed) saveCategories();
    }

    function addCategoryFromInput() {
        const tag = normalizeTag(elements.categoryInput.value);
        if (!tag) return;

        elements.categoryInput.value = "";
        if (categories.includes(tag)) {
            showToast("Categoria já cadastrada.");
            return;
        }

        categories.push(tag);
        saveCategories();
        render();
        showToast("Categoria adicionada.");
    }

    function handleCategoryManagerClick(event) {
        const button = event.target.closest("[data-remove-category]");
        if (!button) return;
        removeCategory(button.dataset.removeCategory);
    }

    function removeCategory(tag) {
        if (!tag) return;

        categories = categories.filter((entry) => entry !== tag);
        activeTags.delete(tag);
        products.forEach((product) => {
            if (product.tags.includes(tag)) {
                product.tags = product.tags.filter((entry) => entry !== tag);
            }
        });
        saveProducts();
        saveCategories();
        render();
        showToast("Categoria removida.");
    }

    function render() {
        renderList();
        renderHighlight();
        renderVariants();
        renderCategorySidebar();
        renderCategoryManager();
        renderMenuFilters();
        updateListBadges();
        updateMarkedToggle();
        updateExpiryListToggle();
        if (revealSelectedPending) {
            revealSelectedPending = false;
            window.requestAnimationFrame(revealSelectedProduct);
        }
    }

    function revealSelectedProduct() {
        const card = elements.productList.querySelector(".product-card.is-selected");
        if (!card || elements.productList.hidden) return;
        card.scrollIntoView({ block: "nearest", inline: "nearest" });
    }

    function isFlatListingMode() {
        return markedOnly || expiryListOnly;
    }

    function getBaseFilteredProducts() {
        return products.filter((product) => {
            if (activeTags.size > 0 && !product.tags.some((tag) => activeTags.has(tag))) return false;
            if (activeExpiryFilters.size > 0) {
                if (!product.expiresAt || !activeExpiryFilters.has(getExpiryStatus(product.expiresAt))) {
                    return false;
                }
            }
            return true;
        });
    }

    function getFilteredProducts() {
        const baseProducts = getBaseFilteredProducts();
        if (expiryListOnly) return baseProducts.filter((product) => Boolean(product.expiresAt));
        if (markedOnly) return baseProducts.filter((product) => Boolean(product.marked));
        return baseProducts;
    }

    function isExpiringSoon(product) {
        if (!product.expiresAt) return false;
        return getExpiryStatus(product.expiresAt) !== "info";
    }

    function updateListBadges() {
        const baseProducts = getBaseFilteredProducts();
        const markedCount = baseProducts.filter((product) => product.marked).length;
        const expiryCount = baseProducts.filter(isExpiringSoon).length;
        updateBadge(elements.markedBadge, markedCount);
        updateBadge(elements.expiryBadge, expiryCount);
    }

    function updateBadge(element, count) {
        element.hidden = count === 0;
        element.textContent = count > 999 ? "999+" : String(count);
    }

    function renderList() {
        const hasProducts = products.length > 0;
        const visibleProducts = getFilteredProducts();

        if (expiryListOnly) {
            visibleProducts.sort((first, second) => {
                if (!first.expiresAt) return 1;
                if (!second.expiresAt) return -1;
                return first.expiresAt.localeCompare(second.expiresAt);
            });
        }

        if (selectedBarcode && !visibleProducts.some((product) => product.barcode === selectedBarcode)) {
            selectedBarcode = null;
            highlightCollapsed = false;
        }

        const previousScroll = elements.productList.hidden ? 0 : elements.productList.scrollTop;
        const groups = isFlatListingMode()
            ? visibleProducts.map((product) => {
                const parsed = getParsedProduct(product);
                return {
                    key: `barcode:${product.barcode}`,
                    baseName: product.name || "Produto sem nome",
                    variants: [parsed],
                };
            })
            : groupProducts(visibleProducts);

        elements.productList.replaceChildren();
        groups.forEach((group) => {
            elements.productList.append(createProductItem(group));
        });

        elements.emptyState.hidden = hasProducts;
        elements.searchEmpty.hidden = !hasProducts || visibleProducts.length > 0;
        elements.productList.hidden = !hasProducts || visibleProducts.length === 0;
        elements.clearList.hidden = !hasProducts;
        elements.exportButton.disabled = !hasProducts;

        if (!elements.productList.hidden) elements.productList.scrollTop = previousScroll;

        elements.clearFilters.disabled =
            activeTags.size === 0 &&
            activeExpiryFilters.size === 0 &&
            !markedOnly &&
            !expiryListOnly;
    }

    function createProductItem(group) {
        const selectedVariant = group.variants.find(
            (entry) => entry.product.barcode === selectedBarcode,
        );
        const representative = (selectedVariant || group.variants[0]).product;
        const anyMarked = group.variants.some((entry) => entry.product.marked);

        const item = document.createElement("li");
        item.className = "product-card";
        if (selectedVariant) item.classList.add("is-selected");
        if (anyMarked) item.classList.add("is-marked");
        item.dataset.barcode = representative.barcode;
        item.dataset.groupKey = group.key;
        item.tabIndex = 0;

        const top = document.createElement("div");
        top.className = "product-top";

        const copy = document.createElement("div");
        copy.className = "product-copy";

        const title = document.createElement("h3");
        title.className = "product-title";
        title.textContent = group.baseName || representative.name || "Produto sem nome";

        copy.append(title);
        top.append(copy);

        if (anyMarked) {
            const mark = document.createElement("span");
            mark.className = "product-mark";
            mark.setAttribute("aria-label", "Item marcado");
            mark.innerHTML =
                '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4h12v17l-6-4-6 4V4Z"/></svg>';
            top.append(mark);
        }

        if (!isFlatListingMode()) {
            const drag = document.createElement("button");
            drag.type = "button";
            drag.className = "product-drag";
            drag.setAttribute("aria-label", `Arrastar ${title.textContent} para reordenar`);
            drag.title = "Arrastar para reordenar";
            drag.innerHTML =
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M8 7h8M8 12h8M8 17h8"/></svg>';
            top.append(drag);
        }

        const middle = document.createElement("div");
        middle.className = "product-middle";
        if (expiryListOnly && representative.expiresAt) {
            middle.append(createExpiryPill(representative));
        }
        representative.tags.forEach((tag) => middle.append(createCategoryPill(tag)));

        item.append(top, middle);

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

    function renderBarcodeText(element, barcode) {
        const groups = barcode.match(/^(\d{3})(\d{4})(\d{2})(\d{2})(\d{2})$/);
        if (!groups) {
            element.textContent = barcode;
            return;
        }

        element.replaceChildren();
        for (let index = 1; index < groups.length; index += 1) {
            const group = document.createElement("span");
            group.className = "product-code-group";
            group.textContent = groups[index];
            element.append(group);
        }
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
        bars.setAttribute("fill", "currentColor");
        svg.append(bars);

        return svg;
    }

    function handleListClick(event) {
        if (event.target.closest(".product-drag")) return;
        const card = event.target.closest(".product-card");
        if (!card) return;
        selectProduct(card.dataset.barcode);
    }

    function handleListKeydown(event) {
        if (event.target !== event.currentTarget) return;
        if (event.key !== "Enter" && event.key !== " ") return;
        const card = event.target.closest(".product-card");
        if (!card) return;
        event.preventDefault();
        selectProduct(card.dataset.barcode);
    }

    function handleListPointerDown(event) {
        const handle = event.target.closest(".product-drag");
        if (!handle || dragState) return;
        if (event.button !== undefined && event.button !== 0) return;

        const card = handle.closest(".product-card");
        if (!card) return;

        event.preventDefault();
        const list = elements.productList;
        const rect = card.getBoundingClientRect();
        dragState = {
            pointerId: event.pointerId,
            handle,
            card,
            groupKey: card.dataset.groupKey,
            startY: event.clientY,
            grabOffset: event.clientY - rect.top,
            startScroll: list.scrollTop,
            targetCard: null,
            placeAfter: false,
            moved: false,
        };
        dragPointerY = event.clientY;

        try {
            handle.setPointerCapture(event.pointerId);
        } catch (error) {
            // Pointer capture is an enhancement; window listeners still receive moves.
        }

        card.classList.add("is-dragging");
        list.classList.add("is-reordering");
        startDragAutoScroll();
    }

    function handleListPointerMove(event) {
        if (!dragState || event.pointerId !== dragState.pointerId) return;
        event.preventDefault();
        dragPointerY = event.clientY;
        dragState.moved = dragState.moved || Math.abs(event.clientY - dragState.startY) > 4;
        updateDraggedCardPosition();
        if (dragState.moved) updateDropTarget(event.clientY);
    }

    function handleListPointerUp(event) {
        if (!dragState || event.pointerId !== dragState.pointerId) return;
        finishListDrag(true);
    }

    function handleListPointerCancel(event) {
        if (!dragState || event.pointerId !== dragState.pointerId) return;
        finishListDrag(false);
    }

    function finishListDrag(commit) {
        const state = dragState;
        if (!state) return;

        stopDragAutoScroll();
        state.card.style.transform = "";
        state.card.classList.remove("is-dragging");
        elements.productList.classList.remove("is-reordering");
        if (state.targetCard) {
            state.targetCard.classList.remove("drop-above", "drop-below");
        }
        try {
            state.handle.releasePointerCapture(state.pointerId);
        } catch (error) {
            // Ignore when capture was never established.
        }
        dragState = null;

        if (
            commit &&
            state.moved &&
            state.targetCard &&
            state.targetCard.dataset.groupKey !== state.groupKey
        ) {
            reorderGroups(state.groupKey, state.targetCard.dataset.groupKey, state.placeAfter);
        }
    }

    function updateDraggedCardPosition() {
        if (!dragState) return;
        const scrollDelta = elements.productList.scrollTop - dragState.startScroll;
        const offset = dragPointerY - dragState.startY + scrollDelta;
        dragState.card.style.transform = `translateY(${offset}px)`;
    }

    function updateDropTarget(clientY) {
        if (!dragState) return;
        const cards = Array.from(elements.productList.querySelectorAll(".product-card")).filter(
            (card) => card !== dragState.card,
        );

        let targetCard = null;
        let placeAfter = false;
        let bestDistance = Number.POSITIVE_INFINITY;

        cards.forEach((card) => {
            const rect = card.getBoundingClientRect();
            let distance = 0;
            if (clientY < rect.top) distance = rect.top - clientY;
            else if (clientY > rect.bottom) distance = clientY - rect.bottom;

            if (distance < bestDistance) {
                bestDistance = distance;
                targetCard = card;
                placeAfter = clientY < rect.top + rect.height / 2;
            }
        });

        if (dragState.targetCard && dragState.targetCard !== targetCard) {
            dragState.targetCard.classList.remove("drop-above", "drop-below");
        }
        dragState.targetCard = targetCard;
        dragState.placeAfter = placeAfter;

        if (targetCard) {
            targetCard.classList.toggle("drop-above", placeAfter);
            targetCard.classList.toggle("drop-below", !placeAfter);
        }
    }

    function startDragAutoScroll() {
        stopDragAutoScroll();
        const step = () => {
            if (!dragState) return;
            const list = elements.productList;
            const rect = list.getBoundingClientRect();
            const threshold = 42;
            let delta = 0;

            if (dragPointerY < rect.top + threshold) {
                delta = -Math.max(4, Math.ceil((rect.top + threshold - dragPointerY) / 4));
            } else if (dragPointerY > rect.bottom - threshold) {
                delta = Math.max(4, Math.ceil((dragPointerY - (rect.bottom - threshold)) / 4));
            }

            if (delta !== 0) {
                const previousScroll = list.scrollTop;
                list.scrollTop += delta;
                if (list.scrollTop !== previousScroll) {
                    updateDraggedCardPosition();
                    if (dragState.moved) updateDropTarget(dragPointerY);
                }
            }

            dragAutoScrollFrame = window.requestAnimationFrame(step);
        };
        dragAutoScrollFrame = window.requestAnimationFrame(step);
    }

    function stopDragAutoScroll() {
        if (dragAutoScrollFrame === null) return;
        window.cancelAnimationFrame(dragAutoScrollFrame);
        dragAutoScrollFrame = null;
    }

    function reorderGroups(draggedKey, targetKey, placeAfter) {
        const groupOrder = [];
        const productsByGroup = new Map();

        products.forEach((product) => {
            const key = getParsedProduct(product).groupKey;
            if (!productsByGroup.has(key)) {
                productsByGroup.set(key, []);
                groupOrder.push(key);
            }
            productsByGroup.get(key).push(product);
        });

        const fromIndex = groupOrder.indexOf(draggedKey);
        if (fromIndex === -1) return;
        const [movedKey] = groupOrder.splice(fromIndex, 1);
        const targetIndex = groupOrder.indexOf(targetKey);

        if (targetIndex === -1) {
            groupOrder.push(movedKey);
        } else {
            groupOrder.splice(placeAfter ? targetIndex + 1 : targetIndex, 0, movedKey);
        }

        const nextProducts = groupOrder.flatMap((key) => productsByGroup.get(key));
        const unchanged =
            nextProducts.length === products.length &&
            nextProducts.every((product, index) => product === products[index]);
        if (unchanged) return;

        products = nextProducts;
        saveProducts();
        render();
    }

    function selectProduct(barcode) {
        if (!barcode) return;
        selectedBarcode = barcode;
        highlightCollapsed = false;
        revealSelectedPending = true;
        render();
    }

    function collapseHighlight() {
        if (!getSelectedProduct()) return;
        highlightCollapsed = true;
        render();
    }

    function getSelectedProduct() {
        if (!selectedBarcode) return null;
        return products.find((product) => product.barcode === selectedBarcode) || null;
    }

    function renderHighlight() {
        const product = getSelectedProduct();
        const show = Boolean(product) && !highlightCollapsed;
        elements.highlightCard.hidden = !show;
        if (!product) return;

        elements.highlightName.textContent = product.name || "Produto sem nome";
        elements.highlightMeta.replaceChildren();
        if (product.expiresAt) {
            const label = document.createElement("span");
            label.className = "highlight-meta-label";
            label.textContent = "Validade";
            elements.highlightMeta.append(label, createExpiryPill(product));
            elements.highlightMeta.hidden = false;
        } else {
            elements.highlightMeta.hidden = true;
        }

        elements.highlightBarcode.replaceChildren();
        elements.highlightBarcode.classList.remove("has-barcode");

        const digits = getEan13Digits(product.barcode);
        if (digits) {
            elements.highlightBarcode.classList.add("has-barcode");
            elements.highlightBarcode.append(createEan13Barcode(digits));
        }

        const code = document.createElement("p");
        code.className = "highlight-code";
        renderBarcodeText(code, product.barcode);
        elements.highlightBarcode.append(code);
    }

    function handleHighlightClick(event) {
        const button = event.target.closest("[data-highlight-action]");
        if (!button) return;
        const product = getSelectedProduct();
        if (!product) return;

        switch (button.dataset.highlightAction) {
            case "remove":
                if (window.confirm(`Remover "${product.name || product.barcode}" da lista?`)) {
                    products = products.filter((entry) => entry.barcode !== product.barcode);
                    selectedBarcode = null;
                    highlightCollapsed = false;
                    saveProducts();
                    render();
                    showToast("Produto removido da lista.");
                }
                break;
            case "edit":
                openEditDialog(product);
                break;
            case "expiry":
                openExpiryPicker(product.barcode);
                break;
        }
    }

    function handleMarkedPointerDown(event) {
        if (event.button !== undefined && event.button !== 0) return;
        markLongPressTriggered = false;
        clearMarkPressTimer();
        markPressTimer = window.setTimeout(() => {
            markPressTimer = null;
            markLongPressTriggered = true;
            unmarkAllMarked();
        }, 550);
    }

    function clearMarkPressTimer() {
        if (markPressTimer === null) return;
        window.clearTimeout(markPressTimer);
        markPressTimer = null;
    }

    function handleMarkedToggleClick() {
        if (markLongPressTriggered) {
            markLongPressTriggered = false;
            return;
        }

        const now = Date.now();
        if (now - lastMarkedToggleClick < 350) {
            lastMarkedToggleClick = 0;
            unmarkAllMarked();
            return;
        }

        lastMarkedToggleClick = now;
        markedOnly = !markedOnly;
        if (markedOnly) expiryListOnly = false;
        render();
    }

    function unmarkAllMarked() {
        const markedProducts = products.filter((product) => product.marked);
        if (markedProducts.length === 0) {
            showToast("Nenhum item marcado.");
            return;
        }

        markedProducts.forEach((product) => {
            product.marked = false;
        });
        markedOnly = false;
        saveProducts();
        render();
        showToast(`${formatCount(markedProducts.length, "item desmarcado", "itens desmarcados")}.`);
    }

    function updateMarkedToggle() {
        elements.markedToggle.setAttribute("aria-pressed", String(markedOnly));
        elements.markedToggle.classList.toggle("is-active", markedOnly);
    }

    function toggleExpiryList() {
        expiryListOnly = !expiryListOnly;
        if (expiryListOnly) markedOnly = false;
        render();
    }

    function updateExpiryListToggle() {
        elements.expiryListToggle.setAttribute("aria-pressed", String(expiryListOnly));
        elements.expiryListToggle.classList.toggle("is-active", expiryListOnly);
    }

    function parseProductName(name) {
        const raw = String(name || "").trim();
        if (!raw) return { baseName: "", container: "", size: "" };

        const match = raw.match(SIZE_PATTERN);
        if (!match) return { baseName: raw, container: "", size: "" };

        const size = match[1].replace(/\s+/g, " ").trim();
        const rest = raw.slice(0, match.index).trim();
        if (!rest) return { baseName: raw, container: "", size: "" };

        const extracted = extractContainerVariant(rest);
        return {
            baseName: extracted.baseTokens.join(" ").trim() || rest,
            container: extracted.container,
            size,
        };
    }

    function extractContainerVariant(rest) {
        const tokens = rest.split(/\s+/).filter(Boolean);
        const normalizedRest = normalize(rest).replace(/-/g, " ");

        for (const phrase of CONTAINER_VARIANTS) {
            const normalizedPhrase = normalize(phrase).replace(/-/g, " ");
            if (
                normalizedRest !== normalizedPhrase &&
                !normalizedRest.endsWith(` ${normalizedPhrase}`)
            ) {
                continue;
            }

            const targetWords = normalizedPhrase.split(/\s+/).filter(Boolean).length;
            let tokenCount = 0;
            let wordCount = 0;
            for (let index = tokens.length - 1; index >= 0; index -= 1) {
                tokenCount += 1;
                wordCount += normalize(tokens[index]).replace(/-/g, " ").split(/\s+/).filter(Boolean)
                    .length;
                if (wordCount >= targetWords) break;
            }

            if (tokenCount > 0 && tokenCount < tokens.length) {
                return {
                    container: tokens.slice(-tokenCount).join(" "),
                    baseTokens: tokens.slice(0, -tokenCount),
                };
            }
        }

        return { container: "", baseTokens: tokens };
    }

    function getParsedProduct(product) {
        const parsed = parseProductName(product.name);
        return {
            product,
            ...parsed,
            groupKey: normalize(parsed.baseName) || `barcode:${product.barcode}`,
        };
    }

    function groupProducts(productList) {
        const groups = new Map();
        productList.forEach((product) => {
            const parsed = getParsedProduct(product);
            let group = groups.get(parsed.groupKey);
            if (!group) {
                group = {
                    key: parsed.groupKey,
                    baseName: parsed.baseName || product.name || "Produto sem nome",
                    variants: [],
                };
                groups.set(parsed.groupKey, group);
            }
            group.variants.push(parsed);
        });
        return Array.from(groups.values());
    }

    function getProductVariants(product) {
        const selectedGroupKey = getParsedProduct(product).groupKey;
        return getFilteredProducts().filter(
            (entry) => getParsedProduct(entry).groupKey === selectedGroupKey,
        );
    }

    function renderVariants() {
        const product = getSelectedProduct();
        const variants = product && !highlightCollapsed ? getProductVariants(product) : [];
        const parsedSelected = product ? parseProductName(product.name) : null;
        const hasDescriptor = Boolean(parsedSelected && (parsedSelected.container || parsedSelected.size));
        const show =
            Boolean(product) &&
            !highlightCollapsed &&
            !isFlatListingMode() &&
            variants.length > 0 &&
            (variants.length > 1 || hasDescriptor);
        elements.variantStrip.hidden = !show;
        if (!show) {
            elements.variantList.replaceChildren();
            return;
        }

        elements.variantList.replaceChildren();
        variants.forEach((variant) => {
            const parsed = parseProductName(variant.name);
            const button = document.createElement("button");
            button.type = "button";
            button.className = "variant-button";
            const isSelected = variant.barcode === product.barcode;
            button.dataset.variantBarcode = variant.barcode;
            button.setAttribute("aria-pressed", String(isSelected));
            button.setAttribute(
                "aria-label",
                isSelected
                    ? `${variant.name || variant.barcode}. Toque novamente para ${variant.marked ? "desmarcar" : "marcar"}.`
                    : `${variant.name || variant.barcode}. Selecionar${variant.marked ? " (marcado)" : ""}.`,
            );
            button.title = variant.name || variant.barcode;
            if (isSelected) button.classList.add("is-active");
            if (variant.marked) button.classList.add("is-marked");

            const kind = document.createElement("span");
            kind.className = "variant-kind";
            kind.textContent = parsed.container || "Padrão";

            const size = document.createElement("span");
            size.className = "variant-size";
            size.textContent = parsed.size || "—";

            button.append(kind, size);
            elements.variantList.append(button);
        });
    }

    function handleVariantClick(event) {
        const button = event.target.closest("[data-variant-barcode]");
        if (!button) return;
        const barcode = button.dataset.variantBarcode;

        if (barcode === selectedBarcode) {
            const product = products.find((entry) => entry.barcode === barcode);
            if (!product) return;
            product.marked = !product.marked;
            saveProducts();
            render();
            showToast(product.marked ? "Produto marcado." : "Marcação removida.");
            return;
        }

        selectProduct(barcode);
    }

    function renderCategorySidebar() {
        const counts = new Map();
        categories.forEach((tag) => counts.set(tag, 0));
        products.forEach((product) => {
            product.tags.forEach((tag) => counts.set(tag, (counts.get(tag) || 0) + 1));
        });

        const tags = Array.from(counts.keys()).sort(
            (first, second) =>
                counts.get(second) - counts.get(first) || first.localeCompare(second, "pt-BR"),
        );

        elements.categoryList.replaceChildren();

        if (tags.length === 0) {
            const empty = document.createElement("p");
            empty.className = "category-empty";
            empty.textContent = "Sem categorias";
            elements.categoryList.append(empty);
            return;
        }

        const usedLabels = new Set();
        tags.forEach((tag) => {
            const label = getCategoryLabel(tag, usedLabels);
            usedLabels.add(label);

            const button = document.createElement("button");
            button.type = "button";
            button.className = "category-button";
            button.dataset.category = tag;
            button.textContent = label;
            button.title = tag;
            button.setAttribute("aria-label", tag);
            button.setAttribute("aria-pressed", String(activeTags.has(tag)));
            if (activeTags.has(tag)) button.classList.add("is-active");
            elements.categoryList.append(button);
        });
    }

    function getCategoryLabel(tag, usedLabels) {
        const characters = Array.from(tag);
        if (characters.length === 0) return "?";

        for (let length = 1; length <= characters.length; length += 1) {
            const prefix = characters.slice(0, length).join("");
            if (length < characters.length && /\s$/.test(prefix)) continue;
            const label = prefix.charAt(0).toLocaleUpperCase("pt-BR") + prefix.slice(1);
            if (!usedLabels.has(label)) return label;
        }

        const base = characters[0].toLocaleUpperCase("pt-BR") + characters.slice(1).join("");
        let suffix = 2;
        while (usedLabels.has(`${base} ${suffix}`)) suffix += 1;
        return `${base} ${suffix}`;
    }

    function handleCategoryClick(event) {
        const button = event.target.closest("[data-category]");
        if (!button) return;
        const tag = button.dataset.category;
        if (activeTags.has(tag)) {
            activeTags.delete(tag);
        } else {
            activeTags.add(tag);
        }
        render();
    }

    function renderCategoryManager() {
        const sorted = categories.slice().sort((first, second) => first.localeCompare(second, "pt-BR"));
        elements.categoryManager.replaceChildren();

        if (sorted.length === 0) {
            const empty = document.createElement("p");
            empty.className = "category-manager-empty";
            empty.textContent = "Nenhuma categoria cadastrada ainda.";
            elements.categoryManager.append(empty);
            return;
        }

        sorted.forEach((tag) => {
            const chip = document.createElement("span");
            chip.className = "category-chip";

            const label = document.createElement("span");
            label.textContent = tag;

            const remove = document.createElement("button");
            remove.type = "button";
            remove.className = "chip-remove";
            remove.dataset.removeCategory = tag;
            remove.setAttribute("aria-label", `Remover categoria ${tag}`);
            remove.textContent = "×";

            chip.append(label, remove);
            elements.categoryManager.append(chip);
        });
    }

    function createExpiryPill(product) {
        const pill = document.createElement("span");
        const status = getExpiryStatus(product.expiresAt);
        pill.className = `pill expiry-pill is-${status}`;
        pill.textContent = formatExpiryDate(product.expiresAt);
        pill.setAttribute("aria-label", `Validade: ${formatExpiryDate(product.expiresAt)}`);
        return pill;
    }

    function createCategoryPill(tag) {
        const pill = document.createElement("span");
        pill.className = "pill category-pill";
        pill.textContent = tag;
        return pill;
    }

    function getExpiryStatus(value) {
        const days = Math.round((parseIsoDate(value) - startOfToday()) / 86400000);
        if (days < 0) return "expired";
        if (days <= 6) return "danger";
        if (days <= 13) return "warning";
        if (days <= 30) return "caution";
        return "info";
    }

    function startOfToday() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return today;
    }

    function parseIsoDate(value) {
        const [year, month, day] = value.split("-").map(Number);
        return new Date(year, month - 1, day);
    }

    function toIsoDate(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    }

    function isIsoDate(value) {
        if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
        return toIsoDate(parseIsoDate(value)) === value;
    }

    function formatExpiryDate(value) {
        const [year, month, day] = value.split("-");
        return `${day}/${month}/${year}`;
    }

    function openExpiryPicker(barcode) {
        const product = products.find((entry) => entry.barcode === barcode);
        if (!product) return;

        pendingExpiryBarcode = barcode;
        elements.expiryProduct.textContent = product.name || product.barcode;
        elements.expiryDate.value = product.expiresAt || toIsoDate(new Date());

        const hasExpiry = Boolean(product.expiresAt);
        elements.cancelExpiry.textContent = hasExpiry ? "Remover" : "Cancelar";
        elements.cancelExpiry.classList.toggle("button-danger", hasExpiry);

        elements.expiryDialog.showModal();
        elements.expiryDate.focus();
        openExpiryCalendar();
    }

    function openExpiryCalendar() {
        if (typeof elements.expiryDate.showPicker !== "function") return;

        try {
            elements.expiryDate.showPicker();
        } catch (error) {
            // O navegador pode bloquear o calendário sem gesto do usuário.
        }
    }

    function closeExpiryPicker() {
        elements.expiryDialog.close();
    }

    function handleExpirySecondary() {
        const barcode = pendingExpiryBarcode;
        if (!barcode) {
            elements.expiryDialog.close();
            return;
        }

        const product = products.find((entry) => entry.barcode === barcode);
        if (!product || !product.expiresAt) {
            elements.expiryDialog.close();
            return;
        }

        delete product.expiresAt;
        product.updatedAt = Date.now();
        saveProducts();
        elements.expiryDialog.close();
        render();
        showToast("Validade removida.");
    }

    function handleExpirySubmit(event) {
        event.preventDefault();

        const barcode = pendingExpiryBarcode;
        const value = elements.expiryDate.value;
        if (!barcode || !isIsoDate(value)) return;

        const product = products.find((entry) => entry.barcode === barcode);
        if (!product) return;

        product.expiresAt = value;
        product.updatedAt = Date.now();
        saveProducts();
        elements.expiryDialog.close();
        render();
        showToast("Validade atualizada.");
    }

    function openEditDialog(product) {
        pendingEditBarcode = product.barcode;
        elements.editBarcode.textContent = product.barcode;
        elements.editName.value = product.name || "";
        elements.editTags.value = product.tags.join(", ");
        elements.editDialog.showModal();
        elements.editName.focus();
        elements.editName.select();
    }

    function closeEditDialog() {
        elements.editDialog.close();
    }

    function handleEditSubmit(event) {
        event.preventDefault();

        const barcode = pendingEditBarcode;
        if (!barcode) return;

        const product = products.find((entry) => entry.barcode === barcode);
        if (!product) return;

        product.name = elements.editName.value.trim().slice(0, 120);
        product.tags = parseTags(elements.editTags.value);
        ensureCategories(product.tags);
        product.updatedAt = Date.now();
        saveProducts();
        elements.editDialog.close();
        render();
        showToast("Produto atualizado.");
    }

    function parseTags(value) {
        const text = Array.isArray(value) ? value.join(",") : String(value ?? "");
        const seen = new Set();

        return text.split(",").reduce((tags, raw) => {
            const tag = normalizeTag(raw);
            if (tag && !seen.has(tag)) {
                seen.add(tag);
                tags.push(tag);
            }
            return tags;
        }, []);
    }

    function normalizeTag(value) {
        return String(value ?? "")
            .trim()
            .replace(/\s+/g, " ")
            .slice(0, 40)
            .toLocaleLowerCase("pt-BR");
    }

    function toggleMenu() {
        if (elements.menuPanel.hidden) {
            renderMenuFilters();
            elements.menuPanel.hidden = false;
            elements.registerMenuButton.setAttribute("aria-expanded", "true");
        } else {
            closeMenu();
        }
    }

    function closeMenu() {
        elements.menuPanel.hidden = true;
        elements.registerMenuButton.setAttribute("aria-expanded", "false");
    }

    function handleDocumentPointerDown(event) {
        if (elements.menuPanel.hidden) return;
        if (elements.menuPanel.contains(event.target)) return;
        if (elements.registerMenuButton.contains(event.target)) return;
        closeMenu();
    }

    function renderMenuFilters() {
        elements.filterDots.forEach((button) => {
            const active = activeExpiryFilters.has(button.dataset.expiryFilter);
            button.classList.toggle("is-active", active);
            button.setAttribute("aria-pressed", String(active));
        });
        elements.clearFilters.disabled =
            activeTags.size === 0 &&
            activeExpiryFilters.size === 0 &&
            !markedOnly &&
            !expiryListOnly;
    }

    function toggleExpiryFilter(button) {
        const status = button.dataset.expiryFilter;
        if (activeExpiryFilters.has(status)) {
            activeExpiryFilters.delete(status);
        } else {
            activeExpiryFilters.add(status);
        }
        render();
    }

    function handleClearSearch() {
        clearAllFilters();
    }

    function clearAllFilters() {
        activeTags.clear();
        activeExpiryFilters.clear();
        markedOnly = false;
        expiryListOnly = false;
        render();
    }

    function clearList() {
        if (products.length === 0) return;
        if (!window.confirm("Remover todos os produtos da lista?")) return;

        products = [];
        activeTags.clear();
        activeExpiryFilters.clear();
        markedOnly = false;
        expiryListOnly = false;
        selectedBarcode = null;
        highlightCollapsed = false;
        saveProducts();
        render();
        showToast("Lista limpa.");
    }

    function openImportPicker() {
        elements.importInput.value = "";
        elements.importInput.click();
    }

    async function handleImportFile() {
        const file = elements.importInput.files[0];
        elements.importInput.value = "";
        if (!file) return;

        try {
            importCsv(await file.text());
        } catch (error) {
            console.warn("Não foi possível ler o arquivo CSV.", error);
            showToast("Não foi possível ler o arquivo CSV.");
        }
    }

    function importCsv(text) {
        const rows = parseCsv(text.replace(/^\uFEFF/, ""));
        const header = rows[0];

        if (
            header &&
            normalize(String(header[0] ?? "")) === "product" &&
            normalize(String(header[1] ?? "")) === "barcode"
        ) {
            rows.shift();
        }

        const knownBarcodes = new Set(products.map((product) => product.barcode));
        const imported = [];
        let skipped = 0;

        rows.forEach((row) => {
            const name = String(row[0] ?? "").trim().slice(0, 120);
            const barcode = String(row[1] ?? "").trim();

            if (!barcode) return;

            if (knownBarcodes.has(barcode)) {
                skipped += 1;
                return;
            }

            knownBarcodes.add(barcode);
            const now = Date.now();
            imported.push({
                barcode,
                name,
                tags: [],
                quantity: MIN_QUANTITY,
                createdAt: now,
                updatedAt: now,
                expiresAt: "",
                marked: false,
            });
        });

        if (imported.length === 0) {
            showToast(
                skipped > 0
                    ? "Todos os códigos do arquivo já estão na lista."
                    : "Nenhum código encontrado no arquivo CSV.",
            );
            return;
        }

        const previousProducts = products;
        products = imported.concat(products);

        if (!saveProducts()) {
            products = previousProducts;
            return;
        }

        render();
        const skippedText =
            skipped > 0
                ? ` · ${formatCount(skipped, "código já estava", "códigos já estavam")} na lista`
                : "";
        showToast(`${formatCount(imported.length, "item importado", "itens importados")}${skippedText}.`);
    }

    function exportCsv() {
        if (products.length === 0) return;

        const rows = ["product,barcode"];
        products.forEach((product) => {
            rows.push(`${escapeCsvField(product.name)},${escapeCsvField(product.barcode)}`);
        });

        const csv = `\uFEFF${rows.join("\r\n")}\r\n`;
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "promotor-lista.csv";
        document.body.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast("Lista exportada para CSV.");
    }

    function escapeCsvField(value) {
        const text = String(value ?? "");
        return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    }

    function parseCsv(text) {
        const rows = [];
        let row = [];
        let field = "";
        let inQuotes = false;

        for (let index = 0; index < text.length; index += 1) {
            const character = text[index];

            if (inQuotes) {
                if (character === '"') {
                    if (text[index + 1] === '"') {
                        field += '"';
                        index += 1;
                    } else {
                        inQuotes = false;
                    }
                } else {
                    field += character;
                }
                continue;
            }

            if (character === '"') {
                inQuotes = true;
            } else if (character === ",") {
                row.push(field);
                field = "";
            } else if (character === "\n" || character === "\r") {
                if (character === "\r" && text[index + 1] === "\n") index += 1;
                row.push(field);
                field = "";
                if (row.some((cell) => cell.trim() !== "")) rows.push(row);
                row = [];
            } else {
                field += character;
            }
        }

        if (field !== "" || row.length > 0) {
            row.push(field);
            if (row.some((cell) => cell.trim() !== "")) rows.push(row);
        }

        return rows;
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
                    tags: Array.isArray(item.tags) ? parseTags(item.tags) : [],
                    quantity: clampQuantity(Number(item.quantity)),
                    createdAt: Number(item.createdAt) || Date.now(),
                    updatedAt: Number(item.updatedAt) || Number(item.createdAt) || Date.now(),
                    expiresAt: isIsoDate(item.expiresAt) ? item.expiresAt : "",
                    marked: Boolean(item.marked),
                }));
        } catch (error) {
            console.warn("Não foi possível carregar os produtos salvos.", error);
            return [];
        }
    }

    function loadCategories(productList) {
        const seen = new Set();

        try {
            const raw = JSON.parse(localStorage.getItem(CATEGORY_KEY) || "null");
            if (Array.isArray(raw)) {
                raw.forEach((item) => {
                    const tag = normalizeTag(item);
                    if (tag) seen.add(tag);
                });
            }
        } catch (error) {
            console.warn("Não foi possível carregar as categorias salvas.", error);
        }

        productList.forEach((product) => {
            product.tags.forEach((tag) => seen.add(tag));
        });
        return Array.from(seen);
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

    function saveCategories() {
        try {
            localStorage.setItem(CATEGORY_KEY, JSON.stringify(categories));
            return true;
        } catch (error) {
            console.warn("Não foi possível salvar as categorias.", error);
            showToast("Não foi possível salvar as categorias.");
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
        showToast("Promotor APP instalado.");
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
