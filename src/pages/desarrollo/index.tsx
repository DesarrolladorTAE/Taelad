import { spanish } from "./spanish";
import { useState } from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  LinearProgress,
  MenuItem,
  Pagination,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import { DevelopmentProvider, useDevelopment } from "./Access";
import client from "../../services/axiosClient";
import { message, options, useResource } from "./api";
import Editor, { Action } from "./Editor";
import { catalogs } from "./fields";
import Hierarchy from "./Hierarchy";
import Residency from "./Residency";

type Section =
  | "desarrollo"
  | "residencias"
  | "proyectos-residencia"
  | "comparativa"
  | "config-evaluaciones";

type Props = { section?: Section; refreshSystems?: () => void };
export default function Desarrollo(props: Props) {
  const access = useDevelopment();
  return access ? (
    <Area {...props} />
  ) : (
    <DevelopmentProvider>
      <Area {...props} />
    </DevelopmentProvider>
  );
}
function Area({ section, refreshSystems }: Props) {
  const {
    catalog,
    own,
    team: canViewTeam,
    manage,
    profile,
    user,
    mode,
  } = useDevelopment()!;
  const [selected, setSelected] = useState<string>("");
  const tabs = [
    ...(canViewTeam ? [["team", "Equipo"]] : []),
    ...(own ? [["profile", "Mi perfil"]] : []),
    ...(!section && mode === "personal"
      ? [["residencias", "Mi residencia"]]
      : !section && mode
        ? [
            ["residencias", "Residentes"],
            ["proyectos-residencia", "Proyectos"],
            ["comparativa", "Comparativa"],
            ["config-evaluaciones", "Configuración de evaluaciones"],
          ]
        : []),
  ];
  const active =
    section && section !== "desarrollo"
      ? section
      : tabs.some(([key]) => key === selected)
        ? selected
        : tabs[0]?.[0];
  const personal = active === "profile";

  const [record, setRecord] = useState<Action>();
  const [looking, setLooking] = useState(false);
  const [feedback, setFeedback] = useState("");
  async function openRecord(u: any) {
    setLooking(true);
    setFeedback("");
    try {
      let page = 1;
      while (true) {
        const { data } = await client.get("residents", { params: { page } });
        const found = data.data.find(
          (r: any) => Number(r.user_id) === Number(u.id),
        );
        if (found) {
          setRecord({
            title: "Editar expediente #" + found.id,
            url: "residents/" + found.id,
            fields: catalogs.residents[1],
            original: found,
            patch: true,
          });
          return;
        }
        if (page >= Number(data.meta?.last_page ?? 1)) break;
        page++;
      }
      setRecord({
        title: "Crear expediente pendiente",
        url: "residents",
        fields: catalogs.residents[1],
        initial: {
          user_id: u.id,
          name: u.full_name || [u.name, u.apellidos].filter(Boolean).join(" "),
          email: u.email,
        },
      });
    } catch (e) {
      setFeedback(message(e));
    } finally {
      setLooking(false);
    }
  }
  const [level, setLevel] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [page, setPage] = useState(1);

  const [edit, setEdit] = useState<any>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const params = new URLSearchParams({ page: String(page) });
  if (level) params.set("level", level);
  if (specialty) params.set("specialty", specialty);
  const team = useResource(
    active === "team" && canViewTeam ? "desarrollo/equipo?" + params : "",
  );
  const problem =
    catalog.error ||
    team.error ||
    ((personal || (!mode && own)) && profile.error);
  if (problem)
    return (
      <Alert
        severity="error"
        action={
          <Button
            onClick={() => {
              catalog.reload();
              profile.reload();
              team.reload();
            }}
          >
            Reintentar
          </Button>
        }
      >
        {problem}
      </Alert>
    );

  if (
    !catalog.data ||
    (active === "team" && !team.data) ||
    ((personal || (!mode && own)) && !user)
  )
    return <LinearProgress />;
  if (!active) return <Alert severity="warning">Acceso restringido.</Alert>;
  const levels = options(catalog.data.levels);
  const specialties = options(catalog.data.specialties);
  const rows = personal ? [user] : active === "team" ? team.data : [];
  if (!Array.isArray(rows))
    return (
      <Alert severity="error">
        No se pudo interpretar el directorio de Desarrollo.
      </Alert>
    );
  const choices = (items: Record<string, string>) =>
    Object.entries(items).map(([key, label]) => (
      <MenuItem key={key} value={key}>
        {spanish(label)}
      </MenuItem>
    ));
  async function save() {
    setBusy(true);
    setError("");
    try {
      await client.patch("desarrollo/equipo/" + edit.id, {
        level: edit.level || null,
        specialties: edit.specialties,
      });
      setEdit(undefined);
      if (own && (!user || Number(user.id) === Number(edit.id))) {
        catalog.reload();
        profile.reload();
        refreshSystems?.();
      } else team.reload();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Stack
      spacing={2}
      sx={{ maxWidth: 1150, mx: "auto", width: "100%", minWidth: 0 }}
    >
      {!(active === "residencias" && mode !== "personal") && (
        <Typography variant="h5" fontWeight={700}>
          {active === "team" || active === "profile"
            ? "Área de Desarrollo"
            : mode === "personal"
              ? "Mi residencia"
              : active === "comparativa"
                ? "Comparativa"
                : active === "config-evaluaciones"
                  ? "Configuración de evaluaciones"
                  : active === "proyectos-residencia"
                    ? "Proyectos"
                    : "Área de Desarrollo"}
        </Typography>
      )}

      {(!section || section === "desarrollo") && tabs.length > 1 && (
        <Tabs
          variant="scrollable"
          value={active}
          onChange={(_, v) => setSelected(v)}
        >
          {tabs.map(([key, label]) => (
            <Tab key={key} value={key} label={label} />
          ))}
        </Tabs>
      )}
      {active !== "team" && active !== "profile" ? (
        mode ? (
          <Residency key={mode + active} mode={mode} section={active} />
        ) : (
          <Alert severity="info">
            Residencias requiere un expediente Junior vinculado o permisos de
            evaluación.
          </Alert>
        )
      ) : (
        <>
          {!personal && (
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                fullWidth
                select
                label="Nivel"
                value={level}
                onChange={(e) => {
                  setLevel(e.target.value);
                  setPage(1);
                }}
              >
                <MenuItem value="">Todos</MenuItem>
                {choices(levels)}
              </TextField>
              <TextField
                fullWidth
                select
                label="Especialidad"
                value={specialty}
                onChange={(e) => {
                  setSpecialty(e.target.value);
                  setPage(1);
                }}
              >
                <MenuItem value="">Todas</MenuItem>
                {choices(specialties)}
              </TextField>
            </Stack>
          )}
          {!personal && (
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
            >
              <Typography>{team.total ?? rows.length} integrantes</Typography>
              <Button
                onClick={() => {
                  setLevel("");
                  setSpecialty("");
                  setPage(1);
                }}
              >
                Ver equipo completo
              </Button>
            </Stack>
          )}
          {feedback && (
            <Alert severity="info" onClose={() => setFeedback("")}>
              {feedback}
            </Alert>
          )}
          {!rows.length && (
            <Alert severity="info">No hay integrantes con estos filtros.</Alert>
          )}
          {rows.length > 0 && (
            <Hierarchy
              personal={personal}
              rows={rows}
              levels={levels}
              specialties={specialties}
              manage={manage}
              looking={looking}
              onRecord={openRecord}
              onEdit={(u) => {
                setError("");
                setEdit({
                  ...u,
                  level: u.level ?? "",
                  specialties: u.specialties ?? [],
                });
              }}
            />
          )}
          {team.pages > 1 && (
            <Pagination
              count={team.pages}
              page={page}
              onChange={(_, p) => setPage(p)}
            />
          )}
        </>
      )}
      {manage && record && (
        <Editor
          action={record}
          close={() => setRecord(undefined)}
          done={() => {
            setRecord(undefined);
            setFeedback("Expediente guardado.");
            team.reload();
          }}
        />
      )}
      {manage && edit && (
        <Dialog fullWidth open onClose={() => !busy && setEdit(undefined)}>
          <DialogTitle>Editar perfil de {edit.name}</DialogTitle>
          <DialogContent>
            <Stack spacing={2} pt={1}>
              <TextField
                select
                label="Nivel"
                value={edit.level}
                onChange={(e) => setEdit({ ...edit, level: e.target.value })}
              >
                <MenuItem value="">Sin nivel</MenuItem>
                {choices(levels)}
              </TextField>
              <TextField
                select
                SelectProps={{ multiple: true }}
                label="Especialidades"
                value={edit.specialties}
                onChange={(e) =>
                  setEdit({ ...edit, specialties: e.target.value })
                }
              >
                {choices(specialties)}
              </TextField>
              {error && <Alert severity="error">{error}</Alert>}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button disabled={busy} onClick={() => setEdit(undefined)}>
              Cancelar
            </Button>
            <Button disabled={busy} variant="contained" onClick={save}>
              Guardar
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </Stack>
  );
}
