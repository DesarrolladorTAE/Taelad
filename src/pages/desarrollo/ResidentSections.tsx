import {
  Box,
  Button,
  Chip,
  Divider,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import {
  LuListChecks,
  LuClipboardCheck,
  LuPaperclip,
  LuChartColumn,
  LuTarget,
  LuFolderClock,
  LuArrowLeft,
  LuFileCheck,
} from "react-icons/lu";
import { WorkspaceIcon } from "../Superadmin/components/WorkspaceUI";
import { dateLabel, spanish } from "./spanish";
import { Meter } from "./FolioReport";
import type { Row } from "./folio";

export const residentSections = [
  ["activities", "Actividades", LuListChecks],
  ["evaluations", "Evaluaciones", LuClipboardCheck],
  ["evidence", "Evidencias", LuPaperclip],
  ["summary", "Resumen", LuChartColumn],
  ["project-affinity", "Afinidad con proyectos", LuTarget],
  ["projects", "Historial de proyectos", LuFolderClock],
] as const;

export function SectionHeader({
  path,
  title,
  back,
  toList,
}: {
  path: string;
  title: string;
  back: () => void;
  toList: boolean;
}) {
  const section = residentSections.find(([key]) => path.endsWith("/" + key));
  const name =
    section && title.endsWith(" · " + section[1])
      ? title.slice(0, -section[1].length - 3)
      : "";
  return (
    <Paper variant="outlined" sx={{ p: 2, borderRadius: 3 }}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        alignItems={{ xs: "flex-start", sm: "center" }}
        gap={2}
        justifyContent="space-between"
      >
        <Stack direction="row" gap={1.5} alignItems="center" minWidth={0}>
          <Box
            sx={{
              display: "grid",
              placeItems: "center",
              width: 44,
              height: 44,
              flexShrink: 0,
              borderRadius: 2,
              bgcolor: "action.selected",
              color: "primary.main",
            }}
          >
            <WorkspaceIcon
              icon={section?.[2] ?? LuFileCheck}
              size={22}
              aria-hidden
            />
          </Box>
          <Box sx={{ overflowWrap: "anywhere" }}>
            <Typography variant="h6" component="h2" fontWeight={700}>
              {section?.[1] ?? title}
            </Typography>
            {name && (
              <Typography variant="body2" color="text.secondary">
                {name}
              </Typography>
            )}
          </Box>
        </Stack>
        <Button
          variant="outlined"
          size="small"
          sx={{ flexShrink: 0 }}
          startIcon={<WorkspaceIcon icon={LuArrowLeft} size={17} />}
          onClick={back}
        >
          {toList ? "Volver a residentes" : "Volver"}
        </Button>
      </Stack>
    </Paper>
  );
}

export function AssignedActivity({
  row,
  edit,
}: {
  row: Row;
  edit?: () => void;
}) {
  const a = row.activity ?? row;
  const progress = Number(row.progress ?? 0);
  const status = row.status ?? "pending";
  return (
    <Paper
      component="article"
      variant="outlined"
      sx={{ borderRadius: 3, p: { xs: 2, sm: 2.5 }, overflowWrap: "anywhere" }}
    >
      <Stack spacing={2}>
        <Stack
          direction="row"
          justifyContent="space-between"
          gap={1}
          alignItems="center"
          flexWrap="wrap"
        >
          <Typography variant="overline" color="primary.main" fontWeight={700}>
            {a.code || "Actividad #" + (a.id ?? row.id)}
          </Typography>
          <Chip
            size="small"
            variant="outlined"
            color={
              status === "approved"
                ? "success"
                : status === "corrections_required"
                  ? "warning"
                  : status === "pending"
                    ? "default"
                    : "primary"
            }
            label={spanish(status)}
          />
        </Stack>
        <Box>
          <Typography component="h3" variant="h6" fontWeight={700}>
            {a.name}
          </Typography>
          <Typography color="text.secondary" variant="body2">
            {a.objective || a.description}
          </Typography>
        </Box>
        <Meter label="Avance de la actividad" value={progress} />
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))",
            gap: 1.5,
            p: 1.5,
            bgcolor: "background.default",
            borderRadius: 2,
          }}
        >
          {[
            ["Asignación", row.assigned_at ?? a.assigned_at],
            ["Fecha límite", row.deadline ?? a.deadline],
          ].map(([label, value]) => (
            <Box key={label}>
              <Typography color="text.secondary" variant="caption">
                {label}
              </Typography>
              <Typography variant="body2" fontWeight={600}>
                {value ? dateLabel(value) : "Sin fecha"}
              </Typography>
            </Box>
          ))}
        </Box>
        {row.notes && (
          <Typography variant="body2" whiteSpace="pre-wrap">
            {row.notes}
          </Typography>
        )}
        <Divider />
        <Stack
          direction={{ xs: "column", sm: "row" }}
          gap={1.5}
          alignItems={{ sm: "flex-start" }}
          justifyContent="space-between"
        >
          {(a.description || a.requirements || a.rules || a.deliverables) && (
            <Box
              component="details"
              sx={{
                flex: 1,
                "& summary": {
                  color: "primary.main",
                  cursor: "pointer",
                  py: 1,
                  fontSize: 14,
                  fontWeight: 600,
                },
              }}
            >
              <summary>Instrucciones y entregables</summary>
              {[
                ["Descripción", a.description],
                ["Requisitos", a.requirements],
                ["Reglas", a.rules],
                ["Entregables", a.deliverables],
              ].map(
                ([label, v]) =>
                  v && (
                    <Box key={label} mt={1}>
                      <Typography variant="subtitle2">{label}</Typography>
                      <Typography
                        variant="body2"
                        whiteSpace="pre-wrap"
                        color="text.secondary"
                      >
                        {Array.isArray(v) ? v.join("\n") : String(v)}
                      </Typography>
                    </Box>
                  ),
              )}
            </Box>
          )}
          {edit && (
            <Button variant="contained" onClick={edit}>
              Actualizar avance
            </Button>
          )}
        </Stack>
      </Stack>
    </Paper>
  );
}
