import { Alert, Paper, Stack, Typography } from "@mui/material";
import { TaecontaFacturaPreviewResponse } from "../../../../types/taecontaTimbrado";
import { money } from "./ClientHistoryProducts";
export default function FiscalProducts({ preview, multiproduct = false }: { preview: TaecontaFacturaPreviewResponse; multiproduct?: boolean }) {
  const lines = preview.data.productos ?? preview.data.conceptos ?? [];
  return <Stack spacing={1}>
    {(multiproduct || lines.length > 1) && <Alert severity="warning">El timbrado de movimientos con varios productos está pendiente de habilitación en el backend fiscal.</Alert>}
    {lines.map((line, index) => <Paper variant="outlined" sx={{ p: 2 }} key={index}>
      <Typography fontWeight={800}>{line.nombre ?? `Producto ${index + 1}`}</Typography>
      <Typography>{line.descripcion}</Typography>
      <Typography variant="body2">Clave SAT: {line.clave_producto ?? "Sin clave"} · Unidad SAT: {line.clave_unidad ?? "Sin clave"}</Typography>
      <Typography variant="body2">Cantidad: {line.cantidad} · Precio sin IVA: {money(line.precio_unitario_sin_iva)}</Typography>
      <Typography variant="body2">Subtotal: {line.subtotal == null ? "—" : money(line.subtotal)} · IVA: {line.iva == null ? "—" : money(line.iva)} · Total: {line.total == null ? "—" : money(line.total)}</Typography>
    </Paper>)}
  </Stack>;
}
