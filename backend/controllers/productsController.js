import prisma from '../prisma/prisma.client.js';
import { validateExpenses } from '../utils/validateExpenses.js';
import {
  calculateProduct,
  currentPriceQuery,
  DEFAULT_PROFIT_PERCENT,
  MAX_PROFIT_PERCENT,
} from '../utils/productCalculations.js';

/**
 * GET /api/products
 * Връща списък с всички изделия.
 */
export const getProducts = async (req, res) => {
  try {
    const products = await prisma.pRODUCT.findMany({
      orderBy: {
        PRODUCT_ID: 'asc',
      },
    });

    res.json(products);
  } catch (error) {
    console.error('Грешка при извличане на изделия:', error);
    res.status(500).json({ error: 'Сървърна грешка при извличане на изделия.' });
  }
};

/**
 * GET /api/products/:id
 * Връща детайли за конкретно изделие.
 */
export const getProductById = async (req, res) => {
  try {
    const productId = Number(req.params.id);

    if (isNaN(productId)) {
      return res.status(400).json({ error: 'Невалиден код на изделие.' });
    }

    // Процент печалба за калкулацията на цената (по избор, ?profit=20)
    const profitPercent =
      req.query.profit === undefined || req.query.profit === ''
        ? DEFAULT_PROFIT_PERCENT
        : Number(req.query.profit);
    if (!Number.isFinite(profitPercent) || profitPercent < 0 || profitPercent > MAX_PROFIT_PERCENT) {
      return res.status(400).json({ error: `Печалбата трябва да е процент между 0 и ${MAX_PROFIT_PERCENT}.` });
    }

    const product = await prisma.pRODUCT.findUnique({
      where: { PRODUCT_ID: productId },
      include: {
        BOM: {
          include: {
            MATERIALS: {
              include: {
                // Актуалната цена (до днес включително) за калкулацията
                PRICE_LIST: currentPriceQuery(),
              },
            },
          },
        },
        OTHER_EXPENCES: {
          include: {
            EXPENCES: true,
          },
        },
      },
    });

    if (!product) {
      return res.status(404).json({ error: 'Изделието не е намерено.' });
    }

    // Калкулация по актуални цени: материали, други разходи, общ разход, печалба, цена (RQ-4, RQ-5)
    res.json({ ...product, calculation: calculateProduct(product, profitPercent) });
  } catch (error) {
    console.error('Грешка при извличане на детайли за изделие:', error);
    res.status(500).json({ error: 'Сървърна грешка при извличане на детайли.' });
  }
};

/**
 * POST /api/products
 * Регистрира ново изделие, спецификация (BOM) и разходи.
 */
export const createProduct = async (req, res) => {
  try {
    const { PRODUCT_ID, PRODUCT_NAME, PRODUCT_DESCRIPTION, materials, expenses } = req.body;

    const productIdNum = Number(PRODUCT_ID);
    if (!productIdNum || isNaN(productIdNum)) {
      return res.status(400).json({ error: 'Кодът на изделието е задължителен и трябва да бъде число.' });
    }

    if (!PRODUCT_NAME || !PRODUCT_NAME.trim()) {
      return res.status(400).json({ error: 'Наименованието на изделието е задължително.' });
    }

    // Проверка за уникалност на ID
    const existingId = await prisma.pRODUCT.findUnique({
      where: { PRODUCT_ID: productIdNum },
    });
    if (existingId) {
      return res.status(400).json({ error: 'Изделие с такъв код вече съществува.' });
    }

    // Проверка за уникалност на наименование
    const existingName = await prisma.pRODUCT.findFirst({
      where: {
        PRODUCT_NAME: PRODUCT_NAME.trim(),
      },
    });
    if (existingName) {
      return res.status(400).json({ error: 'Изделие с такова наименование вече съществува.' });
    }

    // Проверка на "Други разходи" (RQ-4)
    const expensesCheck = await validateExpenses(expenses ?? []);
    if (expensesCheck.error) {
      return res.status(400).json({ error: expensesCheck.error });
    }

    // Изпълнение в транзакция
    const result = await prisma.$transaction(async (tx) => {
      const newProduct = await tx.pRODUCT.create({
        data: {
          PRODUCT_ID: productIdNum,
          PRODUCT_NAME: PRODUCT_NAME.trim(),
          PRODUCT_DESCRIPTION: PRODUCT_DESCRIPTION ? PRODUCT_DESCRIPTION.trim() : null,
        },
      });

      if (Array.isArray(materials) && materials.length > 0) {
        await tx.bOM.createMany({
          data: materials.map((m) => ({
            PRODUCT_ID: productIdNum,
            MATERIAL_ID: Number(m.MATERIAL_ID),
            BOM_QTY: Number(m.BOM_QTY),
          })),
        });
      }

      if (expensesCheck.expenses.length > 0) {
        await tx.oTHER_EXPENCES.createMany({
          data: expensesCheck.expenses.map((e) => ({
            PRODUCT_ID: productIdNum,
            ...e,
          })),
        });
      }

      return newProduct;
    });

    res.status(201).json({ message: 'Изделието е създадено успешно.', product: result });
  } catch (error) {
    console.error('Грешка при създаване на изделие:', error);
    res.status(500).json({ error: 'Сървърна грешка при запис на изделието.' });
  }
};