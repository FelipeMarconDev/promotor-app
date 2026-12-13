(() => {
    "use strict";

    const STORAGE_KEY = "promoter.products.v1";
    const THEME_KEY = "promoter.theme.v1";
    const MIN_QUANTITY = 0;
    const MAX_QUANTITY = 999;
    const REORDER_DELAY = 1500;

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
        productTags: document.querySelector("#product-tags"),
        list: document.querySelector("#product-list"),
        listSearch: document.querySelector("#list-search"),
        searchField: document.querySelector(".search-field"),
        listCount: document.querySelector("#list-count"),
        qtyBadge: document.querySelector("#qty-badge"),
        emptyState: document.querySelector("#empty-state"),
        searchEmpty: document.querySelector("#search-empty"),
        clearSearch: document.querySelector("#clear-search"),
        searchEmptyText: document.querySelector("#search-empty-text"),
        filterButton: document.querySelector("#filter-button"),
        filterBadge: document.querySelector("#filter-badge"),
        filterPanel: document.querySelector("#filter-panel"),
        filterTags: document.querySelector("#filter-tags"),
        filterClear: document.querySelector("#filter-clear"),
        filterDots: document.querySelectorAll("[data-expiry-filter]"),
        clearList: document.querySelector("#clear-list"),
        importButton: document.querySelector("#import-button"),
        exportButton: document.querySelector("#export-button"),
        importInput: document.querySelector("#import-input"),
        installButton: document.querySelector("#install-button"),
        themeToggle: document.querySelector("#theme-toggle"),
        themeColor: document.querySelector('meta[name="theme-color"]'),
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
    let toastTimer = null;
    let reorderTimer = null;
    let reorderPending = false;
    let pendingOrder = null;
    let currentView = "list";
    let deferredInstallPrompt = null;
    let pendingExpiryBarcode = null;
    let pendingEditBarcode = null;
    const activeTags = new Set();
    const activeExpiryFilters = new Set();
    let scanStream = null;
    let scanTimer = null;
    let scanDetector = null;
    let scanBusy = false;

    init();

    function init() {
        applyTheme(loadTheme());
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
            elements.themeToggle.setAttribute("aria-label", isLight ? "Ativar tema escuro" : "Ativar tema claro");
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

    function bindEvents() {
        elements.form.addEventListener("submit", handleFormSubmit);
        elements.themeToggle.addEventListener("click", toggleTheme);
        elements.viewTargets.forEach((button) => {
            button.addEventListener("click", () => {
                const view = button.dataset.viewTarget;
                if (view === "list" && currentView === "list") {
                    window.scrollTo({ top: 0 });
                    return;
                }
                setView(view);
            });
        });
        elements.list.addEventListener("click", handleListClick);
        elements.listSearch.addEventListener("input", renderList);
        elements.clearSearch.addEventListener("click", clearSearch);
        elements.filterButton.addEventListener("click", toggleFilterPanel);
        elements.filterTags.addEventListener("click", handleFilterTagClick);
        elements.filterClear.addEventListener("click", clearFilters);
        elements.filterDots.forEach((button) => {
            button.addEventListener("click", () => toggleExpiryFilter(button));
        });
        document.addEventListener("pointerdown", handleDocumentPointerDown);
        elements.clearList.addEventListener("click", clearList);
        elements.importButton.addEventListener("click", openImportPicker);
        elements.importInput.addEventListener("change", handleImportFile);
        elements.exportButton.addEventListener("click", exportCsv);
        elements.installButton.addEventListener("click", handleInstallClick);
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
        window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
        window.addEventListener("appinstalled", handleAppInstalled);
        document.addEventListener("visibilitychange", handleVisibilityChange);
        window.addEventListener("pageshow", handlePageShow);
    }

    function handleVisibilityChange() {
        if (document.visibilityState === "visible") setView("list");
    }

    function handlePageShow(event) {
        if (event.persisted) setView("list");
    }

    function setView(view) {
        if (view !== "register" && view !== "list") return;

        const changed = currentView !== view;
        currentView = view;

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

        if (view === "list") {
            renderList();
        } else {
            closeFilterPanel();
        }
        if (changed) window.scrollTo({ top: 0 });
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
            });
            saveProducts();
            showToast(`"${name || barcode}" adicionado à lista.`);
        }

        render();
        elements.form.reset();
        elements.barcode.focus({ preventScroll: true });
    }

    function render() {
        renderList();
    }

    function renderList() {
        const hasProducts = products.length > 0;
        if (!hasProducts) elements.listSearch.value = "";
        if (!hasProducts || currentView !== "list") closeFilterPanel();

        const query = normalize(elements.listSearch.value);
        const visibleProducts = products.filter((product) => {
            if (activeTags.size > 0 && !product.tags.some((tag) => activeTags.has(tag))) return false;
            if (activeExpiryFilters.size > 0) {
                if (!product.expiresAt || !activeExpiryFilters.has(getExpiryStatus(product.expiresAt))) {
                    return false;
                }
            }
            if (!query) return true;
            return (
                normalize(product.name).includes(query) ||
                product.barcode.includes(query) ||
                product.tags.some((tag) => normalize(tag).includes(query))
            );
        });
        if (reorderPending && pendingOrder) {
            const rank = new Map(pendingOrder.map((barcode, index) => [barcode, index]));
            visibleProducts.sort(
                (first, second) =>
                    (rank.get(first.barcode) ?? Number.MAX_SAFE_INTEGER) -
                    (rank.get(second.barcode) ?? Number.MAX_SAFE_INTEGER),
            );
        } else {
            visibleProducts.sort(
                (first, second) => second.quantity - first.quantity || second.updatedAt - first.updatedAt,
            );
        }
        const totalUnits = visibleProducts.reduce((sum, product) => sum + product.quantity, 0);

        elements.listCount.textContent =
            visibleProducts.length > 999
                ? "999+ itens"
                : formatCount(visibleProducts.length, "item", "itens");
        elements.qtyBadge.hidden = visibleProducts.length === 0;
        elements.qtyBadge.textContent = formatBadgeCount(totalUnits);
        elements.list.replaceChildren();
        visibleProducts.forEach((product) => {
            elements.list.append(createProductItem(product));
        });

        elements.emptyState.hidden = hasProducts;
        elements.searchEmpty.hidden = !hasProducts || visibleProducts.length > 0;
        elements.list.hidden = !hasProducts || visibleProducts.length === 0;
        elements.searchField.hidden = !hasProducts;
        elements.clearList.hidden = !hasProducts;
        elements.exportButton.disabled = !hasProducts;

        const hasFilters = activeTags.size > 0 || activeExpiryFilters.size > 0;
        const activeFilterCount = activeTags.size + activeExpiryFilters.size;
        elements.filterBadge.hidden = activeFilterCount === 0;
        elements.filterBadge.textContent = formatBadgeCount(activeFilterCount);
        elements.searchEmptyText.textContent = hasFilters
            ? "Nenhum produto encontrado com estes filtros."
            : "Nenhum produto encontrado para esta busca.";
        elements.clearSearch.textContent = hasFilters ? "Limpar filtros" : "Limpar busca";
    }

    function createProductItem(product) {
        const item = document.createElement("li");
        item.className = "product-card";
        if (product.quantity > 0) item.classList.add("has-quantity");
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
        renderBarcodeText(code, product.barcode);

        copy.append(title);

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "icon-button remove-button";
        remove.dataset.action = "remove";
        remove.setAttribute("aria-label", `Remover ${product.name || product.barcode} da lista`);
        remove.innerHTML =
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>';

        const edit = document.createElement("button");
        edit.type = "button";
        edit.className = "icon-button edit-button";
        edit.dataset.action = "edit";
        edit.setAttribute("aria-label", `Editar ${product.name || product.barcode}`);
        edit.innerHTML =
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';

        const expiry = document.createElement("button");
        expiry.type = "button";
        expiry.className = "icon-button expiry-button";
        expiry.dataset.action = "expiry";
        expiry.setAttribute(
            "aria-label",
            product.expiresAt
                ? `Editar validade de ${product.name || product.barcode}`
                : `Definir validade de ${product.name || product.barcode}`,
        );
        expiry.innerHTML =
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 12 9 6.8"/><path d="m12 12-.16-3.6"/></svg>';

        const barcode = document.createElement("div");
        barcode.className = "product-barcode";

        const ean13Digits = getEan13Digits(product.barcode);
        if (ean13Digits) {
            barcode.classList.add("has-barcode");
            barcode.append(createEan13Barcode(ean13Digits));
        }

        barcode.append(code);

        top.append(copy, barcode);

        const bottom = document.createElement("div");
        bottom.className = "product-bottom";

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
        output.tabIndex = 0;
        output.setAttribute("role", "button");
        output.setAttribute(
            "aria-label",
            `Quantidade de ${product.name || product.barcode}: ${product.quantity}. Toque para editar.`,
        );
        output.addEventListener("click", () => editQuantity(output));
        output.addEventListener("keydown", (event) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            editQuantity(output);
        });

        const increase = document.createElement("button");
        increase.type = "button";
        increase.dataset.action = "increase";
        increase.textContent = "+";
        increase.setAttribute("aria-label", `Aumentar quantidade de ${product.name || product.barcode}`);
        increase.disabled = product.quantity >= MAX_QUANTITY;

        stepper.append(decrease, output, increase);
        const actions = document.createElement("div");
        actions.className = "product-actions";
        actions.append(remove, edit, expiry);

        const middle = document.createElement("div");
        middle.className = "product-middle";
        if (product.expiresAt) middle.append(createExpiryPill(product));
        product.tags.forEach((tag) => middle.append(createCategoryPill(tag)));

        bottom.append(actions, stepper);
        item.append(top, middle, bottom);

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

    function editQuantity(output) {
        const card = output.closest(".product-card");
        if (!card) return;

        const product = products.find((entry) => entry.barcode === card.dataset.barcode);
        if (!product) return;

        const input = document.createElement("input");
        input.type = "text";
        input.className = "quantity-input";
        input.inputMode = "numeric";
        input.pattern = "[0-9]*";
        input.maxLength = 3;
        input.value = String(product.quantity);
        input.setAttribute("aria-label", `Quantidade de ${product.name || product.barcode}`);
        output.replaceWith(input);
        input.focus();
        input.select();

        let settled = false;
        const finish = (commit) => {
            if (settled) return;
            settled = true;

            if (commit) {
                const value = Number.parseInt(input.value, 10);
                const quantity = Number.isNaN(value) ? product.quantity : clampQuantity(value);

                if (quantity !== product.quantity) {
                    product.quantity = quantity;
                    product.updatedAt = Date.now();
                    saveProducts();
                    scheduleReorder();
                }
            }

            render();
        };

        input.addEventListener("input", () => {
            input.value = input.value.replace(/\D/g, "").slice(0, 3);
        });
        input.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                event.preventDefault();
                finish(true);
            } else if (event.key === "Escape") {
                event.preventDefault();
                finish(false);
            }
        });
        input.addEventListener("blur", () => finish(true));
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
                scheduleReorder();
                render();
                break;
            case "decrease":
                product.quantity = clampQuantity(product.quantity - 1);
                product.updatedAt = Date.now();
                saveProducts();
                scheduleReorder();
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
            case "edit":
                openEditDialog(product);
                break;
            case "expiry":
                openExpiryPicker(product.barcode);
                break;
        }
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
        scheduleReorder();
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
        scheduleReorder();
        elements.expiryDialog.close();
        render();
        showToast("Validade atualizada.");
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
        if (days <= 7) return "danger";
        if (days <= 15) return "warning";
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
        product.updatedAt = Date.now();
        saveProducts();
        scheduleReorder();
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

    function scheduleReorder() {
        if (!reorderPending) {
            pendingOrder = Array.from(elements.list.children, (card) => card.dataset.barcode);
        }

        reorderPending = true;
        window.clearTimeout(reorderTimer);

        reorderTimer = window.setTimeout(() => {
            reorderTimer = null;
            reorderPending = false;
            pendingOrder = null;
            render();
        }, REORDER_DELAY);
    }

    function toggleFilterPanel() {
        if (elements.filterPanel.hidden) {
            renderFilterTags();
            renderFilterDots();
            elements.filterPanel.hidden = false;
            elements.filterButton.setAttribute("aria-expanded", "true");
            elements.filterButton.setAttribute("aria-label", "Fechar filtros");
        } else {
            closeFilterPanel();
        }
    }

    function closeFilterPanel() {
        elements.filterPanel.hidden = true;
        elements.filterButton.setAttribute("aria-expanded", "false");
        elements.filterButton.setAttribute("aria-label", "Abrir filtros");
    }

    function renderFilterTags() {
        const counts = new Map();
        products.forEach((product) => {
            product.tags.forEach((tag) => counts.set(tag, (counts.get(tag) || 0) + 1));
        });
        let pruned = false;
        activeTags.forEach((tag) => {
            if (!counts.has(tag)) {
                activeTags.delete(tag);
                pruned = true;
            }
        });
        if (pruned) renderList();

        const tags = Array.from(counts.keys()).sort(
            (first, second) =>
                counts.get(second) - counts.get(first) || first.localeCompare(second, "pt-BR"),
        );

        elements.filterTags.replaceChildren();

        if (tags.length === 0) {
            const empty = document.createElement("p");
            empty.className = "filter-empty";
            empty.textContent = "Nenhuma categoria cadastrada.";
            elements.filterTags.append(empty);
            return;
        }

        tags.forEach((tag) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "filter-tag";
            button.dataset.tag = tag;
            button.textContent = tag;
            button.setAttribute("aria-pressed", String(activeTags.has(tag)));
            if (activeTags.has(tag)) button.classList.add("is-active");
            elements.filterTags.append(button);
        });
    }

    function handleFilterTagClick(event) {
        const button = event.target.closest(".filter-tag");
        if (!button) return;

        const tag = button.dataset.tag;
        if (activeTags.has(tag)) {
            activeTags.delete(tag);
        } else {
            activeTags.add(tag);
        }

        button.classList.toggle("is-active", activeTags.has(tag));
        button.setAttribute("aria-pressed", String(activeTags.has(tag)));
        renderList();
    }

    function toggleExpiryFilter(button) {
        const status = button.dataset.expiryFilter;
        if (activeExpiryFilters.has(status)) {
            activeExpiryFilters.delete(status);
        } else {
            activeExpiryFilters.add(status);
        }

        button.classList.toggle("is-active", activeExpiryFilters.has(status));
        button.setAttribute("aria-pressed", String(activeExpiryFilters.has(status)));
        renderList();
    }

    function renderFilterDots() {
        elements.filterDots.forEach((button) => {
            const active = activeExpiryFilters.has(button.dataset.expiryFilter);
            button.classList.toggle("is-active", active);
            button.setAttribute("aria-pressed", String(active));
        });
    }

    function clearSearch() {
        elements.listSearch.value = "";
        clearFilters();
        elements.listSearch.focus();
    }

    function clearFilters() {
        activeTags.clear();
        activeExpiryFilters.clear();
        renderFilterTags();
        renderFilterDots();
        renderList();
    }

    function handleDocumentPointerDown(event) {
        if (elements.filterPanel.hidden) return;
        if (elements.filterPanel.contains(event.target)) return;
        if (elements.filterButton.contains(event.target)) return;
        closeFilterPanel();
    }

    function clearList() {
        if (products.length === 0) return;
        if (!window.confirm("Remover todos os produtos da lista?")) return;

        products = [];
        activeTags.clear();
        activeExpiryFilters.clear();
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

    function formatBadgeCount(value) {
        return value > 999 ? "999+" : String(value);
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
