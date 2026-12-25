(() => {
  const STORAGE_KEY = "zr-auto-export-ledger-v2";
  const LEGACY_STORAGE_KEY = "autopilot-vehicles-v1";
  const legacyDemoNames = [
    "Peugeot 208 Active", "Renault Clio IV", "Dacia Sandero Stepway", "Citroën C3 Feel",
    "Volkswagen Polo TSI", "Toyota Yaris Hybrid", "Ford Fiesta Titanium", "Opel Corsa Edition",
    "Renault Captur Intens", "Peugeot 308 Allure"
  ];
  const legacyDemoValues = [
    ["AB-248-CD", 2019, 7200, 180, 320, 90, 9490, "stock", null],
    ["EF-635-GH", 2018, 6450, 220, 450, 120, 8990, "prep", null],
    ["JK-307-LM", 2020, 8100, 160, 210, 80, 10500, "stock", null],
    ["NP-591-QR", 2017, 5900, 250, 540, 110, 7950, "stock", null],
    ["ST-824-UV", 2021, 10200, 200, 150, 130, 12990, "stock", null],
    ["WX-416-YZ", 2020, 11800, 180, 290, 100, 14500, "stock", null],
    ["BC-702-DE", 2016, 4650, 240, 630, 140, 6790, "sold", 6900],
    ["FG-193-HJ", 2019, 6850, 190, 260, 100, 8790, "stock", null],
    ["KL-538-MN", 2018, 8900, 260, 380, 150, 11200, "sold", 10900],
    ["PQ-961-RS", 2017, 7350, 210, 440, 120, 9790, "stock", null]
  ];
  const ledgerVehicles = [
    { id: "ledger-1", recordNumber: 1, plate: "DS-128-GB", name: "À identifier", buyTransport: 1440, expenses: [{ label: "Frais du carnet — à détailler", amount: 160 }], status: "stock", needsReview: true },
    { id: "ledger-2", recordNumber: 2, plate: "DN-965-KM", name: "À identifier", buyTransport: 1440, expenses: [{ label: "Frais du carnet — à détailler", amount: 260 }], status: "stock", needsReview: true },
    { id: "ledger-3", recordNumber: 3, plate: "DR-303-AS", name: "À identifier", buyTransport: 1440, expenses: [{ label: "Frais du carnet — à détailler", amount: 400 }], status: "stock", needsReview: true },
    { id: "ledger-4", recordNumber: 4, plate: "DS-115-CB", name: "À identifier", buyTransport: 1440, expenses: [{ label: "Frais du carnet — à détailler", amount: 360 }], status: "stock", needsReview: true },
    { id: "ledger-5", recordNumber: 5, plate: "DT-172-WB", name: "À identifier", buyTransport: 1440, expenses: [{ label: "Frais du carnet — à détailler", amount: 890 }], status: "stock", needsReview: true },
    { id: "ledger-6", recordNumber: 6, plate: "DR-099-RR", name: "À identifier", buyTransport: 1440, expenses: [{ label: "Frais du carnet — à détailler", amount: 360 }], status: "stock", needsReview: true },
    { id: "ledger-7", recordNumber: 7, plate: "EF-087-WA", name: "À identifier", buyTransport: null, expenses: [], status: "stock", needsReview: true },
    { id: "ledger-8", recordNumber: 8, plate: "EN-809-KA", name: "À identifier", buyTransport: 1180, expenses: [{ label: "Frais du carnet — à détailler", amount: 150 }], status: "stock", needsReview: true },
    { id: "ledger-9", recordNumber: 9, plate: "DR-918-KG", name: "À identifier", buyTransport: 1080, expenses: [{ label: "Frais du carnet — à détailler", amount: 470 }], status: "stock", needsReview: true },
    { id: "ledger-10", recordNumber: 10, plate: "DT-521-FN", name: "À identifier", buyTransport: 1040, expenses: [{ label: "Frais du carnet — à détailler", amount: 560 }], status: "stock", needsReview: true }
  ];

  const money = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const number = new Intl.NumberFormat("fr-FR");
  const dateFormatter = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  const elements = {
    rows: document.querySelector("#vehicle-rows"),
    empty: document.querySelector("#empty-state"),
    count: document.querySelector("#table-count"),
    summary: document.querySelector("#table-summary"),
    filter: document.querySelector("#status-filter"),
    search: document.querySelector("#search-input"),
    dialog: document.querySelector("#vehicle-dialog"),
    form: document.querySelector("#vehicle-form"),
    error: document.querySelector("#form-error"),
    toast: document.querySelector("#toast"),
    statusField: document.querySelector("#status-field"),
    salePrice: document.querySelector("#sale-price"),
    plate: document.querySelector("#vehicle-plate"),
    lookupButton: document.querySelector("#lookup-plate-button"),
    lookupStatus: document.querySelector("#lookup-status"),
    status: document.querySelector("#vehicle-status")
  };
  let vehicles = loadVehicles();
  let toastTimeout;
  let lookupAvailable = false;

  function loadVehicles() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (!Array.isArray(parsed)) throw new TypeError("Les données sauvegardées ne sont pas une liste.");
        return parsed.filter(isVehicle).map(normalizeVehicle);
      }
      const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacy !== null) {
        const parsed = JSON.parse(legacy);
        if (!Array.isArray(parsed)) throw new TypeError("Les anciennes données ne sont pas une liste.");
        const isUntouchedDemo = parsed.length === legacyDemoNames.length
          && parsed.every((vehicle, index) => {
            const [plate, year, purchasePrice, transportCost, repairCost, otherCost, askingPrice, status, salePrice] = legacyDemoValues[index];
            return vehicle.id === `demo-${index + 1}` && vehicle.name === legacyDemoNames[index]
              && vehicle.plate === plate && vehicle.year === year
              && vehicle.purchasePrice === purchasePrice && vehicle.transportCost === transportCost
              && vehicle.repairCost === repairCost && vehicle.otherCost === otherCost
              && vehicle.askingPrice === askingPrice && vehicle.status === status
              && (vehicle.salePrice ?? null) === salePrice;
          });
        const migrated = isUntouchedDemo ? [...ledgerVehicles] : parsed.filter(isVehicle).map(normalizeVehicle);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
        return migrated;
      } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(ledgerVehicles));
        return [...ledgerVehicles];
      }
    } catch (error) {
      console.error("Impossible de charger les véhicules sauvegardés.", error);
      window.setTimeout(() => showToast("Les données locales sont illisibles. Le registre de départ est affiché.", true), 0);
      return [...ledgerVehicles];
    }
  }

  function isVehicle(vehicle) {
    return vehicle && typeof vehicle.id === "string" && typeof vehicle.name === "string"
      && typeof vehicle.plate === "string"
      && ["stock", "prep", "sold"].includes(vehicle.status);
  }

  function normalizeVehicle(vehicle, index) {
    const expenses = Array.isArray(vehicle.expenses)
      ? vehicle.expenses.filter(expense => expense && typeof expense.label === "string")
        .map(expense => ({ label: expense.label, amount: Number(expense.amount) || 0 }))
      : [
        { label: "Réparations", amount: Number(vehicle.repairCost) || 0 },
        { label: "Autres frais", amount: Number(vehicle.otherCost) || 0 }
      ].filter(expense => expense.amount > 0);
    const buyTransport = vehicle.buyTransport ?? (vehicle.purchasePrice == null
      ? null
      : Number(vehicle.purchasePrice) + (Number(vehicle.transportCost) || 0));
    return {
      ...vehicle,
      recordNumber: Number(vehicle.recordNumber) || index + 1,
      plate: vehicle.plate.trim().toUpperCase(),
      sellerFirstName: typeof vehicle.sellerFirstName === "string" ? vehicle.sellerFirstName : "",
      sellerLastName: typeof vehicle.sellerLastName === "string" ? vehicle.sellerLastName : "",
      sellerPhone: typeof vehicle.sellerPhone === "string" ? vehicle.sellerPhone : "",
      year: Number(vehicle.year) || null,
      buyTransport: buyTransport == null ? null : Number(buyTransport),
      expenses,
      salePrice: Number(vehicle.salePrice ?? vehicle.askingPrice) || null,
      vatAmount: vehicle.vatAmount == null ? null : Number(vehicle.vatAmount) || 0
    };
  }

  function persistVehicles() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(vehicles));
      return true;
    } catch (error) {
      console.error("Impossible d’enregistrer les véhicules.", error);
      showToast("Enregistrement impossible. Vérifiez l’espace disponible du navigateur.", true);
      return false;
    }
  }

  function totalCost(vehicle) {
    if (vehicle.buyTransport == null || !Number.isFinite(Number(vehicle.buyTransport))) return null;
    return Number(vehicle.buyTransport) + vehicle.expenses
      .reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);
  }

  function feesTotal(vehicle) {
    return vehicle.expenses.reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);
  }

  function profit(vehicle) {
    const price = Number(vehicle.salePrice);
    const cost = totalCost(vehicle);
    return cost !== null && vehicle.vatAmount != null && Number.isFinite(price) && price > 0
      ? price - cost - (Number(vehicle.vatAmount) || 0)
      : null;
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function vehicleRow(vehicle, index) {
    const cost = totalCost(vehicle);
    const margin = profit(vehicle);
    const statusLabels = { stock: "En stock", prep: "En préparation", sold: "Vendu" };
    const actions = vehicle.status === "sold"
      ? `<button class="row-action" type="button" data-action="edit" data-id="${escapeHtml(vehicle.id)}" aria-label="Modifier ${escapeHtml(vehicle.name)}">${editIcon()}</button>`
      : `<button class="row-action sell-action" type="button" data-action="sell" data-id="${escapeHtml(vehicle.id)}" aria-label="Vendre ${escapeHtml(vehicle.name)}" title="Enregistrer une vente">${sellIcon()}</button><button class="row-action" type="button" data-action="edit" data-id="${escapeHtml(vehicle.id)}" aria-label="Modifier ${escapeHtml(vehicle.name)}">${editIcon()}</button>`;
    return `<tr>
      <td class="row-number">${number.format(vehicle.recordNumber || index + 1)}</td>
      <td><div class="car-info"><strong class="plate-value">${escapeHtml(vehicle.plate || "À compléter")}</strong><span>${escapeHtml(vehicle.name)}${vehicle.year ? ` · ${escapeHtml(vehicle.year)}` : ""}${vehicle.needsReview ? " · À vérifier" : ""}</span></div></td>
      <td><div class="seller-info">${vehicle.sellerFirstName || vehicle.sellerLastName ? `<strong>${escapeHtml(`${vehicle.sellerFirstName} ${vehicle.sellerLastName}`.trim())}</strong>` : '<span class="needs-completion">Non renseigné</span>'}${vehicle.sellerPhone ? `<a href="tel:${escapeHtml(vehicle.sellerPhone)}">${escapeHtml(vehicle.sellerPhone)}</a>` : ""}</div></td>
      <td class="cell-strong">${vehicle.buyTransport == null ? '<span class="needs-completion">À compléter</span>' : money.format(Number(vehicle.buyTransport))}</td>
      <td class="cost-amount" title="${escapeHtml(vehicle.expenses.map(expense => `${expense.label}: ${money.format(expense.amount)}`).join(" · ") || "Aucun frais saisi")}">${vehicle.expenses.length ? `<span class="fee-total">${money.format(feesTotal(vehicle))}</span><span class="cell-subtext">${number.format(vehicle.expenses.length)} poste${vehicle.expenses.length > 1 ? "s" : ""}</span>` : vehicle.needsReview ? '<span class="needs-completion">À compléter</span>' : '<span class="fee-total">0 €</span>'}</td>
      <td class="cell-strong">${cost == null ? '<span class="needs-completion">À compléter</span>' : money.format(cost)}</td>
      <td>${vehicle.salePrice ? money.format(Number(vehicle.salePrice)) : '<span class="needs-completion">À compléter</span>'}</td>
      <td>${vehicle.vatAmount != null ? money.format(Number(vehicle.vatAmount)) : '<span class="needs-completion">À compléter</span>'}</td>
      <td class="${margin === null ? "" : margin >= 0 ? "margin-positive" : "margin-negative"}">${margin === null ? "—" : money.format(margin)}</td>
      <td><span class="status-badge status-${escapeHtml(vehicle.status)}">${statusLabels[vehicle.status]}</span></td>
      <td><div class="row-actions">${actions}<button class="row-action" type="button" data-action="delete" data-id="${escapeHtml(vehicle.id)}" aria-label="Supprimer ${escapeHtml(vehicle.name)}" title="Supprimer">${deleteIcon()}</button></div></td>
    </tr>`;
  }

  function editIcon() {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 5 5 5M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20Z"/></svg>';
  }

  function sellIcon() {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/><path d="M5 5v14"/></svg>';
  }

  function deleteIcon() {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16m-10 4v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';
  }

  function filteredVehicles() {
    const query = elements.search.value.trim().toLocaleLowerCase("fr");
    const status = elements.filter.value;
    return vehicles.filter(vehicle => {
      const matchesStatus = status === "all" || vehicle.status === status;
      const searchable = `${vehicle.name} ${vehicle.plate || ""} ${vehicle.year || ""} ${vehicle.sellerFirstName} ${vehicle.sellerLastName} ${vehicle.sellerPhone}`.toLocaleLowerCase("fr");
      return matchesStatus && searchable.includes(query);
    });
  }

  function render() {
    const shown = filteredVehicles();
    elements.rows.innerHTML = shown.map(vehicle => vehicleRow(vehicle, vehicles.indexOf(vehicle))).join("");
    elements.empty.hidden = shown.length > 0;
    elements.count.textContent = number.format(shown.length);
    elements.summary.textContent = `Affichage de ${number.format(shown.length)} sur ${number.format(vehicles.length)} véhicule${vehicles.length > 1 ? "s" : ""}`;
    document.querySelector("#nav-count").textContent = number.format(vehicles.filter(vehicle => vehicle.status !== "sold").length);
    renderStats();
  }

  function renderStats() {
    const stock = vehicles.filter(vehicle => vehicle.status === "stock");
    const prep = vehicles.filter(vehicle => vehicle.status === "prep");
    const sold = vehicles.filter(vehicle => vehicle.status === "sold");
    const invested = vehicles.filter(vehicle => vehicle.status !== "sold")
      .reduce((sum, vehicle) => sum + (totalCost(vehicle) || 0), 0);
    const revenue = sold.reduce((sum, vehicle) => sum + (Number(vehicle.salePrice) || 0), 0);
    const realizedProfit = sold.reduce((sum, vehicle) => sum + (profit(vehicle) || 0), 0);
    document.querySelector("#stock-count").textContent = number.format(stock.length + prep.length);
    const incomplete = vehicles.filter(vehicle => totalCost(vehicle) == null).length;
    document.querySelector("#stock-foot").textContent = `${number.format(stock.length)} en stock · ${number.format(prep.length)} en préparation${incomplete ? ` · ${number.format(incomplete)} coût à compléter` : ""}`;
    document.querySelector("#invested-value").textContent = money.format(invested);
    document.querySelector("#sales-value").textContent = money.format(revenue);
    document.querySelector("#sales-foot").textContent = `${number.format(sold.length)} véhicule${sold.length > 1 ? "s" : ""} vendu${sold.length > 1 ? "s" : ""}`;
    document.querySelector("#profit-value").textContent = money.format(realizedProfit);
    document.querySelector("#profit-foot").textContent = realizedProfit < 0 ? "Marge nette cumulée · négative" : "Marge nette cumulée";
    document.querySelector("#legend-stock").textContent = number.format(stock.length);
    document.querySelector("#legend-prep").textContent = number.format(prep.length);
    document.querySelector("#legend-sold").textContent = number.format(sold.length);
    document.querySelector("#donut-total").textContent = number.format(vehicles.length);
    const stockDegrees = vehicles.length ? stock.length / vehicles.length * 360 : 0;
    const prepDegrees = vehicles.length ? prep.length / vehicles.length * 360 : 0;
    const stockEnd = stockDegrees;
    const prepEnd = stockDegrees + prepDegrees;
    document.querySelector("#inventory-donut").style.background = vehicles.length
      ? `conic-gradient(#7670e9 0deg ${stockEnd}deg,#f3b34d ${stockEnd}deg ${prepEnd}deg,#42b68c ${prepEnd}deg 360deg)`
      : "#eeeff4";
    renderSalesChart(sold);
  }

  function renderSalesChart(sold) {
    const chart = document.querySelector("#sales-chart");
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
      return { year: date.getFullYear(), month: date.getMonth(), label: new Intl.DateTimeFormat("fr-FR", { month: "short" }).format(date).replace(".", "") };
    });
    const values = months.map(month => sold
      .filter(vehicle => {
        const saleDate = new Date(vehicle.saleDate || Date.now());
        return saleDate.getFullYear() === month.year && saleDate.getMonth() === month.month;
      })
      .reduce((sum, vehicle) => sum + (Number(vehicle.salePrice) || 0), 0));
    const total = values.reduce((sum, value) => sum + value, 0);
    const max = total > 0 ? Math.max(...values) : 0;
    document.querySelector("#chart-total").textContent = money.format(total);
    chart.classList.toggle("empty-chart", total === 0);
    const labels = max ? [money.format(max), money.format(max * .66), money.format(max * .33), "0 €"] : ["0 €", "0 €", "0 €", "0 €"];
    chart.innerHTML = `<div class="chart-y-labels">${labels.map(label => `<span>${escapeHtml(label)}</span>`).join("")}</div><div class="chart-plot">${months.map((month, index) => {
      const height = values[index] ? Math.max(4, values[index] / max * 100) : 2;
      return `<div class="chart-column"><div class="bar-wrap"><div class="chart-bar" style="height:${height}%"></div></div><span class="chart-month">${escapeHtml(month.label)}</span></div>`;
    }).join("")}</div>`;
  }

  function setSidebarOpen(isOpen) {
    document.querySelector("#sidebar").classList.toggle("open", isOpen);
    const button = document.querySelector("#mobile-menu");
    button.setAttribute("aria-expanded", String(isOpen));
    button.setAttribute("aria-label", isOpen ? "Fermer le menu" : "Ouvrir le menu");
  }

  function showToast(message, isError) {
    elements.toast.textContent = message;
    elements.toast.style.borderColor = isError ? "#f2d5d5" : "#d5eee3";
    elements.toast.style.color = isError ? "#b34242" : "#167c5d";
    elements.toast.classList.add("visible");
    window.clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(() => elements.toast.classList.remove("visible"), 2800);
  }

  function setDialogMode(mode, vehicle) {
    elements.form.reset();
    elements.error.hidden = true;
    document.querySelector("#vehicle-id").value = vehicle?.id || "";
    document.querySelector("#vehicle-name").value = vehicle?.name === "À identifier" ? "" : vehicle?.name || "";
    document.querySelector("#vehicle-year").value = vehicle?.year || "";
    elements.plate.value = vehicle?.plate || "";
    document.querySelector("#seller-first-name").value = vehicle?.sellerFirstName || "";
    document.querySelector("#seller-last-name").value = vehicle?.sellerLastName || "";
    document.querySelector("#seller-phone").value = vehicle?.sellerPhone || "";
    document.querySelector("#buy-transport").value = vehicle?.buyTransport ?? "";
    elements.salePrice.value = vehicle?.salePrice ?? "";
    document.querySelector("#vat-amount").value = vehicle?.vatAmount ?? "";
    document.querySelector("#expense-list").replaceChildren();
    (vehicle?.expenses || []).forEach(expense => addExpenseRow(expense));
    if (!vehicle?.expenses?.length) addExpenseRow();
    elements.status.value = mode === "sell" ? "sold" : (vehicle?.status || "stock");
    document.querySelector("#dialog-title").textContent = mode === "sell" ? "Enregistrer la vente" : vehicle ? "Modifier le véhicule" : "Ajouter un véhicule";
    document.querySelector("#save-vehicle-button").textContent = mode === "sell" ? "Confirmer la vente" : vehicle ? "Enregistrer les modifications" : "Ajouter à la ligne suivante";
    elements.statusField.hidden = mode === "sell";
    elements.salePrice.required = mode === "sell";
    elements.form.dataset.mode = mode;
    updateCostPreview();
    elements.dialog.showModal();
    elements.plate.focus();
    refreshLookupStatus();
  }

  function addExpenseRow(expense) {
    const row = document.createElement("div");
    row.className = "expense-row";
    row.innerHTML = `<input class="expense-label" maxlength="60" aria-label="Description du frais" placeholder="Ex. Réparation, contrôle technique"><input class="expense-amount" type="number" min="0" step="0.01" aria-label="Montant du frais en euros" placeholder="Montant €"><button class="remove-expense-button" type="button" aria-label="Supprimer ce frais">×</button>`;
    row.querySelector(".expense-label").value = expense?.label || "";
    row.querySelector(".expense-amount").value = expense?.amount ?? "";
    row.querySelector(".expense-amount").addEventListener("input", updateCostPreview);
    row.querySelector(".remove-expense-button").addEventListener("click", () => {
      row.remove();
      updateCostPreview();
    });
    document.querySelector("#expense-list").append(row);
  }

  async function refreshLookupStatus() {
    try {
      const response = await fetch("/api/vehicle-lookup/status");
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const status = await response.json();
      lookupAvailable = Boolean(status.configured);
      elements.lookupButton.disabled = !lookupAvailable;
      elements.lookupStatus.textContent = lookupAvailable
        ? "API prête : 25 requêtes offertes par le fournisseur à la création du compte, puis offre payante. Aucun abonnement n’est activé par l’application. La plaque est transmise au fournisseur uniquement après votre clic."
        : "API non configurée : ajoutez APIPLAQUE_TOKEN au lancement du serveur. Le fournisseur offre 25 requêtes à la création du compte, puis peut devenir payant. Aucun abonnement n’est activé par l’application. La plaque part chez ce fournisseur uniquement si vous cliquez sur « Rechercher ».";
    } catch (error) {
      console.error("Impossible de vérifier la configuration de recherche par plaque.", error);
      lookupAvailable = false;
      elements.lookupButton.disabled = true;
      elements.lookupStatus.textContent = "Recherche par API indisponible. Vous pouvez saisir les informations depuis la carte grise.";
    }
  }

  function updateCostPreview() {
    const buyTransportValue = document.querySelector("#buy-transport").value;
    const cost = (Number(buyTransportValue) || 0)
      + [...document.querySelectorAll(".expense-amount")].reduce((sum, input) => sum + (Number(input.value) || 0), 0);
    const salePrice = Number(elements.salePrice.value);
    const vatValue = document.querySelector("#vat-amount").value;
    const margin = salePrice > 0 && vatValue !== "" ? salePrice - cost - Number(vatValue) : null;
    document.querySelector("#cost-preview").textContent = money.format(cost);
    document.querySelector("#margin-preview").textContent = margin == null ? "—" : money.format(margin);
    document.querySelector("#margin-preview").style.color = margin !== null && margin < 0 ? "#c34d4d" : "";
  }

  async function lookupVehicle() {
    const normalizedPlate = normalizePlate(elements.plate.value);
    if (!normalizedPlate) {
      elements.error.textContent = "Saisissez une immatriculation française valide avant la recherche.";
      elements.error.hidden = false;
      elements.plate.focus();
      return;
    }
    elements.error.hidden = true;
    elements.lookupButton.disabled = true;
    elements.lookupButton.textContent = "Recherche…";
    try {
      const response = await fetch("/api/vehicle-lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plate: normalizedPlate })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "La recherche par immatriculation a échoué.");
      const vehicle = result.vehicle;
      document.querySelector("#vehicle-name").value = [vehicle.make, vehicle.model, vehicle.version].filter(Boolean).join(" ");
      document.querySelector("#vehicle-year").value = vehicle.year || "";
      elements.lookupStatus.textContent = `Informations trouvées${vehicle.firstRegistration ? ` · première immatriculation : ${vehicle.firstRegistration}` : ""}${vehicle.fuel ? ` · ${vehicle.fuel}` : ""}. Vérifiez les informations avec la carte grise.`;
      showToast("Informations du véhicule récupérées. Vérifiez-les avant d’enregistrer.");
    } catch (error) {
      console.error("Recherche du véhicule par immatriculation impossible.", error);
      elements.error.textContent = error.message || "Recherche impossible. Vérifiez votre immatriculation et la configuration API.";
      elements.error.hidden = false;
    } finally {
      elements.lookupButton.disabled = false;
      elements.lookupButton.textContent = "Rechercher";
    }
  }

  function normalizePlate(plate) {
    const compact = String(plate || "").toUpperCase().replace(/[\s.-]/g, "");
    const currentFormat = compact.match(/^([A-Z]{2})(\d{3})([A-Z]{2})$/);
    if (currentFormat) return `${currentFormat[1]}-${currentFormat[2]}-${currentFormat[3]}`;
    const oldFormat = compact.match(/^(\d{1,4})([A-Z]{1,3})(\d{2}|2A|2B|97[1-6])$/);
    if (oldFormat) return `${oldFormat[1]} ${oldFormat[2]} ${oldFormat[3]}`;
    return "";
  }

  function saveVehicle(event) {
    event.preventDefault();
    elements.error.hidden = true;
    const formData = new FormData(elements.form);
    const existingId = document.querySelector("#vehicle-id").value;
    const status = elements.status.value;
    const rawPlate = String(formData.get("plate") || "").trim();
    const expenses = [...document.querySelectorAll(".expense-row")].map(row => ({
      label: row.querySelector(".expense-label").value.trim(),
      rawAmount: row.querySelector(".expense-amount").value
    }));
    const hasIncompleteExpense = expenses.some(expense => Boolean(expense.label) !== Boolean(expense.rawAmount));
    if (hasIncompleteExpense) {
      elements.error.textContent = "Chaque frais doit avoir une description et un montant, ou être supprimé.";
      elements.error.hidden = false;
      return;
    }
    const data = {
      name: String(formData.get("name") || "").trim() || "À identifier",
      sellerFirstName: String(formData.get("sellerFirstName") || "").trim(),
      sellerLastName: String(formData.get("sellerLastName") || "").trim(),
      sellerPhone: String(formData.get("sellerPhone") || "").trim(),
      year: formData.get("year") ? Number(formData.get("year")) : null,
      plate: normalizePlate(rawPlate),
      buyTransport: formData.get("buyTransport") === "" ? null : Number(formData.get("buyTransport")),
      expenses: expenses.filter(expense => expense.label).map(expense => ({ label: expense.label, amount: Number(expense.rawAmount) })),
      salePrice: formData.get("salePrice") === "" ? null : Number(formData.get("salePrice")),
      vatAmount: formData.get("vatAmount") === "" ? null : Number(formData.get("vatAmount")),
      status
    };
    const invalidCost = data.buyTransport == null || data.buyTransport < 0 || !Number.isFinite(data.buyTransport)
      || data.expenses.some(expense => expense.amount < 0 || !Number.isFinite(expense.amount))
      || (data.salePrice != null && (data.salePrice < 0 || !Number.isFinite(data.salePrice)))
      || (data.vatAmount != null && (data.vatAmount < 0 || !Number.isFinite(data.vatAmount)));
    if (!data.plate || (data.year != null && (!Number.isInteger(data.year) || data.year < 1950 || data.year > new Date().getFullYear() + 1)) || invalidCost) {
      elements.error.textContent = "Vérifiez l’immatriculation, l’année et les montants saisis.";
      elements.error.hidden = false;
      return;
    }
    if (status === "sold" && (!data.salePrice || data.salePrice <= 0 || data.vatAmount == null)) {
      elements.error.textContent = "Pour enregistrer la vente, indiquez un prix de vente et la TVA en euros (0 si aucune TVA).";
      elements.error.hidden = false;
      return;
    }

    const duplicatePlate = vehicles.find(vehicle => vehicle.plate === data.plate && vehicle.id !== existingId);
    if (duplicatePlate) {
      elements.error.textContent = `L’immatriculation ${data.plate} figure déjà à la ligne ${duplicatePlate.recordNumber}.`;
      elements.error.hidden = false;
      return;
    }

    const existing = vehicles.find(vehicle => vehicle.id === document.querySelector("#vehicle-id").value);
    const vehicle = {
      ...data,
      id: existing?.id || (crypto.randomUUID ? crypto.randomUUID() : `vehicle-${Date.now()}-${Math.random().toString(16).slice(2)}`),
      recordNumber: existing?.recordNumber || Math.max(0, ...vehicles.map(item => Number(item.recordNumber) || 0)) + 1,
      needsReview: false,
      ...(status === "sold" ? { saleDate: existing?.status === "sold" ? existing.saleDate : new Date().toISOString() } : {})
    };
    const previous = vehicles;
    vehicles = existing ? vehicles.map(item => item.id === existing.id ? vehicle : item) : [...vehicles, vehicle];
    if (!persistVehicles()) {
      vehicles = previous;
      return;
    }
    elements.dialog.close();
    render();
    showToast(existing ? "Véhicule mis à jour." : status === "sold" ? "Vente enregistrée." : "Véhicule ajouté au parc.");
  }

  function handleRowAction(event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const vehicle = vehicles.find(item => item.id === button.dataset.id);
    if (!vehicle) return;
    if (button.dataset.action === "edit") setDialogMode("edit", vehicle);
    if (button.dataset.action === "sell") setDialogMode("sell", vehicle);
    if (button.dataset.action === "delete") {
      if (!window.confirm(`Supprimer ${vehicle.name} du parc ? Cette action est définitive.`)) return;
      const previous = vehicles;
      vehicles = vehicles.filter(item => item.id !== vehicle.id);
      if (!persistVehicles()) {
        vehicles = previous;
        return;
      }
      render();
      showToast("Véhicule supprimé.");
    }
  }

  function exportVehicles() {
    const headers = ["N°", "Immatriculation", "Marque et modèle", "Année", "Prénom vendeur", "Nom vendeur", "Téléphone vendeur", "Prix achat + transport (€)", "Les frais (€)", "Détail des frais", "Prix total (€)", "Prix de vente (€)", "TVA (€)", "Marge (€)", "Statut"];
    const rows = filteredVehicles().map(vehicle => [
      vehicle.recordNumber, vehicle.plate, vehicle.name, vehicle.year ?? "", vehicle.sellerFirstName, vehicle.sellerLastName, vehicle.sellerPhone, vehicle.buyTransport ?? "",
      feesTotal(vehicle), vehicle.expenses.map(expense => `${expense.label}: ${expense.amount}`).join(" | "),
      totalCost(vehicle) ?? "", vehicle.salePrice ?? "", vehicle.vatAmount ?? "", profit(vehicle) ?? "",
      { stock: "En stock", prep: "En préparation", sold: "Vendu" }[vehicle.status]
    ]);
    const csv = [headers, ...rows].map(row => row.map(value => `"${String(value ?? "").replace(/"/g, '""')}"`).join(";")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `zr-auto-export-vehicules-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("Export CSV téléchargé.");
  }

  document.querySelector("#today-label").textContent = dateFormatter.format(new Date());
  document.querySelector("#add-car-button").addEventListener("click", () => setDialogMode("add"));
  document.querySelector("#empty-add-button").addEventListener("click", () => setDialogMode("add"));
  document.querySelector("#close-dialog").addEventListener("click", () => elements.dialog.close());
  document.querySelector("#cancel-dialog").addEventListener("click", () => elements.dialog.close());
  document.querySelector("#add-expense-button").addEventListener("click", () => addExpenseRow());
  elements.form.addEventListener("submit", saveVehicle);
  elements.lookupButton.addEventListener("click", lookupVehicle);
  ["buy-transport", "sale-price", "vat-amount"].forEach(id => {
    document.getElementById(id).addEventListener("input", updateCostPreview);
  });
  elements.rows.addEventListener("click", handleRowAction);
  elements.search.addEventListener("input", render);
  elements.filter.addEventListener("change", render);
  document.querySelector("#export-button").addEventListener("click", exportVehicles);
  document.querySelectorAll(".nav-link").forEach(link => link.addEventListener("click", event => {
    event.preventDefault();
    document.querySelectorAll(".nav-link").forEach(item => item.classList.remove("active"));
    link.classList.add("active");
    if (link.dataset.view) elements.filter.value = link.dataset.view;
    else elements.filter.value = "all";
    render();
    document.querySelector(link.getAttribute("href"))?.scrollIntoView({ behavior: "smooth", block: "start" });
    setSidebarOpen(false);
  }));
  document.querySelector("#mobile-menu").addEventListener("click", () => {
    setSidebarOpen(!document.querySelector("#sidebar").classList.contains("open"));
  });
  document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      elements.search.focus();
    }
    if (event.key === "Escape") setSidebarOpen(false);
  });
  elements.dialog.addEventListener("click", event => {
    if (event.target === elements.dialog) elements.dialog.close();
  });

  render();
})();
