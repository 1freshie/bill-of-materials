import prisma from "../prisma/prisma.client.js";
import { validateExpenses } from "../utils/validateExpenses.js";

/**
 * PUT /api/products/:id/expenses
 * Заменя целия списък с "Други разходи" на съществуващо изделие (RQ-4).
 *
 * Body: { "expenses": [ { "EXPENCE_ID": 1, "EXPRENCE_VALUE": 45.00 }, ... ] }
 * Празен масив премахва всички други разходи на изделието.
 *
 * Модулът е отделен нарочно: за да се махне, се изтриват този файл,
 * routes/productExpensesRoutes.js и редът за него в server.js.
 */
export async function replaceProductExpenses(req, res) {
  try {
    const productId = Number(req.params.id);
    if (!Number.isSafeInteger(productId) || productId <= 0) {
      return res.status(400).json({ error: "Невалиден код на изделие." });
    }

    const product = await prisma.pRODUCT.findUnique({
      where: { PRODUCT_ID: productId },
      select: { PRODUCT_ID: true },
    });
    if (!product) {
      return res.status(404).json({ error: "Изделието не е намерено." });
    }

    const check = await validateExpenses(req.body?.expenses);
    if (check.error) {
      return res.status(400).json({ error: check.error });
    }

    // Изтриваме старите и записваме новите в една транзакция
    const savedExpenses = await prisma.$transaction(async (tx) => {
      await tx.oTHER_EXPENCES.deleteMany({ where: { PRODUCT_ID: productId } });

      if (check.expenses.length > 0) {
        await tx.oTHER_EXPENCES.createMany({
          data: check.expenses.map((e) => ({ PRODUCT_ID: productId, ...e })),
        });
      }

      return tx.oTHER_EXPENCES.findMany({
        where: { PRODUCT_ID: productId },
        include: { EXPENCES: true },
        orderBy: { EXPENCE_ID: "asc" },
      });
    });

    res.json(savedExpenses);
  } catch (error) {
    console.error("Грешка при запис на други разходи:", error);
    res.status(500).json({ error: "Сървърна грешка при запис на разходите." });
  }
}
