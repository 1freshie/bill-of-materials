import { Avatar, Box, Card, CardActionArea, Grid, Skeleton, Typography } from "@mui/material";
import LayersOutlinedIcon from "@mui/icons-material/LayersOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import api from "../api/axiosConfig";
import { useAuth } from "../context/AuthContext";
import PageHeader from "../components/ui/PageHeader";

// Разделите на системата, показани като карти
const sections = [
  {
    key: "materials",
    to: "/materials",
    title: "Материали",
    description: "Номенклатура на материалите и техните цени",
    icon: <LayersOutlinedIcon />,
    color: "#2f5bd3",
    bg: "#eef2fd",
  },
  {
    key: "products",
    to: "/products",
    title: "Изделия",
    description: "Спецификации, разходи и калкулация на цената",
    icon: <Inventory2OutlinedIcon />,
    color: "#0f8a7e",
    bg: "#e6f5f3",
  },
  {
    key: "expenses",
    to: "/expenses",
    title: "Разходи",
    description: "Видове допълнителни разходи за производство",
    icon: <ReceiptLongOutlinedIcon />,
    color: "#b45309",
    bg: "#fdf3e7",
  },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [counts, setCounts] = useState({});

  // Брой записи във всеки раздел (ако заявка се провали, просто не показваме число)
  useEffect(() => {
    let cancelled = false;

    Promise.allSettled(sections.map((s) => api.get(`/${s.key}`))).then((results) => {
      if (cancelled) return;
      const next = {};
      results.forEach((r, i) => {
        next[sections[i].key] = r.status === "fulfilled" ? r.value.data.length : null;
      });
      setCounts(next);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <PageHeader title="Табло" subtitle={`Добре дошли, ${user?.email ?? ""}`} />

      <Grid container spacing={2.5}>
        {sections.map((s) => (
          <Grid key={s.key} size={{ xs: 12, sm: 6, md: 4 }}>
            <Card variant="outlined" sx={{ height: "100%" }}>
              <CardActionArea onClick={() => navigate(s.to)} sx={{ height: "100%", p: 2.5 }}>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 2 }}>
                  <Avatar variant="rounded" sx={{ bgcolor: s.bg, color: s.color }}>
                    {s.icon}
                  </Avatar>
                  <ArrowForwardIcon fontSize="small" sx={{ color: "text.disabled" }} />
                </Box>

                <Typography variant="body2" color="text.secondary">
                  {s.title}
                </Typography>
                <Typography variant="h4" component="p" sx={{ my: 0.5 }}>
                  {counts[s.key] === undefined ? <Skeleton width={48} /> : counts[s.key] ?? "—"}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {s.description}
                </Typography>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>
    </>
  );
}
