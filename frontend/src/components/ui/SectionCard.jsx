import { Box, Paper, Typography } from "@mui/material";

/**
 * Карта-секция с еднакъв вид: заглавие и действие горе, съдържание отдолу.
 * С padded={false} съдържанието (напр. таблица) опира в краищата на картата.
 */
export default function SectionCard({ title, subtitle, action, padded = true, children, sx }) {
  return (
    <Paper variant="outlined" sx={{ overflow: "hidden", ...sx }}>
      {(title || action) && (
        <Box
          sx={{
            px: 2.5,
            py: 2,
            display: "flex",
            flexWrap: "wrap",
            gap: 2,
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: 1,
            borderColor: "divider",
          }}
        >
          <Box>
            {title && <Typography variant="h6">{title}</Typography>}
            {subtitle && (
              <Typography variant="body2" color="text.secondary">
                {subtitle}
              </Typography>
            )}
          </Box>
          {action}
        </Box>
      )}
      <Box sx={padded ? { p: 2.5 } : undefined}>{children}</Box>
    </Paper>
  );
}
