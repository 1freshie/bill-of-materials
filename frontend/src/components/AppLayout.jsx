import { AppBar, Box, Button, Container, Toolbar, Tooltip, Typography, IconButton } from "@mui/material";
import AccountTreeOutlinedIcon from "@mui/icons-material/AccountTreeOutlined";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import LayersOutlinedIcon from "@mui/icons-material/LayersOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import { NavLink, Outlet } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

// Основна навигация
const navItems = [
  { to: "/dashboard", label: "Табло", icon: <DashboardOutlinedIcon fontSize="small" /> },
  { to: "/materials", label: "Материали", icon: <LayersOutlinedIcon fontSize="small" /> },
  { to: "/products", label: "Изделия", icon: <Inventory2OutlinedIcon fontSize="small" /> },
  { to: "/expenses", label: "Разходи", icon: <ReceiptLongOutlinedIcon fontSize="small" /> },
];

/** Обща рамка за всички защитени страници: горна лента с навигация + съдържание. */
export default function AppLayout() {
  const { user, logout } = useAuth();

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <AppBar position="sticky">
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ gap: 1 }}>
            {/* Лого */}
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mr: { xs: 1, md: 3 } }}>
              <AccountTreeOutlinedIcon color="primary" />
              <Typography variant="h6" sx={{ display: { xs: "none", sm: "block" }, whiteSpace: "nowrap" }}>
                BOM система
              </Typography>
            </Box>

            {/* Навигация */}
            <Box component="nav" sx={{ display: "flex", gap: 0.5, flexGrow: 1 }}>
              {navItems.map((item) => (
                <Button
                  key={item.to}
                  component={NavLink}
                  to={item.to}
                  startIcon={item.icon}
                  color="inherit"
                  sx={{
                    color: "text.secondary",
                    px: 1.5,
                    minWidth: 0,
                    "& .MuiButton-startIcon": { mr: { xs: 0, md: 1 } },
                    "&.active": { color: "primary.main", bgcolor: "primary.light" },
                  }}
                >
                  <Box component="span" sx={{ display: { xs: "none", md: "inline" } }}>
                    {item.label}
                  </Box>
                </Button>
              ))}
            </Box>

            {/* Потребител */}
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ display: { xs: "none", sm: "block" }, maxWidth: 220 }}
              noWrap
            >
              {user?.email}
            </Typography>
            <Tooltip title="Изход">
              <IconButton onClick={logout} aria-label="Изход">
                <LogoutOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Toolbar>
        </Container>
      </AppBar>

      <Container maxWidth="lg" component="main" sx={{ py: 4 }}>
        <Outlet />
      </Container>
    </Box>
  );
}
