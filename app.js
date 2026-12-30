(() => {
    "use strict";

    const STORAGE_KEY = "promoter.products.v1";
    const CATEGORY_KEY = "promoter.categories.v1";
    const THEME_KEY = "promoter.theme.v1";
    const HAND_KEY = "promoter.hand.v1";
    const REORDER_KEY = "promoter.reorder.v1";
    const DEFAULT_CATEGORY = "Não Definido";
    const MIN_QUANTITY = 0;
    const MAX_QUANTITY = 999;
    const EXPIRY_STATUS_FILTERS = [
        { status: "expired", label: "Vencidos" },
        { status: "danger", label: "Vence em até 6 dias" },
        { status: "warning", label: "Vence em 7 a 13 dias" },
        { status: "caution", label: "Vence em 14 a 30 dias" },
        { status: "info", label: "Vence em mais de 30 dias" },
    ];
    const COPY_ICON =
        '<rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />';
    const CLEAR_ICON =
        '<circle cx="12" cy="12" r="9" /><path d="M5.6 5.6 18.4 18.4" />';
    const VARIANT_DRAG_ICON =
        '<path d="M5 5 19 19M19 5 5 19" /><path d="M5 10V5h5M14 5h5v5M19 14v5h-5M10 19H5v-5" />';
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
        productCategory: document.querySelector("#product-category"),
        productList: document.querySelector("#product-list"),
        bottomBar: document.querySelector(".bottom-bar"),
        emptyState: document.querySelector("#empty-state"),
        searchEmpty: document.querySelector("#search-empty"),
        clearSearch: document.querySelector("#clear-search"),
        highlightCard: document.querySelector("#highlight-card"),
        highlightEyebrow: document.querySelector("#highlight-eyebrow"),
        highlightName: document.querySelector("#highlight-name"),
        highlightMeta: document.querySelector("#highlight-meta"),
        highlightBarcode: document.querySelector("#highlight-barcode"),
        highlightActions: document.querySelector("#highlight-actions"),
        categorySidebar: document.querySelector("#category-sidebar"),
        categoryList: document.querySelector("#category-list"),
        variantStrip: document.querySelector("#variant-strip"),
        variantList: document.querySelector("#variant-list"),
        closeMenu: document.querySelector("#close-menu"),
        registerButton: document.querySelector("#register-button"),
        openRegisterTriggers: document.querySelectorAll("[data-open-register]"),
        registerDialog: document.querySelector("#register-dialog"),
        listToggle: document.querySelector("#list-toggle"),
        listBadge: document.querySelector("#list-badge"),
        expiryListToggle: document.querySelector("#expiry-list-toggle"),
        expiryBadge: document.querySelector("#expiry-badge"),
        markedToggle: document.querySelector("#marked-toggle"),
        markedBadge: document.querySelector("#marked-badge"),
        handToggle: document.querySelector("#hand-toggle"),
        reorderToggle: document.querySelector("#reorder-toggle"),
        themeToggle: document.querySelector("#theme-toggle"),
        themeToggleLabel: document.querySelector("#theme-toggle-label"),
        themeColor: document.querySelector('meta[name="theme-color"]'),
        installButton: document.querySelector("#install-button"),
        clearList: document.querySelector("#clear-list"),
        importButton: document.querySelector("#import-button"),
        exportButton: document.querySelector("#export-button"),
        importInput: document.querySelector("#import-input"),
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
        editCategory: document.querySelector("#edit-category"),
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
    let variantDragState = null;
    let variantDragAutoScrollFrame = null;
    let variantDragPointerX = 0;
    let variantDragPointerY = 0;
    let suppressVariantClick = false;
    let reorderEnabled = false;
    let deferredInstallPrompt = null;
    let pendingExpiryBarcode = null;
    let pendingEditBarcode = null;
    let selectedBarcode = null;
    let highlightCollapsed = false;
    let revealSelectedPending = false;
    let markedOnly = false;
    let expiryListOnly = false;
    const activeTags = new Set();
    const activeExpiryStatuses = new Set();
    let scanStream = null;
    let scanTimer = null;
    let scanDetector = null;
    let scanBusy = false;

    init();

    function init() {
        applyTheme(loadTheme());
        applyHand(loadHand());
        applyReorder(loadReorder());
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

    function loadReorder() {
        try {
            return localStorage.getItem(REORDER_KEY) === "enabled";
        } catch (error) {
            return false;
        }
    }

    function applyReorder(enabled) {
        reorderEnabled = Boolean(enabled);

        if (elements.reorderToggle) {
            elements.reorderToggle.setAttribute("aria-pressed", String(reorderEnabled));
            elements.reorderToggle.classList.toggle("is-active", reorderEnabled);
            const state = elements.reorderToggle.querySelector(".menu-item-state");
            if (state) state.textContent = reorderEnabled ? "Ativado" : "Desativado";
        }

        try {
            localStorage.setItem(REORDER_KEY, reorderEnabled ? "enabled" : "disabled");
        } catch (error) {
            // Reorder state still applies for this session when storage is unavailable.
        }
    }

    function toggleReorder() {
        if (dragState) finishListDrag(false);
        if (variantDragState) finishVariantDrag(false);
        applyReorder(!reorderEnabled);
        render();
    }

    function bindEvents() {
        elements.form.addEventListener("submit", handleFormSubmit);
        elements.themeToggle.addEventListener("click", toggleTheme);
        elements.handToggle.addEventListener("click", toggleHand);
        elements.reorderToggle.addEventListener("click", toggleReorder);
        elements.openRegisterTriggers.forEach((button) => {
            button.addEventListener("click", openRegisterDialog);
        });
        elements.registerButton.addEventListener("click", handleRegisterButtonClick);
        elements.bottomBar.addEventListener(
            "click",
            (event) => {
                if (!elements.registerDialog.open) return;
                if (event.target.closest("#register-button")) return;
                closeRegisterDialog();
            },
            true,
        );
        elements.closeMenu.addEventListener("click", closeRegisterDialog);
        elements.registerDialog.addEventListener("close", () => {
            elements.registerButton.setAttribute("aria-expanded", "false");
        });
        elements.listToggle.addEventListener("click", showDefaultList);
        elements.highlightActions.addEventListener("click", handleHighlightClick);
        elements.productList.addEventListener("click", handleListClick);
        elements.productList.addEventListener("keydown", handleListKeydown);
        elements.productList.addEventListener("pointerdown", handleListPointerDown);
        window.addEventListener("pointermove", handleListPointerMove, { passive: false });
        window.addEventListener("pointerup", handleListPointerUp);
        window.addEventListener("pointercancel", handleListPointerCancel);
        elements.clearSearch.addEventListener("click", handleClearSearch);
        elements.categoryList.addEventListener("click", handleSidebarClick);
        elements.variantList.addEventListener("pointerdown", handleVariantPointerDown);
        elements.variantList.addEventListener("click", handleVariantClick);
        window.addEventListener("pointermove", handleVariantPointerMove, { passive: false });
        window.addEventListener("pointerup", handleVariantPointerUp);
        window.addEventListener("pointercancel", handleVariantPointerCancel);
        elements.expiryListToggle.addEventListener("click", toggleExpiryList);
        elements.markedToggle.addEventListener("click", handleMarkedToggleClick);
        elements.clearList.addEventListener("click", clearList);
        elements.importButton.addEventListener("click", openImportPicker);
        elements.importInput.addEventListener("change", handleImportFile);
        elements.exportButton.addEventListener("click", exportCsv);
        elements.installButton.addEventListener("click", handleInstallClick);
        elements.productCategory.addEventListener("blur", capitalizeCategoryInput);
        elements.editCategory.addEventListener("blur", capitalizeCategoryInput);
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
        document.addEventListener("keydown", (event) => {
            if (event.key !== "Escape" || !elements.registerDialog.open) return;
            if (elements.scanDialog.open || elements.expiryDialog.open || elements.editDialog.open) {
                return;
            }
            closeRegisterDialog();
        });
        window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
        window.addEventListener("appinstalled", handleAppInstalled);
    }

    function handleRegisterButtonClick() {
        if (elements.registerDialog.open) {
            closeRegisterDialog();
            return;
        }
        openRegisterDialog();
    }

    function capitalizeCategoryInput(event) {
        event.currentTarget.value = normalizeCategory(event.currentTarget.value);
    }

    function openRegisterDialog() {
        if (!elements.registerDialog.open) elements.registerDialog.show();
        elements.registerButton.setAttribute("aria-expanded", "true");
    }

    function closeRegisterDialog() {
        elements.registerButton.setAttribute("aria-expanded", "false");
        if (elements.registerDialog.open) elements.registerDialog.close();
    }

    function handleFormSubmit(event) {
        event.preventDefault();

        if (!elements.form.reportValidity()) return;

        const barcode = elements.barcode.value.trim();
        const name = elements.productName.value.trim();
        const category = normalizeCategory(elements.productCategory.value);

        if (!barcode) {
            elements.barcode.setCustomValidity("Informe o código de barras.");
            elements.barcode.reportValidity();
            elements.barcode.setCustomValidity("");
            return;
        }

        const existing = products.find((product) => product.barcode === barcode);

        if (existing) {
            if (name) existing.name = name;
            if (category) existing.tags = [category];
            existing.updatedAt = Date.now();
            saveProducts();
            showToast(`"${existing.name || barcode}" já está na lista.`);
        } else {
            products.unshift({
                barcode,
                name,
                tags: [category || DEFAULT_CATEGORY],
                quantity: MIN_QUANTITY,
                createdAt: Date.now(),
                updatedAt: Date.now(),
                expiresAt: "",
                marked: false,
                notes: "",
            });
            saveProducts();
            showToast(`"${name || barcode}" adicionado à lista.`);
        }

        syncCategories();
        selectedBarcode = barcode;
        highlightCollapsed = false;
        elements.form.reset();
        closeRegisterDialog();
        render();
    }

    function render() {
        ensureActiveCategory();
        renderList();
        renderHighlight();
        renderVariants();
        renderCategorySidebar();
        updateListBadges();
        updateListToggle();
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
        if (expiryListOnly) return products.filter((product) => Boolean(product.expiresAt));
        if (markedOnly) return products.filter((product) => Boolean(product.marked));
        if (activeTags.size === 0) return [];
        return products.filter((product) => product.tags.some((tag) => activeTags.has(tag)));
    }

    function getFilteredProducts() {
        const baseProducts = getBaseFilteredProducts();
        if (!expiryListOnly) return baseProducts;

        const filtered =
            activeExpiryStatuses.size > 0
                ? baseProducts.filter((product) =>
                    activeExpiryStatuses.has(getExpiryStatus(product.expiresAt)),
                  )
                : baseProducts;

        return filtered.sort((first, second) => {
            if (!first.expiresAt) return 1;
            if (!second.expiresAt) return -1;
            return first.expiresAt.localeCompare(second.expiresAt);
        });
    }

    function isExpiringSoon(product) {
        if (!product.expiresAt) return false;
        return getExpiryStatus(product.expiresAt) !== "info";
    }

    function updateListBadges() {
        const markedCount = products.filter((product) => product.marked).length;
        const expiryCount = products.filter(isExpiringSoon).length;
        updateBadge(elements.listBadge, products.length);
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

        if (selectedBarcode && !visibleProducts.some((product) => product.barcode === selectedBarcode)) {
            selectedBarcode = null;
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

        if (reorderEnabled && !isFlatListingMode()) {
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
        activateListProduct(card.dataset.barcode);
    }

    function handleListKeydown(event) {
        if (event.target !== event.currentTarget) return;
        if (event.key !== "Enter" && event.key !== " ") return;
        const card = event.target.closest(".product-card");
        if (!card) return;
        event.preventDefault();
        activateListProduct(card.dataset.barcode);
    }

    function activateListProduct(barcode) {
        if (!barcode) return;

        if (markedOnly && barcode === selectedBarcode) {
            const product = products.find((entry) => entry.barcode === barcode);
            if (!product) return;
            product.marked = false;
            saveProducts();
            render();
            showToast("Marcação removida.");
            return;
        }

        selectProduct(barcode);
    }

    function handleListPointerDown(event) {
        if (!reorderEnabled) return;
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

    function getSelectedProduct() {
        if (!selectedBarcode) return null;
        return products.find((product) => product.barcode === selectedBarcode) || null;
    }

    function renderHighlight() {
        const product = getSelectedProduct();
        const show = Boolean(product) && !highlightCollapsed;
        elements.highlightCard.hidden = !show;
        if (!product) {
            elements.highlightCard.classList.remove("is-marked");
            return;
        }

        elements.highlightCard.classList.toggle("is-marked", product.marked);
        elements.highlightEyebrow.textContent = product.marked ? "Marcado" : "Selecionado";
        elements.highlightName.textContent = product.name || "Produto sem nome";
        elements.highlightMeta.replaceChildren();
        if (product.expiresAt) {
            elements.highlightMeta.append(createExpiryPill(product));
        }
        product.tags.forEach((tag) => elements.highlightMeta.append(createCategoryPill(tag)));
        elements.highlightMeta.hidden = elements.highlightMeta.childElementCount === 0;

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
                    syncCategories();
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

    function handleMarkedToggleClick() {
        markedOnly = !markedOnly;
        if (markedOnly) expiryListOnly = false;
        highlightCollapsed = false;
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

    function showDefaultList() {
        if (markedOnly || expiryListOnly) {
            markedOnly = false;
            expiryListOnly = false;
            highlightCollapsed = false;
            render();
            return;
        }
        if (!getSelectedProduct()) return;
        highlightCollapsed = true;
        render();
    }

    function updateListToggle() {
        const isActive = !markedOnly && !expiryListOnly;
        elements.listToggle.setAttribute("aria-pressed", String(isActive));
        elements.listToggle.classList.toggle("is-active", isActive);
    }

    function updateMarkedToggle() {
        elements.markedToggle.setAttribute("aria-pressed", String(markedOnly));
        elements.markedToggle.classList.toggle("is-active", markedOnly);
    }

    function toggleExpiryList() {
        expiryListOnly = !expiryListOnly;
        if (expiryListOnly) markedOnly = false;
        highlightCollapsed = false;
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
            if (reorderEnabled) button.classList.add("is-draggable");

            const kind = document.createElement("span");
            kind.className = "variant-kind";
            kind.textContent = parsed.container || "Padrão";

            const size = document.createElement("span");
            size.className = "variant-size";
            size.textContent = parsed.size || "—";

            button.append(kind, size);

            if (reorderEnabled) {
                const drag = document.createElement("span");
                drag.className = "variant-drag";
                drag.setAttribute("aria-hidden", "true");
                drag.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${VARIANT_DRAG_ICON}</svg>`;
                button.append(drag);
            }

            elements.variantList.append(button);
        });
    }

    function handleVariantPointerDown(event) {
        if (!reorderEnabled) return;
        const handle = event.target.closest(".variant-drag");
        if (!handle || variantDragState) return;
        if (event.button !== undefined && event.button !== 0) return;

        const button = handle.closest(".variant-button");
        if (!button) return;

        event.preventDefault();
        const strip = elements.variantStrip;
        const rect = button.getBoundingClientRect();
        variantDragState = {
            pointerId: event.pointerId,
            handle,
            button,
            barcode: button.dataset.variantBarcode,
            startX: event.clientX,
            startY: event.clientY,
            startScroll: strip.scrollTop,
            originRect: rect,
            targetButton: null,
            placeAfter: false,
            moved: false,
        };
        variantDragPointerX = event.clientX;
        variantDragPointerY = event.clientY;

        try {
            handle.setPointerCapture(event.pointerId);
        } catch (error) {
            // Pointer capture is an enhancement; window listeners still receive moves.
        }

        button.classList.add("is-dragging");
        elements.variantList.classList.add("is-reordering");
        startVariantDragAutoScroll();
    }

    function handleVariantPointerMove(event) {
        if (!variantDragState || event.pointerId !== variantDragState.pointerId) return;
        event.preventDefault();
        variantDragPointerX = event.clientX;
        variantDragPointerY = event.clientY;
        variantDragState.moved =
            variantDragState.moved ||
            Math.hypot(
                event.clientX - variantDragState.startX,
                event.clientY - variantDragState.startY,
            ) > 4;
        updateDraggedVariantPosition(event.clientX, event.clientY);
        if (variantDragState.moved) updateVariantDropTarget(event.clientX, event.clientY);
    }

    function handleVariantPointerUp(event) {
        if (!variantDragState || event.pointerId !== variantDragState.pointerId) return;
        finishVariantDrag(true);
    }

    function handleVariantPointerCancel(event) {
        if (!variantDragState || event.pointerId !== variantDragState.pointerId) return;
        finishVariantDrag(false);
    }

    function finishVariantDrag(commit) {
        const state = variantDragState;
        if (!state) return;

        stopVariantDragAutoScroll();
        state.button.style.transform = "";
        state.button.classList.remove("is-dragging");
        elements.variantList.classList.remove("is-reordering");
        if (state.targetButton) {
            state.targetButton.classList.remove("drop-before", "drop-after");
        }
        try {
            state.handle.releasePointerCapture(state.pointerId);
        } catch (error) {
            // Ignore when capture was never established.
        }
        variantDragState = null;
        suppressVariantClick = true;
        window.setTimeout(() => {
            suppressVariantClick = false;
        }, 0);

        if (
            commit &&
            state.moved &&
            state.targetButton &&
            state.targetButton.dataset.variantBarcode !== state.barcode
        ) {
            reorderVariants(
                state.barcode,
                state.targetButton.dataset.variantBarcode,
                state.placeAfter,
            );
        }
    }

    function updateDraggedVariantPosition(clientX, clientY) {
        if (!variantDragState) return;
        const scrollDelta = elements.variantStrip.scrollTop - variantDragState.startScroll;
        const offsetX = clientX - variantDragState.startX;
        const offsetY = clientY - variantDragState.startY + scrollDelta;
        variantDragState.button.style.transform = `translate(${offsetX}px, ${offsetY}px)`;
    }

    function updateVariantDropTarget(clientX, clientY) {
        if (!variantDragState) return;
        const state = variantDragState;
        const scrollDelta = elements.variantStrip.scrollTop - state.startScroll;
        const originLeft = state.originRect.left;
        const originRight = state.originRect.right;
        const originTop = state.originRect.top - scrollDelta;
        const originBottom = state.originRect.bottom - scrollDelta;
        const insideOrigin =
            clientX >= originLeft &&
            clientX <= originRight &&
            clientY >= originTop &&
            clientY <= originBottom;

        let targetButton = null;
        let placeAfter = false;
        let bestDistance = Number.POSITIVE_INFINITY;

        if (!insideOrigin) {
            Array.from(elements.variantList.querySelectorAll(".variant-button"))
                .filter((button) => button !== state.button)
                .forEach((button) => {
                    const rect = button.getBoundingClientRect();
                    const centerX = rect.left + rect.width / 2;
                    const centerY = rect.top + rect.height / 2;
                    const distance = Math.hypot(clientX - centerX, clientY - centerY);
                    if (distance >= bestDistance) return;

                    bestDistance = distance;
                    targetButton = button;
                    placeAfter =
                        (centerX - clientX) / Math.max(rect.width, 1) +
                            (centerY - clientY) / Math.max(rect.height, 1) >
                        0;
                });
        }

        if (state.targetButton && state.targetButton !== targetButton) {
            state.targetButton.classList.remove("drop-before", "drop-after");
        }
        state.targetButton = targetButton;
        state.placeAfter = placeAfter;

        if (targetButton) {
            targetButton.classList.toggle("drop-before", !placeAfter);
            targetButton.classList.toggle("drop-after", placeAfter);
        }
    }

    function startVariantDragAutoScroll() {
        stopVariantDragAutoScroll();
        const step = () => {
            if (!variantDragState) return;
            const strip = elements.variantStrip;
            const rect = strip.getBoundingClientRect();
            const threshold = 42;
            let delta = 0;

            if (variantDragPointerY < rect.top + threshold) {
                delta = -Math.max(4, Math.ceil((rect.top + threshold - variantDragPointerY) / 4));
            } else if (variantDragPointerY > rect.bottom - threshold) {
                delta = Math.max(
                    4,
                    Math.ceil((variantDragPointerY - (rect.bottom - threshold)) / 4),
                );
            }

            if (delta !== 0) {
                const previousScroll = strip.scrollTop;
                strip.scrollTop += delta;
                if (strip.scrollTop !== previousScroll) {
                    updateDraggedVariantPosition(variantDragPointerX, variantDragPointerY);
                    if (variantDragState.moved) {
                        updateVariantDropTarget(variantDragPointerX, variantDragPointerY);
                    }
                }
            }

            variantDragAutoScrollFrame = window.requestAnimationFrame(step);
        };
        variantDragAutoScrollFrame = window.requestAnimationFrame(step);
    }

    function stopVariantDragAutoScroll() {
        if (variantDragAutoScrollFrame === null) return;
        window.cancelAnimationFrame(variantDragAutoScrollFrame);
        variantDragAutoScrollFrame = null;
    }

    function reorderVariants(draggedBarcode, targetBarcode, placeAfter) {
        const selected = getSelectedProduct();
        if (!selected) return;

        const variants = getProductVariants(selected);
        const variantOrder = variants.map((variant) => variant.barcode);
        const fromIndex = variantOrder.indexOf(draggedBarcode);
        if (fromIndex === -1) return;

        const [movedBarcode] = variantOrder.splice(fromIndex, 1);
        const targetIndex = variantOrder.indexOf(targetBarcode);
        if (targetIndex === -1) {
            variantOrder.push(movedBarcode);
        } else {
            variantOrder.splice(placeAfter ? targetIndex + 1 : targetIndex, 0, movedBarcode);
        }

        const byBarcode = new Map(variants.map((variant) => [variant.barcode, variant]));
        const nextVariants = variantOrder.map((barcode) => byBarcode.get(barcode));
        const variantSet = new Set(variants);
        const nextProducts = products.slice();
        let variantIndex = 0;
        let changed = false;

        products.forEach((product, index) => {
            if (!variantSet.has(product)) return;
            const nextProduct = nextVariants[variantIndex];
            variantIndex += 1;
            if (nextProduct !== product) changed = true;
            nextProducts[index] = nextProduct;
        });

        if (!changed) return;

        products = nextProducts;
        saveProducts();
        render();
    }

    function handleVariantClick(event) {
        if (suppressVariantClick || event.target.closest(".variant-drag")) return;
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

    function getSortedCategoryTags() {
        const counts = new Map();
        products.forEach((product) => {
            product.tags.forEach((tag) => counts.set(tag, (counts.get(tag) || 0) + 1));
        });

        return Array.from(counts.keys()).sort(
            (first, second) =>
                counts.get(second) - counts.get(first) || first.localeCompare(second, "pt-BR"),
        );
    }

    function ensureActiveCategory() {
        const tags = getSortedCategoryTags();
        if (tags.length === 0) {
            activeTags.clear();
            return;
        }

        const current = Array.from(activeTags)[0];
        if (activeTags.size === 1 && tags.includes(current)) return;

        activeTags.clear();
        activeTags.add(tags[0]);
    }

    function renderCategorySidebar() {
        elements.categoryList.replaceChildren();

        if (expiryListOnly) {
            elements.categorySidebar.setAttribute("aria-label", "Filtros de validade");
            elements.categoryList.append(
                createSidebarIconButton(
                    "clear-button",
                    "clear-expiry",
                    "Mostrar todos os itens com validade",
                    CLEAR_ICON,
                    "clear-button",
                ),
            );
            EXPIRY_STATUS_FILTERS.forEach(({ status, label }) => {
                const button = document.createElement("button");
                button.type = "button";
                button.className = `sidebar-circle expiry-status-button is-${status}`;
                button.dataset.expiryStatus = status;
                button.title = label;
                button.setAttribute("aria-label", label);
                button.setAttribute("aria-pressed", String(activeExpiryStatuses.has(status)));
                if (activeExpiryStatuses.has(status)) button.classList.add("is-active");
                elements.categoryList.append(button);
            });
            elements.categoryList.append(
                createSidebarIconButton(
                    "copy-button",
                    "copy-expiry",
                    "Copiar lista de validades",
                    COPY_ICON,
                ),
            );
            return;
        }

        if (markedOnly) {
            elements.categorySidebar.setAttribute("aria-label", "Ações de itens marcados");
            elements.categoryList.append(
                createSidebarIconButton(
                    "clear-button",
                    "unmark-all",
                    "Desmarcar todos os itens",
                    CLEAR_ICON,
                    "clear-button",
                ),
            );
            elements.categoryList.append(
                createSidebarIconButton(
                    "copy-button",
                    "copy-marked",
                    "Copiar lista de marcados",
                    COPY_ICON,
                ),
            );
            return;
        }

        elements.categorySidebar.setAttribute("aria-label", "Categorias");
        const tags = getSortedCategoryTags();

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

    function createSidebarIconButton(modifierClass, action, label, icon, id = "") {
        const button = document.createElement("button");
        button.type = "button";
        button.className = `sidebar-circle ${modifierClass}`;
        if (id) button.id = id;
        button.dataset.sidebarAction = action;
        button.title = label;
        button.setAttribute("aria-label", label);
        button.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg>`;
        return button;
    }

    function getCategoryLabel(tag, usedLabels) {
        const candidates = getCategoryLabelCandidates(tag);
        return candidates.find((label) => !usedLabels.has(label)) || candidates[0] || "??";
    }

    function getCategoryLabelCandidates(tag) {
        const words = String(tag ?? "")
            .trim()
            .split(/\s+/)
            .map((word) => (word.match(/\p{L}/gu) || []).map((letter) => letter.toLocaleUpperCase("pt-BR")))
            .filter((letters) => letters.length > 0);
        const firstWord = words[0] || [];
        const candidates = [];
        const seen = new Set();

        const addCandidate = (first, second) => {
            if (!first || !second) return;
            const label = `${first}${second}`.toLocaleUpperCase("pt-BR");
            if (label.length !== 2 || seen.has(label)) return;
            seen.add(label);
            candidates.push(label);
        };

        if (words.length >= 2) {
            addCandidate(firstWord[0], words[1][0]);
            addCandidate(firstWord[0], firstWord[1]);
            for (let index = 2; index < firstWord.length; index += 1) {
                addCandidate(firstWord[0], firstWord[index]);
            }
            for (let index = 2; index < words.length; index += 1) {
                addCandidate(firstWord[0], words[index][0]);
            }
            for (let index = 1; index < words[1].length; index += 1) {
                addCandidate(firstWord[0], words[1][index]);
            }
        } else {
            for (let index = 1; index < firstWord.length; index += 1) {
                addCandidate(firstWord[0], firstWord[index]);
            }
        }

        const letters = words.flat();
        for (let first = 0; first < letters.length; first += 1) {
            for (let second = first + 1; second < letters.length; second += 1) {
                addCandidate(letters[first], letters[second]);
            }
        }

        if (candidates.length === 0) {
            const soleLetter = firstWord[0] || "?";
            return [`${soleLetter}${soleLetter}`.toLocaleUpperCase("pt-BR")];
        }

        return candidates;
    }

    function handleSidebarClick(event) {
        const button = event.target.closest("button");
        if (!button) return;

        const expiryStatus = button.dataset.expiryStatus;
        if (expiryStatus) {
            if (activeExpiryStatuses.has(expiryStatus)) {
                activeExpiryStatuses.delete(expiryStatus);
            } else {
                activeExpiryStatuses.add(expiryStatus);
            }
            render();
            return;
        }

        const action = button.dataset.sidebarAction;
        if (action === "clear-expiry") {
            activeExpiryStatuses.clear();
            render();
            return;
        }
        if (action === "unmark-all") {
            unmarkAllMarked();
            return;
        }
        if (action === "copy-expiry") {
            copyExpiryList();
            return;
        }
        if (action === "copy-marked") {
            copyMarkedList();
            return;
        }

        const tag = button.dataset.category;
        if (!tag) return;
        activeTags.clear();
        activeTags.add(tag);
        render();
    }

    function getExpiryModeProducts() {
        return products
            .filter((product) => Boolean(product.expiresAt))
            .sort((first, second) => first.expiresAt.localeCompare(second.expiresAt));
    }

    function buildExpiryClipboardText() {
        const rows = ["Produto, Código de Barras, Data de Validade, Quantidade"];
        const visibleProducts = expiryListOnly ? getFilteredProducts() : getExpiryModeProducts();
        visibleProducts.forEach((product) => {
            rows.push(
                [
                    escapeCsvField(product.name),
                    escapeCsvField(product.barcode),
                    escapeCsvField(formatExpiryDate(product.expiresAt)),
                    escapeCsvField(String(product.quantity ?? 0)),
                ].join(", "),
            );
        });
        return rows.join("\r\n");
    }

    function buildMarkedClipboardText() {
        const rows = ["Produto, Código de Barras, Informação"];
        products
            .filter((product) => product.marked)
            .forEach((product) => {
                rows.push(`${escapeCsvField(product.name)}, ${escapeCsvField(product.barcode)}, `);
            });
        return rows.join("\r\n");
    }

    async function copyExpiryList() {
        await copyToClipboard(
            buildExpiryClipboardText(),
            "Lista de validades copiada para a área de transferência.",
        );
    }

    async function copyMarkedList() {
        await copyToClipboard(
            buildMarkedClipboardText(),
            "Lista de marcados copiada para a área de transferência.",
        );
    }

    async function copyToClipboard(text, successMessage) {
        let copied = false;

        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
            try {
                await navigator.clipboard.writeText(text);
                copied = true;
            } catch (error) {
                copied = false;
            }
        }

        if (!copied) {
            const textarea = document.createElement("textarea");
            textarea.value = text;
            textarea.setAttribute("readonly", "");
            textarea.style.position = "fixed";
            textarea.style.opacity = "0";
            document.body.append(textarea);
            textarea.select();
            try {
                copied = document.execCommand("copy");
            } catch (error) {
                copied = false;
            }
            textarea.remove();
        }

        showToast(
            copied
                ? successMessage
                : "Não foi possível copiar a lista para a área de transferência.",
        );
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
        const category = product.tags[0] || "";
        elements.editCategory.value = category === DEFAULT_CATEGORY ? "" : category;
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
        const category = normalizeCategory(elements.editCategory.value);
        product.tags = [category || DEFAULT_CATEGORY];
        product.updatedAt = Date.now();
        saveProducts();
        syncCategories();
        elements.editDialog.close();
        render();
        showToast("Produto atualizado.");
    }

    function parseTags(value) {
        const text = Array.isArray(value) ? value.join(",") : String(value ?? "");
        const seen = new Set();

        return text.split(",").reduce((tags, raw) => {
            const tag = normalizeCategory(raw);
            if (tag && !seen.has(tag)) {
                seen.add(tag);
                tags.push(tag);
            }
            return tags;
        }, []);
    }

    function normalizeCategory(value) {
        const text = String(value ?? "")
            .trim()
            .replace(/\s+/g, " ")
            .slice(0, 40)
            .toLocaleLowerCase("pt-BR");
        if (!text) return "";
        if (text === "nd") return DEFAULT_CATEGORY;
        return text
            .split(" ")
            .map((word) => word.charAt(0).toLocaleUpperCase("pt-BR") + word.slice(1))
            .join(" ");
    }

    function normalizeProductTags(value) {
        const tags = Array.isArray(value) ? parseTags(value).slice(0, 1) : [];
        return tags.length > 0 ? tags : [DEFAULT_CATEGORY];
    }

    function handleClearSearch() {
        clearAllFilters();
    }

    function clearAllFilters() {
        if (expiryListOnly) {
            activeExpiryStatuses.clear();
            render();
            return;
        }
        markedOnly = false;
        expiryListOnly = false;
        highlightCollapsed = false;
        activeExpiryStatuses.clear();
        render();
    }

    function clearList() {
        if (products.length === 0) return;
        if (!window.confirm("Remover todos os produtos da lista?")) return;

        products = [];
        activeTags.clear();
        activeExpiryStatuses.clear();
        markedOnly = false;
        expiryListOnly = false;
        selectedBarcode = null;
        highlightCollapsed = false;
        saveProducts();
        syncCategories();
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
            const category = normalizeCategory(row[2]) || DEFAULT_CATEGORY;

            if (!barcode) return;

            if (knownBarcodes.has(barcode)) {
                skipped += 1;
                return;
            }

            knownBarcodes.add(barcode);
            const now = Date.now();
            const notes = row
                .slice(3)
                .map((cell) => String(cell ?? ""))
                .join(",")
                .trim();
            imported.push({
                barcode,
                name,
                tags: [category],
                quantity: MIN_QUANTITY,
                createdAt: now,
                updatedAt: now,
                expiresAt: "",
                marked: false,
                notes,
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

        syncCategories();
        render();
        const skippedText =
            skipped > 0
                ? ` · ${formatCount(skipped, "código já estava", "códigos já estavam")} na lista`
                : "";
        showToast(`${formatCount(imported.length, "item importado", "itens importados")}${skippedText}.`);
    }

    function exportCsv() {
        if (products.length === 0) return;

        const rows = ["Product,Barcode,Category,Notes"];
        products.forEach((product) => {
            const category = product.tags[0] || DEFAULT_CATEGORY;
            rows.push(
                `${escapeCsvField(product.name)},${escapeCsvField(product.barcode)},${escapeCsvField(category)},${escapeCsvField(product.notes || "")}`,
            );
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
                    tags: normalizeProductTags(item.tags),
                    quantity: clampQuantity(Number(item.quantity)),
                    createdAt: Number(item.createdAt) || Date.now(),
                    updatedAt: Number(item.updatedAt) || Number(item.createdAt) || Date.now(),
                    expiresAt: isIsoDate(item.expiresAt) ? item.expiresAt : "",
                    marked: Boolean(item.marked),
                    notes: typeof item.notes === "string" ? item.notes.trim() : "",
                }));
        } catch (error) {
            console.warn("Não foi possível carregar os produtos salvos.", error);
            return [];
        }
    }

    function loadCategories(productList) {
        const seen = new Set();
        productList.forEach((product) => {
            product.tags.forEach((tag) => seen.add(tag));
        });
        return Array.from(seen);
    }

    function syncCategories() {
        const seen = new Set();
        products.forEach((product) => {
            product.tags.forEach((tag) => seen.add(tag));
        });
        categories = Array.from(seen);
        saveCategories();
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
