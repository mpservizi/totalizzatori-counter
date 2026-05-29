const MAX_COUNTER = 10_000_000;
const STORAGE_KEY = "totalizzatori-counter-data-v1";
const PRICE_STORAGE_KEY = "totalizzatori-counter-prices-v1";
const DAILY_TOTALS_KEY = "totalizzatori-daily-totals-v1";
const FUELS = ["SSP", "Gasolio", "GPL"];

const pumps = [
  { id: "ssp-1", name: "1", fuel: "SSP" },
  { id: "ssp-2", name: "2", fuel: "SSP" },
  { id: "gasolio-1", name: "3", fuel: "Gasolio" },
  { id: "gasolio-2", name: "4", fuel: "Gasolio" },
  { id: "gasolio-3", name: "5", fuel: "Gasolio" },
  { id: "gasolio-4", name: "6", fuel: "Gasolio" },
  { id: "gpl-1", name: "7", fuel: "GPL" },
  { id: "gpl-2", name: "8", fuel: "GPL" },
];

const dom = {
  beforeBody: document.querySelector("#pumpsBeforeBody"),
  afterBody: document.querySelector("#pumpsAfterBody"),
  beforeTemplate: document.querySelector("#pumpBeforeRowTemplate"),
  afterTemplate: document.querySelector("#pumpAfterRowTemplate"),
  copyByFuelBefore: document.querySelector("#copyByFuelBefore"),
  copyByFuelAfter: document.querySelector("#copyByFuelAfter"),
  summaryGrid: document.querySelector("#summaryGrid"),
  priceInputs: {
    SSP: document.querySelector("#price-ssp"),
    Gasolio: document.querySelector("#price-gasolio"),
    GPL: document.querySelector("#price-gpl"),
  },
  saveButton: document.querySelector("#saveButton"),
  resetButton: document.querySelector("#resetButton"),
};

let state = loadSavedState();
let prices = loadSavedPrices();

renderFuelCopyButtons();
renderPumpTables();
setupPriceInputs();
renderSummary();

dom.saveButton.addEventListener("click", () => {
  saveState(state);
  savePrices(prices);
  dom.saveButton.textContent = "Salvato";
  setTimeout(() => {
    dom.saveButton.textContent = "Salva dati";
  }, 900);
});

dom.resetButton.addEventListener("click", () => {
  state = createInitialState();
  prices = createInitialPrices();
  persistAndRender();
});

function createInitialState() {
  return pumps.reduce((acc, pump) => {
    acc[pump.id] = { before: "", after: "" };
    return acc;
  }, {});
}

function createInitialPrices() {
  return {
    SSP: "",
    Gasolio: "",
    GPL: "",
  };
}

function loadSavedState() {
  const fallback = createInitialState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    for (const pump of pumps) {
      if (!parsed[pump.id]) {
        parsed[pump.id] = { before: "", after: "" };
      } else {
        const row = parsed[pump.id];
        parsed[pump.id] = {
          // Backward compatibility for previous saved keys.
          before: row.before ?? row.morning ?? "",
          after: row.after ?? row.evening ?? "",
        };
      }
    }
    return parsed;
  } catch {
    return fallback;
  }
}

function saveState(nextState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
}

function loadSavedPrices() {
  const fallback = createInitialPrices();
  try {
    const raw = localStorage.getItem(PRICE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      SSP: parsed.SSP ?? "",
      Gasolio: parsed.Gasolio ?? "",
      GPL: parsed.GPL ?? "",
    };
  } catch {
    return fallback;
  }
}

function savePrices(nextPrices) {
  localStorage.setItem(PRICE_STORAGE_KEY, JSON.stringify(nextPrices));
}

function persistAndRender() {
  saveState(state);
  savePrices(prices);
  renderPriceInputs();
  renderPumpTables();
  renderSummary();
}

function persistCountersAndRender() {
  saveState(state);
  renderPumpTables();
  renderSummary();
}

function setupPriceInputs() {
  renderPriceInputs();
  for (const [fuel, input] of Object.entries(dom.priceInputs)) {
    if (!input) continue;
    input.addEventListener("input", (event) => {
      handlePriceInput(fuel, event.target.value);
    });
  }
}

function renderPriceInputs() {
  for (const [fuel, input] of Object.entries(dom.priceInputs)) {
    if (!input) continue;
    input.value = prices[fuel] ?? "";
  }
}

function renderFuelCopyButtons() {
  renderFuelCopySection(dom.copyByFuelBefore, "before", "after");
  renderFuelCopySection(dom.copyByFuelAfter, "after", "before");
}

function renderFuelCopySection(container, fromField, toField) {
  if (!container) return;

  const directionLabel = `${capitalizeField(fromField)} -> ${capitalizeField(toField)}`;
  container.innerHTML = FUELS.map((fuel) => {
    return `
      <button
        class="btn btn-outline btn-mini"
        type="button"
        data-action="copy-fuel"
        data-fuel="${fuel}"
        data-from="${fromField}"
        data-to="${toField}"
      >
        ${fuel}: ${directionLabel}
      </button>
    `;
  }).join("");

  container.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action='copy-fuel']");
    if (!button) return;
    copyFuelCounters(
      button.dataset.fuel,
      button.dataset.from,
      button.dataset.to,
    );
  });
}

function capitalizeField(field) {
  return field === "before" ? "Prima" : "Dopo";
}

function renderPumpTables() {
  dom.beforeBody.innerHTML = "";
  dom.afterBody.innerHTML = "";

  for (const pump of pumps) {
    const beforeRow = buildBeforeRow(pump);
    const afterRow = buildAfterRow(pump);
    dom.beforeBody.appendChild(beforeRow);
    dom.afterBody.appendChild(afterRow);
  }
}

function buildBeforeRow(pump) {
  const row = dom.beforeTemplate.content.firstElementChild.cloneNode(true);
  row.dataset.pumpId = pump.id;

  row.querySelector(".pump-name").textContent = pump.name;

  const badge = row.querySelector(".fuel-type");
  badge.textContent = pump.fuel;
  badge.classList.add(pump.fuel.toLowerCase());

  const beforeInput = row.querySelector(".before");
  beforeInput.value = state[pump.id]?.before ?? "";
  beforeInput.addEventListener("input", (event) => {
    handleInput(pump.id, "before", event.target.value);
  });

  const copyButton = row.querySelector(".copy-before-to-after");
  copyButton.addEventListener("click", () => {
    copyPumpCounter(pump.id, "before", "after");
  });

  return row;
}

function buildAfterRow(pump) {
  const row = dom.afterTemplate.content.firstElementChild.cloneNode(true);
  row.dataset.pumpId = pump.id;

  row.querySelector(".pump-name").textContent = pump.name;

  const badge = row.querySelector(".fuel-type");
  badge.textContent = pump.fuel;
  badge.classList.add(pump.fuel.toLowerCase());

  const afterInput = row.querySelector(".after");
  afterInput.value = state[pump.id]?.after ?? "";
  afterInput.addEventListener("input", (event) => {
    handleInput(pump.id, "after", event.target.value);
  });

  const copyButton = row.querySelector(".copy-after-to-before");
  copyButton.addEventListener("click", () => {
    copyPumpCounter(pump.id, "after", "before");
  });

  const result = calculateLiters(state[pump.id]?.before, state[pump.id]?.after);
  updateResultCell(row, result);

  return row;
}

function copyPumpCounter(pumpId, fromField, toField) {
  state[pumpId][toField] = state[pumpId][fromField] || "";
  persistCountersAndRender();
}

function copyFuelCounters(fuel, fromField, toField) {
  for (const pump of pumps) {
    if (pump.fuel !== fuel) continue;
    state[pump.id][toField] = state[pump.id][fromField] || "";
  }
  persistCountersAndRender();
}

function sanitizeCounter(value) {
  return String(value || "")
    .replace(/\D/g, "")
    .slice(0, 7);
}

function handleInput(pumpId, field, rawValue) {
  const cleanValue = sanitizeCounter(rawValue);
  state[pumpId][field] = cleanValue;

  const body = field === "before" ? dom.beforeBody : dom.afterBody;
  const row = body.querySelector(`tr[data-pump-id="${pumpId}"]`);
  if (!row) return;

  const input = row.querySelector(`.${field}`);
  if (input.value !== cleanValue) {
    input.value = cleanValue;
  }

  const result = calculateLiters(state[pumpId].before, state[pumpId].after);
  const afterRow = dom.afterBody.querySelector(`tr[data-pump-id="${pumpId}"]`);
  if (afterRow) {
    updateResultCell(afterRow, result);
  }

  saveState(state);
  renderSummary();
}

function handlePriceInput(fuel, rawValue) {
  const cleanValue = sanitizePrice(rawValue);
  prices[fuel] = cleanValue;

  const input = dom.priceInputs[fuel];
  if (input && input.value !== cleanValue) {
    input.value = cleanValue;
  }

  renderSummary();
}

function calculateLiters(beforeRaw, afterRaw) {
  if (!beforeRaw || !afterRaw) {
    return { liters: 0, note: "-", noteClass: "" };
  }

  const before = Number.parseInt(beforeRaw, 10);
  const after = Number.parseInt(afterRaw, 10);

  if (Number.isNaN(before) || Number.isNaN(after)) {
    return { liters: 0, note: "Valori non validi", noteClass: "error" };
  }

  if (before > 9_999_999 || after > 9_999_999) {
    return { liters: 0, note: "Max 7 cifre", noteClass: "error" };
  }

  if (after >= before) {
    return { liters: after - before, note: "OK", noteClass: "" };
  }

  // If after is lower than before, assume one rollover of the 7-digit counter.
  const liters = MAX_COUNTER - before + after;
  return { liters, note: "Error", noteClass: "rollover" };
}

function sanitizePrice(value) {
  const stripped = String(value || "").replace(/[^\d.,]/g, "");
  const separatorIndex = stripped.search(/[.,]/);

  if (separatorIndex === -1) {
    return stripped;
  }

  const whole = stripped.slice(0, separatorIndex).replace(/[.,]/g, "");
  const decimal = stripped
    .slice(separatorIndex + 1)
    .replace(/[.,]/g, "")
    .slice(0, 3);

  return decimal ? `${whole},${decimal}` : `${whole},`;
}

function parsePrice(value) {
  if (!value) return 0;
  const normalized = String(value).replace(",", ".");
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

function updateResultCell(row, result) {
  const litersCell = row.querySelector(".liters");
  const noteCell = row.querySelector(".note");

  litersCell.textContent = formatNumber(result.liters);
  noteCell.textContent = result.note;

  noteCell.classList.remove("rollover", "error");
  if (result.noteClass) {
    noteCell.classList.add(result.noteClass);
  }
}

function renderSummary() {
  const totals = {
    SSP: { liters: 0, amount: 0, price: parsePrice(prices.SSP) },
    Gasolio: { liters: 0, amount: 0, price: parsePrice(prices.Gasolio) },
    GPL: { liters: 0, amount: 0, price: parsePrice(prices.GPL) },
  };

  for (const pump of pumps) {
    const result = calculateLiters(
      state[pump.id]?.before,
      state[pump.id]?.after,
    );
    totals[pump.fuel].liters += result.liters;
  }

  for (const fuel of Object.keys(totals)) {
    totals[fuel].amount = totals[fuel].liters * totals[fuel].price;
  }

  const rows = Object.entries(totals)
    .map(([fuel, item]) => {
      const formula = `${fuel} = ${formatNumber(item.liters)} (L) * ${formatUnitPriceFormula(item.price)} = ${formatAmountFormula(item.amount)}€`;
      return `
        <tr>
          <td class="money" data-label="Formula" colspan="4">${formula}</td>
        </tr>
      `;
    })
    .join("");

  const grandLiters =
    totals.SSP.liters + totals.Gasolio.liters + totals.GPL.liters;
  const grandAmount =
    totals.SSP.amount + totals.Gasolio.amount + totals.GPL.amount;

  saveDailyTotals({ grandLiters, grandAmount });

  const totalsRow = `
    <tr class="totals-row">
      <td class="money" data-label="Totali" colspan="4">Totali = ${formatNumber(grandLiters)} (L) = ${formatAmountFormula(grandAmount)}€</td>
    </tr>
  `;

  dom.summaryGrid.innerHTML = `
    <div class="table-wrap">
      <table class="summary-table responsive-table">
        <thead>
          <tr>
            <th>Formula</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
          ${totalsRow}
        </tbody>
      </table>
    </div>
  `;
}

function formatNumber(value) {
  return new Intl.NumberFormat("it-IT").format(value || 0);
}

function formatUnitPriceFormula(value) {
  const numeric = Number(value || 0);
  return numeric.toFixed(3);
}

function formatAmountFormula(value) {
  const numeric = Number(value || 0);
  return numeric.toLocaleString("it-IT", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function saveDailyTotals(totals) {
  localStorage.setItem(DAILY_TOTALS_KEY, JSON.stringify(totals));
}
