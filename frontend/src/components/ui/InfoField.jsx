import { Box, Typography } from "@mui/material";

/** Двойка „етикет – стойност“ за детайлни страници. */
export default function InfoField({ label, children }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 0.25 }}>
        {label}
      </Typography>
      <Typography component="div">{children}</Typography>
    </Box>
  );
}
