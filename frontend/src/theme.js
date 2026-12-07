import { createTheme } from "@mui/material/styles";
import { bgBG } from "@mui/material/locale";

/**
 * Обща тема на приложението – цветове, типография и вид на компонентите.
 * Всички страници ползват тези настройки, за да изглеждат еднакво.
 */
const theme = createTheme(
  {
    palette: {
      primary: { main: "#2f5bd3", light: "#eef2fd", dark: "#2249b0" },
      secondary: { main: "#0f8a7e" },
      background: { default: "#f5f7fb", paper: "#ffffff" },
      text: { primary: "#1d2433", secondary: "#5f6b7d" },
      divider: "#e3e8ef",
    },
    shape: { borderRadius: 10 },
    typography: {
      fontFamily: '"Inter", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      h4: { fontSize: "1.75rem", fontWeight: 700, letterSpacing: "-0.01em" },
      h5: { fontSize: "1.35rem", fontWeight: 700 },
      h6: { fontSize: "1.05rem", fontWeight: 600 },
      subtitle1: { fontWeight: 600 },
      subtitle2: { fontWeight: 600 },
      button: { textTransform: "none", fontWeight: 600 },
    },
    components: {
      MuiButton: {
        defaultProps: { disableElevation: true },
      },
      MuiPaper: {
        styleOverrides: {
          outlined: ({ theme }) => ({ borderColor: theme.palette.divider }),
        },
      },
      MuiAppBar: {
        defaultProps: { elevation: 0, color: "inherit" },
        styleOverrides: {
          root: ({ theme }) => ({
            backgroundColor: theme.palette.background.paper,
            borderBottom: `1px solid ${theme.palette.divider}`,
          }),
        },
      },
      MuiTableCell: {
        styleOverrides: {
          root: ({ theme }) => ({ borderColor: theme.palette.divider }),
          head: ({ theme }) => ({
            backgroundColor: "#f8fafc",
            color: theme.palette.text.secondary,
            fontSize: "0.8rem",
            fontWeight: 600,
            whiteSpace: "nowrap",
          }),
        },
      },
      MuiTableRow: {
        styleOverrides: {
          root: { "&:last-child > td": { borderBottom: 0 } },
        },
      },
      MuiDialogTitle: {
        styleOverrides: { root: { fontSize: "1.15rem", fontWeight: 600 } },
      },
      MuiDialogActions: {
        styleOverrides: { root: { padding: "12px 24px 20px" } },
      },
      MuiTooltip: {
        defaultProps: { arrow: true },
      },
      MuiChip: {
        styleOverrides: { root: { fontWeight: 500 } },
      },
      MuiAlert: {
        styleOverrides: { root: { alignItems: "center" } },
      },
    },
  },
  bgBG
);

export default theme;
