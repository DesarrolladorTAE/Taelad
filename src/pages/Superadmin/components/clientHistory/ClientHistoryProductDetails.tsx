import { Paper, Stack, Typography } from "@mui/material";
import { ClientHistoryRecord } from "../../../../services/superadminService";
import { money } from "./ClientHistoryProducts";
export const productLabel = (record: ClientHistoryRecord) => record.detalles?.length ? record.detalles.length > 1 ? `${record.detalles.length} productos` : record.detalles[0].producto_nombre : record.producto_nombre;
export default function ClientHistoryProductDetails({ record }: { record: ClientHistoryRecord }) {
  const lines = record.detalles?.length ? record.detalles : [{ ...record, orden: 1 }];
  return <Stack spacing={1} sx={{ width: "100%", mt: 2 }}>
    {lines.map((line, index) => <Paper variant="outlined" sx={{ p: 1.5 }} key={line.id ?? index}>
      <Typography fontWeight={800}>{line.producto_nombre}</Typography>
      {line.concepto && <Typography variant="body2">{line.concepto}</Typography>}
      <Typography variant="body2">Cantidad: {Number(line.cantidad)} · Precio unitario: {money(line.precio_unitario)}</Typography>
      <Typography fontWeight={700}>Importe: {money(line.importe)}</Typography>
    </Paper>)}
    <Typography fontWeight={900}>Total del movimiento: {money(record.importe)}</Typography>
  </Stack>;
}
