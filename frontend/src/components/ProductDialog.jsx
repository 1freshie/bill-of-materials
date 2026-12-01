import { useEffect, useState } from "react";
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent,
  DialogTitle, Divider, FormControl, InputLabel, MenuItem,
  Select, Table, TableBody, TableCell, TableHead, TableRow,
  TextField, Typography
} from "@mui/material";

import api from "../api/axiosConfig";

import { lineTotal, percentOf, sumMoney } from "../utils/money";

const emptyForm = {
  PRODUCT_ID: "",
  PRODUCT_NAME: "",
  PRODUCT_DESCRIPTION: "",
};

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

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <form onSubmit={handleSubmit}>
        <DialogTitle>Регистрация на ново изделие</DialogTitle>

        <DialogContent dividers>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

          <TextField
            fullWidth
            margin="normal"
            label="Код"
            name="PRODUCT_ID"
            type="number"
            value={form.PRODUCT_ID}
            onChange={handleChange}
            required
          />

          <TextField
            fullWidth
            margin="normal"
            label="Наименование"
            name="PRODUCT_NAME"
            value={form.PRODUCT_NAME}
            onChange={handleChange}
            required
          />

          <TextField
            fullWidth
            margin="normal"
            label="Описание"
            name="PRODUCT_DESCRIPTION"
            multiline
            rows={2}
            value={form.PRODUCT_DESCRIPTION}
            onChange={handleChange}
          />

          <Divider sx={{ my: 3 }} />

          {/* Спецификация на материали (BOM) */}
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
            <Typography variant="h6">Необходими материали</Typography>
            <Button size="small" variant="outlined" onClick={handleAddMaterialRow}>
              + Добави материал
            </Button>
          </Box>

          {selectedMaterials.length > 0 && (
            <>
              <Table size="small" sx={{ mb: 1 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Материал</TableCell>
                    <TableCell width="130">Количество</TableCell>
                    <TableCell width="140">Ед. цена (лв.)</TableCell>
                    <TableCell width="130">Общо (лв.)</TableCell>
                    <TableCell width="60"></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {selectedMaterials.map((row, index) => {
                    const rowTotal = lineTotal(row.BOM_QTY, row.unitPrice);

                    return (
                      <TableRow key={index}>
                        <TableCell>
                          <FormControl fullWidth size="small">
                            <InputLabel>Избери материал</InputLabel>
                            <Select
                              value={row.MATERIAL_ID}
                              label="Избери материал"
                              onChange={(e) => handleMaterialChange(index, "MATERIAL_ID", e.target.value)}
                            >
                              {availableMaterials.map((m) => (
                                <MenuItem key={String(m.MATERIAL_ID)} value={m.MATERIAL_ID}>
                                  {m.MATERIAL_NAME} ({m.MATERIAL_MEASURE || "бр."})
                                </MenuItem>
                              ))}
                            </Select>
                          </FormControl>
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
                            slotProps={{ htmlInput: { min: 0, step: "0.01" } }}
                            value={row.unitPrice}
                            onChange={(e) => handleMaterialChange(index, "unitPrice", e.target.value)}
                          />
                        </TableCell>
                        <TableCell>{rowTotal.toFixed(2)}</TableCell>
                        <TableCell>
                          <Button color="error" size="small" onClick={() => handleRemoveMaterialRow(index)}>
                            X
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              <Typography sx={{ textAlign: "right", fontWeight: "bold", mb: 3 }}>
                Общо материали: {materialsTotal.toFixed(2)} лв.
              </Typography>
            </>
          )}

          <Divider sx={{ my: 3 }} />

          {/* Други разходи */}
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
            <Typography variant="h6">Други разходи</Typography>
            <Button size="small" variant="outlined" onClick={handleAddExpenseRow}>
              + Добави разход
            </Button>
          </Box>

          {selectedExpenses.length > 0 && (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Вид разход</TableCell>
                  <TableCell width="180">Стойност (лв.)</TableCell>
                  <TableCell width="60"></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {selectedExpenses.map((row, index) => (
                  <TableRow key={index}>
                    <TableCell>
                      <FormControl fullWidth size="small">
                        <InputLabel>Избери разход</InputLabel>
                        <Select
                          value={row.EXPENCE_ID}
                          label="Избери разход"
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
                        </Select>
                      </FormControl>
                    </TableCell>
                    <TableCell>
                      <TextField
                        size="small"
                        type="number"
                        slotProps={{ htmlInput: { min: 0, step: "0.01" } }}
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
                    <TableCell>
                      <Button color="error" size="small" onClick={() => handleRemoveExpenseRow(index)}>
                        X
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <Divider sx={{ my: 3 }} />

          {/* Калкулация (RQ-5) */}
          <Box sx={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 1 }}>
            <Typography>Общо материали: {materialsTotal.toFixed(2)} лв.</Typography>
            <Typography>Общо други разходи: {expensesTotal.toFixed(2)} лв.</Typography>
            <Typography fontWeight="bold">
              Общ разход за производство: {productionCost.toFixed(2)} лв.
            </Typography>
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
            <Typography variant="h6" color="primary">
              Цена: {price.toFixed(2)} лв.
            </Typography>
          </Box>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={onClose} disabled={saving}>Отказ</Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? "Записване..." : "Запази"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}