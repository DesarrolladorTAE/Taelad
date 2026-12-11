import { FormEvent, useRef, useState } from "react";
import { Alert, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { Asset, AssetCategory, AssetInput, equipmentApi, equipmentError, Outcome, Task, TaskType } from "../../../services/equipmentService";
import { categoryLabels, inputDate, lends, scheduleDate, taskLabels } from "./equipmentDisplay";

export type EquipmentAction =
  | { kind: "asset"; asset?: Asset }
  | { kind: "status"; asset: Asset }
  | { kind: "order"; asset: Asset; initialType?: TaskType }
  | { kind: "reschedule" | "start" | "close"; asset: Asset; task: Task };

const assetFields = {
  code: "Código",
  name: "Equipo",
  serial: "Serie",
  company: "Empresa",
  location: "Ubicación",
  custodian: "Responsable del equipo",
} as const;

const otherFields: Record<string, string> = {
  loanable: "Préstamo habilitado", status: "Estado", type: "Tipo", responsible: "Responsable",
  description: "Descripción", scheduled_at: "Fecha programada", remind_at: "Recordatorio",
  outcome: "Resultado", resolution: "Resolución", category: "Categoría",
  custodian_user_id: "ID de cuenta del responsable del equipo", accessories: "Accesorios entregados",
  returned_accessories: "Accesorios recibidos",
};

const deliveryTemplates = {
  standard: {
    label: "Entrega estándar",
    text: "Se entrega el equipo con los accesorios registrados en este préstamo. La persona que lo recibe se compromete a resguardarlo y devolverlo en la fecha acordada, junto con los accesorios entregados.",
  },
  temporary: {
    label: "Uso temporal",
    text: "El equipo se presta para las actividades acordadas. La persona que lo recibe deberá protegerlo durante su uso y traslado, y devolver el equipo y sus accesorios en la fecha acordada.",
  },
  observations: {
    label: "Entrega con observaciones",
    text: "Se entrega el equipo con los accesorios registrados y se dejan asentadas las observaciones sobre su estado y los acuerdos de devolución.",
  },
};

function titleFor(action: EquipmentAction) {
  switch (action.kind) {
    case "asset": return action.asset ? "Editar ficha" : "Registrar equipo";
    case "status": return action.asset.status === "retired" ? "Reactivar equipo" : "Dar de baja el equipo";
    case "order": return action.initialType === "loan" ? "Registrar préstamo" : "Nueva orden";
    case "reschedule": return "Reprogramar orden";
    case "start": return "Iniciar servicio";
    case "close": return action.task.type === "loan" ? "Registrar devolución" : "Cerrar orden";
  }
}

export default function EquipmentEditor({ action, onDismiss, onSaved, onConflict }: {
  action: EquipmentAction;
  onDismiss: () => void;
  onSaved: (receipt?: { assetId: number; taskId: number; kind: "entrega" | "devolucion" }) => void;
  onConflict: () => void;
}) {
  const asset = action.asset;
  const task = "task" in action ? action.task : undefined;
  const canLend = asset?.status === "available" && lends(asset.loanable);
  const [type, setType] = useState<TaskType>(task?.type ?? (action.kind === "order" ? action.initialType ?? "maintenance" : "maintenance"));
  const issuedAccessories = task?.loan_document?.issued_accessories ?? [];
  const equipmentRecipient = asset?.custodian?.trim();
  const [otherRecipient, setOtherRecipient] = useState(!equipmentRecipient);
  const [recipient, setRecipient] = useState("");
  const [otherAccessory, setOtherAccessory] = useState(false);
  const [deliveryTemplate, setDeliveryTemplate] = useState<keyof typeof deliveryTemplates>("standard");
  const [loanDescription, setLoanDescription] = useState(deliveryTemplates.standard.text);
  const [serviceDescription, setServiceDescription] = useState("");
  const [confirmAccessories, setConfirmAccessories] = useState(false);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const [error, setError] = useState<ReturnType<typeof equipmentError>>();
  const scheduling = action.kind === "order" || action.kind === "reschedule";
  const title = titleFor(action);
  const unavailable = error?.status === 404 || error?.status === 409;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current || unavailable) return;
    const data = new FormData(event.currentTarget);
    const read = (key: string) => String(data.get(key) ?? "").trim();
    const showFields = (fields: Record<string, string[]>) => setError({ message: "Revisa los datos del formulario.", fields, status: 422 });
    let schedule = { scheduled_at: "", remind_at: null as string | null };
    if (scheduling) {
      schedule = {
        scheduled_at: scheduleDate(read("scheduled_at")),
        remind_at: read("remind_at") ? scheduleDate(read("remind_at")) : null,
      };
      const fields: Record<string, string[]> = {};
      if (!schedule.scheduled_at || Date.parse(schedule.scheduled_at) <= Date.now()) {
        fields.scheduled_at = ["Indica una fecha futura."];
      }
      if (schedule.remind_at && Date.parse(schedule.remind_at) > Date.parse(schedule.scheduled_at)) {
        fields.remind_at = ["El recordatorio debe ser anterior o igual a la fecha programada."];
      }
      if (Object.keys(fields).length) return showFields(fields);
    }
    const accessoriesField = action.kind === "order" && type === "loan" ? "accessories"
      : action.kind === "close" && type === "loan" && confirmAccessories ? "returned_accessories" : undefined;
    const accessories = (accessoriesField === "accessories"
      ? [...data.getAll("preset_accessory").map(String), ...read("accessories").split(/\r?\n/)]
      : accessoriesField === "returned_accessories"
        ? [...data.getAll("received_issued_accessory").map(String), ...read("returned_accessories").split(/\r?\n/)]
        : []).map((item) => item.trim()).filter(Boolean);
    if (accessoriesField && (accessories.length > 12 || accessories.some((item) => [...item].length > 80))) {
      return showFields({ [accessoriesField]: ["Captura hasta 12 accesorios de 80 caracteres cada uno."] });
    }
    saving.current = true;
    setBusy(true);
    setError(undefined);
    try {
      let receipt: Parameters<typeof onSaved>[0];
      switch (action.kind) {
        case "asset": {
          const input: AssetInput = {
            code: read("code"), name: read("name"), serial: read("serial") || null,
            company: read("company"), location: read("location"), custodian: read("custodian"),
            loanable: data.has("loanable"),
            category: (read("category") as AssetCategory) || null,
            custodian_user_id: read("custodian_user_id") ? Number(read("custodian_user_id")) : null,
          };
          if (action.asset) {
            const edits = Object.fromEntries(Object.entries(input).filter(([field, value]) => {
              if (field === "loanable") return value !== lends(action.asset?.loanable);
              return value !== (action.asset?.[field as keyof AssetInput] ?? null);
            }));
            if (Object.keys(edits).length) await equipmentApi.updateAsset(action.asset.id, edits);
          } else {
            await equipmentApi.createAsset(input);
          }
          break;
        }
        case "status":
          await equipmentApi.updateAsset(action.asset.id, { status: action.asset.status === "retired" ? "available" : "retired" });
          break;
        case "order": {
          let responsible = read("responsible");
          if (type === "loan") {
            if (!otherRecipient) responsible = equipmentRecipient ?? "";
            else if (recipient === "inventory") responsible = action.asset.inventory_responsible?.trim() ?? "";
          }
          if (!responsible) return showFields({ responsible: ["Indica quién recibe el equipo o quién atiende la orden."] });
          const response = await equipmentApi.createOrder(action.asset.id, { ...schedule, type, responsible, description: read("description"),
            ...(type === "loan" && accessories.length ? { accessories } : {}),
          });
          if (type === "loan" && response.data?.id != null) {
            receipt = { assetId: action.asset.id, taskId: response.data.id, kind: "entrega" };
          }
          break;
        }
        case "reschedule":
          await equipmentApi.reschedule(action.asset.id, action.task.id, schedule);
          break;
        case "start":
          await equipmentApi.start(action.asset.id, action.task.id);
          break;
        case "close":
          await equipmentApi.close(action.asset.id, action.task.id, {
            outcome: action.task.type === "loan" ? "completed" : read("outcome") as Outcome,
            resolution: read("resolution"),
            ...(accessoriesField === "returned_accessories" ? { returned_accessories: accessories } : {}),
          });
          if (type === "loan") receipt = { assetId: action.asset.id, taskId: action.task.id, kind: "devolucion" };
          break;
      }
      onSaved(receipt);
    } catch (failure) {
      const issue = equipmentError(failure);
      setError(issue);
      if (issue.status === 409 || issue.status === 404) onConflict();
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  const fieldError = (field: string) => ({
    error: !!error?.fields[field]?.length,
    helperText: error?.fields[field]?.join(" "),
  });

  return (
    <Dialog open fullWidth maxWidth="sm" onClose={busy ? undefined : onDismiss} aria-labelledby="equipment-editor-title">
      <form onSubmit={submit} aria-busy={busy}>
        <DialogTitle id="equipment-editor-title">{title}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            {error && <Alert severity="error">
              {error.message}
              {!!Object.keys(error.fields).length && <ul style={{ marginBottom: 0 }}>
                {Object.entries(error.fields).map(([field, messages]) => (
                  <li key={field}>{assetFields[field as keyof typeof assetFields] ?? otherFields[field] ?? field} · {messages.join(" ")}</li>
                ))}
              </ul>}
            </Alert>}
            {action.kind === "asset" && <>
              {Object.entries(assetFields).map(([name, label]) => (
                <TextField key={name} name={name} label={label} required={name !== "serial"}
                  defaultValue={action.asset?.[name as keyof typeof assetFields] ?? ""} {...fieldError(name)} />
              ))}
              <TextField select name="category" label="Categoría" defaultValue={action.asset?.category ?? ""} {...fieldError("category")}>
                <MenuItem value="">Sin clasificar</MenuItem>
                {Object.entries(categoryLabels).map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
              </TextField>
              <TextField type="number" name="custodian_user_id" label="ID de cuenta del responsable del equipo"
                defaultValue={action.asset?.custodian_user_id ?? ""} inputProps={{ min: 1, step: 1 }}
                {...fieldError("custodian_user_id")} />
              <FormControlLabel control={<Checkbox name="loanable" defaultChecked={!action.asset || lends(action.asset.loanable)} />} label="Habilitar para préstamo" />
            </>}
            {action.kind === "status" && <Typography>
              {asset?.status === "retired"
                ? `El equipo ${asset.code} volverá a estar disponible.`
                : `El equipo ${asset?.code} se dará de baja y conservará su historial. Sus órdenes deben estar cerradas.`}
            </Typography>}
            {action.kind === "order" && <>
              <TextField select label="Tipo" name="type" value={type} onChange={(event) => setType(event.target.value as TaskType)} {...fieldError("type")}>
                {Object.entries(taskLabels).map(([value, label]) => <MenuItem key={value} value={value} disabled={value === "loan" && !canLend}>{label}</MenuItem>)}
              </TextField>
              {type === "loan" ? <>
                {!otherRecipient && <TextField label="Persona que recibe el equipo" value={equipmentRecipient ?? ""}
                  InputProps={{ readOnly: true }} helperText="Encargado del equipo" />}
                <FormControlLabel label="Otro receptor" control={<Checkbox size="small" checked={otherRecipient}
                  disabled={!equipmentRecipient} onChange={(event) => setOtherRecipient(event.target.checked)} />} />
                {otherRecipient && <>
                  <TextField select required label="Otro receptor del equipo" value={recipient}
                    onChange={(event) => setRecipient(event.target.value)} {...fieldError("responsible")}>
                    {asset?.inventory_responsible?.trim() && <MenuItem value="inventory">Encargado de inventario · {asset.inventory_responsible}</MenuItem>}
                    <MenuItem value="other">Escribir otro nombre</MenuItem>
                  </TextField>
                  {recipient === "other" && <TextField required name="responsible" label="Nombre de quien recibe" {...fieldError("responsible")} />}
                </>}
              </> : <TextField required name="responsible" label="Técnico responsable" {...fieldError("responsible")} />}
              {type === "loan" && <TextField select size="small" label="Plantilla de entrega" value={deliveryTemplate}
                onChange={(event) => {
                  const template = event.target.value as keyof typeof deliveryTemplates;
                  setDeliveryTemplate(template);
                  setLoanDescription(deliveryTemplates[template].text);
                }}>
                {Object.entries(deliveryTemplates).map(([key, template]) => <MenuItem key={key} value={key}>{template.label}</MenuItem>)}
              </TextField>}
              <TextField required multiline minRows={3} name="description" label={type === "loan" ? "Condiciones de entrega" : "Trabajo o falla reportada"}
                value={type === "loan" ? loanDescription : serviceDescription}
                onChange={(event) => (type === "loan" ? setLoanDescription : setServiceDescription)(event.target.value)}
                {...fieldError("description")} />
              {type === "loan" && <Stack component="fieldset" spacing={0.75} sx={{ border: 1, borderColor: "divider", borderRadius: 1, m: 0, px: 1.5, pb: 1, minWidth: 0 }}>
                <Typography component="legend" variant="body2">Accesorios entregados</Typography>
                <FormControlLabel label="Cargador original" control={<Checkbox size="small" name="preset_accessory" value="Cargador original" />} />
                {["Mouse", "Touchpad", "Monitor", "Cables del monitor"].map((accessory) => (
                  <FormControlLabel key={accessory} label={accessory}
                    control={<Checkbox size="small" name="preset_accessory" value={accessory} />} />
                ))}
                <FormControlLabel label="Otro" control={<Checkbox size="small" checked={otherAccessory}
                  onChange={(event) => setOtherAccessory(event.target.checked)} />} />
                {otherAccessory && <TextField required multiline minRows={2} name="accessories" label="Otros accesorios"
                  {...fieldError("accessories")} helperText={fieldError("accessories").helperText ?? "Un accesorio por línea."} />}
              </Stack>}
            </>}
            {scheduling && <>
              <Typography variant="caption" color="text.secondary">Horario de Ciudad de México. Si dejas el recordatorio vacío, se programa un día antes.</Typography>
              <TextField required type="datetime-local" name="scheduled_at" label={type === "loan" ? "Devolución prevista" : "Fecha de atención"}
                defaultValue={inputDate(task?.scheduled_at)} InputLabelProps={{ shrink: true }} inputProps={{ step: 1 }} {...fieldError("scheduled_at")} />
              <TextField type="datetime-local" name="remind_at" label="Recordatorio"
                defaultValue={inputDate(task?.remind_at)} InputLabelProps={{ shrink: true }} inputProps={{ step: 1 }} {...fieldError("remind_at")} />
            </>}
            {action.kind === "start" && <Typography>El equipo {action.asset.code} pasará a estar en servicio.</Typography>}
            {action.kind === "close" && <>
              {type !== "loan" && <TextField select required label="Resultado" name="outcome"
                defaultValue={action.task.started_at ? "completed" : "cancelled"} {...fieldError("outcome")}>
                {action.task.started_at && <MenuItem value="completed">Completar servicio</MenuItem>}
                <MenuItem value="cancelled">Cancelar orden</MenuItem>
              </TextField>}
              <TextField required multiline minRows={3} name="resolution"
                label={type === "loan" ? "Condiciones de devolución" : "Resolución o motivo de cancelación"}
                {...fieldError("resolution")} />
              {type === "loan" && <>
                <FormControlLabel label="Confirmar recepción de accesorios"
                  control={<Checkbox checked={confirmAccessories} onChange={(event) => setConfirmAccessories(event.target.checked)} />} />
                {confirmAccessories && <>
                  {!!issuedAccessories.length && <Stack component="fieldset" spacing={0} sx={{ border: 1, borderColor: "divider", borderRadius: 1, m: 0, px: 1.5, pb: 0.5, minWidth: 0 }}>
                    <Typography component="legend" variant="body2">Marca los accesorios entregados que regresaron</Typography>
                    {issuedAccessories.map((accessory, index) => (
                      <FormControlLabel key={`${index}-${accessory}`} label={accessory}
                        control={<Checkbox size="small" name="received_issued_accessory" value={accessory} />} />
                    ))}
                  </Stack>}
                  <TextField multiline minRows={2} name="returned_accessories"
                    label={issuedAccessories.length ? "Accesorios adicionales recibidos" : "Accesorios recibidos"}
                    {...fieldError("returned_accessories")}
                    helperText={fieldError("returned_accessories").helperText ?? "Un accesorio por línea. Deja la lista vacía si no se recibió ninguno."} />
                </>}
              </>}
            </>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onDismiss} disabled={busy}>{unavailable ? "Cerrar" : "Volver"}</Button>
          <Button type="submit" variant="contained" disabled={busy || unavailable}>{busy ? "Guardando…" : action.kind === "start" || action.kind === "status" ? "Confirmar" : "Guardar"}</Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
