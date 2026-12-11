import type { AssetCategory, AssetStatus, Task, TaskType } from "../../../services/equipmentService";

export const assetLabels: Record<AssetStatus, string> = {
  available: "Disponible",
  loaned: "Prestado",
  in_service: "En servicio",
  retired: "Dado de baja",
};
export const categoryLabels: Record<AssetCategory, string> = {
  laptop: "Portátil",
  printer: "Impresora",
  other: "Otro",
};
export const taskLabels: Record<TaskType, string> = {
  loan: "Préstamo",
  maintenance: "Mantenimiento",
  repair: "Reparación",
};

export function lends(value: unknown) {
  return value === true || value === 1 || value === "1";
}

export function taskStatus(task: Task) {
  if (task.closed_at) return task.outcome === "cancelled" ? "Cancelada" : "Completada";
  return task.started_at ? "En curso" : "Programada";
}

const timeZone = "America/Mexico_City";
const dateDisplay = new Intl.DateTimeFormat("es-MX", {
  timeZone, dateStyle: "medium", timeStyle: "short",
});
const dateInput = new Intl.DateTimeFormat("en-CA", {
  timeZone, year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});
const zoneOffset = new Intl.DateTimeFormat("en", { timeZone, timeZoneName: "longOffset" });

function parseDate(value: string) {
  const utc = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:\.\d+)?$/;
  return new Date(utc.test(value) ? value.replace(" ", "T") + "Z" : value);
}

export function showDate(value?: string | null) {
  if (!value) return "—";
  const date = parseDate(value);
  return Number.isNaN(date.getTime()) ? "—" : dateDisplay.format(date);
}

export function inputDate(value?: string | null) {
  if (!value) return "";
  const date = parseDate(value);
  if (Number.isNaN(date.getTime())) return "";
  const parts = Object.fromEntries(dateInput.formatToParts(date).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}`;
}

export function scheduleDate(value: string) {
  const local = value.length === 16 ? value + ":00" : value;
  const approximate = new Date(local + "Z");
  if (Number.isNaN(approximate.getTime())) return "";
  const offset = zoneOffset.formatToParts(approximate).find((part) => part.type === "timeZoneName")?.value.slice(3) || "+00:00";
  return local + offset;
}
