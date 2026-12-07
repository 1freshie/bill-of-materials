import { useEffect, useState } from "react";
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent,
  DialogTitle, Grid, InputAdornment, MenuItem, Paper,
  Table, TableBody, TableCell, TableHead, TableRow,
  TextField, Typography
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";

import api from "../api/axiosConfig";
import ActionButton from "./ui/ActionButton";
import CalculationSummary from "./ui/CalculationSummary";
import { formatMeasure, formatMoney } from "../utils/format";
import { lineTotal, percentOf, sumMoney } from "../utils/money";

const emptyForm = {
  PRODUCT_ID: "",
  PRODUCT_NAME: "",
  PRODUCT_DESCRIPTION: "",
};

// Заглавие на секция в диалога, с бутон за добавяне вдясно
function SectionTitle({ title, onAdd, addLabel }) {
  return (
    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
      <Typography variant="subtitle1">{title}</Typography>
      {onAdd && (
        <Button size="small" startIcon={<AddIcon />} onClick={onAdd}>
          {addLabel}
        </Button>
      )}
    </Box>
  );
}

// Подсказка, когато в секция още няма редове
function EmptyHint({ children }) {
  return (
    <Box
      sx={{
        py: 2.5,
        textAlign: "center",
        border: 1,
        borderStyle: "dashed",
        borderColor: "divider",
        borderRadius: 2,
      }}
    >
      <Typography variant="body2" color="text.secondary">{children}</Typography>
    </Box>
  );
}

export default function ProductDialog({ open, onClose, onSaved }) {
  const [form, setForm] = useState(emptyForm);
  const [availableMaterials, setAvailableMaterials] = useState([]);
  const [availableExpenses, setAvailableExpenses] = useState([]);

  const [selectedMaterials, setSelectedMaterials] = useState([]);
  const [selectedExpenses, setSelectedExpenses] = useState([]);

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [profitPercent, setProfitPercent] = useState("20");

  // При отваряне зареждаме номенклатурите и нулираме формата
  useEffect(() => {
    if (open) {
      setForm(emptyForm);
      setSelectedMaterials([]);
      setSelectedExpenses([]);
      setError("");
      setProfitPercent("20");

      api.get("/materials")
        .then((res) => setAvailableMaterials(res.data))
        .catch(console.error);

      api.get("/expenses")
        .then((res) => setAvailableExpenses(res.data))
        .catch(console.error);
    }
  }, [open]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // ------------------- Логика за Материали (BOM) -------------------
  const handleAddMaterialRow = () => {
    setSelectedMaterials([
      ...selectedMaterials,
      { MATERIAL_ID: "", BOM_QTY: "1", unitPrice: "0" }
    ]);
  };

  const handleMaterialChange = (index, field, value) => {
    const updated = [...selectedMaterials];
    updated[index][field] = value;

    // При избор на материал, по подразбиране вземаме актуалната цена от ценовата му листа
    if (field === "MATERIAL_ID") {
      const mat = availableMaterials.find((m) => String(m.MATERIAL_ID) === String(value));
      const defaultPrice = mat?.PRICE_LIST?.[0]?.PRICE_PRICE || 0;
      updated[index].unitPrice = String(defaultPrice);
    }

    setSelectedMaterials(updated);
  };

  const handleRemoveMaterialRow = (index) => {
    setSelectedMaterials(selectedMaterials.filter((_, i) => i !== index));
  };

  // ------------------- Логика за Други разходи -------------------
  const handleAddExpenseRow = () => {
    setSelectedExpenses([
      ...selectedExpenses,
      { EXPENCE_ID: "", EXPRENCE_VALUE: "0" }
    ]);
  };

  const handleExpenseChange = (index, field, value) => {
    const updated = [...selectedExpenses];
    updated[index][field] = value;
    setSelectedExpenses(updated);
  };

  const handleRemoveExpenseRow = (index) => {
    setSelectedExpenses(selectedExpenses.filter((_, i) => i !== index));
  };

  // ------------------- Запис на Изделието -------------------
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.PRODUCT_NAME.trim()) {
      setError("Наименованието на изделието е задължително.");
      return;
    }

    const id = Number(form.PRODUCT_ID);
    if (!Number.isSafeInteger(id) || id <= 0) {
      setError("Въведи валиден код на изделие.");
      return;
    }

    const badRowIndex = selectedExpenses.findIndex(
      (e) => !e.EXPENCE_ID || e.EXPRENCE_VALUE === "" || Number(e.EXPRENCE_VALUE) < 0
    );
    if (badRowIndex !== -1) {
      setError(`Други разходи, ред ${badRowIndex + 1}: избери разход и въведи стойност ≥ 0.`);
      return;
    }

    const data = {
      PRODUCT_ID: id,
      PRODUCT_NAME: form.PRODUCT_NAME.trim(),
      PRODUCT_DESCRIPTION: form.PRODUCT_DESCRIPTION.trim() || null,
      materials: selectedMaterials
        .filter((m) => m.MATERIAL_ID && Number(m.BOM_QTY) > 0)
        .map((m) => ({
          MATERIAL_ID: Number(m.MATERIAL_ID),
          BOM_QTY: Number(m.BOM_QTY)
        })),
      expenses: selectedExpenses
        .map((e) => ({
          EXPENCE_ID: Number(e.EXPENCE_ID),
          EXPRENCE_VALUE: Number(e.EXPRENCE_VALUE)
        }))
    };

    try {
      setSaving(true);
      await api.post("/products", data);

      onClose();
      onSaved();
    } catch (err) {
      setError(err.response?.data?.error || "Грешка при запис на изделието.");
    } finally {
      setSaving(false);
    }
  };

  const materialsTotal = sumMoney(
    selectedMaterials.map((row) => lineTotal(row.BOM_QTY, row.unitPrice))
  );

  const expensesTotal = sumMoney(selectedExpenses.map((e) => Number(e.EXPRENCE_VALUE) || 0));
  const productionCost = sumMoney([materialsTotal, expensesTotal]);
  const profitInvalid = profitPercent === "" || Number(profitPercent) < 0;
  const profit = profitInvalid ? 0 : percentOf(productionCost, profitPercent);
  const price = sumMoney([productionCost, profit]);

  const moneyAdornment = { endAdornment: <InputAdornment position="end">лв.</InputAdornment> };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="lg">
      <form onSubmit={handleSubmit}>
        <DialogTitle>Ново изделие</DialogTitle>

        <DialogContent dividers>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

          <Grid container spacing={3}>
            {/* Лява колона: данни, материали и разходи */}
            <Grid size={{ xs: 12, md: 8 }} sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
              {/* Основни данни */}
              <Box>
                <SectionTitle title="Основни данни" />
                <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
                  <Box sx={{ display: "flex", gap: 2, flexDirection: { xs: "column", sm: "row" } }}>
                    <TextField
                      label="Код"
                      name="PRODUCT_ID"
                      type="number"
                      value={form.PRODUCT_ID}
                      onChange={handleChange}
                      required
                      sx={{ width: { xs: "100%", sm: 160 }, flexShrink: 0 }}
                    />
                    <TextField
                      fullWidth
                      label="Наименование"
                      name="PRODUCT_NAME"
                      value={form.PRODUCT_NAME}
                      onChange={handleChange}
                      required
                    />
                  </Box>
                  <TextField
                    fullWidth
                    label="Описание"
                    name="PRODUCT_DESCRIPTION"
                    multiline
                    rows={2}
                    value={form.PRODUCT_DESCRIPTION}
                    onChange={handleChange}
                  />
                </Box>
              </Box>

              {/* Спецификация на материали (BOM) */}
              <Box>
                <SectionTitle title="Материали" onAdd={handleAddMaterialRow} addLabel="Добави материал" />

                {selectedMaterials.length === 0 ? (
                  <EmptyHint>Все още няма добавени материали.</EmptyHint>
                ) : (
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Материал</TableCell>
                        <TableCell width={120}>Количество</TableCell>
                        <TableCell width={150}>Ед. цена</TableCell>
                        <TableCell width={110} align="right">Общо</TableCell>
                        <TableCell width={48} />
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {selectedMaterials.map((row, index) => {
                        const rowTotal = lineTotal(row.BOM_QTY, row.unitPrice);

                        return (
                          <TableRow key={index}>
                            <TableCell>
                              <TextField
                                select
                                fullWidth
                                size="small"
                                label="Избери материал"
                                value={row.MATERIAL_ID}
                                onChange={(e) => handleMaterialChange(index, "MATERIAL_ID", e.target.value)}
                              >
                                {availableMaterials.map((m) => (
                                  <MenuItem key={String(m.MATERIAL_ID)} value={m.MATERIAL_ID}>
                                    {m.MATERIAL_NAME} ({m.MATERIAL_MEASURE ? formatMeasure(m.MATERIAL_MEASURE) : "бр."})
                                  </MenuItem>
                                ))}
                              </TextField>
                            </TableCell>
                            <TableCell>
                              <TextField
                                size="small"
                                type="number"
                                slotProps={{ htmlInput: { min: 0.001, step: "0.001" } }}
                                value={row.BOM_QTY}
                                onChange={(e) => handleMaterialChange(index, "BOM_QTY", e.target.value)}
                              />
                            </TableCell>
                            <TableCell>
                              <TextField
                                size="small"
                                type="number"
                                slotProps={{ htmlInput: { min: 0, step: "0.01" }, input: moneyAdornment }}
                                value={row.unitPrice}
                                onChange={(e) => handleMaterialChange(index, "unitPrice", e.target.value)}
                              />
                            </TableCell>
                            <TableCell align="right" sx={{ whiteSpace: "nowrap", fontWeight: 500 }}>
                              {formatMoney(rowTotal)}
                            </TableCell>
                            <TableCell>
                              <ActionButton
                                title="Премахни"
                                icon={<DeleteOutlineIcon fontSize="small" />}
                                color="error"
                                onClick={() => handleRemoveMaterialRow(index)}
                              />
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </Box>

              {/* Други разходи */}
              <Box>
                <SectionTitle title="Други разходи" onAdd={handleAddExpenseRow} addLabel="Добави разход" />

                {selectedExpenses.length === 0 ? (
                  <EmptyHint>Все още няма добавени разходи.</EmptyHint>
                ) : (
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Вид разход</TableCell>
                        <TableCell width={170}>Стойност</TableCell>
                        <TableCell width={48} />
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {selectedExpenses.map((row, index) => (
                        <TableRow key={index}>
                          <TableCell sx={{ verticalAlign: "top" }}>
                            <TextField
                              select
                              fullWidth
                              size="small"
                              label="Избери разход"
                              value={row.EXPENCE_ID}
                              onChange={(e) => handleExpenseChange(index, "EXPENCE_ID", e.target.value)}
                            >
                              {availableExpenses.map((ex) => {
                                const usedInOtherRow = selectedExpenses.some(
                                  (other, otherIndex) =>
                                    otherIndex !== index && String(other.EXPENCE_ID) === String(ex.EXPENCE_ID)
                                );

                                return (
                                  <MenuItem
                                    key={String(ex.EXPENCE_ID)}
                                    value={ex.EXPENCE_ID}
                                    disabled={usedInOtherRow}
                                  >
                                    {ex.EXPENCE_NAME}
                                  </MenuItem>
                                );
                              })}
                            </TextField>
                          </TableCell>
                          <TableCell sx={{ verticalAlign: "top" }}>
                            <TextField
                              size="small"
                              type="number"
                              slotProps={{ htmlInput: { min: 0, step: "0.01" }, input: moneyAdornment }}
                              value={row.EXPRENCE_VALUE}
                              onChange={(e) => handleExpenseChange(index, "EXPRENCE_VALUE", e.target.value)}
                              error={row.EXPRENCE_VALUE === "" || Number(row.EXPRENCE_VALUE) < 0}
                              helperText={
                                row.EXPRENCE_VALUE === "" || Number(row.EXPRENCE_VALUE) < 0
                                  ? "Въведи стойност ≥ 0"
                                  : ""
                              }
                            />
                          </TableCell>
                          <TableCell sx={{ verticalAlign: "top", pt: 1.5 }}>
                            <ActionButton
                              title="Премахни"
                              icon={<DeleteOutlineIcon fontSize="small" />}
                              color="error"
                              onClick={() => handleRemoveExpenseRow(index)}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </Box>
            </Grid>

            {/* Дясна колона: калкулация (RQ-5) */}
            <Grid size={{ xs: 12, md: 4 }}>
              <Paper variant="outlined" sx={{ p: 2.5, position: { md: "sticky" }, top: 0 }}>
                <SectionTitle title="Калкулация" />
                <CalculationSummary
                  materialsTotal={materialsTotal}
                  expensesTotal={expensesTotal}
                  productionCost={productionCost}
                  profitPercent={profitPercent}
                  onProfitPercentChange={setProfitPercent}
                  profitInvalid={profitInvalid}
                  profit={profit}
                  price={price}
                />
              </Paper>
            </Grid>
          </Grid>
        </DialogContent>

        <DialogActions>
          <Button onClick={onClose} disabled={saving}>Отказ</Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? "Записване..." : "Запази"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
