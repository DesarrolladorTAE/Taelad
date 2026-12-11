import { isAxiosError } from "axios";
import axiosClient from "./axiosClient";

export type AssetCategory = "laptop" | "printer" | "other";
export type LoanReceipt = "entrega" | "devolucion";

export type AssetStatus = "available" | "loaned" | "in_service" | "retired";
export type TaskType = "loan" | "maintenance" | "repair";
export type Outcome = "completed" | "cancelled";
export type AgendaView = "" | "upcoming" | "reminders" | "overdue";

export type AssetInput = {
  code: string;
  name: string;
  serial: string | null;
  company: string;
  location: string;
  custodian: string;
  custodian_user_id?: number | null;
  category?: AssetCategory | null;
  loanable: boolean;
};

export type AssetSummary = Pick<AssetInput, "code" | "name" | "company" | "category"> & {
  id: number;
  status: AssetStatus;
  loanable: boolean | 0 | 1 | "0" | "1";
};

export type Asset = AssetSummary & Pick<AssetInput, "serial" | "location" | "custodian" | "custodian_user_id"> & {
  inventory_responsible?: string | null;
  created_at: string;
  updated_at: string;
};

type Schedule = { scheduled_at: string; remind_at: string | null };
type TaskInput = Schedule & { type: TaskType; responsible: string; description: string; accessories?: string[] };

export type Task = TaskInput & {
  id: number;
  asset_id: number;
  started_at: string | null;
  closed_at: string | null;
  outcome: Outcome | null;
  resolution: string | null;
  loan_document?: { issued_accessories?: string[] | null } | null;
};
export type AgendaTask = Task & Pick<Asset, "code" | "name" | "company">;
export type EquipmentEvent = {
  id: number;
  actor_id: number | null;
  action: string;
  details: Record<string, unknown> | null;
  created_at: string;
};
export type EquipmentPageData<T> = {
  data: T[];
  current_page: number;
  last_page: number;
  total: number;
};

const base = "/superadmin/equipos";
const assetPath = (id: number) => `${base}/${id}`;
const ordersPath = (id: number) => `${assetPath(id)}/ordenes`;
const orderPath = (id: number, task: number) => `${ordersPath(id)}/${task}`;

async function read<T>(path: string, signal: AbortSignal, params?: object) {
  return (await axiosClient.get<T>(path, { signal, params })).data;
}

export const equipmentApi = {
  list: (params: { company?: string; status?: AssetStatus; category?: "printer"; page: number }, signal: AbortSignal) =>
    read<EquipmentPageData<AssetSummary>>(base, signal, params),
  agenda: (params: { company?: string; view?: AgendaView; page: number }, signal: AbortSignal) =>
    read<EquipmentPageData<AgendaTask>>(`${base}/agenda`, signal, params),
  asset: (id: number, signal: AbortSignal) => read<Asset>(assetPath(id), signal),
  orders: (id: number, page: number, signal: AbortSignal) =>
    read<EquipmentPageData<Task>>(ordersPath(id), signal, { page }),
  events: (id: number, page: number, signal: AbortSignal) =>
    read<EquipmentPageData<EquipmentEvent>>(`${assetPath(id)}/bitacora`, signal, { page }),
  createAsset: (input: AssetInput) => axiosClient.post(base, input),
  updateAsset: (id: number, input: Partial<AssetInput> & { status?: "retired" | "available" }) =>
    axiosClient.patch(assetPath(id), input),
  createOrder: (id: number, input: TaskInput) => axiosClient.post<Task>(ordersPath(id), input),
  reschedule: (id: number, task: number, input: Schedule) => axiosClient.patch(orderPath(id, task), input),
  start: (id: number, task: number) => axiosClient.post(`${orderPath(id, task)}/iniciar`, {}),
  close: (id: number, task: number, input: { outcome: Outcome; resolution: string; returned_accessories?: string[] }) =>
    axiosClient.post(`${orderPath(id, task)}/cerrar`, input),
  receipt: async (id: number, task: number, receipt: LoanReceipt) => (
    await axiosClient.get<Blob>(`${orderPath(id, task)}/pdf/${receipt}`, {
      responseType: "blob",
      headers: { Accept: "application/pdf, application/json" },
    })
  ).data,
};

export function equipmentError(error: unknown) {
  const response = isAxiosError<{ message?: string; errors?: Record<string, string[]> }>(error)
    ? error.response
    : undefined;
  const status = response?.status;
  const messages: Record<number, string> = {
    401: "Vuelve a iniciar sesión para continuar.",
    403: "Tu usuario no tiene permiso para acceder a Equipos.",
    404: "El equipo o la orden ya no está disponible.",
    409: "El estado actual del equipo o la orden bloquea esta operación.",
    422: "Revisa los datos del formulario.",
  };
  return {
    status,
    message: response?.data?.message || (status && messages[status]) || "No se pudo completar la solicitud.",
    fields: status === 422 ? response?.data?.errors ?? {} : {},
  };
}
