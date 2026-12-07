import { useEffect, useState } from "react";
import {
  Alert, Box, Button, Chip, CircularProgress, Grid, Link,
  Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Typography
} from "@mui/material";
import PriceChangeOutlinedIcon from "@mui/icons-material/PriceChangeOutlined";
import { Link as RouterLink, useParams } from "react-router-dom";

import api from "../api/axiosConfig";
import MaterialPriceDialog from "../components/MaterialPriceDialog";
import InfoField from "../components/ui/InfoField";
import PageHeader from "../components/ui/PageHeader";
import SectionCard from "../components/ui/SectionCard";
import TableStatusRow from "../components/ui/TableStatusRow";
import { formatDate, formatMeasure, formatMoney } from "../utils/format";

/**
 * Детайлен преглед на материал (RQ-4):
 * основни данни, актуална цена, изделия, в които се използва, и история на цените.
 */
export default function MaterialDetails() {
  const { id } = useParams();          // кодът от адреса /materials/:id

  const [material, setMaterial] = useState(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0); // увеличава се, за да презаредим данните
  const [priceOpen, setPriceOpen] = useState(false);
  const [success, setSuccess] = useState("");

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
  }, [id, reloadKey]);

  const backProps = { backTo: "/materials", backLabel: "Към материали" };

  // Грешка (напр. несъществуващ материал)
  if (error) {
    return (
      <>
        <PageHeader title="Материал" {...backProps} />
        <Alert severity="error">{error}</Alert>
      </>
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

  const measure = formatMeasure(material.MATERIAL_MEASURE);

  return (
    <>
      <PageHeader
        {...backProps}
        title={material.MATERIAL_NAME}
        subtitle={`Код: ${String(material.MATERIAL_ID)}`}
        actions={
          <Button variant="contained" startIcon={<PriceChangeOutlinedIcon />} onClick={() => setPriceOpen(true)}>
            Нова цена
          </Button>
        }
      />

      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess("")}>
          {success}
        </Alert>
      )}

      {/* Основни данни */}
      <SectionCard title="Основни данни" sx={{ mb: 3 }}>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 6 }}>
            <InfoField label="Характеристики">{material.MATERIAL_DESCRIPTION || "—"}</InfoField>
          </Grid>
          <Grid size={{ xs: 6, md: 2 }}>
            <InfoField label="Мярка">{measure}</InfoField>
          </Grid>
          <Grid size={{ xs: 6, md: 2 }}>
            <InfoField label="Актуална цена">
              {material.currentPrice ? (
                <>
                  <Typography component="span" fontWeight={600}>
                    {formatMoney(material.currentPrice.PRICE_PRICE)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                    от {formatDate(material.currentPrice.PRICE_DATE)}
                  </Typography>
                </>
              ) : (
                <Typography component="span" color="error" variant="body2">
                  няма цена към днешна дата
                </Typography>
              )}
            </InfoField>
          </Grid>
          <Grid size={{ xs: 6, md: 2 }}>
            <InfoField label="Използва се в">
              <Typography component="span" fontWeight={600}>{material.productsCount}</Typography> изделия
            </InfoField>
          </Grid>
        </Grid>
      </SectionCard>

      <Grid container spacing={3}>
        {/* Изделия, в които се използва */}
        <Grid size={{ xs: 12, md: 7 }}>
          <SectionCard title="Изделия" subtitle="Изделия, в които участва материалът" padded={false}>
            <TableContainer>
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
                    <TableStatusRow colSpan={3} message="Материалът не се използва в изделия." />
                  ) : (
                    material.BOM.map((row) => (
                      <TableRow key={String(row.PRODUCT.PRODUCT_ID)} hover>
                        <TableCell sx={{ color: "text.secondary" }}>{String(row.PRODUCT.PRODUCT_ID)}</TableCell>
                        <TableCell>
                          <Link component={RouterLink} to={`/products/${row.PRODUCT.PRODUCT_ID}`} underline="hover" fontWeight={500}>
                            {row.PRODUCT.PRODUCT_NAME}
                          </Link>
                        </TableCell>
                        <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                          {Number(row.BOM_QTY)} {material.MATERIAL_MEASURE ? measure : ""}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </SectionCard>
        </Grid>

        {/* История на цените */}
        <Grid size={{ xs: 12, md: 5 }}>
          <SectionCard title="История на цените" padded={false}>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Дата</TableCell>
                    <TableCell align="right">Цена</TableCell>
                    <TableCell align="right">Статус</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {material.PRICE_LIST.length === 0 ? (
                    <TableStatusRow colSpan={3} message="Няма въведени цени." />
                  ) : (
                    material.PRICE_LIST.map((p) => (
                      <TableRow key={p.PRICE_DATE + p.PRICE_PRICE} hover>
                        <TableCell>{formatDate(p.PRICE_DATE)}</TableCell>
                        <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>{formatMoney(p.PRICE_PRICE)}</TableCell>
                        <TableCell align="right">
                          {p.isFuture ? (
                            <Chip label="предстояща" color="warning" size="small" variant="outlined" />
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
          </SectionCard>
        </Grid>
      </Grid>

      <MaterialPriceDialog
        open={priceOpen}
        material={material}
        onClose={() => setPriceOpen(false)}
        onSaved={() => {
          setSuccess("Новата цена е записана успешно.");
          setReloadKey((k) => k + 1);
        }}
      />
    </>
  );
}
