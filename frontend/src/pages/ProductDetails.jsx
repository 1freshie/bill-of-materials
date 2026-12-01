import { useEffect, useState } from "react";
import {
  Alert, Box, Button, CircularProgress, Container, Divider, Link,
  Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, TextField, Typography
} from "@mui/material";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";

import api from "../api/axiosConfig";
import ProductExpensesDialog from "../components/ProductExpensesDialog";
import { percentOf, sumMoney } from "../utils/money";

/**
 * Детайлен преглед на изделие (RQ-3, RQ-4, RQ-5):
 * спецификация (материали), други разходи и калкулация на цената.
 * Данните и сумите идват от GET /api/products/:id (поле calculation).
 */
export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0); // увеличава се, за да презаредим данните
  const [expensesOpen, setExpensesOpen] = useState(false);
  const [profitPercent, setProfitPercent] = useState("20");

  // Зареждане на изделието с калкулацията
  useEffect(() => {
    let cancelled = false;

    api.get(`/products/${id}`)
      .then((res) => {
        if (!cancelled) {
          setProduct(res.data);
          setError("");
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.error || "Грешка при зареждане на изделието.");
      });

    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  const backButton = (
    <Button size="small" variant="outlined" onClick={() => navigate("/products")} sx={{ mb: 1 }}>
      ← Назад към изделия
    </Button>
  );

  if (error && !product) {
    return (
      <Container maxWidth="lg" sx={{ mt: 5 }}>
        {backButton}
        <Alert severity="error">{error}</Alert>
      </Container>
    );
  }

  if (!product) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", mt: 10 }}>
        <CircularProgress />
      </Box>
    );
  }

  const calc = product.calculation;

  // Цената се смята на живо при смяна на процента (същото правило като на сървъра)
  const profitInvalid = profitPercent === "" || Number(profitPercent) < 0;
  const profit = profitInvalid ? 0 : percentOf(calc.productionCost, profitPercent);
  const price = sumMoney([calc.productionCost, profit]);

  return (
    <Container maxWidth="lg" sx={{ mt: 5, mb: 5 }}>
      {/* Заглавие */}
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", mb: 3 }}>
        <Box>
          {backButton}
          <Typography variant="h4">{product.PRODUCT_NAME}</Typography>
          <Typography color="text.secondary">
            Код: {String(product.PRODUCT_ID)}
            {product.PRODUCT_DESCRIPTION ? ` · ${product.PRODUCT_DESCRIPTION}` : ""}
          </Typography>
        </Box>
        <Button variant="contained" onClick={() => setExpensesOpen(true)}>
          Разходи
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {/* Спецификация: материали */}
      <Typography variant="h6" sx={{ mb: 1 }}>Спецификация (материали)</Typography>
      <TableContainer component={Paper} sx={{ mb: 1 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Материал</TableCell>
              <TableCell>Мярка</TableCell>
              <TableCell align="right">Количество</TableCell>
              <TableCell align="right">Ед. цена (лв.)</TableCell>
              <TableCell align="right">Стойност (лв.)</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {calc.materials.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} align="center">Изделието няма материали.</TableCell>
              </TableRow>
            ) : (
              calc.materials.map((m) => (
                <TableRow key={m.MATERIAL_ID} hover>
                  <TableCell>
                    <Link component={RouterLink} to={`/materials/${m.MATERIAL_ID}`}>
                      {m.MATERIAL_NAME}
                    </Link>
                  </TableCell>
                  <TableCell>{m.MATERIAL_MEASURE || "—"}</TableCell>
                  <TableCell align="right">{m.BOM_QTY}</TableCell>
                  <TableCell align="right">
                    {m.unitPrice != null ? m.unitPrice.toFixed(2) : (
                      <Typography component="span" color="error" variant="body2">няма цена</Typography>
                    )}
                  </TableCell>
                  <TableCell align="right">{m.total.toFixed(2)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <Typography sx={{ textAlign: "right", fontWeight: "bold", mb: 4 }}>
        Общо материали: {calc.materialsTotal.toFixed(2)} лв.
      </Typography>

      {/* Други разходи */}
      <Typography variant="h6" sx={{ mb: 1 }}>Други разходи</Typography>
      <TableContainer component={Paper} sx={{ mb: 1 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Вид разход</TableCell>
              <TableCell align="right">Стойност (лв.)</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {calc.expenses.length === 0 ? (
              <TableRow>
                <TableCell colSpan={2} align="center">Изделието няма други разходи.</TableCell>
              </TableRow>
            ) : (
              calc.expenses.map((e) => (
                <TableRow key={e.EXPENCE_ID} hover>
                  <TableCell>{e.EXPENCE_NAME}</TableCell>
                  <TableCell align="right">{e.value.toFixed(2)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <Typography sx={{ textAlign: "right", fontWeight: "bold", mb: 4 }}>
        Общо други разходи: {calc.expensesTotal.toFixed(2)} лв.
      </Typography>

      {/* Калкулация на цената */}
      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>Калкулация</Typography>
        <Box sx={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 1 }}>
          <Typography>Общо материали: {calc.materialsTotal.toFixed(2)} лв.</Typography>
          <Typography>Общо други разходи: {calc.expensesTotal.toFixed(2)} лв.</Typography>
          <Typography fontWeight="bold">
            Общ разход за производство: {calc.productionCost.toFixed(2)} лв.
          </Typography>
          <Divider flexItem sx={{ my: 1 }} />
          <TextField
            size="small"
            type="number"
            label="Печалба (%)"
            value={profitPercent}
            onChange={(e) => setProfitPercent(e.target.value)}
            slotProps={{ htmlInput: { min: 0, step: "0.1" } }}
            error={profitInvalid}
            helperText={profitInvalid ? "Въведи процент ≥ 0" : ""}
            sx={{ width: 160 }}
          />
          <Typography>Печалба: {profit.toFixed(2)} лв.</Typography>
          <Typography variant="h5" color="primary">
            Цена: {price.toFixed(2)} лв.
          </Typography>
        </Box>
      </Paper>

      {/* Редакция на другите разходи (задача 1); след затваряне презареждаме */}
      {expensesOpen && (
        <ProductExpensesDialog
          product={product}
          onClose={() => {
            setExpensesOpen(false);
            setReloadKey((k) => k + 1);
          }}
        />
      )}
    </Container>
  );
}
