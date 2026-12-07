import { useCallback, useEffect, useState } from "react";
import {
  Alert, Box, Button, Chip, Link, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Typography
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import PriceChangeOutlinedIcon from "@mui/icons-material/PriceChangeOutlined";
import { Link as RouterLink, useNavigate } from "react-router-dom";

import api from "../api/axiosConfig";
import MaterialDialog from "../components/MaterialDialog";
import MaterialPriceDialog from "../components/MaterialPriceDialog";
import ActionButton from "../components/ui/ActionButton";
import PageHeader from "../components/ui/PageHeader";
import SearchField from "../components/ui/SearchField";
import SectionCard from "../components/ui/SectionCard";
import TableStatusRow from "../components/ui/TableStatusRow";
import { formatMeasure, formatMoney } from "../utils/format";

export default function Materials() {
  const [materials, setMaterials] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [priceMaterial, setPriceMaterial] = useState(null);
  const navigate = useNavigate();

  // Зареждане на материалите
  const loadMaterials = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/materials");
      setMaterials(response.data);
    } catch (err) {
      setError(err.response?.data?.error || "Грешка при зареждане.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMaterials();
  }, [loadMaterials]);

  // Бърз филтър
  const filteredMaterials = materials.filter((m) => {
    const query = search.toLowerCase();

    return [
      m.MATERIAL_ID,
      m.MATERIAL_NAME,
      m.MATERIAL_DESCRIPTION
    ].some((value) =>
      String(value ?? "").toLowerCase().includes(query)
    );
  });

  // Добавяне
  const handleAdd = () => {
    setSelectedMaterial(null);
    setDialogOpen(true);
  };

  // Редактиране
  const handleEdit = (material) => {
    setSelectedMaterial(material);
    setDialogOpen(true);
  };

  return (
    <>
      <PageHeader
        title="Материали"
        subtitle="Номенклатура на материалите и техните цени"
        actions={
          <Button variant="contained" startIcon={<AddIcon />} onClick={handleAdd}>
            Добави материал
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
            placeholder="Търсене по код, наименование или характеристики"
          />
          <Typography variant="body2" color="text.secondary">
            Намерени: {filteredMaterials.length}
          </Typography>
        </Box>

        <TableContainer sx={{ borderTop: 1, borderColor: "divider" }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Код</TableCell>
                <TableCell>Наименование</TableCell>
                <TableCell>Характеристики</TableCell>
                <TableCell>Мярка</TableCell>
                <TableCell align="right">Последна цена</TableCell>
                <TableCell align="right">Изделия</TableCell>
                <TableCell align="right">Действия</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {loading ? (
                <TableStatusRow colSpan={7} loading />
              ) : filteredMaterials.length === 0 ? (
                <TableStatusRow colSpan={7} message="Няма намерени материали." />
              ) : (
                filteredMaterials.map((m) => {
                  const used = Number(m._count?.BOM || 0);
                  const price = m.PRICE_LIST?.[0]?.PRICE_PRICE;

                  return (
                    <TableRow key={String(m.MATERIAL_ID)} hover>
                      <TableCell sx={{ color: "text.secondary" }}>{String(m.MATERIAL_ID)}</TableCell>
                      <TableCell>
                        <Link component={RouterLink} to={`/materials/${m.MATERIAL_ID}`} underline="hover" fontWeight={500}>
                          {m.MATERIAL_NAME}
                        </Link>
                      </TableCell>
                      <TableCell sx={{ color: "text.secondary", maxWidth: 280 }}>
                        {m.MATERIAL_DESCRIPTION || "—"}
                      </TableCell>
                      <TableCell>{formatMeasure(m.MATERIAL_MEASURE)}</TableCell>
                      <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                        {price != null ? formatMoney(price) : "—"}
                      </TableCell>
                      <TableCell align="right">
                        <Chip
                          size="small"
                          label={used}
                          color={used > 0 ? "primary" : "default"}
                          variant={used > 0 ? "filled" : "outlined"}
                        />
                      </TableCell>
                      <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                        <ActionButton
                          title="Детайли"
                          icon={<VisibilityOutlinedIcon fontSize="small" />}
                          onClick={() => navigate(`/materials/${m.MATERIAL_ID}`)}
                        />
                        <ActionButton
                          title={used > 0 ? "Материалът се използва в изделия и не може да се редактира" : "Редакция"}
                          icon={<EditOutlinedIcon fontSize="small" />}
                          disabled={used > 0}
                          onClick={() => handleEdit(m)}
                        />
                        <ActionButton
                          title="Нова цена"
                          icon={<PriceChangeOutlinedIcon fontSize="small" />}
                          color="secondary"
                          onClick={() => setPriceMaterial(m)}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </SectionCard>

      <MaterialDialog
        open={dialogOpen}
        material={selectedMaterial}
        onClose={() => setDialogOpen(false)}
        onSaved={() => {
          setSuccess(selectedMaterial ? "Материалът е редактиран успешно." : "Материалът е добавен успешно.");
          loadMaterials();
        }}
      />

      <MaterialPriceDialog
        open={Boolean(priceMaterial)}
        material={priceMaterial}
        onClose={() => setPriceMaterial(null)}
        onSaved={() => {
          setSuccess(`Новата цена на „${priceMaterial?.MATERIAL_NAME}“ е записана успешно.`);
          loadMaterials();
        }}
      />
    </>
  );
}
