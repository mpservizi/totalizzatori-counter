const MAX_COUNTER = 10_000_000;
const STORAGE_KEY = "totalizzatori-counter-data-v1";
const PRICE_STORAGE_KEY = "totalizzatori-counter-prices-v1";
const DAILY_TOTALS_KEY = "totalizzatori-daily-totals-v1";
const FUELS = ["SSP", "Gasolio", "GPL"];
const FUEL_LABELS = { SSP: "Petrol", Gasolio: "Diesel", GPL: "LPG" };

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

const TEST_DATA = {
  prices: {
    SSP: "1.859",
    Gasolio: "1.739",
    GPL: "0.759",
  },
  counters: {
    "ssp-1": { before: "1234260", after: "1234760" },
    "ssp-2": { before: "2345600", after: "2345900" },
    "gasolio-1": { before: "3456000", after: "3456780" },
    "gasolio-2": { before: "4567000", after: "4567450" },
    "gasolio-3": { before: "5678000", after: "5678110" },
    "gasolio-4": { before: "6789000", after: "6789660" },
    "gpl-1": { before: "1230000", after: "1230450" },
    "gpl-2": { before: "2340000", after: "2340750" },
  },
};

const dom = {
  pumpGrid: document.querySelector("#pumpCards"),
  pumpTemplate: document.querySelector("#pumpCardTemplate"),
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
  fakeDataButton: document.querySelector("#fakeDataButton"),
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
  dom.saveButton.textContent = "Saved";
  setTimeout(() => {
    dom.saveButton.textContent = "Save";
  }, 900);
});

dom.resetButton.addEventListener("click", () => {
  if (!window.confirm("Clear all counters and prices?")) return;
  state = createInitialState();
  prices = createInitialPrices();
  persistAndRender();
});

dom.fakeDataButton.addEventListener("click", () => {
  if (
    !window.confirm("Replace current counters and prices with demo values?")
  ) {
    return;
  }
  state = Object.fromEntries(
    pumps.map((pump) => [pump.id, { ...TEST_DATA.counters[pump.id] }]),
  );
  prices = { ...TEST_DATA.prices };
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
    input.value = sanitizePrice(prices[fuel] ?? "");
  }
}

function renderFuelCopyButtons() {
  renderFuelCopySection(dom.copyByFuelBefore, "before", "after");
  renderFuelCopySection(dom.copyByFuelAfter, "after", "before");
}

function renderFuelCopySection(container, fromField, toField) {
  if (!container) return;

  const directionLabel = `${capitalizeField(fromField)} to ${capitalizeField(toField)}`;
  container.innerHTML = FUELS.map((fuel) => {
    return `
      <button
        class="btn btn-outline btn-mini fuel-copy"
        type="button"
        data-action="copy-fuel"
        data-fuel="${fuel}"
        data-from="${fromField}"
        data-to="${toField}"
        aria-label="${fuel}: ${directionLabel}"
        title="${fuel}: ${directionLabel}"
      >
        ${fuel}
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
  return field === "before" ? "Start" : "End";
}

function renderPumpTables() {
  dom.pumpGrid.innerHTML = "";

  for (const pump of pumps) {
    const card = dom.pumpTemplate.content.firstElementChild.cloneNode(true);
    card.dataset.pumpId = pump.id;
    card.querySelector(".pump-name").textContent = `P${pump.name}`;

    const badge = card.querySelector(".fuel-type");
    badge.textContent = FUEL_LABELS[pump.fuel];
    badge.classList.add(pump.fuel.toLowerCase());

    for (const field of ["before", "after"]) {
      const input = card.querySelector(`.${field}`);
      input.value = state[pump.id]?.[field] ?? "";
      input.addEventListener("input", (event) => {
        handleInput(pump.id, field, event.target.value);
      });
    }

    card
      .querySelector(".copy-before-to-after")
      .addEventListener("click", () => {
        copyPumpCounter(pump.id, "before", "after");
      });
    card
      .querySelector(".copy-after-to-before")
      .addEventListener("click", () => {
        copyPumpCounter(pump.id, "after", "before");
      });

    updateResultCell(
      card,
      calculateLiters(state[pump.id]?.before, state[pump.id]?.after),
    );
    dom.pumpGrid.appendChild(card);
  }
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

  const card = dom.pumpGrid.querySelector(`[data-pump-id="${pumpId}"]`);
  if (!card) return;

  const input = card.querySelector(`.${field}`);
  if (input.value !== cleanValue) {
    input.value = cleanValue;
  }

  const result = calculateLiters(state[pumpId].before, state[pumpId].after);
  updateResultCell(card, result);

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
    return { liters: 0, note: "", noteClass: "" };
  }

  const before = Number.parseInt(beforeRaw, 10);
  const after = Number.parseInt(afterRaw, 10);

  if (Number.isNaN(before) || Number.isNaN(after)) {
    return { liters: 0, note: "Invalid", noteClass: "error" };
  }

  if (before > 9_999_999 || after > 9_999_999) {
    return { liters: 0, note: "Max 7 digits", noteClass: "error" };
  }

  if (after >= before) {
    return { liters: after - before, note: "", noteClass: "" };
  }

  // If after is lower than before, assume one rollover of the 7-digit counter.
  const liters = MAX_COUNTER - before + after;
  return { liters, note: "Rollover", noteClass: "rollover" };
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

  return decimal ? `${whole}.${decimal}` : `${whole}.`;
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

  litersCell.textContent = String(result.liters);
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
    totals[fuel].amount =
      Math.round(
        (totals[fuel].liters * totals[fuel].price + Number.EPSILON) * 100,
      ) / 100;
  }

  const rows = Object.entries(totals)
    .map(([fuel, item]) => {
      const formula = `${FUEL_LABELS[fuel]}: ${formatNumber(item.liters)} L × €${formatUnitPriceFormula(item.price)} = €${formatAmountFormula(item.amount)}`;
      return `
        <tr>
          <td class="money" data-label="Summary" colspan="4">${formula}</td>
        </tr>
      `;
    })
    .join("");

  const grandLiters =
    totals.SSP.liters + totals.Gasolio.liters + totals.GPL.liters;
  const grandAmount =
    totals.SSP.amount + totals.Gasolio.amount + totals.GPL.amount;

  saveDailyTotals({ fuels: totals, grandLiters, grandAmount });

  const totalsRow = `
    <tr class="totals-row">
      <td class="money" data-label="Total" colspan="4">${formatNumber(grandLiters)} L · €${formatAmountFormula(grandAmount)}</td>
    </tr>
  `;

  dom.summaryGrid.innerHTML = `
    <div class="table-wrap">
      <table class="summary-table responsive-table">
        <thead>
          <tr>
            <th>Fuel · litres · amount</th>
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
  return new Intl.NumberFormat("en-GB").format(value || 0);
}

function formatUnitPriceFormula(value) {
  const numeric = Number(value || 0);
  return numeric.toFixed(3);
}

function formatAmountFormula(value) {
  const numeric = Number(value || 0);
  return numeric.toLocaleString("en-GB", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function saveDailyTotals(totals) {
  localStorage.setItem(DAILY_TOTALS_KEY, JSON.stringify(totals));
}
