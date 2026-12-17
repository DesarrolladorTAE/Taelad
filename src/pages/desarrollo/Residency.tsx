import { AssignedActivity, SectionHeader } from "./ResidentSections";
import { CompareResidents, Projects } from "./ResidencyViews";
import { Tab, Tabs } from "@mui/material";
import EvaluationPanel from "./EvaluationPanel";
import ProjectSelect from "./ProjectSelect";
import ResidentCard from "./ResidentCard";
import { spanish, residentStates, statusOptions, dateLabel } from "./spanish";
import { Box } from "@mui/material";
import { ActivityCard } from "./Activity";
import type { ResidencyMode } from "./Access";
import { authSession } from "../../services/api";
import { useState } from "react";
import {
  Alert,
  Button,
  Chip,
  LinearProgress,
  MenuItem,
  Pagination,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { download, message, useResource } from "./api";
import { catalogs, dates, labels } from "./fields";
import Editor, { Action } from "./Editor";

const evaluations = "resident-evaluations";
const dashboard = "residency-dashboard";
const self = "residency/me/";
function Details({ value, field = "" }: { value: any; field?: string }) {
  if (value == null) return <>—</>;
  if (typeof value === "boolean") return <>{value ? "Sí" : "No"}</>;
  if (typeof value !== "object")
    return (
      <>
        {typeof value === "string" &&
        (field.endsWith("_at") || field.endsWith("_date"))
          ? dateLabel(value)
          : typeof value === "string" &&
              ![
                "name",
                "description",
                "observations",
                "notes",
                "answer",
                "email",
                "url",
                "code",
              ].includes(field)
            ? spanish(value)
            : String(value)}
      </>
    );
  return (
    <Stack spacing={0.6} sx={{ pl: 1, borderLeft: 1, borderColor: "divider" }}>
      {Object.entries(value).map(([k, v]) => (
        <div key={k}>
          {!Array.isArray(value) && (
            <strong>{labels[k] ?? spanish(k).replaceAll("_", " ")} · </strong>
          )}
          <Details value={v} field={k} />
        </div>
      ))}
    </Stack>
  );
}

export default function Residency({
  mode,
  section = "residencias",
}: {
  mode: ResidencyMode;
  section?: string;
}) {
  const admin = mode === "manage";
  const personal = mode === "personal";
  const compare = section === "comparativa";
  const config = section === "config-evaluaciones";
  const tabs: Record<string, string> = personal
    ? {
        [self + "activities"]: "Mis actividades",
        [self + "evaluations"]: "Mis evaluaciones",
        [self + "evidence"]: "Mis evidencias",
      }
    : compare
      ? { compare: "Comparar residentes", [dashboard]: "Indicadores" }
      : config
        ? {
            "residency-activities": "Actividades",
            "evaluation-templates": "Plantillas",
            "defense-questions": "Preguntas",
            "practical-exercises": "Ejercicios",
            [evaluations]: "Archivo de evaluaciones",
            ...(admin ? { "residency-history": "Auditoría" } : {}),
          }
        : { residents: "Residentes" };
  const [locked, setLocked] = useState(false);
  const [tab, setTab] = useState(Object.keys(tabs)[0]);
  const [trail, setTrail] = useState<{ path: string; title: string }[]>([]);
  const here = trail.at(-1);
  const go = (path: string, title: string) =>
    setTrail((prev) => [...prev, { path, title }]);
  if (!personal && section === "proyectos-residencia")
    return <Projects admin={admin} />;
  return (
    <Stack spacing={2}>
      {!here && Object.keys(tabs).length > 1 && (
        <Tabs
          value={tab}
          variant="scrollable"
          onChange={(_, key) => setTab(key)}
          aria-label="Apartados de residencia"
        >
          {Object.entries(tabs).map(([key, label]) => (
            <Tab key={key} value={key} label={label} />
          ))}
        </Tabs>
      )}
      <Box sx={{ display: here ? "none" : "block" }}>
        {tab === "compare" ? (
          <CompareResidents />
        ) : (
          <Resource key={tab} path={tab} admin={admin} go={go} />
        )}
      </Box>
      {here && (
        <>
          {!here.path.startsWith("integral/") && (
            <SectionHeader
              path={here.path}
              title={here.title}
              toList={trail.length === 1 && tab === "residents"}
              back={() => setTrail((prev) => prev.slice(0, -1))}
            />
          )}
          {!personal && here.path.startsWith("integral/") ? (
            <EvaluationPanel
              key={here.path}
              onBusy={setLocked}
              onBack={() => setTrail((prev) => prev.slice(0, -1))}
              initial={Number(here.path.split("/")[1])}
              admin={admin}
            />
          ) : (
            <Resource key={here.path} path={here.path} admin={admin} go={go} />
          )}
        </>
      )}
    </Stack>
  );
}
function Resource({
  path,
  admin,
  go,
}: {
  path: string;
  admin: boolean;
  go: (path: string, title: string) => void;
}) {
  const [page, setPage] = useState(1);
  const [comparison, setComparison] = useState(1);

  const [filters, setFilters] = useState("");
  const [action, setAction] = useState<Action>();
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState("");
  const stats = path === dashboard;
  const query = new URLSearchParams(filters);
  function changeFilter(key: string, value: string) {
    const params = new URLSearchParams(filters);
    if (value) params.set(key, value);
    else params.delete(key);
    setFilters(params.toString());
    setPage(1);
  }
  query.set("page", String(page));
  if (stats) query.set("comparison_page", String(comparison));
  const { data, pages, error, reload } = useResource(path + "?" + query);
  const rows = Array.isArray(data) ? data : data ? [data] : [];
  const catalog = catalogs[path];
  const detail = /^resident-evaluations\/\d+$/.test(path);
  const evidence = /^residents\/\d+\/evidence$/.test(path);
  const personal = path.startsWith(self);
  function button(
    title: string,
    url: string,
    fields?: string,
    extra?: Partial<Action>,
  ) {
    return (
      <Button onClick={() => setAction({ title, url, fields, ...extra })}>
        {title}
      </Button>
    );
  }
  function link(url: string, title: string) {
    return <Button onClick={() => go(url, title)}>{title}</Button>;
  }
  function file(url: string, name: string, label: string) {
    return (
      <Button
        onClick={() => {
          setFailure("");
          download(url, name).catch((e) => setFailure(message(e)));
        }}
      >
        {label}
      </Button>
    );
  }
  const comparisonPages =
    data?.comparison?.last_page ?? data?.comparison?.meta?.last_page ?? 1;
  const historyPages =
    data?.history?.last_page ?? data?.history?.meta?.last_page ?? pages;
  return (
    <Stack spacing={2}>
      {path === "residents" && (
        <Paper variant="outlined" sx={{ p: 2.25, borderRadius: 3 }}>
          <Stack
            direction="row"
            gap={1.5}
            alignItems="center"
            justifyContent="space-between"
            flexWrap="wrap"
            mb={2.5}
          >
            <Typography variant="h6" component="h2" fontWeight={700}>
              Residentes
            </Typography>
            {admin && (
              <Button
                variant="contained"
                onClick={() =>
                  setAction({
                    title: "Crear expediente sin cuenta",
                    url: path,
                    fields: catalogs.residents[1].replace("user_id ", ""),
                  })
                }
              >
                Crear expediente sin cuenta
              </Button>
            )}
          </Stack>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "minmax(0,1fr)",
                sm: "minmax(0,1fr) minmax(0,1.4fr)",
                lg: "minmax(190px,1fr) minmax(220px,1.5fr) auto",
              },
              gap: 1.5,
              alignItems: "start",
            }}
          >
            <TextField
              select
              size="small"
              label="Estado"
              value={query.get("status") || ""}
              InputLabelProps={{ shrink: true }}
              SelectProps={{ displayEmpty: true }}
              onChange={(e) => changeFilter("status", e.target.value)}
            >
              <MenuItem value="">Todos los estados</MenuItem>
              {residentStates.split(" ").map((k) => (
                <MenuItem key={k} value={k}>
                  {spanish(k)}
                </MenuItem>
              ))}
            </TextField>
            <ProjectSelect
              filter
              value={query.get("project_id") || ""}
              onChange={(id) => changeFilter("project_id", id)}
            />
            <Stack
              direction="row"
              gap={1}
              flexWrap="wrap"
              sx={{ gridColumn: { sm: "1 / -1", lg: "auto" }, minHeight: 40 }}
            >
              <Button
                variant={
                  query.get("status") === "pending" ? "contained" : "outlined"
                }
                aria-pressed={query.get("status") === "pending"}
                onClick={() =>
                  changeFilter(
                    "status",
                    query.get("status") === "pending" ? "" : "pending",
                  )
                }
              >
                Solo pendientes
              </Button>
              <Button
                disabled={!filters}
                onClick={() => {
                  setPage(1);
                  setFilters("");
                }}
              >
                Limpiar filtros
              </Button>
            </Stack>
          </Box>
        </Paper>
      )}
      {stats && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const values = new URLSearchParams();
            new FormData(e.currentTarget).forEach((value, k) => {
              if (value) values.set(k, String(value));
            });
            setFilters(values.toString());
            setPage(1);
            setComparison(1);
          }}
        >
          <Stack direction="row" flexWrap="wrap" gap={1}>
            {"resident_id project_id activity_id evaluator_id status from to"
              .split(" ")
              .map((k) =>
                k === "project_id" ? (
                  <ProjectSelect key={k} filter />
                ) : k === "status" ? (
                  <TextField
                    key={k}
                    name="status"
                    label="Estado"
                    select
                    defaultValue=""
                    size="small"
                    sx={{ minWidth: 190 }}
                  >
                    <MenuItem value="">Todos</MenuItem>
                    {statusOptions.split(" ").map((o) => (
                      <MenuItem value={o} key={o}>
                        {spanish(o)}
                      </MenuItem>
                    ))}
                  </TextField>
                ) : (
                  <TextField
                    key={k}
                    name={k}
                    size="small"
                    label={labels[k]}
                    InputLabelProps={{ shrink: true }}
                    type={
                      dates.includes(k)
                        ? "date"
                        : k === "status"
                          ? "text"
                          : "number"
                    }
                  />
                ),
              )}
            <Button type="submit" variant="outlined">
              Aplicar filtros
            </Button>
            {admin &&
              file(
                evaluations + "/export?" + filters,
                "evaluaciones.xlsx",
                "Exportar filtros aplicados",
              )}
          </Stack>
        </form>
      )}
      {notice && <Alert onClose={() => setNotice("")}>{notice}</Alert>}
      {failure && <Alert severity="error">{failure}</Alert>}
      {error ? (
        <Alert
          severity="error"
          action={<Button onClick={reload}>Reintentar</Button>}
        >
          {error}
        </Alert>
      ) : !data ? (
        <LinearProgress />
      ) : (
        <>
          <Stack
            direction="row"
            flexWrap="wrap"
            sx={{ "&:empty": { display: "none" } }}
          >
            {catalog &&
              admin &&
              path !== "residents" &&
              button(
                path === "residency-activities"
                  ? "Nueva actividad"
                  : "Crear registro",
                path,
                catalog[1],
              )}
            {path === evaluations &&
              button(
                "Nueva evaluación",
                path,
                "resident_id template_id activity_ids evaluated_at",
              )}
            {evidence &&
              admin &&
              button(
                "Registrar evidencia",
                path,
                "name activity_id evaluation_id delivered_at type description file url",
              )}
          </Stack>
          {!rows.length && <Alert severity="info">Sin registros.</Alert>}
          {path === "residents" ? (
            <Box
              sx={{
                display: "grid",
                gap: 2,
                gridTemplateColumns:
                  "repeat(auto-fill,minmax(min(100%,320px),1fr))",
              }}
            >
              {rows.map((row: any) => (
                <ResidentCard
                  key={row.id}
                  resident={row}
                  go={go}
                  edit={
                    admin
                      ? () =>
                          setAction({
                            title: "Editar expediente de " + row.name,
                            url: "residents/" + row.id,
                            fields: catalogs.residents[1],
                            patch: true,
                            original: row,
                          })
                      : undefined
                  }
                  assign={
                    admin
                      ? () =>
                          setAction({
                            title: "Asignar proyecto a " + row.name,
                            url: "residents/" + row.id + "/project",
                            fields: "project_id reason",
                          })
                      : undefined
                  }
                />
              ))}
            </Box>
          ) : (
            rows.map((row: any, index: number) => {
              const id = row.id;
              const url = path + "/" + id;
              if (path === "residency-activities")
                return (
                  <ActivityCard
                    key={id}
                    activity={row}
                    assigned={setNotice}
                    edit={
                      admin &&
                      button("Editar", url, catalog[1], {
                        patch: true,
                        original: row,
                      })
                    }
                  />
                );
              if (path.endsWith("/activities"))
                return (
                  <AssignedActivity
                    key={id}
                    row={row}
                    edit={
                      !personal && admin
                        ? () =>
                            setAction({
                              title: "Actualizar avance",
                              url: "resident-activities/" + id,
                              fields: "status progress notes",
                              patch: true,
                              original: row,
                            })
                        : undefined
                    }
                  />
                );
              const draft = row.status === "draft";
              const isPublished = row.published ?? !!row.published_at;
              const title =
                (path.endsWith("/evaluations")
                  ? "Evaluación"
                  : path.endsWith("/summary")
                    ? "Resumen del expediente"
                    : path.endsWith("/projects")
                      ? row.project?.name
                      : undefined) ??
                row.name ??
                row.activity?.name ??
                row.question ??
                row.resident?.name ??
                (stats ? "Indicadores" : detail ? "Evaluación" : "Registro");
              const limited = personal && path.endsWith("evaluations");
              const visible = Object.fromEntries(
                Object.entries(row).filter(
                  ([key]) =>
                    !limited ||
                    [
                      "id",
                      "evaluated_at",
                      "result",
                      "scores",
                      "categories",
                      "criteria",
                      "strengths",
                      "opportunities",
                      "recommendations",
                      "level",
                      "percentage",
                      "total",
                      "published_at",
                    ].includes(key),
                ),
              );
              return (
                <Paper
                  variant="outlined"
                  key={id ?? index}
                  sx={{
                    p: { xs: 2, sm: 2.5 },
                    borderRadius: 3,
                    overflowWrap: "anywhere",
                    "& summary": {
                      color: "primary.main",
                      fontWeight: 600,
                      fontSize: 14,
                      py: 1,
                    },
                    "& details[open]": {
                      backgroundColor: "background.default",
                      px: 2,
                      pb: 2,
                      borderRadius: 2,
                    },
                  }}
                >
                  <Stack spacing={1.5}>
                    <Stack
                      direction="row"
                      gap={1}
                      alignItems="center"
                      flexWrap="wrap"
                    >
                      <Typography fontWeight={700}>
                        {title} {id && "#" + id}
                      </Typography>
                      {row.status && (
                        <Chip size="small" label={spanish(row.status)} />
                      )}
                      {!!isPublished && (
                        <Chip color="success" size="small" label="Publicado" />
                      )}
                    </Stack>
                    {row.enrollment && (
                      <Typography>
                        {row.enrollment} · {row.email}
                      </Typography>
                    )}
                    {row.code && (
                      <Typography>
                        {row.code} · Plantilla #{row.template_id}
                      </Typography>
                    )}
                    {row.result?.percentage != null && (
                      <Typography>
                        {row.result.percentage}% · {row.result.pending ?? 0}{" "}
                        pendientes
                      </Typography>
                    )}
                    <details open={personal || stats || detail}>
                      <summary style={{ cursor: "pointer" }}>Detalle</summary>
                      <Details value={visible} />
                    </details>
                    <Stack direction="row" gap={0.5} flexWrap="wrap">
                      {catalog &&
                        admin &&
                        button("Editar", url, catalog[1], {
                          patch: true,
                          original: row,
                        })}
                      {(path === evaluations ||
                        (!personal && path.endsWith("/evaluations"))) &&
                        link(evaluations + "/" + id, "Abrir folio #" + id)}
                      {(evidence || path === self + "evidence") && (
                        <>
                          {row.url?.startsWith?.("https://") ? (
                            <Button
                              href={row.url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              Abrir enlace
                            </Button>
                          ) : (
                            file(
                              (personal
                                ? self + "evidence"
                                : "resident-evidence") +
                                "/" +
                                id +
                                "/download",
                              row.original_name ?? row.name ?? "evidencia",
                              "Descargar",
                            )
                          )}
                          {admin &&
                            button(
                              "Revisar evidencia",
                              "resident-evidence/" + id,
                              "status",
                              { patch: true, original: row },
                            )}
                        </>
                      )}
                      {detail && (
                        <>
                          {link(path + "/defense", "Defensa")}
                          {link(path + "/history", "Historial")}
                          {draft && (
                            <>
                              {button(
                                "Calificar",
                                path + "/scores",
                                undefined,
                                {
                                  rubric: row,
                                },
                              )}
                              {button(
                                "Retroalimentación",
                                path,
                                "strengths opportunities observations recommendations suggested_project_id",
                                { patch: true, original: row },
                              )}
                              {button(
                                "Registrar respuesta",
                                path + "/answer",
                                "question_id result answer observations",
                              )}
                              {button(
                                "Registrar práctica",
                                path + "/practice",
                                "exercise_id actual_result minutes attempts assistance observations status",
                              )}
                              {(admin ||
                                Number(row.evaluator_id) ===
                                  Number(authSession.getSession()?.user?.id)) &&
                                button(
                                  "Finalizar evaluación",
                                  path + "/finalize",
                                )}
                              {admin &&
                                button(
                                  "Cancelar borrador",
                                  path + "/cancel",
                                  "reason",
                                )}
                            </>
                          )}
                          {admin && (
                            <>
                              {file(
                                path + "/pdf",
                                "folio-" + id + ".pdf",
                                "Descargar PDF",
                              )}
                              {!draft &&
                                ![
                                  "cancelled",
                                  "canceled",
                                  "superseded",
                                ].includes(row.status) && (
                                  <>
                                    {button(
                                      "Crear revisión",
                                      path + "/revisions",
                                      "reason",
                                    )}
                                    {button(
                                      isPublished
                                        ? "Ocultar resultado"
                                        : "Publicar resultado",
                                      path + "/publish",
                                      undefined,
                                      { body: { published: !isPublished } },
                                    )}
                                  </>
                                )}
                            </>
                          )}
                        </>
                      )}
                    </Stack>
                  </Stack>
                </Paper>
              );
            })
          )}
          {historyPages > 1 && (
            <Pagination
              count={historyPages}
              page={page}
              onChange={(_, n) => setPage(n)}
            />
          )}
          {stats && comparisonPages > 1 && (
            <>
              <Typography>Comparación</Typography>
              <Pagination
                count={comparisonPages}
                page={comparison}
                onChange={(_, n) => setComparison(n)}
              />
            </>
          )}
        </>
      )}
      {action && (
        <Editor
          action={action}
          close={() => setAction(undefined)}
          done={(result) => {
            setAction(undefined);
            setNotice("Cambios guardados.");
            if (
              (action.url === evaluations ||
                action.url.endsWith("/revisions")) &&
              result?.id
            )
              go(evaluations + "/" + result.id, "Folio #" + result.id);
            else reload();
          }}
        />
      )}
    </Stack>
  );
}
