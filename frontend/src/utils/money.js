// Стойност на ред: количество × цена, закръглена до стотинка (като на сървъра)
export function lineTotal(qty, unitPrice) {
  const priceCents = Math.round((Number(unitPrice) || 0) * 100);
  const qtyThousandths = Math.round((Number(qty) || 0) * 1000);
  return Math.round((priceCents * qtyThousandths) / 1000) / 100;
}

// Сбор от суми в лева
export function sumMoney(values) {
  return values.reduce((acc, v) => acc + Math.round(Number(v) * 100), 0) / 100;
}

// Процент от сума, закръглен до стотинка
export function percentOf(amount, percent) {
  const cents = Math.round((Number(amount) || 0) * 100);
  return Math.round((cents * (Number(percent) || 0)) / 100) / 100;
}