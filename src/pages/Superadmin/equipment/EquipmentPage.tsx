import { useEffect, useState } from "react";
import { Alert, Box, Button, Chip, LinearProgress, MenuItem, Pagination, Paper, Stack, Tab, Tabs, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography, useMediaQuery } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { AddRounded, ArrowBackRounded, DevicesRounded, FileDownloadOutlined, SearchRounded } from "@mui/icons-material";
import { equipmentApi, equipmentError, Asset, AssetStatus, AgendaView, LoanReceipt, EquipmentEvent, EquipmentPageData, Task } from "../../../services/equipmentService";
import EquipmentEditor, { EquipmentAction } from "./EquipmentEditor";
import { assetLabels, categoryLabels, taskLabels, taskStatus, showDate, lends } from "./equipmentDisplay";

function useEquipmentData<T>(key: string, load: (signal: AbortSignal) => Promise<T>) {
  const [result, setResult] = useState<{ key: string; data?: T; error?: string }>();
  useEffect(() => {
    if (!key) return;
    const request = new AbortController();
    load(request.signal).then(
      (data) => { if (!request.signal.aborted) setResult({ key, data }); },
      (error) => { if (!request.signal.aborted) setResult({ key, error: equipmentError(error).message }); },
    );
    return () => request.abort();
    // The key includes every input to the request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return key && result?.key === key ? result : undefined;
}

function useListedAssetDetails(idsKey: string) {
  const [result, setResult] = useState<{ key: string; details: Map<number, Asset> }>();

  useEffect(() => {
    if (!idsKey) return;
    const request = new AbortController();
    const ids = idsKey.split(",").map(Number);
    const details = new Map<number, Asset>();

    async function load() {
      for (let index = 0; index < ids.length && !request.signal.aborted; index += 5) {
        const batch = await Promise.allSettled(ids.slice(index, index + 5).map((id) =>
          equipmentApi.asset(id, request.signal)));
        if (request.signal.aborted) return;
        for (const entry of batch) {
          if (entry.status === "fulfilled") details.set(entry.value.id, entry.value);
        }
        setResult({ key: idsKey, details: new Map(details) });
      }
    }

    void load();
    return () => request.abort();
  }, [idsKey]);

  return result?.key === idsKey ? result.details : undefined;
}

function Grid<T extends { id: number }>({ title, headers, primary, wide = [], result, row, setPage, retry }: {
  title: string;
  headers: string[];
  primary: string;
  wide?: string[];
  result?: { data?: EquipmentPageData<T>; error?: string };
  row: (item: T) => React.ReactNode[];
  setPage: (page: number) => void;
  retry: () => void;
}) {
  const theme = useTheme();
  const stacked = useMediaQuery(theme.breakpoints.down("lg"));

  if (!result) return <LinearProgress aria-label={`Cargando ${title.toLowerCase()}`} />;
  if (result.error) return <Alert severity="error" action={<Button onClick={retry}>Reintentar</Button>}>{result.error}</Alert>;
  const data = result.data;
  if (!data?.data.length) return (
    <Alert severity="info" action={data && data.current_page > 1
      ? <Button onClick={() => setPage(1)}>Primera página</Button>
      : undefined}>
      Sin registros de {title.toLowerCase()}.
    </Alert>
  );

  const primaryIndex = headers.indexOf(primary);
  return (
    <Stack spacing={1} sx={{ minWidth: 0 }}>
      {stacked ? (
        <Box component="ul" aria-label={title} sx={{
          listStyle: "none", m: 0, p: 0, display: "grid", gap: 1,
          gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))", md: "minmax(0, 1fr)" },
        }}>
          {data.data.map((item) => {
            const cells = row(item);
            return (
              <Paper component="li" key={item.id} variant="outlined" sx={{ p: 1.25, minWidth: 0, overflowWrap: "anywhere" }}>
                <Box sx={{ fontWeight: 700, mb: 0.75 }}>{cells[primaryIndex]}</Box>
                <Box component="dl" sx={{
                  m: 0, display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                  gap: "5px 12px", alignItems: "start",
                }}>
                  {cells.map((cell, index) => {
                    const label = headers[index];
                    if (index === primaryIndex || cell == null || cell === "—") return null;
                    return (
                      <Box key={label} sx={{ minWidth: 0, gridColumn: wide.includes(label) ? "1 / -1" : "auto" }}>
                        <Typography component="dt" variant="caption" color="text.secondary" sx={{ lineHeight: 1.15 }}>{label}</Typography>
                        <Box component="dd" sx={{ m: 0, fontSize: "0.8125rem", lineHeight: 1.35, "& .MuiButton-root": { minHeight: 36 } }}>{cell}</Box>
                      </Box>
                    );
                  })}
                </Box>
              </Paper>
            );
          })}
        </Box>
      ) : (
        <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
          <Table size="small" aria-label={title} sx={{
            "& td, & th": { px: 1, py: 0.6, fontSize: "0.8125rem", lineHeight: 1.25, overflowWrap: "anywhere" },
            "& .MuiChip-root": { height: 22 },
          }}>
            <TableHead sx={{ bgcolor: "action.hover" }}><TableRow>
              {headers.map((header) => <TableCell key={header} sx={{ fontWeight: 700 }}>{header}</TableCell>)}
            </TableRow></TableHead>
            <TableBody>{data.data.map((item) => (
              <TableRow key={item.id} hover>{row(item).map((cell, index) => <TableCell key={headers[index]} sx={{
                fontWeight: index === primaryIndex ? 700 : undefined,
              }}>{cell}</TableCell>)}</TableRow>
            ))}</TableBody>
          </Table>
        </TableContainer>
      )}
      {data.last_page > 1 && <Pagination aria-label={`Paginación de ${title.toLowerCase()}`} count={data.last_page} page={data.current_page}
        size="small" siblingCount={stacked ? 0 : 1} sx={{ alignSelf: { xs: "center", sm: "flex-end" } }} onChange={(_, page) => setPage(page)} />}
    </Stack>
  );
}

function stackedText(main: string, secondary?: string | null) {
  const caption = secondary?.trim();
  return (
    <Box>
      <Box>{main}</Box>
      {caption && <Typography component="span" variant="caption" color="text.secondary"
        sx={{ display: "block", lineHeight: 1.2, overflowWrap: "anywhere" }}>{caption}</Typography>}
    </Box>
  );
}

const statusColors = {
  available: "success",
  loaned: "info",
  in_service: "warning",
  retired: "default",
} as const;

const eventLabels: Record<string, string> = {
  registered: "Alta", updated: "Modificación", task_created: "Orden creada",
  rescheduled: "Reprogramación", service_started: "Inicio de servicio", task_closed: "Cierre de orden",
};

const fieldLabels: Record<string, string> = {
  task_id: "Orden", source: "Origen", category: "Categoría", custodian_user_id: "ID de cuenta del custodio", code: "Código", name: "Equipo", serial: "Serie", company: "Empresa",
  location: "Ubicación", custodian: "Responsable del equipo", status: "Estado", loanable: "Habilitado para préstamo",
  scheduled_at: "Fecha programada", remind_at: "Recordatorio", started_at: "Inicio", closed_at: "Cierre",
  type: "Tipo", responsible: "Responsable", description: "Descripción", resolution: "Resolución", outcome: "Resultado",
};

function eventValue(field: string, value: unknown): string {
  if (value == null || value === "") return "—";
  if (field === "loanable") return lends(value) ? "Sí" : "No";
  if (typeof value === "string") {
    if (field.endsWith("_at")) return showDate(value);
    if (field === "category") return categoryLabels[value as keyof typeof categoryLabels] ?? value;
    if (field === "status") return assetLabels[value as AssetStatus] ?? value;
    if (field === "type") return taskLabels[value as Task["type"]] ?? value;
    if (field === "outcome") return value === "completed" ? "Completada" : value === "cancelled" ? "Cancelada" : value;
    return value;
  }
  return typeof value === "object" ? JSON.stringify(value) : String(value);
}

function eventDetails(event: EquipmentEvent) {
  const { before, after, ...details } = event.details ?? {};
  const changes = Object.entries(details).map(([field, value]) => [field, eventValue(field, value)]);
  if (before && after && typeof before === "object" && typeof after === "object") {
    const previous = before as Record<string, unknown>;
    const next = after as Record<string, unknown>;
    for (const field of new Set([...Object.keys(previous), ...Object.keys(next)])) {
      if (JSON.stringify(previous[field]) !== JSON.stringify(next[field])) {
        changes.push([field, `${eventValue(field, previous[field])} → ${eventValue(field, next[field])}`]);
      }
    }
  }
  if (!changes.length) return "—";
  return <Box component="details"><summary>Ver cambios</summary>{changes.map(([field, value]) => (
    <Typography key={field} variant="body2" sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
      <strong>{fieldLabels[field] ?? field}</strong> {value}
    </Typography>
  ))}</Box>;
}

type InventoryFilters = { company: string; status: AssetStatus | ""; page: number };

const initialInventoryFilters: InventoryFilters = { company: "", status: "", page: 1 };

export default function EquipmentPage() {
  const [tab, setTab] = useState<"inventory" | "printers" | "agenda">("inventory");
  const [assetId, setAssetId] = useState<number>();
  const [inventory, setInventory] = useState(initialInventoryFilters);
  const [printers, setPrinters] = useState(initialInventoryFilters);
  const [agenda, setAgenda] = useState<{ company: string; view: AgendaView; page: number }>({ company: "", view: "", page: 1 });
  const [companyDraft, setCompanyDraft] = useState("");
  const [orderPage, setOrderPage] = useState(1);
  const [eventPage, setEventPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [action, setAction] = useState<EquipmentAction>();
  const [notice, setNotice] = useState("");
  const [latestReceipt, setLatestReceipt] = useState<{ assetId: number; taskId: number; kind: LoanReceipt }>();
  const [receiptError, setReceiptError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const refresh = () => setRevision((value) => value + 1);
  const showingAssets = !assetId && tab !== "agenda";
  const isPrinters = tab === "printers";
  const filters = isPrinters ? printers : inventory;
  const setFilters = isPrinters ? setPrinters : setInventory;
  const showingAgenda = !assetId && tab === "agenda";
  const assets = useEquipmentData(showingAssets ? JSON.stringify([revision, tab, filters]) : "", (signal) =>
    equipmentApi.list({
      ...filters,
      company: filters.company || undefined,
      status: filters.status || undefined,
      category: isPrinters ? "printer" : undefined,
    }, signal));
  const listedDetails = useListedAssetDetails(assets?.data?.data.map((item) => item.id).join(",") ?? "");
  const agendaTasks = useEquipmentData(showingAgenda ? JSON.stringify([revision, agenda]) : "", (signal) =>
    equipmentApi.agenda({ ...agenda, company: agenda.company || undefined, view: agenda.view || undefined }, signal));
  const asset = useEquipmentData(assetId ? `${assetId}:${revision}` : "", (signal) => equipmentApi.asset(assetId!, signal));
  const orders = useEquipmentData(assetId ? `${assetId}:${revision}:${orderPage}` : "", (signal) => equipmentApi.orders(assetId!, orderPage, signal));
  const events = useEquipmentData(assetId ? `${assetId}:${revision}:${eventPage}` : "", (signal) => equipmentApi.events(assetId!, eventPage, signal));
  const current = asset?.data;

  function openAsset(id: number) {
    setOrderPage(1);
    setEventPage(1);
    setNotice("");
    setLatestReceipt(undefined);
    setReceiptError("");
    setAssetId(id);
  }

  async function downloadReceipt(assetId: number, taskId: number, kind: LoanReceipt) {
    setReceiptError("");
    setDownloading(true);
    try {
      const pdf = await equipmentApi.receipt(assetId, taskId, kind);
      const url = URL.createObjectURL(pdf);
      const link = document.createElement("a");
      link.href = url;
      link.download = `prestamo-${taskId}-${kind}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      const issue = equipmentError(error);
      setReceiptError(issue.status === 409 && kind === "devolucion"
        ? "El comprobante de devolución estará disponible al cerrar el préstamo."
        : issue.message);
    } finally {
      setDownloading(false);
    }
  }

  function receiptButton(id: number, taskId: number, kind: LoanReceipt) {
    const label = kind === "entrega" ? "entrega" : "devolución";
    return (
      <Button size="small" startIcon={<FileDownloadOutlined />} disabled={downloading}
        onClick={() => void downloadReceipt(id, taskId, kind)}>Descargar acta de {label}</Button>
    );
  }

  function loanReceipts(task: Task, item: Asset | undefined) {
    if (!item || task.type !== "loan") return "—";
    return (
      <Stack alignItems="flex-start" sx={{ "& .MuiButton-root": { textAlign: "left", justifyContent: "flex-start", lineHeight: 1.2 } }}>
        {receiptButton(item.id, task.id, "entrega")}
        {task.closed_at && receiptButton(item.id, task.id, "devolucion")}
      </Stack>
    );
  }

  function orderActions(task: Task, item: Asset | undefined) {
    if (task.closed_at || !item) return "—";
    const isLoan = task.type === "loan";
    return (
      <Stack direction="row" flexWrap="wrap" sx={{ "& .MuiButton-root": { textAlign: "left", justifyContent: "flex-start", lineHeight: 1.2 } }}>
        {(isLoan ? !!task.started_at : !task.started_at) && <Button size="small" onClick={() => setAction({ kind: "reschedule", asset: item, task })}>Reprogramar</Button>}
        {!isLoan && !task.started_at && item.status === "available" && <Button size="small" onClick={() => setAction({ kind: "start", asset: item, task })}>Iniciar</Button>}
        {(!isLoan || task.started_at) && <Button size="small" onClick={() => setAction({ kind: "close", asset: item, task })}>{isLoan ? "Registrar devolución" : "Cerrar orden"}</Button>}
      </Stack>
    );
  }

  return (
    <Stack spacing={1.5} sx={{ maxWidth: 1500, minWidth: 0, mx: "auto" }}>
      <Stack direction="row" flexWrap="wrap" gap={1} justifyContent="space-between" alignItems="center">
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <Box sx={{ display: "grid", placeItems: "center", width: 36, height: 36, borderRadius: 2, bgcolor: "primary.main", color: "primary.contrastText" }}>
            <DevicesRounded />
          </Box>
          <Typography component="h1" variant="h5" fontWeight={800}>Equipos</Typography>
        </Stack>
        {showingAssets && <Stack direction="row" gap={0.75} flexWrap="wrap">
          <Button size="small" variant="outlined" disabled={filters.status === "available"}
            onClick={() => setFilters((value) => ({ ...value, status: "available", page: 1 }))}>Ver equipos disponibles</Button>
          {!isPrinters && <Button size="small" variant="contained" startIcon={<AddRounded />}
            onClick={() => setAction({ kind: "asset" })}>Registrar equipo</Button>}
        </Stack>}
      </Stack>
      {notice && <Alert severity="success" onClose={() => { setNotice(""); setLatestReceipt(undefined); }}>
        {notice}
        {latestReceipt && <Box sx={{ mt: 0.5 }}>{receiptButton(latestReceipt.assetId, latestReceipt.taskId, latestReceipt.kind)}</Box>}
      </Alert>}
      {receiptError && <Alert severity="error" onClose={() => setReceiptError("")}>{receiptError}</Alert>}
      {!assetId && <Paper variant="outlined" sx={{ borderRadius: 3, overflow: "hidden" }}>
        <Tabs value={tab} variant="fullWidth" sx={{ borderBottom: 1, borderColor: "divider", minHeight: 40, "& .MuiTab-root": { minHeight: 40, minWidth: 0, px: 0.75, py: 0.75, fontSize: { xs: "0.75rem", sm: "0.875rem" } } }} aria-label="Secciones de equipos" onChange={(_, value: typeof tab) => {
          setTab(value);
          setCompanyDraft({ inventory, printers, agenda }[value].company);
        }}>
          <Tab value="inventory" label="Inventario" />
          <Tab value="printers" label="Impresoras" />
          <Tab value="agenda" label="Agenda y recordatorios" />
        </Tabs>
        <Box component="form" sx={{ p: 1.25, display: "grid", gap: 1, alignItems: "center", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "minmax(0, 230px) minmax(0, 180px) auto" }, justifyContent: "start" }} onSubmit={(event) => {
          event.preventDefault();
          const company = companyDraft.trim();
          if (showingAssets) setFilters((value) => ({ ...value, company, page: 1 }));
          else setAgenda((value) => ({ ...value, company, page: 1 }));
        }}>
          <TextField label="Empresa" size="small" value={companyDraft} onChange={(event) => setCompanyDraft(event.target.value)} />
          {showingAssets ? (
            <TextField select size="small" label="Estado" value={filters.status}
              onChange={(event) => setFilters((value) => ({ ...value, status: event.target.value as AssetStatus | "", page: 1 }))}>
              <MenuItem value="">Todos</MenuItem>
              {Object.entries(assetLabels).map(([key, label]) => <MenuItem key={key} value={key}>{label}</MenuItem>)}
            </TextField>
          ) : (
            <TextField select size="small" label="Vista" value={agenda.view}
              onChange={(event) => setAgenda((value) => ({ ...value, view: event.target.value as AgendaView, page: 1 }))}>
              <MenuItem value="">Órdenes abiertas</MenuItem>
              <MenuItem value="upcoming">Próximas</MenuItem>
              <MenuItem value="reminders">Recordatorios</MenuItem>
              <MenuItem value="overdue">Vencidas</MenuItem>
            </TextField>
          )}
          <Button type="submit" size="small" variant="outlined" startIcon={<SearchRounded />} sx={{ gridColumn: { xs: "1 / -1", sm: "auto" }, justifySelf: "start" }}>Filtrar por empresa</Button>
        </Box>
      </Paper>}
      {showingAssets && <Grid title={isPrinters ? "Impresoras" : "Inventario"} primary="Equipo" wide={["Acción"]} result={assets} retry={refresh}
        headers={["Código", "Equipo", "Empresa", "Estado", "Préstamo habilitado", "Acción"]}
        setPage={(page) => setFilters((value) => ({ ...value, page }))}
        row={(item) => {
          const detail = listedDetails?.get(item.id);
          return [item.code, stackedText(item.name, detail?.serial), stackedText(item.company, detail?.custodian),
          <Chip size="small" variant="outlined" color={statusColors[item.status]} label={assetLabels[item.status]} />, lends(item.loanable) ? "Sí" : "No",
          <Button size="small" onClick={() => openAsset(item.id)}>Ver ficha</Button>];
        }} />}
      {showingAgenda && <Grid title="Agenda" primary="Equipo" result={agendaTasks} retry={refresh}
        headers={["Código", "Equipo", "Empresa", "Actividad", "Responsable", "Fecha programada"]}
        setPage={(page) => setAgenda((value) => ({ ...value, page }))}
        row={(item) => [item.code, <Button size="small" onClick={() => openAsset(item.asset_id)}>{item.name}</Button>,
          item.company, taskLabels[item.type], item.responsible, showDate(item.scheduled_at)]} />}
      {assetId && <>
        <Button startIcon={<ArrowBackRounded />} sx={{ alignSelf: "flex-start" }} onClick={() => { setAssetId(undefined); setNotice(""); setReceiptError(""); }}>
          Volver {{ inventory: "al inventario", printers: "a impresoras", agenda: "a la agenda" }[tab]}
        </Button>
        {!asset && <LinearProgress aria-label="Cargando ficha" />}
        {asset?.error && <Alert severity="error" action={<Button onClick={refresh}>Reintentar</Button>}>{asset.error}</Alert>}
        {current && (
          <Paper variant="outlined" sx={{ p: { xs: 1.25, md: 2 }, borderRadius: 2, overflowWrap: "anywhere" }}>
            <Stack spacing={1.25}>
              <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" gap={1}>
                <Box>
                  <Typography variant="overline" color="text.secondary">{current.code}</Typography>
                  <Typography component="h2" variant="h5" fontWeight={700}>{current.name}</Typography>
                </Box>
                <Chip variant="outlined" color={statusColors[current.status]} label={assetLabels[current.status]} sx={{ alignSelf: "flex-start" }} />
              </Stack>
              <Box component="dl" sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))" }, gap: 1, m: 0 }}>
                {Object.entries({
                  Categoría: current.category ? categoryLabels[current.category] : "Sin clasificar",
                  Serie: current.serial || "—", Empresa: current.company, Ubicación: current.location,
                  "Responsable del equipo": current.custodian,
                  "Responsable general del inventario": current.inventory_responsible ?? "—",
                  "Cuenta del custodio": current.custodian_user_id ?? "Sin vínculo", "Préstamo habilitado": lends(current.loanable) ? "Sí" : "No",
                  Alta: showDate(current.created_at), Actualización: showDate(current.updated_at),
                }).map(([label, value]) => <Box key={label} sx={{ overflowWrap: "anywhere" }}><Typography component="dt" variant="caption" color="text.secondary">{label}</Typography><Typography component="dd" sx={{ m: 0 }}>{value}</Typography></Box>)}
              </Box>
              <Stack direction="row" gap={1} flexWrap="wrap">
                <Button variant="outlined" onClick={() => setAction({ kind: "asset", asset: current })}>Editar ficha</Button>
                {current.status === "available" && lends(current.loanable) && <Button variant="contained"
                  onClick={() => setAction({ kind: "order", asset: current, initialType: "loan" })}>Registrar préstamo</Button>}
                {current.status !== "retired" && <Button variant="outlined" onClick={() => setAction({ kind: "order", asset: current })}>Nueva orden</Button>}
                {(current.status === "available" || current.status === "retired") && (
                  <Button color={current.status === "available" ? "error" : "primary"} onClick={() => setAction({ kind: "status", asset: current })}>
                    {current.status === "available" ? "Dar de baja" : "Reactivar"}
                  </Button>
                )}
              </Stack>
            </Stack>
          </Paper>
        )}
        <Typography component="h2" variant="h6" fontWeight={700}>Órdenes</Typography>
        <Grid title="Órdenes" primary="Tipo" wide={["Detalle", "Comprobantes", "Acciones"]} result={orders} retry={refresh} setPage={setOrderPage}
          headers={["Orden", "Tipo", "Responsable", "Programada", "Recordatorio", "Inicio", "Cierre", "Estado", "Detalle", "Comprobantes", "Acciones"]}
          row={(task) => [task.id, taskLabels[task.type], task.responsible, showDate(task.scheduled_at), showDate(task.remind_at),
            showDate(task.started_at), showDate(task.closed_at), <Chip size="small" label={taskStatus(task)} />,
            <Box component="details" sx={{ overflowWrap: "anywhere" }}><summary>Ver detalle</summary>
              <Typography variant="body2" sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}><strong>Descripción</strong><br />{task.description || "—"}</Typography>
              <Typography variant="body2" sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}><strong>Resolución</strong><br />{task.resolution || "—"}</Typography>
            </Box>, loanReceipts(task, current), orderActions(task, current)]} />
        <Typography component="h2" variant="h6" fontWeight={700}>Bitácora</Typography>
        <Grid title="Bitácora" primary="Movimiento" wide={["Cambios"]} result={events} retry={refresh} setPage={setEventPage}
          headers={["Fecha", "Registrado por", "Movimiento", "Cambios"]}
          row={(event) => [showDate(event.created_at), event.actor_id ?? (event.details?.source ? "Importación" : "—"), eventLabels[event.action] ?? event.action, eventDetails(event)]} />
      </>}
      {action && <EquipmentEditor action={action} onDismiss={() => setAction(undefined)} onConflict={refresh}
        onSaved={(receipt) => {
          if (action.kind === "order") setOrderPage(1);
          setEventPage(1);
          refresh();
          setAction(undefined);
          setLatestReceipt(receipt);
          setNotice(receipt?.kind === "entrega" ? "Préstamo registrado." : receipt?.kind === "devolucion" ? "Devolución registrada." : "Cambios guardados.");
        }} />}
    </Stack>
  );
}
