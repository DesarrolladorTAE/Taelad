import { useState, useEffect } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import client from "../../services/axiosClient";
import { authSession } from "../../services/api";
import { download, message } from "./api";
import { spanish } from "./spanish";
import { labels } from "./fields";
import ProjectSelect from "./ProjectSelect";
import {
  base,
  list,
  pages,
  normalizeScores,
  Row,
  useSaveQueue,
  percent,
} from "./folio";
import { Preview, pdf, Affinity, Meter } from "./FolioReport";

type Props = {
  exit: React.MutableRefObject<null | (() => Promise<boolean>)>;
  initial: Row;
  activities: Row[];
  resident: number;
  admin: boolean;
  step: number;
  change: (s: number) => void;
  lock: (v: boolean) => void;
  update: (f: Row) => void;
  reload: (id: number, warning?: string) => void;
};
const card = {
  p: { xs: 1.75, sm: 2.5 },
  borderRadius: 3,
  overflowWrap: "anywhere",
} as const;
import { defenseResults as choices } from "./fields";
const actions: Record<string, string> = {
  finalize: "Finalizar evaluación",
  publish: "Publicar resultados",
  hide: "Ocultar resultados",
  revisions: "Crear revisión",
  cancel: "Cancelar borrador",
};
export default function Interview({
  exit,
  initial: f,
  activities,
  resident,
  admin,
  step,
  change,
  lock,
  update,
  reload,
}: Props) {
  const path = base + f.id;
  const draft = f.status === "draft";
  const closed = ["finalized", "published", "completed", "final"].includes(
    f.status,
  );
  const published = Boolean(
    f.published ?? f.is_published ?? f.published_at ?? f.status === "published",
  );
  const [scores, setScores] = useState(() => normalizeScores(f.scores));
  const [records, setRecords] = useState<Record<string, Row>>({});
  const [questions, setQuestions] = useState<Row[]>([]);
  const [exercises, setExercises] = useState<Row[]>([]);
  const [evidence, setEvidence] = useState<Row[]>([]);
  const [cumulative, setCumulative] = useState<any>();
  const [progress, setProgress] = useState<Record<string, Row>>({});
  const [current, setCurrent] = useState(activities[0]?.id);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);
  const [revision, setRevision] = useState(0);
  const [feedback, setFeedback] = useState<Row>(f);
  const [confirm, setConfirm] = useState("");
  const [reason, setReason] = useState("");
  const categories = list(f.snapshot?.categories);
  const criteria = categories.flatMap((c) => list(c.criteria));
  const first = criteria.find((c) => scores[c.key]?.score == null);
  const result = f.result ?? {};
  const done = criteria.filter((c) => scores[c.key]?.score != null).length;
  const answered = questions.filter((q) =>
    records["q" + q.id]?.result?.trim(),
  ).length;
  const completed = exercises.filter(
    (q) => records["e" + q.id]?.status === "completed",
  ).length;
  const queue = useSaveQueue(
    (value) => {
      if (value && typeof value === "object" && "total" in value)
        update({ ...f, result: value });
      setRevision((n) => n + 1);
    },
    () =>
      reload(
        f.id,
        "El estado del folio cambió. Se recargaron los datos del servidor. Revisa los cambios antes de continuar.",
      ),
  );
  const saving = queue.state !== "Guardado";
  useEffect(() => {
    exit.current = async () => !busy && (await queue.flush());
    return () => {
      exit.current = null;
    };
  }, [exit, busy, queue.flush]);
  useEffect(() => {
    lock(saving || busy);
    return () => lock(false);
  }, [saving, busy, lock]);
  useEffect(() => {
    const c = new AbortController();
    const load = async () => {
      const [defense, files, banks, overall] = await Promise.all([
        pages(path + "/defense", c.signal),
        pages("residents/" + resident + "/evidence", c.signal),
        Promise.all(
          activities.map(async (a) => {
            const [qs, es] = await Promise.all(
              ["defense-questions", "practical-exercises"].map((k) =>
                pages(k + "?activity_id=" + a.id, c.signal),
              ),
            );
            return {
              qs: qs
                .filter(
                  (q) =>
                    !q.activity_id || Number(q.activity_id) === Number(a.id),
                )
                .map((q): Row => ({ ...q, activity_id: a.id })),
              es: es
                .filter(
                  (e) =>
                    !e.activity_id || Number(e.activity_id) === Number(a.id),
                )
                .map((e): Row => ({ ...e, activity_id: a.id })),
            };
          }),
        ),
        closed
          ? client.get("residents/" + resident + "/project-affinity", {
              signal: c.signal,
            })
          : undefined,
      ]);
      if (c.signal.aborted) return;
      const saved: Record<string, Row> = {};
      const qs = new Map<number, Row>(
        banks.flatMap((b) =>
          b.qs.map((q) => [Number(q.id), q] as [number, Row]),
        ),
      );
      const es = new Map<number, Row>(
        banks.flatMap((b) =>
          b.es.map((e) => [Number(e.id), e] as [number, Row]),
        ),
      );
      for (const item of defense) {
        const question = item.question_id ?? item.defense_question_id;
        const exercise = item.exercise_id ?? item.practical_exercise_id;
        if (!question && !exercise) continue;
        const id = Number(question ?? exercise);
        saved[(question ? "q" : "e") + id] = item;
        const bank = question ? qs : es;
        const historical =
          item.snapshot ?? (question ? item.question : item.exercise);
        if (historical && typeof historical === "object")
          bank.set(id, {
            ...bank.get(id),
            ...historical,
            id,
            activity_id:
              historical.activity_id ??
              bank.get(id)?.activity_id ??
              item.activity_id,
          });
      }
      setRecords(saved);
      setQuestions([...qs.values()]);
      setExercises([...es.values()]);
      setEvidence(files);
      setCumulative(overall?.data.data);
    };
    load()
      .catch((e) => {
        if (!c.signal.aborted) setLoadError(message(e));
      })
      .finally(() => {
        if (!c.signal.aborted) setLoading(false);
      });
    return () => c.abort();
  }, [path]);
  function score(c: Row, changes: Row) {
    const item = {
      key: c.key,
      score: null,
      observations: "",
      ...scores[c.key],
      ...changes,
    };
    setScores((s) => ({ ...s, [c.key]: item }));
    queue.queue("score:" + c.key, {
      method: "put",
      url: path + "/scores",
      data: {
        scores: [
          {
            key: c.key,
            score: item.score,
            observations: item.observations ?? "",
          },
        ],
      },
    });
  }
  function scoring(c: Row) {
    const value = scores[c.key]?.score;
    const invalid = value != null && (value < 0 || value > Number(c.max_score));
    return (
      <Stack direction={{ xs: "column", sm: "row" }} gap={1.5} mt={1.5}>
        <TextField
          size="small"
          id={"point-" + c.key}
          label={"Puntos de " + c.max_score}
          type="number"
          inputProps={{ min: 0, max: c.max_score, step: 0.01 }}
          sx={{ minWidth: 128, width: { xs: "100%", sm: 155 } }}
          value={value ?? ""}
          disabled={!draft || busy}
          error={
            invalid ||
            (queue.failedKey === "score:" + c.key &&
              queue.fields.includes("score"))
          }
          onChange={(e) =>
            score(c, {
              score: e.target.value === "" ? null : Number(e.target.value),
            })
          }
        />
        <TextField
          size="small"
          fullWidth
          label="Observación visible al publicar (opcional)"
          value={scores[c.key]?.observations ?? ""}
          disabled={!draft || busy}
          multiline
          onChange={(e) => score(c, { observations: e.target.value })}
        />
      </Stack>
    );
  }
  function record(id: number, question: boolean, key: string, value: any) {
    const tag = (question ? "q" : "e") + id;
    const original = records[tag] ?? {};
    const data: Row = question
      ? {
          question_id: id,
          answer: original.answer ?? "",
          result: original.result ?? "",
          observations: original.observations ?? "",
        }
      : {
          exercise_id: id,
          actual_result: original.actual_result ?? "",
          minutes: original.minutes ?? 0,
          attempts: original.attempts ?? 1,
          assistance: original.assistance ?? "none",
          status: original.status ?? "pending",
          observations: original.observations ?? "",
        };
    data[key] = value;
    setRecords((r) => ({ ...r, [tag]: data }));
    if (question ? !data.result?.trim() : !data.actual_result.trim()) {
      queue.defer(
        tag,
        !question || Boolean(data.answer.trim() || data.observations.trim()),
      );
      return;
    }
    queue.queue(tag, {
      method: "post",
      url: path + (question ? "/answer" : "/practice"),
      data,
    });
  }
  function comment(k: string, v: any) {
    setFeedback((prev) => ({ ...prev, [k]: v }));
    queue.queue("comment:" + k, {
      method: "patch",
      url: path,
      data: { [k]: v },
    });
  }
  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      if (await queue.flush()) await fn();
    } catch (e: any) {
      if (e.response?.status === 409)
        reload(f.id, "El folio cambió. Comprueba el estado actualizado.");
      else setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  function transition() {
    const action = confirm;
    setConfirm("");
    void run(async () => {
      const { data } = await client.post(
        path + "/" + (action === "hide" ? "publish" : action),
        action === "publish" || action === "hide"
          ? { published: action === "publish" }
          : reason.trim()
            ? { reason: reason.trim() }
            : {},
      );
      reload(action === "revisions" ? data.data.id : f.id);
    });
  }
  function jump() {
    change(4);
    window.setTimeout(() => {
      const field = document.getElementById("point-" + first?.key);
      field?.focus();
      field?.scrollIntoView({ block: "center" });
    }, 50);
  }
  const byActivity = (item: Row) =>
    Number(item.activity_id) === Number(current);
  const activity = activities.find((a) => a.id === current);
  const assignment = progress[current] ?? activity?.assignment;
  function changeActivity(key: string, value: string | number) {
    if (!assignment?.id) return;
    const changes = { ...assignment, [key]: value };
    setProgress((p) => ({ ...p, [current]: changes }));
    queue.queue("activity:" + assignment.id, {
      method: "patch",
      url: "resident-activities/" + assignment.id,
      data: {
        status: changes.status,
        progress: changes.progress,
        notes: changes.notes,
      },
    });
  }
  const qs = questions.filter(byActivity);
  const es = exercises.filter(byActivity);
  const files = evidence.filter(byActivity);
  const groups = new Map<string, Row[]>();
  for (const q of qs)
    groups.set(q.competency, [...(groups.get(q.competency) ?? []), q]);
  const disabled = !draft || busy;
  const actionsButton = (key: string, disabled = false) => (
    <Button
      variant={
        key === "finalize" || key === "publish" ? "contained" : "outlined"
      }
      color={key === "cancel" ? "error" : "primary"}
      disabled={busy || disabled || saving}
      onClick={() => {
        setReason("");
        setConfirm(key);
      }}
    >
      {actions[key]}
    </Button>
  );
  if (loading) return <LinearProgress />;
  if (loadError)
    return (
      <Alert
        severity="error"
        action={<Button onClick={() => reload(f.id)}>Reintentar</Button>}
      >
        {loadError}
      </Alert>
    );
  return (
    <Stack gap={2}>
      {queue.error && (
        <Alert
          sx={{ position: "sticky", top: 0, zIndex: 2 }}
          severity="error"
          action={
            <Button onClick={() => void queue.flush()}>Reintentar</Button>
          }
        >
          {queue.error}
        </Alert>
      )}
      {error && (
        <Alert severity="error" onClose={() => setError("")}>
          {error}
        </Alert>
      )}
      {step > 0 && (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "minmax(0,1fr)",
              md: "minmax(0,1fr) 286px",
            },
            gap: 2,
            alignItems: "start",
          }}
        >
          <Stack gap={2} minWidth={0}>
            {step <= 3 && (
              <>
                {activities.length ? (
                  <Tabs
                    variant="scrollable"
                    value={current}
                    onChange={(_, v) => setCurrent(v)}
                    aria-label="Actividad de la entrevista"
                    sx={{
                      border: 1,
                      borderColor: "divider",
                      borderRadius: 2,
                      bgcolor: "background.paper",
                      "& .MuiTab-root": {
                        textTransform: "none",
                        fontWeight: 500,
                      },
                      "& .Mui-selected": {
                        backgroundColor: "action.selected",
                        fontWeight: 600,
                      },
                    }}
                  >
                    {activities.map((a) => (
                      <Tab key={a.id} value={a.id} label={a.name} />
                    ))}
                  </Tabs>
                ) : (
                  <Alert severity="warning">
                    No hay actividades vinculadas a este folio.
                  </Alert>
                )}
              </>
            )}
            {step === 1 && activity && (
              <Paper variant="outlined" sx={card}>
                <Stack gap={2}>
                  <Typography variant="h6">{activity.name}</Typography>
                  <Typography color="text.secondary">
                    {activity.objective ?? activity.description}
                  </Typography>
                  <Meter
                    label={spanish(assignment.status ?? "pending")}
                    value={assignment.progress ?? 0}
                  />
                  {admin && draft && assignment.id && (
                    <Stack direction={{ xs: "column", sm: "row" }} gap={1.5}>
                      <TextField
                        fullWidth
                        select
                        size="small"
                        label="Estado de actividad"
                        disabled={busy}
                        value={assignment.status ?? "pending"}
                        onChange={(e) =>
                          changeActivity("status", e.target.value)
                        }
                      >
                        {"pending in_progress submitted under_review evaluated corrections_required approved"
                          .split(" ")
                          .map((k) => (
                            <MenuItem key={k} value={k}>
                              {spanish(k)}
                            </MenuItem>
                          ))}
                      </TextField>
                      <TextField
                        label="Avance (%)"
                        size="small"
                        type="number"
                        disabled={busy}
                        inputProps={{ min: 0, max: 100 }}
                        error={queue.fields.includes("progress")}
                        value={assignment.progress ?? 0}
                        onChange={(e) =>
                          changeActivity("progress", Number(e.target.value))
                        }
                      />
                    </Stack>
                  )}
                  <Typography variant="subtitle2">Entregables</Typography>
                  <Typography whiteSpace="pre-wrap">
                    {Array.isArray(activity.deliverables)
                      ? activity.deliverables.join("\n")
                      : activity.deliverables ||
                        "Sin entregables especificados"}
                  </Typography>
                  <Divider />
                  <Typography fontWeight={700}>
                    Evidencias · {files.length}
                  </Typography>
                  {!files.length && (
                    <Typography color="text.secondary">
                      Todavía no hay evidencias para esta actividad.
                    </Typography>
                  )}
                  {files.map((e) => (
                    <Stack
                      key={e.id}
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Box>
                        <Typography>{e.name}</Typography>
                        <Typography variant="caption">
                          {spanish(e.status ?? "pending")}
                        </Typography>
                      </Box>
                      {e.url?.startsWith("https://") ? (
                        <Button
                          href={e.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Abrir enlace
                        </Button>
                      ) : (
                        <Button
                          onClick={() =>
                            download(
                              "resident-evidence/" + e.id + "/download",
                              e.original_name ?? e.name,
                            ).catch((e) => setError(message(e)))
                          }
                        >
                          Descargar
                        </Button>
                      )}
                    </Stack>
                  ))}
                  <Stack direction="row" flexWrap="wrap">
                    <Button onClick={() => change(2)}>
                      {qs.length} preguntas
                    </Button>
                    <Button onClick={() => change(3)}>
                      {es.length} ejercicios
                    </Button>
                  </Stack>
                </Stack>
              </Paper>
            )}
            {step === 2 && !qs.length && (
              <Alert severity="info">Sin preguntas para esta actividad.</Alert>
            )}
            {step === 2 &&
              Array.from(groups).map(([key, items]) => {
                const c = criteria.find((c) => c.key === key);
                return (
                  <Paper key={key} variant="outlined" sx={card}>
                    <Stack gap={2.5}>
                      <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                      >
                        <Typography variant="h6">
                          {c?.name ?? spanish(key ?? "Competencia")}
                        </Typography>
                        <Chip
                          size="small"
                          label={
                            items.length +
                            (items.length === 1 ? " pregunta" : " preguntas")
                          }
                        />
                      </Stack>
                      {items.map((q, index) => {
                        const value = records["q" + q.id] ?? {};
                        const edit = (k: string, v: string) =>
                          record(q.id, true, k, v);
                        return (
                          <Stack key={q.id} gap={1.5}>
                            <Divider />
                            <Stack
                              direction="row"
                              gap={1.25}
                              alignItems="baseline"
                            >
                              <Typography
                                color="primary.main"
                                fontWeight={700}
                                variant="body2"
                              >
                                {String(index + 1).padStart(2, "0")}
                              </Typography>
                              <Typography fontWeight={600}>
                                {q.question}
                              </Typography>
                            </Stack>
                            <Box
                              component="details"
                              sx={{
                                p: 1.5,
                                bgcolor: "background.default",
                                borderRadius: 2,
                                "& summary": {
                                  cursor: "pointer",
                                  fontSize: 14,
                                  color: "primary.main",
                                },
                              }}
                            >
                              <summary>
                                Respuesta esperada · Solo evaluador
                              </summary>
                              <Typography variant="body2" mt={1}>
                                {q.expected_answer}
                              </Typography>
                            </Box>
                            <Box>
                              <Typography variant="subtitle2" mb={1}>
                                Resultado · Obligatorio
                              </Typography>
                              <Stack
                                role="group"
                                aria-label="Resultado"
                                direction="row"
                                flexWrap="wrap"
                                gap={1}
                              >
                                {choices.map((choice, i) => (
                                  <Button
                                    key={choice}
                                    disabled={disabled}
                                    size="small"
                                    aria-pressed={value.result === choice}
                                    color={
                                      i === 0
                                        ? "success"
                                        : i === 1
                                          ? "warning"
                                          : "error"
                                    }
                                    variant={
                                      value.result === choice
                                        ? "contained"
                                        : "outlined"
                                    }
                                    onClick={() => edit("result", choice)}
                                  >
                                    {choice}
                                  </Button>
                                ))}
                              </Stack>

                              {(value.answer?.trim() ||
                                value.observations?.trim()) &&
                                !value.result && (
                                  <Typography
                                    variant="caption"
                                    color="text.secondary"
                                  >
                                    Elige un resultado para guardar esta
                                    pregunta.
                                  </Typography>
                                )}
                            </Box>{" "}
                            <TextField
                              label="Respuesta del residente (opcional)"
                              size="small"
                              multiline
                              minRows={1}
                              disabled={disabled}
                              value={value.answer ?? ""}
                              error={
                                queue.failedKey === "q" + q.id &&
                                queue.fields.includes("answer")
                              }
                              onChange={(e) => edit("answer", e.target.value)}
                            />
                            <TextField
                              size="small"
                              multiline
                              label="Observaciones internas (opcional)"
                              disabled={disabled}
                              value={value.observations ?? ""}
                              onChange={(e) =>
                                edit("observations", e.target.value)
                              }
                            />
                          </Stack>
                        );
                      })}
                      {c ? (
                        <Box>
                          <Typography variant="subtitle2">
                            Puntuación compartida para todo el folio
                          </Typography>
                          {scoring(c)}
                        </Box>
                      ) : (
                        <Alert severity="info">
                          Esta pregunta no tiene un criterio equivalente en la
                          rúbrica.
                        </Alert>
                      )}
                    </Stack>
                  </Paper>
                );
              })}

            {step === 3 && !es.length && (
              <Alert severity="info">Sin ejercicios para esta actividad.</Alert>
            )}
            {step === 3 &&
              es.map((x) => {
                const item: Row = {
                  minutes: 0,
                  attempts: 1,
                  status: "pending",
                  assistance: "none",
                  ...records["e" + x.id],
                };
                return (
                  <Paper key={x.id} variant="outlined" sx={card}>
                    <Stack gap={2}>
                      <Typography variant="h6">{x.name}</Typography>
                      <Typography>{x.description}</Typography>
                      <details>
                        <summary style={{ cursor: "pointer" }}>
                          Resultado esperado · Solo evaluador
                        </summary>
                        {x.expected_result}
                      </details>
                      <Box
                        sx={{
                          display: "grid",
                          gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                          gap: 2,
                        }}
                      >
                        {[
                          "actual_result",
                          "minutes",
                          "attempts",
                          "assistance",
                          "status",
                          "observations",
                        ].map((k) => {
                          const number = k === "minutes" || k === "attempts";
                          const options =
                            k === "assistance"
                              ? ["none", "minimal", "moderate", "high"]
                              : k === "status"
                                ? [
                                    "pending",
                                    "completed",
                                    "partially_completed",
                                    "not_completed",
                                  ]
                                : null;
                          return (
                            <TextField
                              key={k}
                              label={labels[k]}
                              value={item[k] ?? ""}
                              helperText={
                                k === "actual_result" &&
                                item.exercise_id &&
                                !item.actual_result?.trim()
                                  ? "Escribe el resultado para guardar esta práctica."
                                  : undefined
                              }
                              disabled={disabled}
                              select={!!options}
                              type={number ? "number" : "text"}
                              inputProps={
                                number
                                  ? { min: k === "minutes" ? 0 : 1 }
                                  : undefined
                              }
                              error={
                                queue.failedKey === "e" + x.id &&
                                queue.fields.includes(k)
                              }
                              multiline={!number && !options}
                              sx={{
                                gridColumn:
                                  !number && !options ? "1/-1" : undefined,
                              }}
                              onChange={(e) =>
                                record(
                                  x.id,
                                  false,
                                  k,
                                  number
                                    ? Number(e.target.value)
                                    : e.target.value,
                                )
                              }
                            >
                              {options?.map((o) => (
                                <MenuItem key={o} value={o}>
                                  {spanish(o)}
                                </MenuItem>
                              ))}
                            </TextField>
                          );
                        })}
                      </Box>
                    </Stack>
                  </Paper>
                );
              })}
            {step === 4 && (
              <>
                <Alert severity="info" icon={false}>
                  Una puntuación por competencia para todo el folio. Cero cuenta
                  como evaluado. Deja el campo vacío para marcarlo como
                  pendiente.
                </Alert>
                {categories.map((cat) => (
                  <Paper variant="outlined" sx={card} key={cat.key}>
                    <Stack spacing={2} divider={<Divider />}>
                      <Typography variant="h6">
                        {cat.name} · {cat.max_score} puntos
                      </Typography>
                      {list(cat.criteria).map((c) => (
                        <Box key={c.key}>
                          <Typography fontWeight={600}>{c.name}</Typography>
                          <Typography variant="body2" color="text.secondary">
                            {c.description}
                          </Typography>
                          {scoring(c)}
                        </Box>
                      ))}
                    </Stack>
                  </Paper>
                ))}
              </>
            )}
            {step === 5 && (
              <Paper variant="outlined" sx={card}>
                <Stack spacing={2}>
                  <Typography variant="h6">Afinidad del folio</Typography>
                  <Affinity data={result.affinity} full />
                  {closed && (
                    <>
                      <Divider />
                      <Typography variant="h6">
                        Acumulado de evaluaciones vigentes
                      </Typography>
                      <Affinity data={cumulative} full />
                    </>
                  )}
                </Stack>
              </Paper>
            )}
            {step === 6 && (
              <Paper variant="outlined" sx={card}>
                <Stack spacing={2}>
                  <Typography variant="h6">Dictamen · Folio #{f.id}</Typography>
                  <Typography color="text.secondary">
                    {draft
                      ? "Las fortalezas, oportunidades y recomendaciones se incluyen al publicar."
                      : spanish(f.status) + (published ? " · Publicado" : "")}
                  </Typography>
                  {[
                    "strengths",
                    "opportunities",
                    "recommendations",
                    "observations",
                  ].map((k) => (
                    <TextField
                      key={k}
                      label={labels[k]}
                      disabled={disabled}
                      value={feedback[k] ?? ""}
                      multiline
                      minRows={2}
                      error={
                        queue.failedKey === "comment:" + k &&
                        queue.fields.includes(k)
                      }
                      onChange={(e) => comment(k, e.target.value)}
                    />
                  ))}
                  {draft ? (
                    <Box>
                      <ProjectSelect
                        name="suggested_project_id"
                        value={String(feedback.suggested_project_id ?? "")}
                        onChange={(v) =>
                          comment("suggested_project_id", v ? Number(v) : null)
                        }
                      />
                    </Box>
                  ) : (
                    <Typography>
                      Proyecto sugerido ·{" "}
                      {f.suggested_project?.name ??
                        f.suggested_project_id ??
                        "Sin sugerencia"}
                    </Typography>
                  )}
                  {draft &&
                    (answered < questions.length ||
                      completed < exercises.length) && (
                      <Alert severity="warning">
                        Quedan {questions.length - answered} preguntas sin
                        evaluar y {exercises.length - completed} prácticas sin
                        completar. Puedes finalizar cuando completes la rúbrica.
                      </Alert>
                    )}
                  {draft && first && (
                    <Button onClick={jump}>
                      Ir al primer criterio pendiente
                    </Button>
                  )}
                  <Stack direction="row" gap={1} flexWrap="wrap">
                    {draft &&
                      (admin ||
                        Number(f.evaluator_id) ===
                          Number(authSession.getSession()?.user?.id)) &&
                      actionsButton(
                        "finalize",
                        result.pending !== 0 || !!first || !criteria.length,
                      )}
                    {admin && draft && actionsButton("cancel")}
                    {admin && closed && (
                      <>
                        {actionsButton(published ? "hide" : "publish")}
                        {actionsButton("revisions")}
                      </>
                    )}
                  </Stack>
                </Stack>
              </Paper>
            )}
            <Stack direction="row" justifyContent="space-between">
              <Button onClick={() => change(step - 1)}>Anterior</Button>
              {step < 6 && (
                <Button variant="contained" onClick={() => change(step + 1)}>
                  Siguiente ·{" "}
                  {
                    [
                      "",
                      "",
                      "Defensa técnica",
                      "Prácticas",
                      "Calificación",
                      "Afinidad",
                      "Dictamen",
                    ][step + 1]
                  }
                </Button>
              )}
            </Stack>
          </Stack>
          <Paper
            component="aside"
            variant="outlined"
            sx={{
              ...card,
              borderTop: 3,
              borderTopColor: "primary.main",
              position: { md: "sticky" },
              top: 8,
              alignSelf: "start",
            }}
          >
            <Stack gap={2}>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
              >
                <Typography fontWeight={700}>Progreso</Typography>
                <Chip
                  size="small"
                  color={
                    queue.error
                      ? "error"
                      : queue.state === "Incompleto"
                        ? "warning"
                        : saving
                          ? "default"
                          : "success"
                  }
                  label={draft ? queue.state : spanish(f.status)}
                />
              </Stack>
              <Box
                sx={{ p: 1.75, bgcolor: "action.selected", borderRadius: 2 }}
              >
                <Typography variant="overline" fontWeight={600}>
                  Puntuación del folio
                </Typography>
                <Typography variant="h4" color="primary.main" fontWeight={700}>
                  {Number(result.total ?? 0).toLocaleString("es-MX")} /{" "}
                  {Number(
                    f.snapshot?.max_score ??
                      categories.reduce((n, c) => n + Number(c.max_score), 0),
                  ).toLocaleString("es-MX")}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {result.percentage == null
                    ? "Sin criterios calificados"
                    : percent(result.percentage) + " sobre lo evaluado"}
                </Typography>
              </Box>
              {(
                [
                  ["Preguntas", answered, questions.length],
                  ["Prácticas", completed, exercises.length],
                  ["Criterios", done, criteria.length],
                ] as [string, number, number][]
              ).map(([label, n, total]) => (
                <Meter
                  key={label}
                  label={label}
                  value={total ? (100 * n) / total : 0}
                  caption={n + " / " + total}
                />
              ))}
              <Typography variant="caption" color="text.secondary">
                Avance confirmado · {percent(result.progress)}
              </Typography>
              {first && (
                <Button size="small" onClick={jump}>
                  {criteria.length - done} criterios pendientes
                </Button>
              )}
              <Divider />
              <Typography fontWeight={700}>Afinidad por proyecto</Typography>
              <Affinity data={result.affinity} />
              {admin && (
                <>
                  <Divider />
                  <Button
                    variant="outlined"
                    disabled={busy}
                    onClick={() => run(async () => setPreview(true))}
                  >
                    Vista previa del PDF
                  </Button>
                  <Button
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        const url = await pdf(f.id);
                        const a = document.createElement("a");
                        a.download = "Evaluacion-TAE-" + f.id + ".pdf";
                        a.href = url;
                        a.click();
                        setTimeout(() => URL.revokeObjectURL(url), 30000);
                      })
                    }
                  >
                    Descargar PDF
                  </Button>
                </>
              )}
            </Stack>
          </Paper>
        </Box>
      )}
      {preview && (
        <Preview id={f.id} version={revision} close={() => setPreview(false)} />
      )}
      {confirm && (
        <Dialog open fullWidth maxWidth="xs" onClose={() => setConfirm("")}>
          <DialogTitle>{actions[confirm]}</DialogTitle>
          <DialogContent>
            <Typography>
              Folio #{f.id} ·{" "}
              {confirm === "publish"
                ? "El residente podrá consultar el resultado publicado."
                : confirm === "finalize"
                  ? "El folio quedará cerrado. La publicación se confirma por separado."
                  : "Confirma esta operación."}
            </Typography>
            {["revisions", "cancel"].includes(confirm) && (
              <TextField
                required
                fullWidth
                multiline
                label="Motivo"
                margin="normal"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setConfirm("")}>Volver</Button>
            <Button
              variant="contained"
              disabled={
                ["revisions", "cancel"].includes(confirm) && !reason.trim()
              }
              onClick={transition}
            >
              Confirmar
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </Stack>
  );
}
