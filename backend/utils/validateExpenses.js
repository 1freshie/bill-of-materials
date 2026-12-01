import prisma from "../prisma/prisma.client.js";

// Най-голямата стойност, която побира колона numeric(10,2)
const MAX_VALUE = 99999999.99;

/**
 * Проверява списък с "Други разходи" за изделие (RQ-4).
 *
 * Очаква масив от { EXPENCE_ID, EXPRENCE_VALUE }.
 * Връща { error } при невалидни данни или { expenses } с изчистени стойности,
 * готови за запис в OTHER_EXPENCES (без PRODUCT_ID).
 */
export async function validateExpenses(expenses) {
  if (!Array.isArray(expenses)) {
    return { error: "Разходите трябва да бъдат подадени като списък." };
  }

  const seenIds = new Set();
  const cleanExpenses = [];

  for (const [index, row] of expenses.entries()) {
    const rowNo = index + 1;
    const id = Number(row?.EXPENCE_ID);
    const rawValue = row?.EXPRENCE_VALUE;
    const value = Number(rawValue);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return { error: `Ред ${rowNo}: изберете вид разход.` };
    }

    if (seenIds.has(id)) {
      return { error: `Ред ${rowNo}: този вид разход вече е добавен.` };
    }

    if (rawValue === "" || rawValue == null || !Number.isFinite(value) || value < 0) {
      return { error: `Ред ${rowNo}: въведете стойност 0 или по-голяма.` };
    }

    if (value > MAX_VALUE) {
      return { error: `Ред ${rowNo}: стойността е твърде голяма.` };
    }

    // Най-много 2 знака след десетичната запетая (numeric(10,2))
    if (Math.abs(value * 100 - Math.round(value * 100)) > 1e-6) {
      return { error: `Ред ${rowNo}: стойността може да има най-много 2 знака след запетаята.` };
    }

    seenIds.add(id);
    cleanExpenses.push({ EXPENCE_ID: id, EXPRENCE_VALUE: value });
  }

  // Всички избрани видове разходи трябва да съществуват в номенклатурата
  if (cleanExpenses.length > 0) {
    const foundCount = await prisma.eXPENCES.count({
      where: { EXPENCE_ID: { in: [...seenIds] } },
    });

    if (foundCount !== cleanExpenses.length) {
      return { error: "Някой от избраните видове разходи не съществува в номенклатурата." };
    }
  }

  return { expenses: cleanExpenses };
}
