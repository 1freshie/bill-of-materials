import { CircularProgress, TableCell, TableRow, Typography } from "@mui/material";

/** Ред в таблица за състояние „зарежда се“ или „няма данни“. */
export default function TableStatusRow({ colSpan, loading = false, message }) {
  return (
    <TableRow>
      <TableCell colSpan={colSpan} align="center" sx={{ py: 5 }}>
        {loading ? (
          <CircularProgress size={28} />
        ) : (
          <Typography variant="body2" color="text.secondary">
            {message}
          </Typography>
        )}
      </TableCell>
    </TableRow>
  );
}
