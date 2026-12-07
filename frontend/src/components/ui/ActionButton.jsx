import { IconButton, Tooltip } from "@mui/material";

/**
 * Иконка-бутон с подсказка. Обвит е в <span>, за да се вижда подсказката
 * и когато бутонът е неактивен.
 */
export default function ActionButton({ title, icon, onClick, disabled = false, color = "default" }) {
  return (
    <Tooltip title={title}>
      <span>
        <IconButton size="small" color={color} onClick={onClick} disabled={disabled} aria-label={title}>
          {icon}
        </IconButton>
      </span>
    </Tooltip>
  );
}
