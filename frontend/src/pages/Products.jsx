import { useCallback, useEffect, useState } from "react";
import {
  Alert, Box, Button, Link, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Typography
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import { Link as RouterLink, useNavigate } from "react-router-dom";

import api from "../api/axiosConfig";
import ProductDialog from "../components/ProductDialog";
import ProductExpensesDialog from "../components/ProductExpensesDialog";
import ActionButton from "../components/ui/ActionButton";
import PageHeader from "../components/ui/PageHeader";
import SearchField from "../components/ui/SearchField";
import SectionCard from "../components/ui/SectionCard";
import TableStatusRow from "../components/ui/TableStatusRow";

export default function Products() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [expensesProduct, setExpensesProduct] = useState(null); // изделие, чиито разходи редактираме
  const navigate = useNavigate();

  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/products");
      setProducts(response.data);
    } catch (err) {
      setError(err.response?.data?.error || "Грешка при зареждане.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const filteredProducts = products.filter((p) => {
    const query = search.toLowerCase();
    return [
      p.PRODUCT_ID,
      p.PRODUCT_NAME,
      p.PRODUCT_DESCRIPTION
    ].some((value) =>
      String(value ?? "").toLowerCase().includes(query)
    );
  });

  return (
    <>
      <PageHeader
        title="Изделия"
        subtitle="Спецификации, разходи и калкулация на цената"
        actions={
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialogOpen(true)}>
            Добави изделие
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
        {/* Търсене */}
        <Box sx={{ p: 2, display: "flex", flexWrap: "wrap", gap: 2, alignItems: "center", justifyContent: "space-between" }}>
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder="Търсене по код, наименование или описание"
          />
          <Typography variant="body2" color="text.secondary">
            Намерени: {filteredProducts.length}
          </Typography>
        </Box>

        <TableContainer sx={{ borderTop: 1, borderColor: "divider" }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Код</TableCell>
                <TableCell>Наименование</TableCell>
                <TableCell>Описание</TableCell>
                <TableCell align="right">Действия</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {loading ? (
                <TableStatusRow colSpan={4} loading />
              ) : filteredProducts.length === 0 ? (
                <TableStatusRow colSpan={4} message="Няма намерени изделия." />
              ) : (
                filteredProducts.map((p) => (
                  <TableRow key={String(p.PRODUCT_ID)} hover>
                    <TableCell sx={{ color: "text.secondary" }}>{String(p.PRODUCT_ID)}</TableCell>
                    <TableCell>
                      <Link component={RouterLink} to={`/products/${p.PRODUCT_ID}`} underline="hover" fontWeight={500}>
                        {p.PRODUCT_NAME}
                      </Link>
                    </TableCell>
                    <TableCell sx={{ color: "text.secondary" }}>{p.PRODUCT_DESCRIPTION || "—"}</TableCell>
                    <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                      <ActionButton
                        title="Детайли"
                        icon={<VisibilityOutlinedIcon fontSize="small" />}
                        onClick={() => navigate(`/products/${p.PRODUCT_ID}`)}
                      />
                      <ActionButton
                        title="Други разходи"
                        icon={<ReceiptLongOutlinedIcon fontSize="small" />}
                        color="secondary"
                        onClick={() => setExpensesProduct(p)}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </SectionCard>

      <ProductDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSaved={() => {
          setSuccess("Изделието е добавено успешно.");
          loadProducts();
        }}
      />

      {/* Монтира се само когато е отворен, за да започва винаги с чисто състояние */}
      {expensesProduct && (
        <ProductExpensesDialog
          key={String(expensesProduct.PRODUCT_ID)}
          product={expensesProduct}
          onClose={() => setExpensesProduct(null)}
        />
      )}
    </>
  );
}
