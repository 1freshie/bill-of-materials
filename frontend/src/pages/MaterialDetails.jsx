import { useEffect, useState } from "react";
import {
  Alert, Box, Button, Chip, CircularProgress, Container, Link,
  Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Typography
} from "@mui/material";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";

import api from "../api/axiosConfig";

/**
 * Детайлен преглед на материал (RQ-4):
 * основни данни, актуална цена, изделия, в които се използва, и история на цените.
 */
export default function MaterialDetails() {
  const { id } = useParams();          // кодът от адреса /materials/:id
  const navigate = useNavigate();

  const [material, setMaterial] = useState(null);
  const [error, setError] = useState("");

  // Зареждане на материала от сървъра
  useEffect(() => {
    let cancelled = false;

    api.get(`/materials/${id}`)
      .then((res) => {
        if (!cancelled) setMaterial(res.data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.error || "Грешка при зареждане на материала.");
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

    const backButton = (
    <Button size="small" variant="outlined" onClick={() => navigate("/materials")} sx={{ mb: 1 }}>
      ← Назад към материали
    </Button>
  );

  // Грешка (напр. несъществуващ материал)
  if (error) {
    return (
      <Container maxWidth="lg" sx={{ mt: 5 }}>
        {backButton}
        <Alert severity="error">{error}</Alert>
      </Container>
    );
  }

  // Още се зарежда
  if (!material) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", mt: 10 }}>
        <CircularProgress />
      </Box>
    );
  }

  // Помощна функция: дата от сървъра → "15.11.2026 г."
  const formatDate = (value) =>
    new Date(value).toLocaleDateString("bg-BG", { timeZone: "UTC" });

  return (
    <Container maxWidth="lg" sx={{ mt: 5, mb: 5 }}>
            {/* Заглавие */}
      {backButton}
      <Typography variant="h4">{material.MATERIAL_NAME}</Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Код: {String(material.MATERIAL_ID)}
      </Typography>

      {/* Основни данни */}
      <Paper sx={{ p: 3, mb: 4 }}>
        <Typography>
          <strong>Характеристики:</strong> {material.MATERIAL_DESCRIPTION || "—"}
        </Typography>
        <Typography>
          <strong>Мярка:</strong> {material.MATERIAL_MEASURE || "—"}
        </Typography>
        <Typography>
          <strong>Актуална цена:</strong>{" "}
          {material.currentPrice
            ? `${Number(material.currentPrice.PRICE_PRICE).toFixed(2)} лв. (от ${formatDate(material.currentPrice.PRICE_DATE)})`
            : "няма цена към днешна дата"}
        </Typography>
        <Typography sx={{ mt: 2 }} variant="h6">
          Използва се в {material.productsCount} изделия
        </Typography>
      </Paper>

            {/* Изделия, в които се използва */}
      <Typography variant="h6" sx={{ mb: 1 }}>Изделия</Typography>
      <TableContainer component={Paper} sx={{ mb: 4 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Код</TableCell>
              <TableCell>Наименование</TableCell>
              <TableCell align="right">Количество</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {material.BOM.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} align="center">
                  Материалът не се използва в изделия.
                </TableCell>
              </TableRow>
            ) : (
              material.BOM.map((row) => (
                <TableRow key={String(row.PRODUCT.PRODUCT_ID)} hover>
                  <TableCell>{String(row.PRODUCT.PRODUCT_ID)}</TableCell>
                  <TableCell>
                    <Link component={RouterLink} to={`/products/${row.PRODUCT.PRODUCT_ID}`}>
                      {row.PRODUCT.PRODUCT_NAME}
                    </Link>
                  </TableCell>
                  <TableCell align="right">
                    {Number(row.BOM_QTY)} {material.MATERIAL_MEASURE || ""}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

            {/* История на цените */}
      <Typography variant="h6" sx={{ mb: 1 }}>История на цените</Typography>
      <TableContainer component={Paper} sx={{ mb: 4 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Дата</TableCell>
              <TableCell align="right">Цена (лв.)</TableCell>
              <TableCell>Статус</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {material.PRICE_LIST.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} align="center">
                  Няма въведени цени.
                </TableCell>
              </TableRow>
            ) : (
              material.PRICE_LIST.map((p) => (
                <TableRow key={p.PRICE_DATE + p.PRICE_PRICE} hover>
                  <TableCell>{formatDate(p.PRICE_DATE)}</TableCell>
                  <TableCell align="right">{Number(p.PRICE_PRICE).toFixed(2)}</TableCell>
                  <TableCell>
                    {p.isFuture ? (
                      <Chip label="предстояща" color="warning" size="small" />
                    ) : p.PRICE_DATE === material.currentPrice?.PRICE_DATE ? (
                      <Chip label="актуална" color="success" size="small" />
                    ) : null}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Container>
  );
}