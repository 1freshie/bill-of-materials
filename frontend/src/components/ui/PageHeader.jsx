import { Box, Button, Typography } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useNavigate } from "react-router-dom";

/**
 * Заглавна част на страница: (връщане назад) + заглавие + подзаглавие + действия вдясно.
 */
export default function PageHeader({ title, subtitle, backTo, backLabel, actions }) {
  const navigate = useNavigate();

  return (
    <Box sx={{ mb: 3 }}>
      {backTo && (
        <Button
          size="small"
          color="inherit"
          startIcon={<ArrowBackIcon fontSize="small" />}
          onClick={() => navigate(backTo)}
          sx={{ mb: 1, ml: -1, color: "text.secondary" }}
        >
          {backLabel || "Назад"}
        </Button>
      )}

      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          gap: 2,
          justifyContent: "space-between",
          alignItems: "flex-end",
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h4" component="h1">
            {title}
          </Typography>
          {subtitle && (
            <Typography color="text.secondary" sx={{ mt: 0.5 }}>
              {subtitle}
            </Typography>
          )}
        </Box>

        {actions && <Box sx={{ display: "flex", gap: 1 }}>{actions}</Box>}
      </Box>
    </Box>
  );
}
