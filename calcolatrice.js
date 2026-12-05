const CALCULATOR_STORAGE_KEY = "calcolatrice-voci-v1";

const dom = {
  rows: document.querySelector("#calculatorRows"),
  total: document.querySelector("#calculatorTotal"),
  input: document.querySelector("#calculatorInput"),
  clearRowsButton: document.querySelector("#clearRowsButton"),
};

let entries = loadEntries();

renderRows();
renderTotal();

dom.input.addEventListener("keydown", (event) => {
  if (event.key !== "Enter") return;

  event.preventDefault();
  const cleanValue = sanitizeMoneyInput(dom.input.value);
  if (!cleanValue || parseAmountInput(cleanValue) === 0) {
    dom.input.value = cleanValue;
    return;
  }

  entries.unshift(cleanValue);
  dom.input.value = "";
  persistAndRender();
});

dom.clearRowsButton.addEventListener("click", () => {
  entries = [];
  persistAndRender();
  dom.input.focus();
});

function loadEntries() {
  const fallback = [];
  try {
    const raw = localStorage.getItem(CALCULATOR_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return fallback;
    }

    return parsed.map((item) => sanitizeMoneyInput(item)).filter(Boolean);
  } catch {
    return fallback;
  }
}

function saveEntries() {
  localStorage.setItem(CALCULATOR_STORAGE_KEY, JSON.stringify(entries));
}

function persistAndRender() {
  saveEntries();
  renderRows();
  renderTotal();
}

function renderRows() {
  dom.rows.innerHTML = "";

  if (entries.length === 0) {
    dom.rows.innerHTML = '<p class="subtitle">No amounts</p>';
    return;
  }

  entries.forEach((entry, index) => {
    const row = document.createElement("div");
    row.className = "calculator-list-item";
    row.innerHTML = `
      <span class="calculator-list-value">€${escapeHtml(formatAmount(parseAmountInput(entry)))}</span>
      <button class="btn btn-outline icon-btn" type="button" aria-label="Remove amount">×</button>
    `;

    const removeButton = row.querySelector(".icon-btn");

    removeButton.addEventListener("click", () => {
      entries.splice(index, 1);
      persistAndRender();
      dom.input.focus();
    });

    dom.rows.appendChild(row);
  });
}

function renderTotal() {
  const total = entries.reduce(
    (sum, entry) => sum + parseAmountInput(entry),
    0,
  );

  dom.total.textContent = `€${formatAmount(total)}`;
}

function sanitizeMoneyInput(value) {
  const raw = String(value || "").trim();
  const hasNegativeSign = raw.startsWith("-");
  const stripped = raw.replace(/[^\d.,]/g, "");
  const separatorIndex = stripped.search(/[.,]/);

  if (separatorIndex === -1) {
    return hasNegativeSign ? `-${stripped}` : stripped;
  }

  const whole = stripped.slice(0, separatorIndex).replace(/[.,]/g, "");
  const decimal = stripped
    .slice(separatorIndex + 1)
    .replace(/[.,]/g, "")
    .slice(0, 2);

  const formatted = decimal ? `${whole}.${decimal}` : `${whole}.`;
  return hasNegativeSign ? `-${formatted}` : formatted;
}

function parseAmountInput(value) {
  if (!value) return 0;
  const normalized = String(value).replace(",", ".");
  const numeric = Number.parseFloat(normalized);
  return Number.isFinite(numeric) ? numeric : 0;
}

function formatAmount(value) {
  return Number(value || 0).toLocaleString("en-GB", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
