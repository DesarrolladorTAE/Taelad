import { useEffect, useState } from "react";
import { Alert, Autocomplete, Box, Button, CircularProgress, Chip, Divider, Grid, IconButton, InputAdornment, Paper, Stack, TextField, Tooltip, Typography } from "@mui/material";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import { alpha } from "@mui/material/styles";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import { ClientHistoryProductSearchItem, searchSuperAdminClientHistoryProducts } from "../../../../services/superadminService";
export type ProductLine = { key: string; detailId?: number; product: ClientHistoryProductSearchItem | null; concept: string; quantity: string; price: string };
let nextKey = 0;
export const emptyProductLine = (): ProductLine => ({ key: String(++nextKey), product: null, concept: "", quantity: "1", price: "" });
const validNumber = (value: string) => value.trim() !== "" && Number.isFinite(Number(value));
export const validProductLines = (lines: ProductLine[]) => lines.length > 0 && Number.isFinite(productLinesTotal(lines)) && lines.every(line => line.product && validNumber(line.quantity) && Number(line.quantity) > 0 && validNumber(line.price) && Number(line.price) >= 0 && /^\d+(\.\d{1,2})?$/.test(line.price) && Number.isFinite(Number(line.quantity) * Number(line.price)));
export const lineTotal = (line: ProductLine) => {
  const amount = Number(line.quantity) * Number(line.price);
  return Number.isFinite(amount) ? Math.round((amount + Number.EPSILON) * 100) / 100 : 0;
};
export const productLinesTotal = (lines: ProductLine[]) => lines.reduce((total, line) => total + Math.round(lineTotal(line) * 100), 0) / 100;
export const money = (value: string | number) => Number(value).toLocaleString("es-MX", { style: "currency", currency: "MXN" });
function ProductRow({ line, onChange, onDelete, disabled, index, errors }: { errors?: Record<string, string>; index: number; line: ProductLine; onChange: (line: ProductLine) => void; onDelete: () => void; disabled: boolean }) {
  const [input, setInput] = useState("");
  const [options, setOptions] = useState<ClientHistoryProductSearchItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    setLoading(false); setOptions([]); setError(null);
    if (input.trim().length < 3 || input === line.product?.name) return;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const response = await searchSuperAdminClientHistoryProducts(input.trim());
        if (active) setOptions(response.data ?? []);
      } catch {
        if (active) setError("No fue posible buscar productos. Intenta nuevamente.");
      } finally { if (active) setLoading(false); }
    }, 450);
    return () => { active = false; window.clearTimeout(timer); };
  }, [input, line.product]);
  return (
    <Paper variant="outlined" sx={{ overflow: "hidden", borderRadius: "14px", borderColor: "divider", bgcolor: "background.paper", boxShadow: "0 2px 8px rgba(15, 23, 42, 0.025)" }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: { xs: 2, sm: 2.5 }, py: 1.25, borderBottom: 1, borderColor: "divider", bgcolor: "action.hover" }}>
        <Stack direction="row" spacing={1.25} alignItems="center" minWidth={0}>
          <Box sx={{ width: 28, height: 28, borderRadius: "8px", display: "grid", placeItems: "center", bgcolor: "background.paper", border: 1, borderColor: "divider", color: "text.secondary", fontSize: 12, fontWeight: 800 }}>{String(index + 1).padStart(2, "0")}</Box>
          <Typography variant="body2" fontWeight={750}>Producto {index + 1}</Typography>
        </Stack>
        <Tooltip title="Eliminar producto"><span><IconButton size="small" aria-label={"Eliminar " + (line.product?.name ?? "producto")} disabled={disabled} onClick={onDelete} sx={{ color: "text.secondary", "&:hover": { color: "error.main", bgcolor: "action.hover" } }}><DeleteOutlineRoundedIcon fontSize="small" /></IconButton></span></Tooltip>
      </Stack>
      <Box sx={{ p: { xs: 2, sm: 2.5 }, "& .MuiOutlinedInput-root": { borderRadius: "10px" }, "& .MuiFormHelperText-root": { mx: 0 } }}>
        {errors && Object.entries(errors).filter(([key]) => key.startsWith(`productos.${index}.`)).map(([key, message]) => <Alert severity="error" key={key} sx={{ mb: 1 }}>{message}</Alert>)}
        <Grid container spacing={2.5} alignItems="flex-start">
          <Grid item xs={12} sm={7}>
            <Autocomplete disabled={disabled} value={line.product} inputValue={input} options={options} filterOptions={items => items} getOptionLabel={item => item.name} isOptionEqualToValue={(a, b) => a.id === b.id} loading={loading} noOptionsText={input.trim().length < 3 ? "Escribe al menos 3 caracteres" : "Sin coincidencias"}
              onInputChange={(_, value, reason) => { setInput(value); if (reason === "input" && line.product) onChange({ ...line, product: null, price: "" }); }}
              onChange={(_, product) => onChange({ ...line, product, quantity: "1", price: product && Number.isFinite(Number(product.precio)) ? Number(product.precio).toFixed(2) : "" })}
              renderOption={(props, product) => <Box component="li" {...props} key={product.id} sx={{ display: "flex", justifyContent: "space-between !important", gap: 2 }}><Typography variant="body2">{product.name}</Typography><Typography variant="caption" color="text.secondary" whiteSpace="nowrap">{money(product.precio)}</Typography></Box>}
              renderInput={params => <TextField {...params} size="small" label="Producto o servicio" placeholder="Busca en el catálogo" required error={Boolean(error) || !line.product} helperText={error ?? "Escribe al menos 3 caracteres para buscar."} InputProps={{ ...params.InputProps, endAdornment: <>{loading && <CircularProgress size={18} />}{params.InputProps.endAdornment}</> }} />}
            />
          </Grid>
          <Grid item xs={12} sm={5}><TextField fullWidth size="small" disabled={disabled} label="Concepto / descripción" placeholder="Detalle adicional del producto" value={line.concept} helperText="Opcional" onChange={e => onChange({ ...line, concept: e.target.value })} /></Grid>
          <Grid item xs={6} sm={3}><TextField fullWidth size="small" required disabled={disabled} type="number" label="Cantidad" value={line.quantity} inputProps={{ min: 0.01, step: "any" }} error={!validNumber(line.quantity) || Number(line.quantity) <= 0} helperText={!validNumber(line.quantity) || Number(line.quantity) <= 0 ? "Debe ser mayor que cero" : undefined} onChange={e => onChange({ ...line, quantity: e.target.value })} /></Grid>
          <Grid item xs={6} sm={4}><TextField fullWidth size="small" required disabled={disabled} type="number" label="Precio unitario" value={line.price} InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }} inputProps={{ min: 0, step: 0.01 }} error={line.price === "" || (!validNumber(line.price) || Number(line.price) < 0 || !/^\d+(\.\d{1,2})?$/.test(line.price))} helperText={line.price === "" ? "Ingresa un precio" : (!validNumber(line.price) || Number(line.price) < 0 || !/^\d+(\.\d{1,2})?$/.test(line.price)) ? "Precio no negativo, hasta 2 decimales" : undefined} onChange={e => onChange({ ...line, price: e.target.value })} /></Grid>
          <Grid item xs={12} sm={5}><Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2} sx={{ minHeight: 40, px: 1.75, borderRadius: "10px", bgcolor: "action.hover" }}><Typography variant="body2" color="text.secondary">Importe</Typography><Typography aria-live="polite" fontWeight={800} sx={{ fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere" }}>{money(lineTotal(line))}</Typography></Stack></Grid>
        </Grid>
      </Box>
    </Paper>
  );
}
export default function ClientHistoryProducts({ lines, onChange, disabled, errors }: { errors?: Record<string, string>; lines: ProductLine[]; onChange: (lines: ProductLine[]) => void; disabled: boolean }) {
  return <Stack spacing={2.25}>
    <Stack direction="row" spacing={1} alignItems="center"><Inventory2OutlinedIcon sx={{ fontSize: 20, color: "primary.main" }} /><Typography fontWeight={800}>Productos del movimiento</Typography><Chip size="small" label={lines.length} sx={{ height: 22, fontWeight: 700 }} /></Stack>
    {lines.map((line, index) => <ProductRow errors={errors} key={line.key} index={index} line={line} disabled={disabled} onChange={updated => onChange(lines.map(item => item.key === line.key ? updated : item))} onDelete={() => onChange(lines.filter(item => item.key !== line.key))} />)}
    {!lines.length && <Alert severity="info">Agrega al menos un producto para registrar el movimiento.</Alert>}
    <Button variant="outlined" startIcon={<AddRoundedIcon />} disabled={disabled} onClick={() => onChange([...lines, emptyProductLine()])} sx={{ alignSelf: "flex-start", borderRadius: "10px", textTransform: "none", fontWeight: 700, px: 2, py: 1 }}>Agregar producto</Button>
    <Divider />
    <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "stretch", sm: "center" }} spacing={2}>
      <Typography variant="caption" color="text.secondary" sx={{ maxWidth: 310 }}>Revisa las cantidades y los precios de cada producto antes de guardar.</Typography>
      <Box sx={theme => ({ minWidth: { sm: 250 }, px: 2.5, py: 1.75, borderRadius: "12px", border: 1, borderColor: alpha(theme.palette.primary.main, 0.15), bgcolor: alpha(theme.palette.primary.main, 0.06) })}>
        <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "center" }} spacing={{ xs: 1, sm: 3 }}><Box><Typography variant="body2" fontWeight={700}>Total del movimiento</Typography><Typography variant="caption" color="text.secondary">{lines.length} {lines.length === 1 ? "producto" : "productos"} ? {lines.reduce((sum, line) => sum + (Number(line.quantity) || 0), 0)} unidades</Typography></Box><Typography variant="h5" fontWeight={850} color="primary.main" aria-live="polite" sx={{ fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere" }}>{money(productLinesTotal(lines))}</Typography></Stack>
      </Box>
    </Stack>
  </Stack>;
}
