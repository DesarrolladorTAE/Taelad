import { ReactNode, useEffect, useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Checkbox,
  Chip,
  Divider,
  LinearProgress,
  ListItemButton,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { LuUserPlus, LuSearch } from "react-icons/lu";
import {
  FormDrawer,
  WorkspaceIcon,
} from "../Superadmin/components/WorkspaceUI";
import client from "../../services/axiosClient";
import { message } from "./api";

type Activity = {
  id: number;
  name: string;
  code: string;
  status: string;
  description?: string;
  objective?: string;
  deadline?: string;
  assigned_at?: string;
  template_id: number;
  requirements?: string;
  rules?: string;
  deliverables?: string;
};
type Resident = {
  id: number;
  name: string;
  email?: string;
  enrollment?: string;
  institution?: string;
};
function date(value?: string) {
  if (!value) return "Sin fecha";
  const day = new Date(value.slice(0, 10) + "T12:00:00");
  return isNaN(day.getTime())
    ? value
    : day.toLocaleDateString("es-MX", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}
export function ActivityCard({
  activity: a,
  edit,
  assigned,
}: {
  activity: Activity;
  edit?: ReactNode;
  assigned: (notice: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const active = a.status === "active";
  return (
    <Paper
      component="article"
      variant="outlined"
      sx={{ p: { xs: 2, sm: 2.5 }, borderRadius: 3, overflowWrap: "anywhere" }}
    >
      <Stack gap={1.75}>
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          gap={1}
        >
          <Typography
            variant="caption"
            color="primary.main"
            fontWeight={700}
            letterSpacing={1}
          >
            {a.code}
          </Typography>
          <Chip
            size="small"
            variant="outlined"
            color={active ? "success" : "default"}
            label={active ? "Activa" : "Inactiva"}
          />
        </Stack>
        <Box>
          <Typography component="h3" variant="h6" fontWeight={700}>
            {a.name}
          </Typography>
          <Typography variant="body2" color="text.secondary" mt={0.5}>
            {a.objective || a.description}
          </Typography>
        </Box>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(120px,1fr))",
            gap: 1.5,
            p: 1.5,
            bgcolor: "background.default",
            borderRadius: 2,
          }}
        >
          {[
            ["Asignación", date(a.assigned_at)],
            ["Fecha límite", date(a.deadline)],
            ["Plantilla", "#" + a.template_id],
          ].map(([label, value]) => (
            <Box key={label}>
              <Typography variant="caption" color="text.secondary">
                {label}
              </Typography>
              <Typography variant="body2" fontWeight={600}>
                {value}
              </Typography>
            </Box>
          ))}
        </Box>
        {expanded && (
          <Stack spacing={1.5}>
            {[
              ["Descripción", a.description],
              ["Requisitos", a.requirements],
              ["Reglas", a.rules],
              ["Entregables", a.deliverables],
            ].map(([label, value]) =>
              value ? (
                <Box key={label}>
                  <Typography variant="subtitle2">{label}</Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    whiteSpace="pre-wrap"
                  >
                    {Array.isArray(value) ? value.join("\n") : value}
                  </Typography>
                </Box>
              ) : null,
            )}
          </Stack>
        )}
        <Divider />
        <Stack direction="row" gap={1} alignItems="center" flexWrap="wrap">
          <Button
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? "Ocultar detalles" : "Ver detalles"}
          </Button>
          <Box flex={1} />
          {edit}
          {edit && (
            <Button
              variant="contained"
              startIcon={<WorkspaceIcon icon={LuUserPlus} size={17} />}
              onClick={() => setOpen(true)}
            >
              Asignar residentes
            </Button>
          )}
        </Stack>
      </Stack>
      {open && (
        <AssignmentDrawer
          activity={a}
          close={() => setOpen(false)}
          done={(n) => {
            setOpen(false);
            assigned(
              a.code +
                " · Actividad asignada a " +
                n +
                (n === 1 ? " residente." : " residentes."),
            );
          }}
        />
      )}
    </Paper>
  );
}

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
function AssignmentDrawer({
  activity,
  close,
  done,
}: {
  activity: Activity;
  close: () => void;
  done: (n: number) => void;
}) {
  const [people, setPeople] = useState<Resident[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setLoadError("");
      const all = new Map<number, Resident>();
      let page = 1;
      while (!controller.signal.aborted) {
        const { data } = await client.get("residents", {
          params: { page },
          signal: controller.signal,
        });
        for (const resident of data.data) all.set(resident.id, resident);
        if (page >= Number(data.meta?.last_page ?? 1)) break;
        page++;
      }
      if (!controller.signal.aborted) setPeople([...all.values()]);
    }
    load()
      .catch((e) => {
        if (!controller.signal.aborted) setLoadError(message(e));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [retry]);
  const filter = normalize(query);
  const matches = people.filter((r) =>
    normalize(
      [r.name, r.enrollment, r.email, r.institution].join(" "),
    ).includes(filter),
  );
  function toggle(id: number) {
    setSelected((ids) =>
      ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id],
    );
  }
  async function submit() {
    if (saving || !selected.length) return;
    setSaving(true);
    setError("");
    try {
      await client.post("residency-activities/" + activity.id + "/assign", {
        resident_ids: selected,
      });
      done(selected.length);
    } catch (e) {
      setError(message(e));
      setSaving(false);
    }
  }
  return (
    <FormDrawer
      open
      label="Asignar residentes"
      onClose={() => !saving && close()}
    >
      <Stack spacing={1.5} p={2.5}>
        <Typography variant="h5" component="h2" fontWeight={700}>
          Asignar residentes
        </Typography>
        <Box
          sx={{
            bgcolor: "action.selected",
            borderRadius: 2,
            p: 1.75,
            overflowWrap: "anywhere",
          }}
        >
          <Typography variant="caption" color="primary.main" fontWeight={700}>
            {activity.code}
          </Typography>
          <Typography fontWeight={600}>{activity.name}</Typography>
          <Typography variant="body2" color="text.secondary">
            Fecha límite · {date(activity.deadline)}
          </Typography>
        </Box>
        <TextField
          fullWidth
          type="search"
          label="Buscar residentes"
          placeholder="Nombre, matrícula, correo o institución"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          InputProps={{
            startAdornment: (
              <WorkspaceIcon
                icon={LuSearch}
                size={18}
                style={{ marginRight: 8 }}
              />
            ),
          }}
        />
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
        >
          <Typography variant="body2" aria-live="polite">
            {selected.length} seleccionados · {matches.length} disponibles
          </Typography>
          <Button
            size="small"
            disabled={saving || !selected.length}
            onClick={() => setSelected([])}
          >
            Limpiar
          </Button>
        </Stack>
        {!!selected.length && (
          <Stack
            direction="row"
            gap={0.75}
            flexWrap="wrap"
            sx={{ maxHeight: 90, overflowY: "auto" }}
          >
            {people
              .filter((r) => selected.includes(r.id))
              .map((r) => (
                <Chip
                  size="small"
                  key={r.id}
                  label={r.name}
                  disabled={saving}
                  onDelete={() => toggle(r.id)}
                />
              ))}
          </Stack>
        )}
      </Stack>
      <Divider />
      <Box sx={{ flex: 1, overflowY: "auto", minHeight: 120, px: 2, py: 1 }}>
        {loading ? (
          <LinearProgress />
        ) : loadError ? (
          <Alert
            severity="error"
            action={
              <Button onClick={() => setRetry(retry + 1)}>Reintentar</Button>
            }
          >
            {loadError}
          </Alert>
        ) : !matches.length ? (
          <Typography color="text.secondary" p={2}>
            {people.length
              ? "Sin coincidencias. Prueba con otra búsqueda."
              : "Aún no hay expedientes de residentes."}
          </Typography>
        ) : (
          matches.map((r) => {
            const checked = selected.includes(r.id);
            return (
              <ListItemButton
                key={r.id}
                role="checkbox"
                aria-checked={checked}
                disabled={saving}
                selected={checked}
                onClick={() => toggle(r.id)}
                sx={{ gap: 1.5, borderRadius: 2, my: 0.5, p: 1.25 }}
              >
                <Avatar
                  sx={{
                    width: 36,
                    height: 36,
                    fontSize: 14,
                    color: "primary.main",
                    bgcolor: "action.selected",
                  }}
                >
                  {r.name
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((n) => n[0])
                    .join("")
                    .toUpperCase()}
                </Avatar>
                <Box sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
                  <Typography fontWeight={600}>{r.name}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {[r.enrollment || "Expediente #" + r.id, r.email]
                      .filter(Boolean)
                      .join(" · ")}
                  </Typography>
                </Box>
                <Checkbox
                  checked={checked}
                  tabIndex={-1}
                  disableRipple
                  inputProps={{ "aria-hidden": true }}
                  sx={{ pointerEvents: "none", p: 0 }}
                />
              </ListItemButton>
            );
          })
        )}
      </Box>
      <Divider />
      <Stack p={2.5} gap={1.5}>
        {error && <Alert severity="error">{error}</Alert>}
        <Typography variant="body2" color="text.secondary">
          Si alguien ya tiene esta actividad, conservará su avance.
        </Typography>
        <Stack
          direction="row"
          gap={1}
          justifyContent="flex-end"
          flexWrap="wrap"
        >
          <Button disabled={saving} onClick={close}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            disabled={!selected.length || saving}
            onClick={submit}
          >
            {saving
              ? "Asignando…"
              : selected.length
                ? "Asignar a " +
                  selected.length +
                  (selected.length === 1 ? " residente" : " residentes")
                : "Asignar"}
          </Button>
        </Stack>
      </Stack>
    </FormDrawer>
  );
}
