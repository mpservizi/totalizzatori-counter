const DAILY_TOTALS_KEY = "totalizzatori-daily-totals-v1";
const CLOSING_PAYMENTS_KEY = "chiusura-payments-v1";
const CLOSING_EXTRA_KEY = "chiusura-extra-v1";

const dom = {
  liters: document.querySelector("#closingLiters"),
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

let dailyTotals = { grandLiters: 0, grandAmount: 0 };

renderClosingTotals();
setupPaymentsTable();
setupExtraFields();

function renderClosingTotals() {
  dailyTotals = loadDailyTotals();
  dom.liters.textContent = `${formatNumber(dailyTotals.grandLiters)} L`;
  dom.amount.textContent = `${formatAmount(dailyTotals.grandAmount)}€`;
}

function loadDailyTotals() {
  const fallback = { grandLiters: 0, grandAmount: 0 };

  try {
    const raw = localStorage.getItem(DAILY_TOTALS_KEY);
    if (!raw) return fallback;

    const parsed = JSON.parse(raw);
    return {
      grandLiters: Number(parsed.grandLiters) || 0,
      grandAmount: Number(parsed.grandAmount) || 0,
    };
  } catch {
    return fallback;
  }
}

function setupPaymentsTable() {
  const saved = loadPaymentsState();

  for (const row of dom.paymentRows) {
    const rowKey = row.dataset.paymentRow;
    const indoorInput = row.querySelector(".indoor");
    const outdoorInput = row.querySelector(".outdoor");

    if (!indoorInput || !outdoorInput) continue;

    indoorInput.value = saved[rowKey]?.indoor ?? "";
    outdoorInput.value = saved[rowKey]?.outdoor ?? "";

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

    input.value = extra[key] ?? "";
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
      totalCell.textContent = `${formatAmount(total)}€`;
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

  dom.cash.textContent = `${formatAmount(cash)}€`;
  dom.cashFormula.textContent = `${formatAmount(dailyTotals.grandAmount)} - ${formatAmount(totalCarte)} - ${formatAmount(totalContoLocale)} + ${formatAmount(bna)} = ${formatAmount(cash)}€`;

  dom.actualCash.textContent = `${formatAmount(actualCash)}€`;
  dom.actualCashFormula.textContent = `${formatAmount(operatorCash)} + ${formatAmount(coinReceived)} - ${formatAmount(coinGiven)} = ${formatAmount(actualCash)}€`;

  dom.cashDifference.textContent = `${formatAmount(difference)}€`;
  dom.cashDifferenceFormula.textContent = `${formatAmount(actualCash)} - ${formatAmount(cash)} = ${formatAmount(difference)}€`;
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

  return decimal ? `${whole},${decimal}` : `${whole},`;
}

function parseAmountInput(value) {
  if (!value) return 0;
  const normalized = String(value).replace(",", ".");
  const numeric = Number.parseFloat(normalized);
  return Number.isFinite(numeric) ? numeric : 0;
}

function formatNumber(value) {
  return new Intl.NumberFormat("it-IT").format(value || 0);
}

function formatAmount(value) {
  return Number(value || 0).toFixed(2);
}
