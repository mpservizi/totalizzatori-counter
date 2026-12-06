const DAILY_TOTALS_KEY = "totalizzatori-daily-totals-v1";
const CLOSING_PAYMENTS_KEY = "chiusura-payments-v1";
const CLOSING_EXTRA_KEY = "chiusura-extra-v1";
const CLOSING_PRODUCT_TOTALS_KEY = "chiusura-product-totals-v1";
const COUNTER_STORAGE_KEY = "totalizzatori-counter-data-v1";
const PRICE_STORAGE_KEY = "totalizzatori-counter-prices-v1";
const MAX_COUNTER = 10_000_000;
const FUELS = ["SSP", "Gasolio", "GPL"];
const PUMP_FUELS = [
  { id: "ssp-1", fuel: "SSP" },
  { id: "ssp-2", fuel: "SSP" },
  { id: "gasolio-1", fuel: "Gasolio" },
  { id: "gasolio-2", fuel: "Gasolio" },
  { id: "gasolio-3", fuel: "Gasolio" },
  { id: "gasolio-4", fuel: "Gasolio" },
  { id: "gpl-1", fuel: "GPL" },
  { id: "gpl-2", fuel: "GPL" },
];

const dom = {
  fuelRows: Array.from(document.querySelectorAll("[data-fuel-row]")),
  amount: document.querySelector("#closingAmount"),
  selfServiceOpt1Input: document.querySelector("#selfServiceOpt1Input"),
  selfServiceOpt2Input: document.querySelector("#selfServiceOpt2Input"),
  operatorCash1Input: document.querySelector("#operatorCash1Input"),
  operatorCash2Input: document.querySelector("#operatorCash2Input"),
  coinGivenInput: document.querySelector("#coinGivenInput"),
  coinReceivedInput: document.querySelector("#coinReceivedInput"),
  bna1Input: document.querySelector("#bna1Input"),
  bna2Input: document.querySelector("#bna2Input"),
  digitalPaymentsTotal: document.querySelector("#digitalPaymentsTotal"),
  cashPaymentsTotal: document.querySelector("#cashPaymentsTotal"),
  cashPaymentsFormula: document.querySelector("#cashPaymentsFormula"),
  bnaTotal: document.querySelector("#bnaTotal"),
  bnaFormula: document.querySelector("#bnaFormula"),
  dailyCashTotal: document.querySelector("#dailyCashTotal"),
  dailyCashTotalFormula: document.querySelector("#dailyCashTotalFormula"),
  paymentReconciliation: document.querySelector("#paymentReconciliation"),
  paymentReconciliationFormula: document.querySelector(
    "#paymentReconciliationFormula",
  ),
  paymentRows: Array.from(document.querySelectorAll("[data-payment-row]")),
};

const computedFuelTotals = loadDailyTotals();
let closingFuelValues = loadClosingFuelValues(computedFuelTotals);
let dailyTotals = createInitialDailyTotals();

setupClosingFuelInputs();
renderClosingTotals();
setupPaymentsTable();
setupExtraFields();

function setupClosingFuelInputs() {
  for (const row of dom.fuelRows) {
    const fuel = row.dataset.fuelRow;
    for (const input of row.querySelectorAll(".closing-product-input")) {
      const field = input.dataset.field;
      input.value = closingFuelValues[fuel][field];
      input.addEventListener("input", () => {
        input.value = sanitizeProductValue(input.value);
        closingFuelValues[fuel][field] = input.value;
        saveClosingFuelValues(computedFuelTotals, closingFuelValues);
        renderClosingTotals();
        renderPaymentTotals();
      });
    }
  }
}

function renderClosingTotals() {
  const fuels = {};
  for (const row of dom.fuelRows) {
    const fuel = row.dataset.fuelRow;
    const liters = parseProductValue(closingFuelValues[fuel].liters);
    const price = parseProductValue(closingFuelValues[fuel].price);
    const amount = roundAmount(liters * price);

    fuels[fuel] = { liters, price, amount };
    row.querySelector(".product-amount").textContent =
      `€${formatNumber(amount, 2)}`;
  }

  dailyTotals = {
    fuels,
    grandAmount: FUELS.reduce((total, fuel) => total + fuels[fuel].amount, 0),
  };
  dom.amount.textContent = `€${formatNumber(dailyTotals.grandAmount, 2)}`;
}

function createInitialDailyTotals() {
  return {
    fuels: Object.fromEntries(
      FUELS.map((fuel) => [fuel, { liters: 0, price: 0, amount: 0 }]),
    ),
    grandAmount: 0,
  };
}

function createDefaultClosingFuelValues(sourceTotals) {
  return Object.fromEntries(
    FUELS.map((fuel) => [
      fuel,
      {
        liters: String(sourceTotals.fuels[fuel].liters),
        price: Number(sourceTotals.fuels[fuel].price || 0).toFixed(3),
      },
    ]),
  );
}

function loadClosingFuelValues(sourceTotals) {
  const fallback = createDefaultClosingFuelValues(sourceTotals);

  try {
    const raw = localStorage.getItem(CLOSING_PRODUCT_TOTALS_KEY);
    if (!raw) {
      saveClosingFuelValues(sourceTotals, fallback);
      return fallback;
    }

    const saved = JSON.parse(raw);
    if (!hasSameSourceTotals(saved.source, sourceTotals)) {
      saveClosingFuelValues(sourceTotals, fallback);
      return fallback;
    }

    return Object.fromEntries(
      FUELS.map((fuel) => [
        fuel,
        {
          liters: sanitizeProductValue(
            saved.values?.[fuel]?.liters ?? fallback[fuel].liters,
          ),
          price: sanitizeProductValue(
            saved.values?.[fuel]?.price ?? fallback[fuel].price,
          ),
        },
      ]),
    );
  } catch {
    return fallback;
  }
}

function hasSameSourceTotals(savedSource, sourceTotals) {
  return FUELS.every(
    (fuel) =>
      Number(savedSource?.[fuel]?.liters) ===
        sourceTotals.fuels[fuel].liters &&
      Number(savedSource?.[fuel]?.price) === sourceTotals.fuels[fuel].price,
  );
}

function saveClosingFuelValues(sourceTotals, values) {
  localStorage.setItem(
    CLOSING_PRODUCT_TOTALS_KEY,
    JSON.stringify({ source: sourceTotals.fuels, values }),
  );
}

function loadDailyTotals() {
  const fallback = createInitialDailyTotals();

  try {
    const raw = localStorage.getItem(DAILY_TOTALS_KEY);
    if (!raw) return rebuildTotalsFromSavedCounters() ?? fallback;

    const parsed = JSON.parse(raw);
    if (!parsed.fuels) {
      return rebuildTotalsFromSavedCounters() ?? {
        ...fallback,
        grandAmount: Number(parsed.grandAmount) || 0,
      };
    }

    return {
      fuels: Object.fromEntries(
        FUELS.map((fuel) => {
          const item = parsed.fuels?.[fuel] ?? {};
          return [
            fuel,
            {
              liters: Number(item.liters) || 0,
              price: Number(item.price) || 0,
              amount: Number(item.amount) || 0,
            },
          ];
        }),
      ),
      grandAmount: Number(parsed.grandAmount) || 0,
    };
  } catch {
    return fallback;
  }
}

function rebuildTotalsFromSavedCounters() {
  const rawCounters = localStorage.getItem(COUNTER_STORAGE_KEY);
  if (!rawCounters) return null;

  const counters = JSON.parse(rawCounters);
  const rawPrices = localStorage.getItem(PRICE_STORAGE_KEY);
  const prices = rawPrices ? JSON.parse(rawPrices) : {};
  const totals = createInitialDailyTotals();

  for (const pump of PUMP_FUELS) {
    const row = counters[pump.id] ?? {};
    const before = row.before ?? row.morning ?? "";
    const after = row.after ?? row.evening ?? "";
    totals.fuels[pump.fuel].liters += calculateStoredLiters(before, after);
  }

  for (const fuel of FUELS) {
    totals.fuels[fuel].price = parseProductValue(prices[fuel]);
    totals.fuels[fuel].amount = roundAmount(
      totals.fuels[fuel].liters * totals.fuels[fuel].price,
    );
    totals.grandAmount += totals.fuels[fuel].amount;
  }

  return totals;
}

function calculateStoredLiters(beforeRaw, afterRaw) {
  if (beforeRaw === "" || beforeRaw == null || afterRaw === "" || afterRaw == null) {
    return 0;
  }

  const before = Number.parseInt(beforeRaw, 10);
  const after = Number.parseInt(afterRaw, 10);
  if (
    Number.isNaN(before) ||
    Number.isNaN(after) ||
    before > 9_999_999 ||
    after > 9_999_999
  ) {
    return 0;
  }

  return after >= before ? after - before : MAX_COUNTER - before + after;
}

function sanitizeProductValue(value) {
  const stripped = String(value ?? "").replace(/[^\d.,]/g, "");
  const separatorIndex = stripped.search(/[.,]/);
  if (separatorIndex === -1) return stripped;

  const whole = stripped.slice(0, separatorIndex).replace(/[.,]/g, "");
  const decimal = stripped
    .slice(separatorIndex + 1)
    .replace(/[.,]/g, "")
    .slice(0, 3);

  return decimal ? `${whole}.${decimal}` : `${whole}.`;
}

function parseProductValue(value) {
  const parsed = Number.parseFloat(String(value || "").replace(",", "."));
  return Number.isFinite(parsed) ? parsed : 0;
}

function roundAmount(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function setupPaymentsTable() {
  const saved = loadPaymentsState();

  for (const row of dom.paymentRows) {
    const rowKey = row.dataset.paymentRow;
    const indoorInput = row.querySelector(".indoor");
    const outdoorInput = row.querySelector(".outdoor");

    if (!indoorInput || !outdoorInput) continue;

    indoorInput.value = sanitizeMoneyInput(saved[rowKey]?.indoor ?? "");
    outdoorInput.value = sanitizeMoneyInput(saved[rowKey]?.outdoor ?? "");

    indoorInput.addEventListener("input", () => {
      indoorInput.value = sanitizeMoneyInput(indoorInput.value);
      updatePaymentsStateAndRender();
    });

    outdoorInput.addEventListener("input", () => {
      outdoorInput.value = sanitizeMoneyInput(outdoorInput.value);
      updatePaymentsStateAndRender();
    });
  }

  renderPaymentTotals();
}

function setupExtraFields() {
  const extra = loadExtraState();
  const extraInputs = [
    [dom.selfServiceOpt1Input, "selfServiceOpt1"],
    [dom.selfServiceOpt2Input, "selfServiceOpt2"],
    [dom.operatorCash1Input, "operatorCash1"],
    [dom.operatorCash2Input, "operatorCash2"],
    [dom.coinGivenInput, "coinGiven"],
    [dom.coinReceivedInput, "coinReceived"],
    [dom.bna1Input, "bna1"],
    [dom.bna2Input, "bna2"],
  ];

  for (const [input, key] of extraInputs) {
    if (!input) continue;

    input.value = sanitizeMoneyInput(extra[key] ?? "");
    input.addEventListener("input", () => {
      input.value = sanitizeMoneyInput(input.value);
      saveExtraState({
        selfServiceOpt1: dom.selfServiceOpt1Input?.value ?? "",
        selfServiceOpt2: dom.selfServiceOpt2Input?.value ?? "",
        operatorCash1: dom.operatorCash1Input?.value ?? "",
        operatorCash2: dom.operatorCash2Input?.value ?? "",
        coinGiven: dom.coinGivenInput?.value ?? "",
        coinReceived: dom.coinReceivedInput?.value ?? "",
        bna1: dom.bna1Input?.value ?? "",
        bna2: dom.bna2Input?.value ?? "",
      });
      renderPaymentTotals();
    });
  }

  renderPaymentTotals();
}

function updatePaymentsStateAndRender() {
  const nextState = {};

  for (const row of dom.paymentRows) {
    const rowKey = row.dataset.paymentRow;
    const indoorInput = row.querySelector(".indoor");
    const outdoorInput = row.querySelector(".outdoor");

    nextState[rowKey] = {
      indoor: indoorInput?.value ?? "",
      outdoor: outdoorInput?.value ?? "",
    };
  }

  localStorage.setItem(CLOSING_PAYMENTS_KEY, JSON.stringify(nextState));
  renderPaymentTotals();
}

function renderPaymentTotals() {
  const rowTotals = {};

  for (const row of dom.paymentRows) {
    const rowKey = row.dataset.paymentRow;
    const indoorInput = row.querySelector(".indoor");
    const outdoorInput = row.querySelector(".outdoor");
    const totalCell = row.querySelector(".row-total");

    const indoor = parseAmountInput(indoorInput?.value);
    const outdoor = parseAmountInput(outdoorInput?.value);
    const total = indoor + outdoor;
    rowTotals[rowKey] = total;

    if (totalCell) {
      totalCell.textContent = `€${formatAmount(total)}`;
    }
  }

  const selfServiceOpt1 = parseAmountInput(dom.selfServiceOpt1Input?.value);
  const selfServiceOpt2 = parseAmountInput(dom.selfServiceOpt2Input?.value);
  const operatorCash1 = parseAmountInput(dom.operatorCash1Input?.value);
  const operatorCash2 = parseAmountInput(dom.operatorCash2Input?.value);
  const coinGiven = parseAmountInput(dom.coinGivenInput?.value);
  const coinReceived = parseAmountInput(dom.coinReceivedInput?.value);
  const bna1 = parseAmountInput(dom.bna1Input?.value);
  const bna2 = parseAmountInput(dom.bna2Input?.value);
  const totalCarte = rowTotals.carte || 0;
  const totalContoLocale = rowTotals["conto-locale"] || 0;
  const digitalTotal = roundAmount(totalCarte + totalContoLocale);
  const cashTotal = roundAmount(
    selfServiceOpt1 +
      selfServiceOpt2 +
      operatorCash1 +
      operatorCash2 +
      coinReceived -
      coinGiven,
  );
  const bnaTotal = roundAmount(bna1 + bna2);
  const dailyCashTotal = roundAmount(cashTotal + bnaTotal);
  const reconciliation = roundAmount(
    dailyTotals.grandAmount - digitalTotal - cashTotal,
  );

  dom.digitalPaymentsTotal.textContent = `€${formatAmount(digitalTotal)}`;
  dom.cashPaymentsTotal.textContent = `€${formatAmount(cashTotal)}`;
  dom.cashPaymentsFormula.textContent =
    `${formatAmount(selfServiceOpt1)} + ${formatAmount(selfServiceOpt2)} + ` +
    `${formatAmount(operatorCash1)} + ${formatAmount(operatorCash2)} + ` +
    `${formatAmount(coinReceived)} - ` +
    `${formatAmount(coinGiven)} = ${formatAmount(cashTotal)}`;
  dom.bnaTotal.textContent = `€${formatAmount(bnaTotal)}`;
  dom.bnaFormula.textContent =
    `${formatAmount(bna1)} + ${formatAmount(bna2)} = ${formatAmount(bnaTotal)}`;
  dom.dailyCashTotal.textContent = `€${formatAmount(dailyCashTotal)}`;
  dom.dailyCashTotalFormula.textContent =
    `${formatAmount(cashTotal)} + ${formatAmount(bnaTotal)} = ` +
    `${formatAmount(dailyCashTotal)}`;
  dom.paymentReconciliation.textContent = `€${formatAmount(reconciliation)}`;
  dom.paymentReconciliationFormula.textContent =
    `${formatAmount(dailyTotals.grandAmount)} - ${formatAmount(digitalTotal)} - ` +
    `${formatAmount(cashTotal)} = ${formatAmount(reconciliation)}`;
}

function loadPaymentsState() {
  const fallback = {
    carte: { indoor: "", outdoor: "" },
    "conto-locale": { indoor: "", outdoor: "" },
  };

  try {
    const raw = localStorage.getItem(CLOSING_PAYMENTS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);

    return {
      carte: {
        indoor: parsed.carte?.indoor ?? "",
        outdoor: parsed.carte?.outdoor ?? "",
      },
      "conto-locale": {
        indoor: parsed["conto-locale"]?.indoor ?? "",
        outdoor: parsed["conto-locale"]?.outdoor ?? "",
      },
    };
  } catch {
    return fallback;
  }
}

function loadExtraState() {
  const fallback = {
    selfServiceOpt1: "",
    selfServiceOpt2: "",
    operatorCash1: "",
    operatorCash2: "",
    coinGiven: "",
    coinReceived: "",
    bna1: "",
    bna2: "",
  };

  try {
    const raw = localStorage.getItem(CLOSING_EXTRA_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);

    return {
      selfServiceOpt1: parsed.selfServiceOpt1 ?? parsed.bna ?? "",
      selfServiceOpt2: parsed.selfServiceOpt2 ?? "",
      operatorCash1: parsed.operatorCash1 ?? parsed.operatorCash ?? "",
      operatorCash2: parsed.operatorCash2 ?? "",
      coinGiven: parsed.coinGiven ?? "",
      coinReceived: parsed.coinReceived ?? parsed.coinBalance ?? "",
      bna1: parsed.bna1 ?? "",
      bna2: parsed.bna2 ?? "",
    };
  } catch {
    return fallback;
  }
}

function saveExtraState(nextState) {
  localStorage.setItem(CLOSING_EXTRA_KEY, JSON.stringify(nextState));
}

function sanitizeMoneyInput(value) {
  const stripped = String(value || "").replace(/[^\d.,]/g, "");
  const separatorIndex = stripped.search(/[.,]/);

  if (separatorIndex === -1) {
    return stripped;
  }

  const whole = stripped.slice(0, separatorIndex).replace(/[.,]/g, "");
  const decimal = stripped
    .slice(separatorIndex + 1)
    .replace(/[.,]/g, "")
    .slice(0, 2);

  return decimal ? `${whole}.${decimal}` : `${whole}.`;
}

function parseAmountInput(value) {
  if (!value) return 0;
  const normalized = String(value).replace(",", ".");
  const numeric = Number.parseFloat(normalized);
  return Number.isFinite(numeric) ? numeric : 0;
}

function formatNumber(value, fractionDigits) {
  return Number(value || 0).toLocaleString("en-GB", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
}

function formatAmount(value) {
  return Number(value || 0).toLocaleString("en-GB", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
