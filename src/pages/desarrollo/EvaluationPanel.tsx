import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogActions,
  LinearProgress,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { LuArrowLeft, LuChartColumn } from "react-icons/lu";
import { WorkspaceIcon } from "../Superadmin/components/WorkspaceUI";
import { message } from "./api";
import {
  pages,
  preferred,
  dossier,
  detail,
  base,
  Row,
  percent,
  activityIds,
} from "./folio";
import { Affinity, Meter } from "./FolioReport";
import Interview from "./Interview";
import client from "../../services/axiosClient";
import { spanish, dateLabel } from "./spanish";

const steps = [
  "Resumen",
  "Actividades",
  "Defensa técnica",
  "Prácticas",
  "Calificación",
  "Afinidad",
  "Dictamen",
];
type FileData = Awaited<ReturnType<typeof dossier>>;
export function Summary({ person, folio }: { person: Row; folio?: Row }) {
  const result = folio?.result;
  return (
    <Card variant="outlined" sx={{ p: 2, borderRadius: 3, minWidth: 0 }}>
      <Stack gap={2}>
        <Typography variant="h6">{person.name}</Typography>
        {folio ? (
          <>
            <Typography variant="body2">
              Folio #{folio.id} · {spanish(folio.status)}
            </Typography>
            <Meter label="Avance" value={result?.progress ?? 0} />
            <Meter
              label="Calificación"
              value={result?.percentage}
              caption={percent(result?.percentage)}
            />
            <Typography variant="body2">
              Puntos · {result?.total ?? 0} de {result?.evaluated_max ?? 0}{" "}
              evaluados
            </Typography>
            <Affinity data={result?.affinity} />
          </>
        ) : (
          <Typography>Sin evaluación</Typography>
        )}
      </Stack>
    </Card>
  );
}
function Comparison({
  people,
  person,
  folio,
  close,
}: {
  people: Row[];
  person: Row;
  folio: Row;
  close: () => void;
}) {
  const others = people.filter((p) => p.id !== person.id);
  const [other, setOther] = useState(others[0]?.id);
  const [data, setData] = useState<Row | null>();
  const [error, setError] = useState("");
  useEffect(() => {
    if (!other) return;
    const c = new AbortController();
    setData(undefined);
    setError("");
    pages("residents/" + other + "/evaluations", c.signal)
      .then(async (rows) => {
        const latest = preferred(
          rows.filter(
            (r) => !["cancelled", "canceled", "superseded"].includes(r.status),
          ),
        );
        const value = latest ? await detail(latest.id, c.signal) : null;
        if (!c.signal.aborted) setData(value);
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(message(e));
      });
    return () => c.abort();
  }, [other]);
  return (
    <Dialog open fullWidth maxWidth="md" onClose={close}>
      <DialogTitle>Comparar residentes</DialogTitle>
      <DialogContent dividers>
        {!others.length ? (
          <Alert severity="info">Registra otro residente para comparar.</Alert>
        ) : (
          <Stack spacing={2}>
            <TextField
              select
              label="Comparar con"
              value={other}
              onChange={(e) => setOther(Number(e.target.value))}
            >
              {others.map((p) => (
                <MenuItem key={p.id} value={p.id}>
                  {p.name} · #{p.id}
                </MenuItem>
              ))}
            </TextField>
            <Typography variant="body2" color="text.secondary">
              Se usa el borrador más reciente de la otra persona o su último
              cierre. El porcentaje provisional solo considera los criterios
              evaluados.
            </Typography>
            {error ? (
              <Alert severity="error">{error}</Alert>
            ) : data === undefined ? (
              <LinearProgress />
            ) : (
              <>
                {data && data.template_id !== folio.template_id && (
                  <Alert severity="warning">
                    Los folios usan plantillas diferentes.
                  </Alert>
                )}
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                    gap: 2,
                  }}
                >
                  <Summary person={person} folio={folio} />
                  <Summary
                    person={others.find((p) => p.id === other)!}
                    folio={data ?? undefined}
                  />
                </Box>
              </>
            )}
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={close}>Cerrar</Button>
      </DialogActions>
    </Dialog>
  );
}

export default function EvaluationPanel({
  admin,
  initial,
  onBusy,
  onBack,
}: {
  onBack?: () => void;
  admin: boolean;
  initial?: number;
  onBusy: (v: boolean) => void;
}) {
  const exit = useRef<null | (() => Promise<boolean>)>(null);
  const [leaving, setLeaving] = useState(false);
  const [discard, setDiscard] = useState(false);
  async function back() {
    if (leaving) return;
    setLeaving(true);
    try {
      if (!exit.current || (await exit.current())) onBack?.();
      else setDiscard(true);
    } finally {
      setLeaving(false);
    }
  }
  const [people, setPeople] = useState<Row[]>([]);
  const [resident, setResident] = useState(initial ?? 0);
  const [file, setFile] = useState<FileData>();
  const [folio, setFolio] = useState<Row>();
  const [step, setStep] = useState(0);
  const [locked, setLocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [version, setVersion] = useState(0);
  const [compare, setCompare] = useState(false);
  const [retry, setRetry] = useState(0);
  const person = people.find((r) => r.id === resident);
  useEffect(() => {
    onBusy(locked || busy);
    return () => onBusy(false);
  }, [locked, busy, onBusy]);
  useEffect(() => {
    const c = new AbortController();
    pages("residents", c.signal)
      .then((rows) => {
        if (!c.signal.aborted) {
          setPeople(rows);
          if (initial && !rows.some((p) => p.id === initial)) {
            setError("Este expediente ya no está disponible.");
            return;
          }
          if (initial) return;
          setResident((id) =>
            rows.some((p) => p.id === id) ? id : (rows[0]?.id ?? 0),
          );
          if (!rows.length) setNotice("Aún no hay expedientes de residentes.");
        }
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(message(e));
      });
    return () => c.abort();
  }, [retry]);
  async function open(id: number, next = 0) {
    setBusy(true);
    setError("");
    try {
      const value = await detail(id);
      setFolio(value);
      setFile((prev) =>
        prev
          ? {
              ...prev,
              folios: [value, ...prev.folios.filter((f) => f.id !== value.id)],
            }
          : prev,
      );
      setStep(next);
      setVersion((n) => n + 1);
      setLocked(false);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!resident) return;
    const c = new AbortController();
    setFile(undefined);
    setFolio(undefined);
    setError("");
    setStep(0);
    setBusy(true);
    dossier(resident, c.signal)
      .then(async (data) => {
        const last =
          preferred(
            data.folios.filter(
              (f) =>
                !["cancelled", "canceled", "superseded"].includes(f.status),
            ),
          ) ?? preferred(data.folios);
        const value = last ? await detail(last.id, c.signal) : undefined;
        if (!c.signal.aborted) {
          setFile(data);
          setFolio(value);
        }
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(message(e));
      })
      .finally(() => {
        if (!c.signal.aborted) setBusy(false);
      });
    return () => c.abort();
  }, [resident, retry]);
  async function create(template: number, ids: number[]) {
    setBusy(true);
    setError("");
    try {
      const existing = (
        await pages("residents/" + resident + "/evaluations")
      ).filter(
        (f) =>
          f.status === "draft" &&
          (!f.template_id || Number(f.template_id) === template),
      );
      if (existing.length) {
        setNotice("Se recuperó el borrador existente de esta plantilla.");
        await open(preferred(existing).id, 1);
        return;
      }
      const now = new Date();
      const day = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 10);
      const { data } = await client.post("resident-evaluations", {
        resident_id: resident,
        template_id: template,
        activity_ids: ids,
        evaluated_at: day,
      });
      await open(data.data.id, 1);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  const groups = new Map<number, Row[]>();
  for (const a of file?.activities ?? []) {
    const key = Number(a.template_id);
    groups.set(key, [...(groups.get(key) ?? []), a]);
  }
  const available = folio
    ? [folio, ...(file?.folios ?? []).filter((f) => f.id !== folio.id)]
    : [];
  const ids = folio ? activityIds(folio) : [];
  const activities = (file?.activities ?? []).filter((a) =>
    ids.length
      ? ids.includes(Number(a.id))
      : !folio?.template_id ||
        Number(a.template_id) === Number(folio.template_id),
  );
  return (
    <Stack spacing={2} sx={{ minWidth: 0 }}>
      <Dialog
        open={discard}
        onClose={() => setDiscard(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Hay cambios sin guardar</DialogTitle>
        <DialogContent>
          Algunas respuestas están incompletas o no se pudieron guardar. Puedes
          seguir editando o descartar solo los cambios pendientes.
        </DialogContent>
        <DialogActions sx={{ flexWrap: "wrap" }}>
          <Button color="error" onClick={() => onBack?.()}>
            Descartar y volver
          </Button>
          <Button variant="contained" onClick={() => setDiscard(false)}>
            Seguir editando
          </Button>
        </DialogActions>
      </Dialog>
      <Card variant="outlined" sx={{ borderRadius: 3 }}>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap={1}
          sx={{
            px: { xs: 1.5, sm: 2.5 },
            py: 1.25,
            borderBottom: 1,
            borderColor: "divider",
          }}
        >
          {onBack ? (
            <Button
              variant="outlined"
              size="small"
              startIcon={<WorkspaceIcon icon={LuArrowLeft} size={17} />}
              onClick={back}
              disabled={leaving}
            >
              {leaving ? "Guardando…" : "Volver a residentes"}
            </Button>
          ) : (
            <Typography fontWeight={600}>Evaluación integral</Typography>
          )}
          <Button
            size="small"
            disabled={!folio || busy || locked}
            startIcon={<WorkspaceIcon icon={LuChartColumn} size={17} />}
            onClick={() => setCompare(true)}
          >
            Comparar residentes
          </Button>
        </Stack>
        <Stack
          sx={{ px: { xs: 1.5, sm: 2.5 }, py: 2 }}
          direction={{ xs: "column", sm: "row" }}
          alignItems={{ sm: "center" }}
          gap={1.5}
        >
          {initial && person ? (
            <Box sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
              <Typography variant="h5" component="h1" fontWeight={700}>
                {person.name}
              </Typography>
              <Typography variant="body2" color="text.secondary" mt={0.25}>
                Expediente #{person.id} · {person.email}
              </Typography>
            </Box>
          ) : (
            person && (
              <TextField
                fullWidth
                size="small"
                select
                label="Residente"
                value={resident}
                disabled={busy || locked}
                onChange={(e) => {
                  setNotice("");
                  setStep(0);
                  setFolio(undefined);
                  setFile(undefined);
                  setResident(Number(e.target.value));
                }}
              >
                {people.map((p) => (
                  <MenuItem key={p.id} value={p.id}>
                    {p.name} · {p.enrollment || "#" + p.id}
                  </MenuItem>
                ))}
              </TextField>
            )
          )}
          {folio &&
            (available.length === 1 ? (
              <Stack
                direction="row"
                gap={1}
                alignItems="center"
                flexWrap="wrap"
              >
                <Typography variant="body2" color="text.secondary">
                  Folio #{folio.id} · {dateLabel(folio.evaluated_at)}
                </Typography>
                <Chip
                  size="small"
                  color="primary"
                  variant="outlined"
                  label={spanish(folio.status)}
                />
              </Stack>
            ) : (
              <TextField
                size="small"
                fullWidth
                select
                disabled={locked || busy}
                sx={{ maxWidth: { sm: 320 } }}
                label="Folio de evaluación"
                value={folio.id}
                onChange={(e) => open(Number(e.target.value))}
              >
                {available.map((f) => (
                  <MenuItem key={f.id} value={f.id}>
                    #{f.id} · {spanish(f.status)} · {dateLabel(f.evaluated_at)}
                  </MenuItem>
                ))}
              </TextField>
            ))}
        </Stack>
        <Box
          component="nav"
          aria-label="Pasos de evaluación"
          sx={{
            display: "flex",
            overflowX: "auto",
            gap: 0.5,
            px: 1.5,
            pb: 1.5,
          }}
        >
          {steps.map((label, i) => (
            <Button
              key={label}
              size="small"
              aria-current={step === i ? "step" : undefined}
              disabled={busy || (!folio && i > 0)}
              onClick={() => setStep(i)}
              sx={{
                whiteSpace: "nowrap",
                flexShrink: 0,
                px: 1.25,
                py: 1,
                color: step === i ? "primary.main" : "text.secondary",
                bgcolor: step === i ? "action.selected" : "transparent",
                gap: 0.75,
              }}
            >
              <Box
                component="span"
                sx={{
                  borderRadius: "50%",
                  width: 21,
                  height: 21,
                  lineHeight: "21px",
                  fontSize: 12,
                  bgcolor: step === i ? "primary.main" : "action.hover",
                  color: step === i ? "primary.contrastText" : "inherit",
                }}
              >
                {i + 1}
              </Box>
              {label}
            </Button>
          ))}
        </Box>
      </Card>
      {busy && <LinearProgress />}
      {error && (
        <Alert
          severity="error"
          action={
            <Button
              disabled={locked}
              onClick={() => {
                setError("");
                setRetry((n) => n + 1);
              }}
            >
              Reintentar
            </Button>
          }
        >
          {error}
        </Alert>
      )}
      {notice && (
        <Alert severity="info" onClose={() => setNotice("")}>
          {notice}
        </Alert>
      )}
      {person && file && step === 0 && (
        <Card variant="outlined" sx={{ borderRadius: 3, p: 2.5 }}>
          <Stack gap={2}>
            <Stack
              direction="row"
              flexWrap="wrap"
              gap={1.5}
              alignItems="center"
            >
              <Typography variant="h6">{person.name}</Typography>
              <Chip size="small" label={spanish(person.status ?? "pending")} />
            </Stack>
            <Typography color="text.secondary">
              {[person.career, person.institution, person.email]
                .filter(Boolean)
                .join(" · ")}
            </Typography>
            {!groups.size && (
              <Alert severity="info">
                Asigna actividades desde la sección Actividades.
              </Alert>
            )}
            {Array.from(groups).map(([key, items]) => (
              <Box
                key={key}
                sx={{ p: 2, bgcolor: "background.default", borderRadius: 2 }}
              >
                <Typography variant="subtitle2">
                  Plantilla {key || "por definir"}
                </Typography>
                {items.map((a) => (
                  <Stack
                    key={a.id}
                    direction="row"
                    gap={1}
                    justifyContent="space-between"
                    py={1}
                  >
                    <Typography variant="body2">{a.name}</Typography>
                    <Typography variant="caption">
                      {spanish(a.assignment.status ?? "pending")} ·{" "}
                      {percent(a.assignment.progress)}
                    </Typography>
                  </Stack>
                ))}
                {!!key &&
                  !available.some(
                    (f) => Number(f.template_id) === key || !f.template_id,
                  ) && (
                    <Button
                      disabled={busy || locked}
                      variant="contained"
                      onClick={() =>
                        create(
                          key,
                          items.map((a) => a.id),
                        )
                      }
                    >
                      Iniciar evaluación
                    </Button>
                  )}
              </Box>
            ))}
            {folio && (
              <>
                <Meter
                  label="Avance de la rúbrica"
                  value={folio.result?.progress ?? 0}
                />
                <Button
                  variant="contained"
                  sx={{ alignSelf: "flex-end" }}
                  onClick={() => setStep(1)}
                >
                  {folio.status === "draft"
                    ? "Continuar evaluación"
                    : "Consultar evaluación"}
                </Button>
              </>
            )}
          </Stack>
        </Card>
      )}
      {folio && person && (
        <Interview
          key={folio.id + "-" + version}
          initial={folio}
          activities={activities}
          resident={resident}
          admin={admin}
          step={step}
          change={setStep}
          exit={exit}
          lock={setLocked}
          update={setFolio}
          reload={(id, warning) => {
            setNotice(warning ?? "");
            void open(id, step);
          }}
        />
      )}
      {compare && person && folio && (
        <Comparison
          person={person}
          people={people}
          folio={folio}
          close={() => setCompare(false)}
        />
      )}
    </Stack>
  );
}
