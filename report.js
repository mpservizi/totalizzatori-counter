const DAILY_TOTALS_KEY = "totalizzatori-daily-totals-v1";
const CLOSING_PAYMENTS_KEY = "chiusura-payments-v1";
const CLOSING_EXTRA_KEY = "chiusura-extra-v1";
const CLOSING_PRODUCT_TOTALS_KEY = "chiusura-product-totals-v1";
const FUELS = [
  { key: "SSP", label: "Petrol" },
  { key: "Gasolio", label: "Diesel" },
  { key: "GPL", label: "LPG" },
];

const dom = {
  timestamp: document.querySelector("#reportTimestamp"),
  printButton: document.querySelector("#printReport"),
  fuelRows: document.querySelector("#reportFuelRows"),
  fuelKpi: document.querySelector("#reportFuelKpi"),
  fuelTotal: document.querySelector("#reportFuelTotal"),
  digitalRows: document.querySelector("#reportDigitalRows"),
  digitalKpi: document.querySelector("#reportDigitalKpi"),
  digitalTotal: document.querySelector("#reportDigitalTotal"),
  cashKpi: document.querySelector("#reportCashKpi"),
  opt1: document.querySelector("#reportOpt1"),
  opt2: document.querySelector("#reportOpt2"),
  operator1: document.querySelector("#reportOperator1"),
  operator2: document.querySelector("#reportOperator2"),
  coinsIn: document.querySelector("#reportCoinsIn"),
  coinsOut: document.querySelector("#reportCoinsOut"),
  cashTotal: document.querySelector("#reportCashTotal"),
  dailyCashKpi: document.querySelector("#reportDailyCashKpi"),
  bna1: document.querySelector("#reportBna1"),
  bna2: document.querySelector("#reportBna2"),
  bnaTotal: document.querySelector("#reportBnaTotal"),
  dailyCashFormula: document.querySelector("#reportDailyCashFormula"),
  controlFormula: document.querySelector("#reportControlFormula"),
  controlAmount: document.querySelector("#reportControlAmount"),
};

const dailyTotals = readStoredJson(DAILY_TOTALS_KEY, {});
const savedFuelValues = readStoredJson(CLOSING_PRODUCT_TOTALS_KEY, {});
const payments = readStoredJson(CLOSING_PAYMENTS_KEY, {});
const extra = readStoredJson(CLOSING_EXTRA_KEY, {});
const fuelTotals = loadFuelTotals(dailyTotals, savedFuelValues);
const paymentTotals = calculatePaymentTotals(payments, extra);

renderReport(fuelTotals, paymentTotals);
dom.printButton.addEventListener("click", () => window.print());

function readStoredJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function loadFuelTotals(daily, saved) {
  const fuels = FUELS.map(({ key, label }) => {
    const source = daily.fuels?.[key];
    const savedSource = saved.source?.[key];
    const savedValues = saved.values?.[key];
    const matchesSource =
      savedValues &&
      source &&
      Number(savedSource?.liters) === Number(source.liters) &&
      Number(savedSource?.price) === Number(source.price);
    const fallbackSource = source ?? savedSource ?? {};
    const liters = parseAmount(
      matchesSource ? savedValues.liters : fallbackSource.liters,
    );
    const price = parseAmount(
      matchesSource ? savedValues.price : fallbackSource.price,
    );

    return {
      key,
      label,
      liters,
      price,
      amount: roundAmount(liters * price),
    };
  });

  return {
    fuels,
    total: roundAmount(fuels.reduce((sum, fuel) => sum + fuel.amount, 0)),
  };
}

function calculatePaymentTotals(savedPayments, savedExtra) {
  const card = savedPayments.carte ?? {};
  const localCard = savedPayments["conto-locale"] ?? {};
  const opt1 = parseAmount(savedExtra.selfServiceOpt1 ?? savedExtra.bna);
  const opt2 = parseAmount(savedExtra.selfServiceOpt2);
  const operator1 = parseAmount(
    savedExtra.operatorCash1 ?? savedExtra.operatorCash,
  );
  const operator2 = parseAmount(savedExtra.operatorCash2);
  const coinsIn = parseAmount(savedExtra.coinReceived ?? savedExtra.coinBalance);
  const coinsOut = parseAmount(savedExtra.coinGiven);
  const bna1 = parseAmount(savedExtra.bna1);
  const bna2 = parseAmount(savedExtra.bna2);

  const digitalRows = [
    {
      label: "Card",
      inside: parseAmount(card.indoor),
      outside: parseAmount(card.outdoor),
    },
    {
      label: "Local card",
      inside: parseAmount(localCard.indoor),
      outside: parseAmount(localCard.outdoor),
    },
  ].map((row) => ({ ...row, total: roundAmount(row.inside + row.outside) }));

  const digitalTotal = roundAmount(
    digitalRows.reduce((sum, row) => sum + row.total, 0),
  );
  const cashTotal = roundAmount(
    opt1 + opt2 + operator1 + operator2 + coinsIn - coinsOut,
  );
  const bnaTotal = roundAmount(bna1 + bna2);

  return {
    digitalRows,
    digitalTotal,
    cash: { opt1, opt2, operator1, operator2, coinsIn, coinsOut },
    cashTotal,
    bna1,
    bna2,
    bnaTotal,
    dailyCashTotal: roundAmount(cashTotal + bnaTotal),
  };
}

function renderReport(fuelTotals, paymentTotals) {
  dom.timestamp.textContent = `Snapshot · ${new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date())}`;

  renderFuelRows(fuelTotals.fuels);
  renderDigitalRows(paymentTotals.digitalRows);

  dom.fuelKpi.textContent = formatMoney(fuelTotals.total);
  dom.fuelTotal.textContent = formatMoney(fuelTotals.total);
  dom.digitalKpi.textContent = formatMoney(paymentTotals.digitalTotal);
  dom.digitalTotal.textContent = formatMoney(paymentTotals.digitalTotal);
  dom.cashKpi.textContent = formatMoney(paymentTotals.cashTotal);
  dom.cashTotal.textContent = formatMoney(paymentTotals.cashTotal);
  dom.dailyCashKpi.textContent = formatMoney(paymentTotals.dailyCashTotal);
  dom.opt1.textContent = formatMoney(paymentTotals.cash.opt1);
  dom.opt2.textContent = formatMoney(paymentTotals.cash.opt2);
  dom.operator1.textContent = formatMoney(paymentTotals.cash.operator1);
  dom.operator2.textContent = formatMoney(paymentTotals.cash.operator2);
  dom.coinsIn.textContent = formatMoney(paymentTotals.cash.coinsIn);
  dom.coinsOut.textContent = formatMoney(paymentTotals.cash.coinsOut);
  dom.bna1.textContent = formatMoney(paymentTotals.bna1);
  dom.bna2.textContent = formatMoney(paymentTotals.bna2);
  dom.bnaTotal.textContent = formatMoney(paymentTotals.bnaTotal);
  dom.dailyCashFormula.textContent =
    `${formatMoney(paymentTotals.cashTotal)} cash + ` +
    `${formatMoney(paymentTotals.bnaTotal)} BNA = ` +
    `${formatMoney(paymentTotals.dailyCashTotal)}`;

  const control = roundAmount(
    fuelTotals.total - paymentTotals.digitalTotal - paymentTotals.cashTotal,
  );
  dom.controlFormula.textContent =
    `${formatMoney(fuelTotals.total)} - ` +
    `${formatMoney(paymentTotals.digitalTotal)} - ` +
    `${formatMoney(paymentTotals.cashTotal)} = ${formatMoney(control)}`;
  dom.controlAmount.textContent = formatMoney(control);
  dom.controlAmount.dataset.status =
    control === 0 ? "balanced" : "unbalanced";
}

function renderFuelRows(fuels) {
  for (const fuel of fuels) {
    const row = document.createElement("tr");
    appendCell(row, fuel.label);
    appendCell(row, formatNumber(fuel.liters, 2), "numeric");
    appendCell(row, formatNumber(fuel.price, 3), "numeric");
    appendCell(row, formatMoney(fuel.amount), "numeric");
    dom.fuelRows.append(row);
  }
}

function renderDigitalRows(rows) {
  for (const payment of rows) {
    const row = document.createElement("tr");
    appendCell(row, payment.label);
    appendCell(row, formatMoney(payment.inside), "numeric");
    appendCell(row, formatMoney(payment.outside), "numeric");
    appendCell(row, formatMoney(payment.total), "numeric");
    dom.digitalRows.append(row);
  }
}

function appendCell(row, text, className = "") {
  const cell = document.createElement("td");
  cell.textContent = text;
  if (className) cell.className = className;
  row.append(cell);
}

function parseAmount(value) {
  const parsed = Number.parseFloat(String(value ?? "").replace(",", "."));
  return Number.isFinite(parsed) ? parsed : 0;
}

function roundAmount(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function formatMoney(value) {
  return `€${formatNumber(value, 2)}`;
}

function formatNumber(value, fractionDigits) {
  return Number(value || 0).toLocaleString("en-GB", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
}
