import { Box, Divider, InputAdornment, TextField, Typography } from "@mui/material";
import { formatMoney } from "../../utils/format";

function Row({ label, value, strong = false }) {
  return (
    <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2, py: 0.5 }}>
      <Typography variant="body2" color={strong ? "text.primary" : "text.secondary"} fontWeight={strong ? 600 : 400}>
        {label}
      </Typography>
      <Typography variant="body2" fontWeight={strong ? 600 : 500} sx={{ whiteSpace: "nowrap" }}>
        {formatMoney(value)}
      </Typography>
    </Box>
  );
}

/**
 * Калкулация на цената (RQ-5): материали + разходи → себестойност → печалба → цена.
 * Ползва се както в детайлите на изделие, така и в диалога за ново изделие.
 */
export default function CalculationSummary({
  materialsTotal, expensesTotal, productionCost,
  profitPercent, onProfitPercentChange, profitInvalid, profit, price,
}) {
  return (
    <Box>
      <Row label="Общо материали" value={materialsTotal} />
      <Row label="Общо други разходи" value={expensesTotal} />
      <Divider sx={{ my: 1 }} />
      <Row label="Разход за производство" value={productionCost} strong />

      <TextField
        size="small"
        type="number"
        label="Печалба"
        value={profitPercent}
        onChange={(e) => onProfitPercentChange(e.target.value)}
        error={profitInvalid}
        helperText={profitInvalid ? "Въведи процент ≥ 0" : ""}
        fullWidth
        sx={{ mt: 2, mb: 1 }}
        slotProps={{
          htmlInput: { min: 0, step: "0.1" },
          input: { endAdornment: <InputAdornment position="end">%</InputAdornment> },
        }}
      />
      <Row label="Печалба" value={profit} />

      <Box
        sx={{
          mt: 2,
          p: 2,
          borderRadius: 2,
          bgcolor: "primary.light",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Typography fontWeight={600} color="primary.dark">
          Цена
        </Typography>
        <Typography variant="h5" color="primary.dark" sx={{ whiteSpace: "nowrap" }}>
          {formatMoney(price)}
        </Typography>
      </Box>
    </Box>
  );
}
