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
  bnaInput: document.querySelector("#bnaInput"),
  operatorCashInput: document.querySelector("#operatorCashInput"),
  coinGivenInput: document.querySelector("#coinGivenInput"),
  coinReceivedInput: document.querySelector("#coinReceivedInput"),
  cash: document.querySelector("#closingCash"),
  cashFormula: document.querySelector("#closingCashFormula"),
  actualCash: document.querySelector("#actualCash"),
  actualCashFormula: document.querySelector("#actualCashFormula"),
  cashDifference: document.querySelector("#cashDifference"),
  cashDifferenceFormula: document.querySelector("#cashDifferenceFormula"),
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
    [dom.bnaInput, "bna"],
    [dom.operatorCashInput, "operatorCash"],
    [dom.coinGivenInput, "coinGiven"],
    [dom.coinReceivedInput, "coinReceived"],
  ];

  for (const [input, key] of extraInputs) {
    if (!input) continue;

    input.value = sanitizeMoneyInput(extra[key] ?? "");
    input.addEventListener("input", () => {
      input.value = sanitizeMoneyInput(input.value);
      saveExtraState({
        bna: dom.bnaInput?.value ?? "",
        operatorCash: dom.operatorCashInput?.value ?? "",
        coinGiven: dom.coinGivenInput?.value ?? "",
        coinReceived: dom.coinReceivedInput?.value ?? "",
      });
      renderPaymentTotals();
    });
  }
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

  const bna = parseAmountInput(dom.bnaInput?.value);
  const operatorCash = parseAmountInput(dom.operatorCashInput?.value);
  const coinGiven = parseAmountInput(dom.coinGivenInput?.value);
  const coinReceived = parseAmountInput(dom.coinReceivedInput?.value);
  const coinBalance = coinReceived - coinGiven;
  const totalCarte = rowTotals.carte || 0;
  const totalContoLocale = rowTotals["conto-locale"] || 0;
  const cash = dailyTotals.grandAmount - totalCarte - totalContoLocale + bna;
  const actualCash = operatorCash + coinBalance;
  const difference = actualCash - cash;

  dom.cash.textContent = `€${formatAmount(cash)}`;
  dom.cashFormula.textContent = `${formatAmount(dailyTotals.grandAmount)} - ${formatAmount(totalCarte)} - ${formatAmount(totalContoLocale)} + ${formatAmount(bna)} = ${formatAmount(cash)}`;

  dom.actualCash.textContent = `€${formatAmount(actualCash)}`;
  dom.actualCashFormula.textContent = `${formatAmount(operatorCash)} + ${formatAmount(coinReceived)} - ${formatAmount(coinGiven)} = ${formatAmount(actualCash)}`;

  dom.cashDifference.textContent = `€${formatAmount(difference)}`;
  dom.cashDifferenceFormula.textContent = `${formatAmount(actualCash)} - ${formatAmount(cash)} = ${formatAmount(difference)}`;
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
    bna: "",
    operatorCash: "",
    coinGiven: "",
    coinReceived: "",
  };

  try {
    const raw = localStorage.getItem(CLOSING_EXTRA_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);

    return {
      bna: parsed.bna ?? "",
      operatorCash: parsed.operatorCash ?? "",
      coinGiven: parsed.coinGiven ?? "",
      coinReceived: parsed.coinReceived ?? parsed.coinBalance ?? "",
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
