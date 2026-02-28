const display = document.getElementById("display");
const buttons = document.querySelector(".buttons");
const historyList = document.getElementById("historyList");

const MAX_HISTORY_ITEMS = 15;
const historyItems = [];
let expression = "";

function isOperator(char) {
  return ["+", "-", "*", "/"].includes(char);
}

function isDigit(char) {
  return /[0-9]/.test(char);
}

function getLastChar() {
  return expression.slice(-1);
}

function getParenthesesBalance() {
  let balance = 0;
  for (const char of expression) {
    if (char === "(") balance += 1;
    if (char === ")") balance -= 1;
  }
  return balance;
}

function getCurrentNumberSegment() {
  let segment = "";
  for (let i = expression.length - 1; i >= 0; i -= 1) {
    const char = expression[i];
    if (isOperator(char) || char === "(" || char === ")" || char === "%") {
      break;
    }
    segment = char + segment;
  }
  return segment;
}

function formatForDisplay(value) {
  return value.replaceAll("*", "x");
}

function updateDisplay(value) {
  if (!value) {
    display.value = "0";
    return;
  }
  display.value = formatForDisplay(value);
}

function renderHistory() {
  historyList.innerHTML = "";
  for (const item of historyItems) {
    const li = document.createElement("li");
    li.className = "history-item";

    const expressionNode = document.createElement("div");
    expressionNode.className = "history-expression";
    expressionNode.textContent = formatForDisplay(item.expression);

    const resultNode = document.createElement("div");
    resultNode.className = "history-result";
    resultNode.textContent = `= ${item.result}`;

    li.append(expressionNode, resultNode);
    historyList.appendChild(li);
  }
}

function addToHistory(entryExpression, result) {
  historyItems.unshift({ expression: entryExpression, result });
  if (historyItems.length > MAX_HISTORY_ITEMS) {
    historyItems.length = MAX_HISTORY_ITEMS;
  }
  renderHistory();
}

function normalizeExpression(rawExpression) {
  let normalized = rawExpression;
  normalized = normalized.replace(/(\d+(\.\d+)?)%/g, "($1/100)");
  while (normalized.includes(")%")) {
    normalized = normalized.replace(/\)%/g, ")/100");
  }
  return normalized;
}

function evaluateExpression(rawExpression) {
  const sanitized = normalizeExpression(rawExpression);
  if (!/^[0-9+\-*/().\s]+$/.test(sanitized)) {
    throw new Error("Invalid expression");
  }
  return Function(`"use strict"; return (${sanitized})`)();
}

function isExpressionComplete() {
  if (!expression) return false;
  if (getParenthesesBalance() !== 0) return false;
  const lastChar = getLastChar();
  if (!lastChar) return false;
  if (isOperator(lastChar) || lastChar === "(" || lastChar === ".") return false;
  return true;
}

function appendDecimal() {
  const lastChar = getLastChar();
  if (lastChar === ")" || lastChar === "%") return;
  const segment = getCurrentNumberSegment();
  if (segment.includes(".")) return;
  if (!expression || isOperator(lastChar) || lastChar === "(") {
    expression += "0.";
  } else {
    expression += ".";
  }
}

function appendPercent() {
  const lastChar = getLastChar();
  if (!lastChar) return;
  if (lastChar === "%" || isOperator(lastChar) || lastChar === "(" || lastChar === ".") return;
  expression += "%";
}

function appendOpenParenthesis() {
  const lastChar = getLastChar();
  if (!lastChar || isOperator(lastChar) || lastChar === "(") {
    expression += "(";
    return;
  }

  if (isDigit(lastChar) || lastChar === ")" || lastChar === "%") {
    expression += "*(";
  }
}

function appendCloseParenthesis() {
  const lastChar = getLastChar();
  if (getParenthesesBalance() <= 0) return;
  if (!lastChar || isOperator(lastChar) || lastChar === "(" || lastChar === ".") return;
  expression += ")";
}

function appendOperator(operator) {
  const lastChar = getLastChar();
  if (!lastChar) {
    if (operator === "-") expression = "-";
    return;
  }

  if (isOperator(lastChar)) {
    expression = expression.slice(0, -1) + operator;
    return;
  }

  if (lastChar === "." || lastChar === "(") return;
  expression += operator;
}

function appendValue(value) {
  if (isDigit(value)) {
    expression += value;
    updateDisplay(expression);
    return;
  }

  if (value === ".") {
    appendDecimal();
    updateDisplay(expression);
    return;
  }

  if (value === "%") {
    appendPercent();
    updateDisplay(expression);
    return;
  }

  if (value === "(") {
    appendOpenParenthesis();
    updateDisplay(expression);
    return;
  }

  if (value === ")") {
    appendCloseParenthesis();
    updateDisplay(expression);
    return;
  }

  if (isOperator(value)) {
    appendOperator(value);
    updateDisplay(expression);
  }
}

function clearAll() {
  expression = "";
  updateDisplay(expression);
}

function deleteLast() {
  expression = expression.slice(0, -1);
  updateDisplay(expression);
}

function showError() {
  expression = "";
  display.value = "Error";
}

function calculate() {
  if (!isExpressionComplete()) return;

  const inputExpression = expression;
  try {
    const result = evaluateExpression(inputExpression);
    if (!Number.isFinite(result)) {
      showError();
      return;
    }

    const resultText = String(result);
    addToHistory(inputExpression, resultText);
    expression = resultText;
    updateDisplay(expression);
  } catch {
    showError();
  }
}

function applyUnaryOperation(operation) {
  if (!isExpressionComplete()) return;

  const inputExpression = expression;
  try {
    const value = evaluateExpression(inputExpression);
    let result = value;
    let historyExpression = inputExpression;

    if (operation === "sqrt") {
      if (value < 0) throw new Error("Invalid sqrt");
      result = Math.sqrt(value);
      historyExpression = `sqrt(${inputExpression})`;
    }

    if (operation === "square") {
      result = value ** 2;
      historyExpression = `(${inputExpression})^2`;
    }

    if (!Number.isFinite(result)) {
      showError();
      return;
    }

    const resultText = String(result);
    addToHistory(historyExpression, resultText);
    expression = resultText;
    updateDisplay(expression);
  } catch {
    showError();
  }
}

function handleAction(action) {
  if (action === "clear") clearAll();
  if (action === "delete") deleteLast();
  if (action === "equals") calculate();
  if (action === "sqrt") applyUnaryOperation("sqrt");
  if (action === "square") applyUnaryOperation("square");
}

buttons.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement)) return;

  const { value, action } = target.dataset;
  if (value) {
    appendValue(value);
    return;
  }

  if (action) {
    handleAction(action);
  }
});

document.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;

  const { key } = event;
  if (/^\d$/.test(key)) {
    event.preventDefault();
    appendValue(key);
    return;
  }

  if (["+", "-", "*", "/", ".", "%", "(", ")"].includes(key)) {
    event.preventDefault();
    appendValue(key);
    return;
  }

  if (key === "Enter" || key === "=") {
    event.preventDefault();
    calculate();
    return;
  }

  if (key === "Backspace") {
    event.preventDefault();
    deleteLast();
    return;
  }

  if (key === "Escape" || key === "Delete") {
    event.preventDefault();
    clearAll();
    return;
  }

  if (key === "^") {
    event.preventDefault();
    applyUnaryOperation("square");
  }
});
