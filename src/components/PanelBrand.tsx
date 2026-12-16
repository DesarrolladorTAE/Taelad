import { Box, Tooltip, Typography, useTheme } from "@mui/material";

export const companyName = "Tecnologías Administrativas ELAD";

export default function PanelBrand({ compact = false }: { compact?: boolean }) {
  const dark = useTheme().palette.mode === "dark";
  return (
    <Tooltip title={compact ? companyName : ""} placement="right" describeChild>
      <Box
        role="img"
        aria-label={companyName}
        sx={{
          display: "flex", alignItems: "center", gap: 1,
          justifyContent: compact ? "center" : "flex-start",
          minWidth: 0, minHeight: 48, width: "100%", flexShrink: 0,
        }}
      >
        <Box component="img" src="/logoTAE.png" alt="" width={44} height={40}
          sx={{
            flexShrink: 0, objectFit: "contain", maxWidth: "100%",
            filter: dark ? "none" : "brightness(0) saturate(100%) invert(10%) sepia(13%) saturate(1340%) hue-rotate(174deg)",
          }}
        />
        {!compact && (
          <Typography component="span" sx={{
            minWidth: 0, color: "text.primary", fontFamily: '"Plus Jakarta Sans", Inter, system-ui, sans-serif',
            fontWeight: 650, fontSize: "0.8125rem", lineHeight: 1.4, overflowWrap: "anywhere",
          }}>
            <Box component="span" display="block">Tecnologías</Box>
            Administrativas <Box component="span" sx={{ color: "primary.main", fontWeight: 700 }}>ELAD</Box>
          </Typography>
        )}
      </Box>
    </Tooltip>
  );
}
