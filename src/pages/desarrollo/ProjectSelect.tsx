import { useEffect, useState } from "react";
import { Box, Button, MenuItem, TextField } from "@mui/material";
import client from "../../services/axiosClient";
import { message } from "./api";

type Project = { id: number; name: string };
type Props = {
  name?: string;
  initial?: string;
  required?: boolean;
  filter?: boolean;
  value?: string;
  onChange?: (id: string) => void;
};

export default function ProjectSelect({
  name = "project_id",
  initial = "",
  required = false,
  filter = false,
  value,
  onChange,
}: Props) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selected, setSelected] = useState(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    async function load() {
      setLoading(true);
      setError("");
      const all = new Map<number, Project>();
      let page = 1;
      while (!signal.aborted) {
        const { data } = await client.get("residency-projects", {
          params: { page },
          signal,
        });
        for (const project of data.data) all.set(project.id, project);
        if (page >= Number(data.meta?.last_page ?? data.last_page ?? 1)) break;
        page++;
      }
      if (!signal.aborted) setProjects([...all.values()]);
    }
    load()
      .catch((e) => {
        if (!signal.aborted) setError(message(e));
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [retry]);
  const current = value ?? selected;
  const empty = loading
    ? "Cargando proyectos…"
    : error
      ? "No se pudieron cargar los proyectos"
      : !projects.length
        ? "Sin proyectos registrados"
        : filter
          ? "Todos los proyectos"
          : required
            ? "Selecciona un proyecto"
            : "Sin proyecto";
  return (
    <Box sx={{ minWidth: 0, flex: filter ? "1 1 240px" : undefined }}>
      <TextField
        select
        fullWidth
        size={filter ? "small" : "medium"}
        name={name}
        label={
          name === "suggested_project_id" ? "Proyecto sugerido" : "Proyecto"
        }
        required={required}
        InputLabelProps={{ shrink: true }}
        SelectProps={{ displayEmpty: true }}
        disabled={!required && !current && !projects.length}
        value={current}
        error={!!error}
        helperText={error || undefined}
        onChange={(e) => {
          setSelected(e.target.value);
          onChange?.(e.target.value);
        }}
      >
        <MenuItem value="" disabled={required}>
          {empty}
        </MenuItem>
        {current && !projects.some((p) => String(p.id) === current) && (
          <MenuItem value={current} disabled>
            {loading
              ? "Cargando proyecto…"
              : "Proyecto actual fuera del catálogo"}
          </MenuItem>
        )}
        {projects.map((p) => (
          <MenuItem
            key={p.id}
            value={String(p.id)}
            sx={{ whiteSpace: "normal", overflowWrap: "anywhere" }}
          >
            {p.name}
          </MenuItem>
        ))}
      </TextField>
      {error && (
        <Button size="small" onClick={() => setRetry((n) => n + 1)}>
          Reintentar
        </Button>
      )}
    </Box>
  );
}
