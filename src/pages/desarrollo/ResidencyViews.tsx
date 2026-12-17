import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { Summary } from "./EvaluationPanel";
import {
  affinities,
  detail,
  pages,
  percent,
  preferred,
  projectName,
  Row,
} from "./folio";
import { message } from "./api";
import { spanish } from "./spanish";
import client from "../../services/axiosClient";
import Editor, { Action } from "./Editor";
import { catalogs } from "./fields";

function useRoster(projects = false) {
  const [people, setPeople] = useState<Row[]>([]);
  const [items, setItems] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    setLoading(true);
    setError("");
    Promise.all([
      pages("residents", c.signal),
      projects ? pages("residency-projects", c.signal) : Promise.resolve([]),
    ])
      .then(([rows, projects]) => {
        if (!c.signal.aborted) {
          setPeople(rows);
          setItems(projects);
        }
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(message(e));
      })
      .finally(() => {
        if (!c.signal.aborted) setLoading(false);
      });
    return () => c.abort();
  }, [version, projects]);
  const reload = () => setVersion((n) => n + 1);
  return {
    people,
    items,
    reload,
    placeholder: loading ? (
      <LinearProgress />
    ) : error ? (
      <Alert
        severity="error"
        action={<Button onClick={reload}>Reintentar</Button>}
      >
        {error}
      </Alert>
    ) : null,
  };
}

export function CompareResidents() {
  const { people, placeholder } = useRoster();
  const [ids, setIds] = useState<number[]>([]);
  const [folios, setFolios] = useState<(Row | undefined)[]>();
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const a = ids[0] ?? people[0]?.id,
    b = ids[1] ?? people[1]?.id;
  useEffect(() => {
    if (!a || !b) return;
    const c = new AbortController();
    setError("");
    setFolios(undefined);
    Promise.all(
      [a, b].map(async (id) => {
        const rows = await pages("residents/" + id + "/evaluations", c.signal);
        const f = preferred(
          rows.filter(
            (r) => !["cancelled", "canceled", "superseded"].includes(r.status),
          ),
        );
        return f ? detail(f.id, c.signal) : undefined;
      }),
    )
      .then((result) => {
        if (!c.signal.aborted) setFolios(result);
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(message(e));
      });
    return () => c.abort();
  }, [a, b, retry]);
  if (placeholder) return placeholder;
  if (people.length < 2)
    return (
      <Alert severity="info">Necesitas dos expedientes para comparar.</Alert>
    );
  return (
    <Stack gap={2}>
      <Typography color="text.secondary" variant="body2">
        Se muestra el borrador más reciente de cada residente o su último cierre
        vigente. Los porcentajes provisionales solo consideran los criterios
        evaluados.
      </Typography>
      <Stack direction={{ xs: "column", sm: "row" }} gap={2}>
        {[a, b].map((id, i) => (
          <TextField
            select
            key={i}
            fullWidth
            label={i ? "Comparar con" : "Residente"}
            value={id}
            onChange={(e) =>
              setIds(
                i ? [a, Number(e.target.value)] : [Number(e.target.value), b],
              )
            }
          >
            {people.map((p) => (
              <MenuItem key={p.id} value={p.id} disabled={p.id === (i ? a : b)}>
                {p.name} · #{p.id}
              </MenuItem>
            ))}
          </TextField>
        ))}
      </Stack>
      {error ? (
        <Alert
          severity="error"
          action={
            <Button onClick={() => setRetry((n) => n + 1)}>Reintentar</Button>
          }
        >
          {error}
        </Alert>
      ) : !folios ? (
        <LinearProgress />
      ) : (
        <>
          {folios[0] &&
            folios[1] &&
            folios[0].template_id !== folios[1].template_id && (
              <Alert severity="warning">
                Los folios usan plantillas diferentes.
              </Alert>
            )}
          <Box
            sx={{
              display: "grid",
              gap: 2,
              gridTemplateColumns: { xs: "1fr", sm: "repeat(2,minmax(0,1fr))" },
            }}
          >
            {[a, b].map((id, i) => (
              <Summary
                key={id}
                person={people.find((p) => p.id === id)!}
                folio={folios[i]}
              />
            ))}
          </Box>
        </>
      )}
    </Stack>
  );
}
const current = (r: Row) =>
  Number(
    r.current_project_id ??
      r.project_id ??
      r.current_project?.id ??
      r.project?.id,
  );
function Candidates({
  people,
  project,
  admin,
  close,
  done,
}: {
  people: Row[];
  project: Row;
  admin: boolean;
  close: () => void;
  done: (name: string) => void;
}) {
  const [selected, setSelected] = useState<Row>();
  const [reason, setReason] = useState("");
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [scores, setScores] = useState<Record<number, Row>>({});
  useEffect(() => {
    const c = new AbortController();
    const remaining = [...people];
    async function read() {
      while (!c.signal.aborted && remaining.length) {
        const r = remaining.shift()!;
        try {
          const { data } = await client.get(
            "residents/" + r.id + "/project-affinity",
            { signal: c.signal },
          );
          const match = affinities(data.data).find(
            (p) =>
              Number(p.project_id ?? p.id ?? p.project?.id) ===
                Number(project.id) || projectName(p) === project.name,
          );
          if (!c.signal.aborted)
            setScores((prev) => ({ ...prev, [r.id]: match ?? {} }));
        } catch {
          if (!c.signal.aborted)
            setScores((prev) => ({ ...prev, [r.id]: { error: true } }));
        }
      }
    }
    for (let i = 0; i < 3; i++) void read();
    return () => c.abort();
  }, [people, project]);
  async function assign() {
    if (!selected || saving) return;
    setSaving(true);
    setError("");
    try {
      await client.post("residents/" + selected.id + "/project", {
        project_id: project.id,
        ...(reason.trim() ? { reason: reason.trim() } : {}),
      });
      done(selected.name);
    } catch (e) {
      setError(message(e));
      setSaving(false);
    }
  }
  const rows = people
    .filter((p) =>
      [p.name, p.enrollment, p.email]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
    )
    .sort(
      (a, b) => (scores[b.id]?.affinity ?? -1) - (scores[a.id]?.affinity ?? -1),
    );
  return (
    <Dialog open maxWidth="sm" fullWidth onClose={() => !saving && close()}>
      <DialogTitle>{project.name}</DialogTitle>
      <DialogContent dividers>
        <Stack gap={1.5}>
          {selected ? (
            <>
              <Typography>
                ¿Asignar a <strong>{selected.name}</strong> al proyecto{" "}
                <strong>{project.name}</strong>?
              </Typography>
              {!!current(selected) && (
                <Alert severity="warning">
                  Este cambio sustituirá su proyecto actual.
                </Alert>
              )}
              <TextField
                label="Motivo (opcional)"
                multiline
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </>
          ) : (
            <>
              <Typography variant="body2" color="text.secondary">
                Afinidad según las evaluaciones finalizadas. La cobertura indica
                qué parte de las competencias se evaluó.
              </Typography>
              <TextField
                size="small"
                label="Buscar por nombre, matrícula o correo"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {!rows.length && (
                <Typography>Sin residentes disponibles.</Typography>
              )}
              {rows.map((r) => {
                const data = scores[r.id],
                  assigned = current(r) === Number(project.id);
                const complete = !!(
                  r.enrollment &&
                  r.start_date &&
                  r.advisor_id
                );
                return (
                  <Paper
                    key={r.id}
                    variant="outlined"
                    sx={{ p: 2, borderRadius: 2 }}
                  >
                    <Stack
                      direction="row"
                      alignItems="center"
                      justifyContent="space-between"
                      gap={1}
                      flexWrap="wrap"
                    >
                      <Box>
                        <Typography fontWeight={600}>
                          {r.name} · #{r.id}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {!data
                            ? "Consultando afinidad…"
                            : data.error
                              ? "Afinidad no disponible"
                              : "Afinidad " +
                                percent(data.affinity) +
                                " · Cobertura " +
                                percent(data.coverage)}
                        </Typography>
                      </Box>
                      {assigned ? (
                        <Chip label="Asignado" color="success" size="small" />
                      ) : (
                        admin &&
                        (complete ? (
                          <Button
                            variant="outlined"
                            onClick={() => setSelected(r)}
                          >
                            Seleccionar
                          </Button>
                        ) : (
                          <Typography variant="caption">
                            Falta completar matrícula, inicio o asesor.
                          </Typography>
                        ))
                      )}
                    </Stack>
                  </Paper>
                );
              })}
            </>
          )}
          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button
          disabled={saving}
          onClick={() => {
            if (selected) {
              setSelected(undefined);
              setError("");
              setReason("");
            } else close();
          }}
        >
          {selected ? "Volver" : "Cerrar"}
        </Button>
        {selected && (
          <Button variant="contained" disabled={saving} onClick={assign}>
            Confirmar asignación
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
export function Projects({ admin }: { admin: boolean }) {
  const { people, items, reload, placeholder } = useRoster(true);
  const [project, setProject] = useState<Row>();
  const [action, setAction] = useState<Action>();
  const [notice, setNotice] = useState("");
  const root = "residency-projects";
  function edit(p?: Row) {
    setAction({
      title: p ? "Editar proyecto" : "Nuevo proyecto",
      url: p ? root + "/" + p.id : root,
      original: p,
      patch: !!p,
      fields: catalogs[root][1],
    });
  }
  if (placeholder) return placeholder;
  return (
    <Stack spacing={2}>
      <Stack
        direction="row"
        justifyContent="space-between"
        gap={1}
        alignItems="center"
      >
        <Typography color="text.secondary">
          {items.length} proyectos · {people.filter((p) => !current(p)).length}{" "}
          residentes sin asignar
        </Typography>
        {admin && (
          <Button variant="contained" onClick={() => edit()}>
            Nuevo proyecto
          </Button>
        )}
      </Stack>
      {notice && (
        <Alert severity="success" onClose={() => setNotice("")}>
          {notice}
        </Alert>
      )}
      {!items.length && (
        <Alert severity="info">Aún no hay proyectos registrados.</Alert>
      )}
      <Box
        sx={{
          display: "grid",
          gap: 2,
          gridTemplateColumns: "repeat(auto-fill,minmax(min(100%,340px),1fr))",
        }}
      >
        {items.map((p) => {
          const members = people.filter((r) => current(r) === Number(p.id));
          return (
            <Paper
              component="article"
              variant="outlined"
              key={p.id}
              sx={{
                p: 2.5,
                borderRadius: 3,
                display: "flex",
                flexDirection: "column",
                gap: 1.5,
                overflowWrap: "anywhere",
              }}
            >
              <Typography variant="h6" fontWeight={700}>
                {p.name}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {p.description}
              </Typography>
              <Stack direction="row" gap={0.75} flexWrap="wrap">
                {Object.keys(p.weights ?? {}).map((key) => (
                  <Chip key={key} label={spanish(key)} size="small" />
                ))}
              </Stack>
              <Divider sx={{ mt: "auto" }} />
              <Typography variant="subtitle2">
                Residentes asignados · {members.length}
              </Typography>
              <Typography variant="body2">
                {members.map((r) => r.name).join(", ") || "Sin asignaciones"}
              </Typography>
              <Stack
                direction="row"
                justifyContent="space-between"
                flexWrap="wrap"
                gap={1}
              >
                {admin && <Button onClick={() => edit(p)}>Editar</Button>}
                <Button variant="contained" onClick={() => setProject(p)}>
                  {admin ? "Asignar residente" : "Consultar afinidad"}
                </Button>
              </Stack>
            </Paper>
          );
        })}
      </Box>
      {project && (
        <Candidates
          admin={admin}
          project={project}
          people={people}
          close={() => setProject(undefined)}
          done={(name) => {
            setNotice(name + " · Proyecto asignado: " + project.name);
            setProject(undefined);
            reload();
          }}
        />
      )}
      {admin && action && (
        <Editor
          action={action}
          close={() => setAction(undefined)}
          done={() => {
            setAction(undefined);
            reload();
          }}
        />
      )}
    </Stack>
  );
}
