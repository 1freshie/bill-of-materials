// Сума във валута: 12.5 → "12.50 лв."
export function formatMoney(value) {
  return `${(Number(value) || 0).toFixed(2)} лв.`;
}

// Дата от сървъра → "15.11.2026 г."
export function formatDate(value) {
  return new Date(value).toLocaleDateString("bg-BG", { timeZone: "UTC" });
}

// Мерна единица за показване: "m^2" → "m²"
export function formatMeasure(measure) {
  return measure ? measure.replace("^2", "²") : "—";
}
