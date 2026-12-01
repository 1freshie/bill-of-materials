import { useEffect, useState } from "react";
import {
  Alert, Box, Button, CircularProgress, Dialog, DialogActions,
  DialogContent, DialogTitle, FormControl, InputLabel, MenuItem,
  Select, Table, TableBody, TableCell, TableHead, TableRow,
  TextField, Typography
} from "@mui/material";

import api from "../api/axiosConfig";

/**
 * Редакция на "Други разходи" на вече създадено изделие (RQ-4).
 * Записва чрез PUT /api/products/:id/expenses (заменя целия списък).
 *
 * Компонентът е отделен нарочно: за да се махне, се изтрива този файл
 * и бутонът "Разходи" в pages/Products.jsx.
 *
 * Монтира се само когато е отворен (виж Products.jsx), затова всяко
 * отваряне започва с чисто състояние.
 */
export default function ProductExpensesDialog({ product, onClose }) {
  const [availableExpenses, setAvailableExpenses] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Зареждаме текущите разходи на изделието и номенклатурата на разходите
  useEffect(() => {
    let cancelled = false;

    Promise.all([
      api.get(`/products/${product.PRODUCT_ID}`),
      api.get("/expenses"),
    ])
      .then(([productRes, expensesRes]) => {
        if (cancelled) return;
        setAvailableExpenses(expensesRes.data);
        setRows(
          productRes.data.OTHER_EXPENCES.map((e) => ({
            EXPENCE_ID: String(e.EXPENCE_ID),
            EXPRENCE_VALUE: String(e.EXPRENCE_VALUE),
          }))
        );
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.response?.data?.error || "Грешка при зареждане на разходите.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [product.PRODUCT_ID]);

  const handleAddRow = () => {
    setRows([...rows, { EXPENCE_ID: "", EXPRENCE_VALUE: "0" }]);
    setSuccess("");
  };

  const handleChange = (index, field, value) => {
    setRows(rows.map((row, i) => (i === index ? { ...row, [field]: value } : row)));
    setSuccess("");
  };

  const handleRemoveRow = (index) => {
    setRows(rows.filter((_, i) => i !== index));
    setSuccess("");
  };

  const handleSave = async () => {
    setError("");
    setSuccess("");

    const badRowIndex = rows.findIndex(
      (r) => !r.EXPENCE_ID || r.EXPRENCE_VALUE === "" || Number(r.EXPRENCE_VALUE) < 0
    );
    if (badRowIndex !== -1) {
      setError(`Ред ${badRowIndex + 1}: избери разход и въведи стойност ≥ 0.`);
      return;
    }

    try {
      setSaving(true);
      const response = await api.put(`/products/${product.PRODUCT_ID}/expenses`, {
        expenses: rows.map((r) => ({
          EXPENCE_ID: Number(r.EXPENCE_ID),
          EXPRENCE_VALUE: Number(r.EXPRENCE_VALUE),
        })),
      });

      // Показваме записаното от сървъра
      setRows(
        response.data.map((e) => ({
          EXPENCE_ID: String(e.EXPENCE_ID),
          EXPRENCE_VALUE: String(e.EXPRENCE_VALUE),
        }))
      );
      setSuccess("Разходите са записани.");
    } catch (err) {
      setError(err.response?.data?.error || "Грешка при запис на разходите.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Други разходи – {product.PRODUCT_NAME}</DialogTitle>

      <DialogContent dividers>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", my: 3 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <Box sx={{ display: "flex", justifyContent: "flex-end", mb: 1 }}>
              <Button size="small" variant="outlined" onClick={handleAddRow}>
                + Добави разход
              </Button>
            </Box>

            {rows.length === 0 ? (
              <Typography color="text.secondary" sx={{ textAlign: "center", my: 2 }}>
                Изделието няма други разходи.
              </Typography>
            ) : (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Вид разход</TableCell>
                    <TableCell width="180">Стойност (лв.)</TableCell>
                    <TableCell width="60"></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((row, index) => {
                    const valueInvalid =
                      row.EXPRENCE_VALUE === "" || Number(row.EXPRENCE_VALUE) < 0;

                    return (
                      <TableRow key={index}>
                        <TableCell>
                          <FormControl fullWidth size="small">
                            <InputLabel>Избери разход</InputLabel>
                            <Select
                              value={row.EXPENCE_ID}
                              label="Избери разход"
                              onChange={(e) => handleChange(index, "EXPENCE_ID", e.target.value)}
                            >
                              {availableExpenses.map((ex) => {
                                const usedInOtherRow = rows.some(
                                  (other, otherIndex) =>
                                    otherIndex !== index &&
                                    String(other.EXPENCE_ID) === String(ex.EXPENCE_ID)
                                );

                                return (
                                  <MenuItem
                                    key={String(ex.EXPENCE_ID)}
                                    value={String(ex.EXPENCE_ID)}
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
                            onChange={(e) => handleChange(index, "EXPRENCE_VALUE", e.target.value)}
                            error={valueInvalid}
                            helperText={valueInvalid ? "Въведи стойност ≥ 0" : ""}
                          />
                        </TableCell>
                        <TableCell>
                          <Button color="error" size="small" onClick={() => handleRemoveRow(index)}>
                            X
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose} disabled={saving}>Затвори</Button>
        <Button variant="contained" onClick={handleSave} disabled={loading || saving}>
          {saving ? "Записване..." : "Запази"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
