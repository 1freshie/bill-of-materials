/**
 * Калкулации за спецификацията на изделие (RQ-4, RQ-5).
 *
 * Правило за закръгляне: стойността на всеки ред се закръгля до стотинка,
 * а сумата е сбор от закръглените редове. Така показаните редове винаги
 * дават показаната сума.
 */

/**
 * Днешната дата (по часовника на сървъра) като Date за колона от тип DATE.
 * Prisma адаптерът за MSSQL форматира DATE стойностите по UTC, затова
 * създаваме датата като UTC полунощ на днешния локален ден.
 */
export function todayAsDate() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

/**
 * Prisma заявка за "актуалната" цена от PRICE_LIST:
 * последната цена с дата до днес включително (цените с бъдеща дата се пропускат).
 * Ползва се като стойност на PRICE_LIST в include.
 */
export function currentPriceQuery() {
  return {
    where: { PRICE_DATE: { lte: todayAsDate() } },
    orderBy: { PRICE_DATE: "desc" },
    take: 1,
  };
}

/**
 * Стойност на ред: количество × единична цена, закръглена до стотинка.
 * Смята се в цели числа (стотинки × хилядни), за да няма грешки
 * от плаваща запетая (напр. 0.75 × 19.90 = 14.925 → 14.93).
 */
export function lineTotal(qty, unitPrice) {
  const priceCents = Math.round(Number(unitPrice) * 100);
  const qtyThousandths = Math.round(Number(qty) * 1000);
  return Math.round((priceCents * qtyThousandths) / 1000) / 100;
}

/** Сбор от суми в лева, без грешки от плаваща запетая. */
export function sumMoney(values) {
  const cents = values.reduce((acc, v) => acc + Math.round(Number(v) * 100), 0);
  return cents / 100;
}

/**
 * Калкулация на материалите в спецификацията на изделие.
 *
 * Очаква редове от BOM с include: { MATERIALS: { include: { PRICE_LIST: currentPriceQuery() } } }.
 * Ако материалът няма цена към днешна дата, unitPrice е null и редът участва с 0.
 */
export function calculateMaterials(bomRows) {
  const materials = bomRows.map((row) => {
    const price = row.MATERIALS?.PRICE_LIST?.[0]?.PRICE_PRICE;
    const unitPrice = price != null ? Number(price) : null;
    const qty = Number(row.BOM_QTY);

    return {
      MATERIAL_ID: Number(row.MATERIAL_ID),
      MATERIAL_NAME: row.MATERIALS?.MATERIAL_NAME ?? null,
      MATERIAL_MEASURE: row.MATERIALS?.MATERIAL_MEASURE ?? null,
      BOM_QTY: qty,
      unitPrice,
      total: unitPrice != null ? lineTotal(qty, unitPrice) : 0,
    };
  });

  return {
    materials,
    materialsTotal: sumMoney(materials.map((m) => m.total)),
  };
}

// Процент печалба по подразбиране и допустими граници
export const DEFAULT_PROFIT_PERCENT = 20;
export const MAX_PROFIT_PERCENT = 1000;

/** Процент от сума, закръглен до стотинка (смята се в стотинки). */
export function percentOf(amount, percent) {
  const cents = Math.round(Number(amount) * 100);
  return Math.round((cents * Number(percent)) / 100) / 100;
}

/**
 * Пълна калкулация на изделие (RQ-5):
 * общо материали + общо други разходи = общ разход за производство;
 * печалба = общ разход × процент / 100; цена = общ разход + печалба.
 *
 * Очаква изделие с include на BOM (както за calculateMaterials)
 * и OTHER_EXPENCES с include: { EXPENCES: true }.
 */
export function calculateProduct(product, profitPercent = DEFAULT_PROFIT_PERCENT) {
  const { materials, materialsTotal } = calculateMaterials(product.BOM ?? []);

  const expenses = (product.OTHER_EXPENCES ?? []).map((row) => ({
    EXPENCE_ID: Number(row.EXPENCE_ID),
    EXPENCE_NAME: row.EXPENCES?.EXPENCE_NAME ?? null,
    value: Number(row.EXPRENCE_VALUE),
  }));
  const expensesTotal = sumMoney(expenses.map((e) => e.value));

  const productionCost = sumMoney([materialsTotal, expensesTotal]);
  const profit = percentOf(productionCost, profitPercent);

  return {
    materials,
    materialsTotal,
    expenses,
    expensesTotal,
    productionCost,
    profitPercent: Number(profitPercent),
    profit,
    price: sumMoney([productionCost, profit]),
  };
}
