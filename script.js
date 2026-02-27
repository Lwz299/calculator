const display = document.getElementById("display");
const buttons = document.querySelector(".buttons");

let expression = "";

function isOperator(char) {
  return ["+", "-", "*", "/", "^"].includes(char);
}

function updateDisplay(value) {
  display.value = value || "0";
}

function getCurrentNumberSegment() {
  let segment = "";

  for (let i = expression.length - 1; i >= 0; i -= 1) {
    const char = expression[i];
    if (isOperator(char) || char === "(" || char === ")") {
      break;
    }
    segment = char + segment;
  }

  return segment;
}

function getParenthesesBalance() {
  let balance = 0;
  for (const char of expression) {
    if (char === "(") {
      balance += 1;
    } else if (char === ")") {
      balance -= 1;
    }
  }
  return balance;
}

function evaluateExpression(rawExpression) {
  const sanitized = rawExpression.replace(/\^/g, "**");
  if (!/^[0-9+\-*/().%\s*]+$/.test(sanitized)) {
    throw new Error("Invalid expression");
  }
  return Function(`"use strict"; return (${sanitized})`)();
}

function appendValue(value) {
  const lastChar = expression.slice(-1);

  if (value === ".") {
    const currentSegment = getCurrentNumberSegment();
    if (currentSegment.includes(".")) {
      return;
    }
    if (expression === "" || isOperator(lastChar) || lastChar === "(") {
      expression += "0";
    }
  }

  if (value === "(") {
    if (expression === "" || isOperator(lastChar) || lastChar === "(") {
      expression += value;
      updateDisplay(expression);
    }
    return;
  }

  if (value === ")") {
    const balance = getParenthesesBalance();
    if (balance > 0 && (/\d/.test(lastChar) || lastChar === ")")) {
      expression += value;
      updateDisplay(expression);
    }
    return;
  }

  if (isOperator(value)) {
    if (expression === "" && value !== "-") {
      return;
    }

    if (value === "-" && (expression === "" || isOperator(lastChar) || lastChar === "(")) {
      expression += value;
      updateDisplay(expression);
      return;
    }

    if (isOperator(lastChar)) {
      expression = expression.slice(0, -1) + value;
      updateDisplay(expression);
      return;
    }

    if (lastChar === "." || lastChar === "(") {
      return;
    }
  }

  expression += value;
  updateDisplay(expression);
}

function clearAll() {
  expression = "";
  updateDisplay(expression);
}

function deleteLast() {
  expression = expression.slice(0, -1);
  updateDisplay(expression);
}

function calculate() {
  if (!expression) {
    return;
  }

  try {
    const result = evaluateExpression(expression);
    expression = Number.isFinite(result) ? String(result) : "";
    updateDisplay(expression || "خطأ");
  } catch {
    expression = "";
    updateDisplay("خطأ");
  }
}

function applyUnaryOperation(operation) {
  if (!expression) {
    return;
  }

  try {
    const value = evaluateExpression(expression);
    let result = value;

    if (operation === "sqrt") {
      if (value < 0) {
        throw new Error("Invalid sqrt");
      }
      result = Math.sqrt(value);
    } else if (operation === "square") {
      result = value * value;
    } else if (operation === "percent") {
      result = value / 100;
    }

    expression = Number.isFinite(result) ? String(result) : "";
    updateDisplay(expression || "خطأ");
  } catch {
    expression = "";
    updateDisplay("خطأ");
  }
}

function toggleSign() {
  if (!expression) {
    expression = "-";
    updateDisplay(expression);
    return;
  }

  const match = expression.match(/(.*?)(-?\d*\.?\d+)$/);
  if (match) {
    const prefix = match[1];
    const number = match[2];
    const toggled = number.startsWith("-") ? number.slice(1) : `-${number}`;
    expression = `${prefix}${toggled}`;
    updateDisplay(expression);
    return;
  }

  expression = expression.startsWith("-") ? expression.slice(1) : `-${expression}`;
  updateDisplay(expression);
}

buttons.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement)) {
    return;
  }

  const value = target.dataset.value;
  const action = target.dataset.action;

  if (value) {
    appendValue(value);
    return;
  }

  if (action === "clear") {
    clearAll();
    return;
  }

  if (action === "delete") {
    deleteLast();
    return;
  }

  if (action === "equals") {
    calculate();
    return;
  }

  if (action === "sqrt" || action === "square" || action === "percent") {
    applyUnaryOperation(action);
    return;
  }

  if (action === "sign") {
    toggleSign();
  }
});
