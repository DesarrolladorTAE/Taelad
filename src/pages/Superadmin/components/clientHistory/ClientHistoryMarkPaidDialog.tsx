import { useEffect, useRef, useState } from "react";
import { Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import PaymentsRoundedIcon from "@mui/icons-material/PaymentsRounded";
import { ClientHistoryRecord, markSuperAdminClientHistoryPaid } from "../../../../services/superadminService";
import { productLabel } from "./ClientHistoryProductDetails";
import { money } from "./ClientHistoryProducts";

type Props = {
  record: ClientHistoryRecord | null;
  onClose: () => void;
  onPaid: (record: ClientHistoryRecord, message: string) => Promise<void>;
};

function paymentError(error: unknown): string {
  const response = (error as { response?: { data?: { message?: string; errors?: Record<string, string[]> } } })?.response?.data;
  const validation = response?.errors ? Object.values(response.errors).flat()[0] : null;
  return validation || response?.message || "No fue posible marcar el movimiento como pagado. Intenta nuevamente.";
}

export default function ClientHistoryMarkPaidDialog({ record, onClose, onPaid }: Props) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const savingRef = useRef(false);
  useEffect(() => { setError(null); }, [record?.id]);

  async function confirmPayment() {
    if (!record || record.status !== "pendiente" || (!Number.isFinite(Number(record.importe)) || Number(record.importe) <= 0) || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setError(null);
    try {
      const response = await markSuperAdminClientHistoryPaid(record.id);
      await onPaid(response.data, response.message);
      onClose();
    } catch (requestError) {
      setError(paymentError(requestError));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return <Dialog open={Boolean(record)} onClose={() => { if (!savingRef.current) onClose(); }} maxWidth="xs" fullWidth aria-labelledby="mark-paid-title" aria-describedby="mark-paid-description" PaperProps={{ sx: { borderRadius: "18px" } }}>
    <DialogTitle id="mark-paid-title" sx={{ pb: 1, pt: 3, px: 3 }}>
      <Box sx={theme => ({ width: 48, height: 48, mb: 2, borderRadius: "12px", display: "grid", placeItems: "center", color: "success.main", bgcolor: alpha(theme.palette.success.main, 0.1) })}><PaymentsRoundedIcon /></Box>
      <Typography component="span" variant="h6" fontWeight={800}>¿Marcar como pagado?</Typography>
    </DialogTitle>
    <DialogContent sx={{ px: 3 }}>
      <Stack spacing={2}>
        <Typography id="mark-paid-description" variant="body2" color="text.secondary">Confirma que recibiste el pago completo de este movimiento para actualizar su estado.</Typography>
        {record && <Box sx={{ p: 2, borderRadius: "10px", border: 1, borderColor: "divider", bgcolor: "action.hover" }}>
          <Typography variant="caption" color="text.secondary">Movimiento {record.folio || "#" + record.id}</Typography>
          <Typography fontWeight={750} sx={{ mt: 0.5, overflowWrap: "anywhere" }}>{[record.cliente?.name, record.cliente?.apellidos].filter(Boolean).join(" ")}</Typography>
          <Typography variant="body2" color="text.secondary" mb={2}>{productLabel(record)}</Typography>
          <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "center" }} spacing={2}><Typography variant="h5" fontWeight={850}>{money(record.importe)}</Typography><Stack direction="row" spacing={1} alignItems="center"><Chip size="small" label="Pendiente" color="warning" variant="outlined" /><Typography color="text.secondary">→</Typography><Chip size="small" label="Pagado" color="success" variant="outlined" /></Stack></Stack>
        </Box>}
        {error && <Alert severity="error">{error}</Alert>}
      </Stack>
    </DialogContent>
    <DialogActions sx={{ px: 3, pb: 3, pt: 1, gap: 1, flexDirection: { xs: "column-reverse", sm: "row" }, alignItems: { xs: "stretch", sm: "center" }, "& > :not(:first-of-type)": { ml: 0 } }}>
      <Button disabled={saving} onClick={onClose} sx={{ textTransform: "none", borderRadius: "10px" }}>Cancelar</Button>
      <Button variant="contained" color="success" disabled={saving || record?.status !== "pendiente" || !Number.isFinite(Number(record?.importe)) || Number(record?.importe) <= 0} onClick={() => void confirmPayment()} startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <PaymentsRoundedIcon />} sx={{ textTransform: "none", borderRadius: "10px", fontWeight: 750, boxShadow: "none" }}>{saving ? "Guardando…" : "Sí, marcar como pagado"}</Button>
    </DialogActions>
  </Dialog>;
}
