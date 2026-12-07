import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";

import api from "../api/axiosConfig";
import PageHeader from "../components/ui/PageHeader";
import SectionCard from "../components/ui/SectionCard";
import TableStatusRow from "../components/ui/TableStatusRow";

export default function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Зареждане на разходите
  const loadExpenses = async () => {
    try {
      const response = await api.get("/expenses");
      setExpenses(response.data);
    } catch (err) {
      setError(err.response?.data?.error || "Грешка при зареждане.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExpenses();
  }, []);

  // Добавяне на нов разход
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      await api.post("/expenses", {
        EXPENCE_ID: Number(id),
        EXPENCE_NAME: name.trim(),
      });

      setOpen(false);
      setId("");
      setName("");
      setSuccess("Разходът е добавен успешно.");

      await loadExpenses();
    } catch (err) {
      setError(err.response?.data?.error || "Грешка при добавяне.");
    }
  };

  return (
    <>
      <PageHeader
        title="Разходи"
        subtitle="Видове допълнителни разходи за производство"
        actions={
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>
            Добави разход
          </Button>
        }
      />

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess("")}>
          {success}
        </Alert>
      )}

      <SectionCard padded={false}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell width={120}>Код</TableCell>
                <TableCell>Наименование</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {loading ? (
                <TableStatusRow colSpan={2} loading />
              ) : expenses.length === 0 ? (
                <TableStatusRow colSpan={2} message="Няма регистрирани разходи." />
              ) : (
                expenses.map((expense) => (
                  <TableRow key={String(expense.EXPENCE_ID)} hover>
                    <TableCell sx={{ color: "text.secondary" }}>{String(expense.EXPENCE_ID)}</TableCell>
                    <TableCell sx={{ fontWeight: 500 }}>{expense.EXPENCE_NAME}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </SectionCard>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs">
        <form onSubmit={handleSubmit}>
          <DialogTitle>Нов разход</DialogTitle>

          <DialogContent>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
              <TextField
                fullWidth
                required
                autoFocus
                label="Код"
                type="number"
                value={id}
                onChange={(e) => setId(e.target.value)}
              />

              <TextField
                fullWidth
                required
                label="Наименование"
                slotProps={{ htmlInput: { maxLength: 20 } }}
                helperText={`${name.length}/20 символа`}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Box>
          </DialogContent>

          <DialogActions>
            <Button onClick={() => setOpen(false)}>Отказ</Button>
            <Button type="submit" variant="contained">
              Добави
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </>
  );
}
