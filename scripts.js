(() => {
  const STORAGE_KEY = "autopilot-vehicles-v1";
  const sampleVehicles = [
    { id: "demo-1", name: "Peugeot 208 Active", year: 2019, plate: "AB-248-CD", purchasePrice: 7200, transportCost: 180, repairCost: 320, otherCost: 90, askingPrice: 9490, status: "stock" },
    { id: "demo-2", name: "Renault Clio IV", year: 2018, plate: "EF-635-GH", purchasePrice: 6450, transportCost: 220, repairCost: 450, otherCost: 120, askingPrice: 8990, status: "prep" },
    { id: "demo-3", name: "Dacia Sandero Stepway", year: 2020, plate: "JK-307-LM", purchasePrice: 8100, transportCost: 160, repairCost: 210, otherCost: 80, askingPrice: 10500, status: "stock" },
    { id: "demo-4", name: "Citroën C3 Feel", year: 2017, plate: "NP-591-QR", purchasePrice: 5900, transportCost: 250, repairCost: 540, otherCost: 110, askingPrice: 7950, status: "stock" },
    { id: "demo-5", name: "Volkswagen Polo TSI", year: 2021, plate: "ST-824-UV", purchasePrice: 10200, transportCost: 200, repairCost: 150, otherCost: 130, askingPrice: 12990, status: "stock" },
    { id: "demo-6", name: "Toyota Yaris Hybrid", year: 2020, plate: "WX-416-YZ", purchasePrice: 11800, transportCost: 180, repairCost: 290, otherCost: 100, askingPrice: 14500, status: "stock" },
    { id: "demo-7", name: "Ford Fiesta Titanium", year: 2016, plate: "BC-702-DE", purchasePrice: 4650, transportCost: 240, repairCost: 630, otherCost: 140, askingPrice: 6790, status: "sold", salePrice: 6900, saleDate: new Date(Date.now() - 18 * 86400000).toISOString() },
    { id: "demo-8", name: "Opel Corsa Edition", year: 2019, plate: "FG-193-HJ", purchasePrice: 6850, transportCost: 190, repairCost: 260, otherCost: 100, askingPrice: 8790, status: "stock" },
    { id: "demo-9", name: "Renault Captur Intens", year: 2018, plate: "KL-538-MN", purchasePrice: 8900, transportCost: 260, repairCost: 380, otherCost: 150, askingPrice: 11200, status: "sold", salePrice: 10900, saleDate: new Date(Date.now() - 67 * 86400000).toISOString() },
    { id: "demo-10", name: "Peugeot 308 Allure", year: 2017, plate: "PQ-961-RS", purchasePrice: 7350, transportCost: 210, repairCost: 440, otherCost: 120, askingPrice: 9790, status: "stock" }
  ];

  const money = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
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
    salePriceField: document.querySelector("#sale-price-field"),
    salePrice: document.querySelector("#sale-price"),
    status: document.querySelector("#vehicle-status")
  };
  let vehicles = loadVehicles();
  let toastTimeout;

  function loadVehicles() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === null) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sampleVehicles));
        return [...sampleVehicles];
      }
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) throw new TypeError("Les données sauvegardées ne sont pas une liste.");
      return parsed.filter(isVehicle);
    } catch (error) {
      console.error("Impossible de charger les véhicules sauvegardés.", error);
      window.setTimeout(() => showToast("Les données locales sont illisibles. Les exemples sont affichés.", true), 0);
      return [...sampleVehicles];
    }
  }

  function isVehicle(vehicle) {
    return vehicle && typeof vehicle.id === "string" && typeof vehicle.name === "string"
      && Number.isFinite(Number(vehicle.purchasePrice))
      && ["stock", "prep", "sold"].includes(vehicle.status);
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
    return ["purchasePrice", "transportCost", "repairCost", "otherCost"]
      .reduce((sum, key) => sum + (Number(vehicle[key]) || 0), 0);
  }

  function profit(vehicle) {
    const price = vehicle.status === "sold" ? Number(vehicle.salePrice) : Number(vehicle.askingPrice);
    return Number.isFinite(price) && price > 0 ? price - totalCost(vehicle) : null;
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function carIllustration() {
    return '<svg viewBox="0 0 64 40" aria-hidden="true"><path d="m8 25 3-9a4 4 0 0 1 3.8-2.8h30.4A4 4 0 0 1 49 16l5 9v7H8v-7Z"/><path d="M12 25h39M18 18h25M13 32v3h5v-3m27 0v3h5v-3"/><circle cx="18" cy="30" r="3.5"/><circle cx="45" cy="30" r="3.5"/></svg>';
  }

  function vehicleRow(vehicle, index) {
    const costs = totalCost(vehicle) - Number(vehicle.purchasePrice);
    const margin = profit(vehicle);
    const statusLabels = { stock: "En stock", prep: "En préparation", sold: "Vendu" };
    const tones = ["", "tone-lilac", "tone-sand", "tone-mint", "tone-blue"];
    const saleOrAsk = vehicle.status === "sold" ? Number(vehicle.salePrice) : Number(vehicle.askingPrice);
    const actions = vehicle.status === "sold"
      ? `<button class="row-action" type="button" data-action="edit" data-id="${escapeHtml(vehicle.id)}" aria-label="Modifier ${escapeHtml(vehicle.name)}">${editIcon()}</button>`
      : `<button class="row-action sell-action" type="button" data-action="sell" data-id="${escapeHtml(vehicle.id)}" aria-label="Vendre ${escapeHtml(vehicle.name)}" title="Enregistrer une vente">${sellIcon()}</button><button class="row-action" type="button" data-action="edit" data-id="${escapeHtml(vehicle.id)}" aria-label="Modifier ${escapeHtml(vehicle.name)}">${editIcon()}</button>`;
    return `<tr>
      <td><div class="car-cell"><span class="car-thumb ${tones[index % tones.length]}">${carIllustration()}</span><span class="car-info"><strong>${escapeHtml(vehicle.name)}</strong><span>${escapeHtml(vehicle.year || "—")} · ${escapeHtml(vehicle.plate || "Immatriculation —")}</span></span></div></td>
      <td class="cell-strong">${money.format(Number(vehicle.purchasePrice) || 0)}</td>
      <td class="cost-amount">${money.format(costs)}</td>
      <td class="cell-strong">${money.format(totalCost(vehicle))}</td>
      <td>${saleOrAsk > 0 ? money.format(saleOrAsk) : '<span class="cost-amount">Non défini</span>'}</td>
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
      const searchable = `${vehicle.name} ${vehicle.plate || ""} ${vehicle.year || ""}`.toLocaleLowerCase("fr");
      return matchesStatus && searchable.includes(query);
    });
  }

  function render() {
    const shown = filteredVehicles();
    elements.rows.innerHTML = shown.map(vehicleRow).join("");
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
    const invested = vehicles.filter(vehicle => vehicle.status !== "sold").reduce((sum, vehicle) => sum + totalCost(vehicle), 0);
    const revenue = sold.reduce((sum, vehicle) => sum + (Number(vehicle.salePrice) || 0), 0);
    const realizedProfit = sold.reduce((sum, vehicle) => sum + (Number(vehicle.salePrice) - totalCost(vehicle)), 0);
    document.querySelector("#stock-count").textContent = number.format(stock.length + prep.length);
    document.querySelector("#stock-foot").textContent = `${number.format(stock.length)} en stock · ${number.format(prep.length)} en préparation`;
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
    const max = Math.max(...values, 1);
    const total = values.reduce((sum, value) => sum + value, 0);
    document.querySelector("#chart-total").textContent = money.format(total);
    chart.classList.toggle("empty-chart", total === 0);
    const labels = [money.format(max), money.format(max * .66), money.format(max * .33), "0 €"];
    chart.innerHTML = `<div class="chart-y-labels">${labels.map(label => `<span>${escapeHtml(label)}</span>`).join("")}</div><div class="chart-plot">${months.map((month, index) => {
      const height = values[index] ? Math.max(4, values[index] / max * 100) : 2;
      return `<div class="chart-column"><div class="bar-wrap"><div class="chart-bar" style="height:${height}%"></div></div><span class="chart-month">${escapeHtml(month.label)}</span></div>`;
    }).join("")}</div>`;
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
    document.querySelector("#vehicle-name").value = vehicle?.name || "";
    document.querySelector("#vehicle-year").value = vehicle?.year || new Date().getFullYear();
    document.querySelector("#vehicle-plate").value = vehicle?.plate || "";
    document.querySelector("#purchase-price").value = vehicle?.purchasePrice ?? "";
    document.querySelector("#transport-cost").value = vehicle?.transportCost ?? 0;
    document.querySelector("#repair-cost").value = vehicle?.repairCost ?? 0;
    document.querySelector("#other-cost").value = vehicle?.otherCost ?? 0;
    document.querySelector("#asking-price").value = vehicle?.askingPrice ?? "";
    elements.status.value = mode === "sell" ? "sold" : (vehicle?.status || "stock");
    elements.salePrice.value = vehicle?.salePrice ?? "";
    document.querySelector("#dialog-title").textContent = mode === "sell" ? "Enregistrer la vente" : vehicle ? "Modifier le véhicule" : "Ajouter un véhicule";
    document.querySelector("#save-vehicle-button").textContent = mode === "sell" ? "Confirmer la vente" : vehicle ? "Enregistrer les modifications" : "Enregistrer le véhicule";
    elements.statusField.hidden = mode === "sell";
    elements.salePriceField.hidden = mode !== "sell" && elements.status.value !== "sold";
    elements.salePrice.required = elements.status.value === "sold";
    elements.form.dataset.mode = mode;
    updateCostPreview();
    elements.dialog.showModal();
    document.querySelector("#vehicle-name").focus();
  }

  function updateSaleField() {
    const visible = elements.status.value === "sold";
    elements.salePriceField.hidden = !visible;
    elements.salePrice.required = visible;
    if (!visible) elements.salePrice.value = "";
    updateCostPreview();
  }

  function updateCostPreview() {
    const cost = ["purchase-price", "transport-cost", "repair-cost", "other-cost"]
      .reduce((sum, id) => sum + (Number(document.getElementById(id).value) || 0), 0);
    const asking = Number(document.querySelector("#asking-price").value);
    document.querySelector("#cost-preview").textContent = money.format(cost);
    document.querySelector("#margin-preview").textContent = asking > 0 ? money.format(asking - cost) : "—";
    document.querySelector("#margin-preview").style.color = asking > 0 && asking < cost ? "#c34d4d" : "";
  }

  function saveVehicle(event) {
    event.preventDefault();
    elements.error.hidden = true;
    const formData = new FormData(elements.form);
    const existingId = formData.get("id") || document.querySelector("#vehicle-id").value;
    const status = elements.status.value;
    const data = {
      name: String(formData.get("name") || "").trim(),
      year: Number(formData.get("year")),
      plate: String(formData.get("plate") || "").trim().toUpperCase(),
      purchasePrice: Number(formData.get("purchasePrice")),
      transportCost: Number(formData.get("transportCost")) || 0,
      repairCost: Number(formData.get("repairCost")) || 0,
      otherCost: Number(formData.get("otherCost")) || 0,
      askingPrice: Number(formData.get("askingPrice")) || 0,
      status
    };
    const invalidCost = ["purchasePrice", "transportCost", "repairCost", "otherCost", "askingPrice"]
      .some(key => data[key] < 0 || !Number.isFinite(data[key]));
    if (!data.name || !Number.isInteger(data.year) || data.year < 1950 || data.year > new Date().getFullYear() + 1 || invalidCost) {
      elements.error.textContent = "Vérifiez le nom, l’année et les montants renseignés.";
      elements.error.hidden = false;
      return;
    }
    if (status === "sold") {
      const salePrice = Number(elements.salePrice.value);
      if (!Number.isFinite(salePrice) || salePrice <= 0) {
        elements.error.textContent = "Indiquez un prix de vente réel supérieur à 0 €.";
        elements.error.hidden = false;
        return;
      }
      data.salePrice = salePrice;
    }

    const existing = vehicles.find(vehicle => vehicle.id === document.querySelector("#vehicle-id").value);
    const vehicle = {
      ...data,
      id: existing?.id || (crypto.randomUUID ? crypto.randomUUID() : `vehicle-${Date.now()}-${Math.random().toString(16).slice(2)}`),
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
    const headers = ["Véhicule", "Année", "Immatriculation", "Achat (€)", "Transport (€)", "Réparations (€)", "Autres frais (€)", "Coût total (€)", "Prix de vente visé (€)", "Prix de vente réel (€)", "Marge (€)", "Statut"];
    const rows = filteredVehicles().map(vehicle => [
      vehicle.name, vehicle.year, vehicle.plate, vehicle.purchasePrice, vehicle.transportCost || 0,
      vehicle.repairCost || 0, vehicle.otherCost || 0, totalCost(vehicle), vehicle.askingPrice || 0,
      vehicle.salePrice || 0, profit(vehicle) ?? "", { stock: "En stock", prep: "En préparation", sold: "Vendu" }[vehicle.status]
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
  elements.form.addEventListener("submit", saveVehicle);
  elements.status.addEventListener("change", updateSaleField);
  ["purchase-price", "transport-cost", "repair-cost", "other-cost", "asking-price"].forEach(id => {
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
    document.querySelector("#sidebar").classList.remove("open");
  }));
  document.querySelector("#mobile-menu").addEventListener("click", () => document.querySelector("#sidebar").classList.toggle("open"));
  document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      elements.search.focus();
    }
  });
  elements.dialog.addEventListener("click", event => {
    if (event.target === elements.dialog) elements.dialog.close();
  });

  render();
})();
