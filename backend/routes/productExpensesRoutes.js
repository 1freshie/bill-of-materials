import express from "express";
import { replaceProductExpenses } from "../controllers/productExpensesController.js";
import { verifyToken } from "../middleware/authMiddleware.js";

// mergeParams: дава достъп до :id от пътя в server.js
const router = express.Router({ mergeParams: true });

router.use(verifyToken);

router.put("/", replaceProductExpenses);

export default router;
