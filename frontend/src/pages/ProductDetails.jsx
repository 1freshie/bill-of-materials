import { useEffect, useState } from "react";
import {
  Alert, Box, Button, CircularProgress, Grid, Link,
  Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Typography
} from "@mui/material";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import { Link as RouterLink, useParams } from "react-router-dom";

import api from "../api/axiosConfig";
import ProductExpensesDialog from "../components/ProductExpensesDialog";
import CalculationSummary from "../components/ui/CalculationSummary";
import PageHeader from "../components/ui/PageHeader";
import SectionCard from "../components/ui/SectionCard";
import TableStatusRow from "../components/ui/TableStatusRow";
import { formatMeasure, formatMoney } from "../utils/format";
import { percentOf, sumMoney } from "../utils/money";

// Ред „Общо“ в края на таблица
function TotalRow({ label, value, colSpan }) {
  return (
    <TableRow sx={{ bgcolor: "#f8fafc" }}>
      <TableCell colSpan={colSpan} sx={{ fontWeight: 600 }}>{label}</TableCell>
      <TableCell align="right" sx={{ fontWeight: 600, whiteSpace: "nowrap" }}>{formatMoney(value)}</TableCell>
    </TableRow>
  );
}

/**
 * Детайлен преглед на изделие (RQ-3, RQ-4, RQ-5):
 * спецификация (материали), други разходи и калкулация на цената.
 * Данните и сумите идват от GET /api/products/:id (поле calculation).
 */
export default function ProductDetails() {
  const { id } = useParams();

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

  const backProps = { backTo: "/products", backLabel: "Към изделия" };

  if (error && !product) {
    return (
      <>
        <PageHeader title="Изделие" {...backProps} />
        <Alert severity="error">{error}</Alert>
      </>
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
    <>
      <PageHeader
        {...backProps}
        title={product.PRODUCT_NAME}
        subtitle={
          `Код: ${String(product.PRODUCT_ID)}` +
          (product.PRODUCT_DESCRIPTION ? ` · ${product.PRODUCT_DESCRIPTION}` : "")
        }
        actions={
          <Button variant="contained" startIcon={<ReceiptLongOutlinedIcon />} onClick={() => setExpensesOpen(true)}>
            Други разходи
          </Button>
        }
      />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Grid container spacing={3} sx={{ alignItems: "flex-start" }}>
        <Grid size={{ xs: 12, md: 8 }} sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
          {/* Спецификация: материали */}
          <SectionCard title="Спецификация" subtitle="Материали, необходими за изделието" padded={false}>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Материал</TableCell>
                    <TableCell>Мярка</TableCell>
                    <TableCell align="right">Количество</TableCell>
                    <TableCell align="right">Ед. цена</TableCell>
                    <TableCell align="right">Стойност</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {calc.materials.length === 0 ? (
                    <TableStatusRow colSpan={5} message="Изделието няма материали." />
                  ) : (
                    <>
                      {calc.materials.map((m) => (
                        <TableRow key={m.MATERIAL_ID} hover>
                          <TableCell>
                            <Link component={RouterLink} to={`/materials/${m.MATERIAL_ID}`} underline="hover" fontWeight={500}>
                              {m.MATERIAL_NAME}
                            </Link>
                          </TableCell>
                          <TableCell>{formatMeasure(m.MATERIAL_MEASURE)}</TableCell>
                          <TableCell align="right">{m.BOM_QTY}</TableCell>
                          <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                            {m.unitPrice != null ? formatMoney(m.unitPrice) : (
                              <Typography component="span" color="error" variant="body2">няма цена</Typography>
                            )}
                          </TableCell>
                          <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>{formatMoney(m.total)}</TableCell>
                        </TableRow>
                      ))}
                      <TotalRow label="Общо материали" value={calc.materialsTotal} colSpan={4} />
                    </>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </SectionCard>

          {/* Други разходи */}
          <SectionCard title="Други разходи" padded={false}>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Вид разход</TableCell>
                    <TableCell align="right">Стойност</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {calc.expenses.length === 0 ? (
                    <TableStatusRow colSpan={2} message="Изделието няма други разходи." />
                  ) : (
                    <>
                      {calc.expenses.map((e) => (
                        <TableRow key={e.EXPENCE_ID} hover>
                          <TableCell>{e.EXPENCE_NAME}</TableCell>
                          <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>{formatMoney(e.value)}</TableCell>
                        </TableRow>
                      ))}
                      <TotalRow label="Общо други разходи" value={calc.expensesTotal} colSpan={1} />
                    </>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </SectionCard>
        </Grid>

        {/* Калкулация на цената */}
        <Grid size={{ xs: 12, md: 4 }} sx={{ position: { md: "sticky" }, top: { md: 88 } }}>
          <SectionCard title="Калкулация">
            <CalculationSummary
              materialsTotal={calc.materialsTotal}
              expensesTotal={calc.expensesTotal}
              productionCost={calc.productionCost}
              profitPercent={profitPercent}
              onProfitPercentChange={setProfitPercent}
              profitInvalid={profitInvalid}
              profit={profit}
              price={price}
            />
          </SectionCard>
        </Grid>
      </Grid>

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
    </>
  );
}
