import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  LinearProgress,
  Stack,
  Typography,
} from "@mui/material";
import { base, affinities, percent, projectName, Row } from "./folio";
import { spanish } from "./spanish";
import { message } from "./api";
import client from "../../services/axiosClient";

export function Meter({
  label,
  value,
  caption,
}: {
  label: string;
  value: number;
  caption?: string;
}) {
  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" gap={1} mb={0.7}>
        <Typography variant="body2">{label}</Typography>
        <Typography variant="body2" fontWeight={700}>
          {caption ?? percent(value)}
        </Typography>
      </Stack>
      <LinearProgress
        variant="determinate"
        value={Math.min(100, Math.max(0, Number(value) || 0))}
        sx={{
          height: 7,
          borderRadius: 4,
          bgcolor: "action.selected",
          "& .MuiLinearProgress-bar": { borderRadius: 4 },
        }}
      />
    </Box>
  );
}
export function Affinity({
  data,
  full = false,
}: {
  data: any;
  full?: boolean;
}) {
  const rows = affinities(data);
  return (
    <Stack gap={2}>
      {!rows.length && (
        <Typography variant="body2" color="text.secondary">
          Sin datos de afinidad.
        </Typography>
      )}
      {rows.map((p, i) => (
        <Box key={p.project_id ?? i}>
          <Meter
            label={projectName(p)}
            value={p.affinity}
            caption={percent(p.affinity)}
          />
          <Typography variant="caption" color="text.secondary">
            Cobertura · {percent(p.coverage)}
          </Typography>
          {full && !!p.unassessed?.length && (
            <Typography variant="body2" mt={0.5}>
              Sin evaluar ·{" "}
              {p.unassessed
                .map((v: any) => spanish(String(v.name ?? v.key ?? v)))
                .join(", ")}
            </Typography>
          )}
        </Box>
      ))}
      {full && (
        <Alert severity="info" icon={false}>
          La afinidad considera solo las competencias evaluadas. Una cobertura
          parcial limita la comparación. Sugerir un proyecto no lo asigna.
        </Alert>
      )}
    </Stack>
  );
}
export async function pdf(id: number, signal?: AbortSignal) {
  const { data } = await client.get(base + id + "/pdf", {
    signal,
    responseType: "blob",
    headers: { Accept: "application/pdf, application/json" },
  });
  if (!data.type?.includes("application/pdf"))
    throw Error("El servidor no devolvió un PDF válido.");
  return URL.createObjectURL(data);
}
export function Preview({
  id,
  version,
  close,
}: {
  id: number;
  version: number;
  close: () => void;
}) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    const c = new AbortController();
    let current = "";
    setUrl("");
    setError("");
    pdf(id, c.signal)
      .then((v) => {
        if (c.signal.aborted) URL.revokeObjectURL(v);
        else {
          current = v;
          setUrl(v);
        }
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(message(e));
      });
    return () => {
      c.abort();
      if (current) URL.revokeObjectURL(current);
    };
  }, [id, version]);
  return (
    <Dialog open onClose={close} fullWidth maxWidth="lg">
      <DialogTitle>Informe interno · Folio #{id}</DialogTitle>
      <DialogContent dividers>
        {error ? (
          <Alert severity="error">{error}</Alert>
        ) : url ? (
          <iframe
            title="Vista previa del informe"
            src={url}
            style={{ width: "100%", height: "70vh", border: 0 }}
          />
        ) : (
          <LinearProgress />
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={close}>Cerrar</Button>
      </DialogActions>
    </Dialog>
  );
}
