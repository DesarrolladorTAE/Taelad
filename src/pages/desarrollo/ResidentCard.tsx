import { residentSections } from "./ResidentSections";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  Avatar,
  Box,
  Button,
  Chip,
  Divider,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { LuGraduationCap, LuChevronRight } from "react-icons/lu";
import { WorkspaceIcon } from "../Superadmin/components/WorkspaceUI";
import { dateLabel, spanish } from "./spanish";

type Resident = {
  id: number;
  name: string;
  status: string;
  email: string;
  career?: string;
  institution?: string;
  enrollment?: string;
  start_date?: string;
  end_date?: string;
  advisor_id?: number;
  advisor?: { name: string };
  user_id?: number;
  phone?: string;
  notes?: string;
  project?: { name: string };
  project_id?: number;
};
type Props = {
  resident: Resident;
  edit?: () => void;
  assign?: () => void;
  go: (url: string, title: string) => void;
};
export default function ResidentCard({ resident: r, edit, assign, go }: Props) {
  const [open, setOpen] = useState(false);
  const missing = [
    !r.enrollment && "matrícula",
    !r.start_date && "fecha de inicio",
    !r.advisor_id && "asesor",
  ].filter(Boolean);
  const words = r.name.trim().split(/\s+/);
  const initials = (
    words[0].slice(0, 1) + (words.length > 1 ? words.at(-1)?.slice(0, 1) : "")
  ).toUpperCase();
  const status = (
    <Chip
      size="small"
      color={
        r.status === "pending"
          ? "warning"
          : r.status === "under_evaluation"
            ? "primary"
            : r.status === "inactive"
              ? "default"
              : "success"
      }
      variant="outlined"
      label={spanish(r.status || "pending")}
    />
  );
  const identity = (
    <Stack direction="row" gap={1.5} alignItems="center">
      <Avatar
        sx={{
          width: 48,
          height: 48,
          bgcolor: "action.selected",
          color: "primary.main",
          fontWeight: 700,
          fontSize: 17,
        }}
      >
        {initials}
      </Avatar>
      <Box minWidth={0}>
        <Typography
          variant="h6"
          component="h3"
          lineHeight={1.25}
          fontWeight={700}
        >
          {r.name}
        </Typography>
        <Typography variant="body2" color="text.secondary" mt={0.5}>
          {r.email}
        </Typography>
      </Box>
    </Stack>
  );
  const editButton = edit && (
    <Button
      onClick={() => {
        setOpen(false);
        edit();
      }}
    >
      {missing.length ? "Completar datos" : "Editar"}
    </Button>
  );
  return (
    <Paper
      component="article"
      aria-label={r.name}
      variant="outlined"
      sx={{
        minWidth: 0,
        borderRadius: 3,
        p: 2.5,
        overflowWrap: "anywhere",
        display: "flex",
        flexDirection: "column",
        gap: 2,
      }}
    >
      <Stack
        direction="row"
        justifyContent="space-between"
        gap={1}
        flexWrap="wrap"
        alignItems="center"
      >
        <Typography variant="caption" fontWeight={600} color="text.secondary">
          Expediente #{r.id}
        </Typography>
        {status}
      </Stack>
      {identity}
      <Stack
        direction="row"
        gap={1.25}
        sx={{
          p: 1.5,
          bgcolor: "background.default",
          borderRadius: 2,
          "& svg": { flexShrink: 0, mt: 0.25, color: "primary.main" },
        }}
      >
        <WorkspaceIcon icon={LuGraduationCap} size={19} aria-hidden />
        <Box minWidth={0}>
          <Typography variant="body2" fontWeight={600}>
            {r.career || "Carrera por registrar"}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {r.institution || "Institución por registrar"}
          </Typography>
        </Box>
      </Stack>
      <Box
        sx={{
          mt: "auto",
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 1.5,
        }}
      >
        {[
          ["Matrícula", r.enrollment || "Pendiente"],
          ["Inicio", dateLabel(r.start_date)],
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
      <Box
        role="group"
        aria-label="Acciones del residente"
        sx={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr)",
          gap: 1,
          pt: 1.5,
          borderTop: 1,
          borderColor: "divider",
          "& .MuiButton-root": {
            minWidth: 0,
            minHeight: 44,
            px: 1,
            lineHeight: 1.3,
            fontSize: "0.875rem",
            borderRadius: 2,
          },
          "@container resident (min-width: 15rem)": {
            gridTemplateColumns: edit
              ? "minmax(0, 1.35fr) minmax(0, 1fr)"
              : "minmax(0, 1fr) minmax(0, 1.5fr)",
            "& .MuiButton-contained": { gridColumn: edit ? "1 / -1" : "auto" },
          },
          "@container resident (min-width: 25rem)": {
            gridTemplateColumns: edit ? "1.45fr 1fr 1.45fr" : "1fr 1fr",
            "& .MuiButton-contained": { gridColumn: "auto" },
          },
        }}
      >
        {editButton}
        <Button
          variant="outlined"
          onClick={() => go("integral/" + r.id, r.name)}
        >
          Evaluar
        </Button>
        <Button variant="contained" onClick={() => setOpen(true)}>
          Ver expediente
        </Button>
      </Box>
      {open && (
        <Dialog
          open
          fullWidth
          maxWidth="md"
          onClose={() => setOpen(false)}
          aria-labelledby={"expediente-" + r.id}
          PaperProps={{
            sx: {
              borderRadius: 3,
              m: { xs: 1.5, sm: 4 },
              width: { xs: "calc(100% - 24px)", sm: "calc(100% - 64px)" },
            },
          }}
        >
          <DialogTitle
            id={"expediente-" + r.id}
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 1,
            }}
          >
            <span>Expediente #{r.id}</span>
            <Button onClick={() => setOpen(false)}>Cerrar</Button>
          </DialogTitle>
          <DialogContent dividers>
            <Stack gap={2} sx={{ overflowWrap: "anywhere" }}>
              {identity}
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                flexWrap="wrap"
              >
                {status}
                {editButton}
              </Stack>
              <Divider />
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(auto-fit,minmax(min(185px,100%),1fr))",
                  gap: 2,
                }}
              >
                {[
                  ["Institución", r.institution],
                  ["Carrera", r.career],
                  ["Matrícula", r.enrollment],
                  ["Teléfono", r.phone || "Sin registrar"],
                  ["Inicio", dateLabel(r.start_date)],
                  [
                    "Término",
                    r.end_date ? dateLabel(r.end_date) : "Sin definir",
                  ],
                  [
                    "Asesor",
                    r.advisor?.name ||
                      (r.advisor_id ? "Asesor #" + r.advisor_id : null),
                  ],
                  [
                    "Cuenta de Desarrollo",
                    r.user_id ? "Cuenta #" + r.user_id : "Sin vincular",
                  ],
                  [
                    "Proyecto",
                    r.project?.name ||
                      (r.project_id
                        ? "Proyecto #" + r.project_id
                        : "Sin asignar"),
                  ],
                ].map(([label, value]) => (
                  <Box key={label}>
                    <Typography variant="caption" color="text.secondary">
                      {label}
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {value || "Pendiente"}
                    </Typography>
                  </Box>
                ))}
              </Box>
              {r.notes && (
                <Typography variant="body2" whiteSpace="pre-wrap">
                  {r.notes}
                </Typography>
              )}
              {assign &&
                (missing.length ? (
                  <Typography color="text.secondary" variant="body2">
                    Para asignar un proyecto, completa los datos de{" "}
                    {missing.join(", ")}.
                  </Typography>
                ) : (
                  <Button
                    variant="outlined"
                    onClick={() => {
                      setOpen(false);
                      assign();
                    }}
                  >
                    Asignar proyecto
                  </Button>
                ))}
              <Divider />
              <Button
                variant="contained"
                onClick={() => {
                  setOpen(false);
                  go("integral/" + r.id, r.name);
                }}
              >
                Evaluar residente
              </Button>
              <Stack
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "1fr",
                    sm: "repeat(2,minmax(0,1fr))",
                  },
                  gap: 1,
                }}
              >
                {residentSections.map(([path, label, icon]) => (
                  <Button
                    key={path}
                    variant="outlined"
                    startIcon={
                      <WorkspaceIcon icon={icon} size={19} aria-hidden />
                    }
                    sx={{
                      justifyContent: "flex-start",
                      textAlign: "left",
                      px: 2,
                      py: 1.5,
                      borderRadius: 2,
                      borderColor: "divider",
                      color: "text.primary",
                      "& .MuiButton-startIcon": {
                        color: "primary.main",
                        mr: 1.5,
                      },
                      "& .MuiButton-endIcon": {
                        ml: "auto",
                        pl: 1,
                        color: "text.secondary",
                      },
                      "&:hover": {
                        bgcolor: "action.selected",
                        borderColor: "primary.main",
                      },
                    }}
                    endIcon={<WorkspaceIcon icon={LuChevronRight} size={17} />}
                    onClick={() => {
                      setOpen(false);
                      go(
                        "residents/" + r.id + "/" + path,
                        r.name + " · " + label,
                      );
                    }}
                  >
                    {label}
                  </Button>
                ))}
              </Stack>
            </Stack>
          </DialogContent>
        </Dialog>
      )}
    </Paper>
  );
}
