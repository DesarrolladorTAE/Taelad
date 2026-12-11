import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import axiosClient from "../../../services/axiosClient";
import EquipmentPage from "./EquipmentPage";
import { inputDate, scheduleDate } from "./equipmentDisplay";

vi.mock("../../../services/axiosClient", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

const base = "/superadmin/equipos";
const asset = {
  id: 12, code: "TEC-012", name: "Laptop de soporte", company: "Tecnologías",
  serial: null, location: "Almacén", custodian: "Mariana", inventory_responsible: "Luis", status: "available",
  loanable: "1", created_at: "2026-12-10 18:00:00", updated_at: "2026-12-11 17:00:00",
};
const printer = {
  ...asset, id: 33, name: "Epson L210", company: "ELAD y Asociados",
  custodian: "Responsable Epson", inventory_responsible: "Responsable general ELAD",
};
const printerSummary = {
  id: printer.id, name: printer.name, code: printer.code, company: printer.company,
  status: printer.status, loanable: printer.loanable, category: "printer",
};

const paginated = (data: unknown[], current_page = 1, last_page = 1) => ({
  data, current_page, last_page, total: data.length,
});
const order = {
  id: 25, asset_id: asset.id, type: "repair", responsible: "Marco",
  scheduled_at: "2032-01-15 16:00:00", description: "Pantalla",
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(axiosClient.get).mockImplementation(async (path, config) => {
    const page = config?.params?.page ?? 1;
    const data = path === base ? paginated(config?.params?.category === "printer" ? [printerSummary] : [asset])
      : path === base + "/33" ? printer
      : path === base + "/33/bitacora" ? paginated([
        { id: 52, actor_id: null, action: "registered", details: { source: "Reporte ELAD" }, created_at: asset.created_at },
      ])
      : path === base + "/33/ordenes" ? paginated([
        { ...order, id: 34, type: "maintenance", responsible: "Técnico 1" },
        { ...order, id: 35, type: "maintenance", responsible: "Técnico 2" },
      ])
      : path === base + "/agenda" ? paginated([{ ...asset, ...order }])
      : path === base + "/12" ? asset
      : path === base + "/12/ordenes" ? paginated([{ ...order, id: 24 + page }], page, 2)
      : paginated([{ id: 50 + page, actor_id: 8, action: "registered", created_at: asset.created_at }], page, 2);
    return { data };
  });
  vi.mocked(axiosClient.post).mockResolvedValue({ status: 201, data: { id: 28 } });
});

it("abre la ficha desde recordatorios y pagina las órdenes y la bitácora por separado", async () => {
  render(<EquipmentPage />);
  await screen.findByText(asset.name);
  fireEvent.click(screen.getByRole("tab", { name: "Agenda y recordatorios" }));
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Vista" }));
  fireEvent.click(screen.getByRole("option", { name: "Recordatorios" }));
  await waitFor(() => expect(axiosClient.get).toHaveBeenCalledWith(base + "/agenda", expect.objectContaining({ params: expect.objectContaining({ view: "reminders" }) })));
  fireEvent.click(await screen.findByRole("button", { name: asset.name }));
  await screen.findByRole("heading", { name: asset.name });
  const orders = await screen.findByRole("navigation", { name: "Paginación de órdenes" });
  const events = await screen.findByRole("navigation", { name: "Paginación de bitácora" });
  fireEvent.click(within(orders).getByRole("button", { name: "Go to page 2" }));
  await waitFor(() => expect(axiosClient.get).toHaveBeenCalledWith(base + "/12/ordenes", expect.objectContaining({ params: { page: 2 } })));
  expect(within(events).getByRole("button", { current: true })).toHaveTextContent("1");
  fireEvent.click(within(events).getByRole("button", { name: "Go to page 2" }));
  await waitFor(() => expect(axiosClient.get).toHaveBeenCalledWith(base + "/12/bitacora", expect.objectContaining({ params: { page: 2 } })));
});

it("registra un préstamo con segundos, desplazamiento horario y recordatorio por defecto", async () => {
  render(<EquipmentPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Ver ficha" }));
  fireEvent.click(await screen.findByRole("button", { name: "Registrar préstamo" }));
  const dialog = within(screen.getByRole("dialog"));
  expect(dialog.getByRole("textbox", { name: "Persona que recibe el equipo" })).toHaveValue("Mariana");
  expect(dialog.queryByRole("combobox", { name: /otro receptor del equipo/i })).not.toBeInTheDocument();
  fireEvent.click(dialog.getByLabelText("Otro receptor"));
  fireEvent.mouseDown(dialog.getByRole("combobox", { name: /otro receptor del equipo/i }));
  expect(screen.getByRole("option", { name: /Encargado de inventario · Luis/ })).toBeVisible();
  fireEvent.click(screen.getByRole("option", { name: /Encargado de inventario · Luis/ }));
  fireEvent.click(dialog.getByLabelText("Otro receptor"));
  const conditions = dialog.getByRole("textbox", { name: /condiciones de entrega/i });
  expect((conditions as HTMLTextAreaElement).value).toContain("devolverlo en la fecha acordada");
  fireEvent.mouseDown(dialog.getByRole("combobox", { name: /plantilla de entrega/i }));
  fireEvent.click(screen.getByRole("option", { name: "Uso temporal" }));
  expect((conditions as HTMLTextAreaElement).value).toContain("actividades acordadas");
  fireEvent.change(conditions, { target: { value: "Con cargador" } });
  fireEvent.change(dialog.getByLabelText(/devolución prevista/i), { target: { value: "2099-01-15T10:00" } });
  fireEvent.click(dialog.getByLabelText("Cargador original"));
  fireEvent.click(dialog.getByLabelText("Mouse"));
  fireEvent.click(dialog.getByLabelText("Touchpad"));
  fireEvent.click(dialog.getByLabelText("Monitor"));
  fireEvent.click(dialog.getByLabelText("Otro"));
  fireEvent.change(dialog.getByRole("textbox", { name: /otros accesorios/i }), { target: { value: "Funda" } });
  fireEvent.click(dialog.getByRole("button", { name: "Guardar" }));
  const notice = await screen.findByText("Préstamo registrado.");
  expect(within(notice.closest("[role=alert]")!).getByRole("button", { name: "Descargar acta de entrega" })).toBeVisible();
  expect(axiosClient.post).toHaveBeenCalledWith(base + "/12/ordenes", {
    type: "loan", responsible: "Mariana", description: "Con cargador",
    scheduled_at: "2099-01-15T10:00:00-06:00", remind_at: null, accessories: ["Cargador original", "Mouse", "Touchpad", "Monitor", "Funda"],
  });
  expect(inputDate(order.scheduled_at)).toBe("2032-01-15T10:00:00");
  expect(scheduleDate("2032-01-15T10:00:45")).toBe("2032-01-15T10:00:45-06:00");
}, 15000);


it("consulta impresoras por categoría y abre su ficha con sus dos mantenimientos", async () => {
  render(<EquipmentPage />);
  await screen.findByText(asset.name);
  fireEvent.click(screen.getByRole("tab", { name: "Impresoras" }));
  const table = await screen.findByRole("table", { name: "Impresoras" });
  expect(within(table).getByText(printer.name)).toBeVisible();
  const company = within(table).getByRole("cell", { name: /ELAD y Asociados/ });
  expect(await within(company).findByText(printer.custodian)).toBeVisible();
  expect(within(table).queryByText(printer.inventory_responsible)).not.toBeInTheDocument();
  expect(axiosClient.get).toHaveBeenCalledWith(base, expect.objectContaining({
    params: expect.objectContaining({ category: "printer", page: 1 }),
  }));

  fireEvent.click(within(table).getByRole("button", { name: "Ver ficha" }));
  await screen.findByRole("heading", { name: printer.name });
  expect(screen.getByText(printer.inventory_responsible)).toBeVisible();
  const orders = await screen.findByRole("table", { name: "Órdenes" });
  expect(within(orders).getAllByText("Mantenimiento")).toHaveLength(2);
  expect(within(await screen.findByRole("table", { name: "Bitácora" })).getByText("Importación")).toBeVisible();
  expect(axiosClient.get).toHaveBeenCalledWith(base + "/33/bitacora", expect.anything());

  fireEvent.click(screen.getByRole("button", { name: "Volver a impresoras" }));
  await screen.findByRole("table", { name: "Impresoras" });
});


it.each([false, true])("distingue la recepción sin confirmar de cero accesorios devueltos (%s)", async (confirmed) => {
  const get = vi.mocked(axiosClient.get).getMockImplementation()!;
  vi.mocked(axiosClient.get).mockImplementation(async (path, config) => {
    if (path === base + "/12/ordenes") {
      return { data: paginated([{ ...order, type: "loan", started_at: asset.created_at }]) };
    }
    return get(path, config);
  });
  render(<EquipmentPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Ver ficha" }));
  await screen.findByRole("button", { name: "Descargar acta de entrega" });
  expect(screen.queryByRole("button", { name: "Descargar acta de devolución" })).not.toBeInTheDocument();
  fireEvent.click(await screen.findByRole("button", { name: "Registrar devolución" }));
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.change(dialog.getByLabelText(/condiciones de devolución/i), { target: { value: "Equipo recibido" } });
  if (confirmed) fireEvent.click(dialog.getByRole("checkbox", { name: "Confirmar recepción de accesorios" }));
  fireEvent.click(dialog.getByRole("button", { name: "Guardar" }));
  await screen.findByText("Devolución registrada.");
  expect(await screen.findByRole("button", { name: "Descargar acta de devolución" })).toBeVisible();
  expect(axiosClient.post).toHaveBeenCalledWith(base + "/12/ordenes/25/cerrar", {
    outcome: "completed", resolution: "Equipo recibido", ...(confirmed ? { returned_accessories: [] } : {}),
  });
});


it("muestra fichas apiladas con acciones cuando el ancho es reducido", async () => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("max-width"),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  }));
  try {
    const page = render(<EquipmentPage />);
    const list = await screen.findByRole("list", { name: "Inventario" });
    expect(screen.queryByRole("table", { name: "Inventario" })).not.toBeInTheDocument();
    expect(within(list).getByText(asset.name)).toBeVisible();
    fireEvent.click(within(list).getByRole("button", { name: "Ver ficha" }));
    await screen.findByRole("heading", { name: asset.name });
    const orders = await screen.findByRole("list", { name: "Órdenes" });
    expect(within(orders).getByRole("button", { name: "Reprogramar" })).toBeVisible();
    expect(await screen.findByRole("list", { name: "Bitácora" })).toBeVisible();
    page.unmount();
  } finally {
    vi.unstubAllGlobals();
  }
});


it("ofrece los accesorios entregados para marcar los que volvieron", async () => {
  const get = vi.mocked(axiosClient.get).getMockImplementation()!;
  vi.mocked(axiosClient.get).mockImplementation(async (path, config) => {
    if (path === base + "/12/ordenes") return { data: paginated([{
      ...order, type: "loan", started_at: asset.created_at,
      loan_document: { issued_accessories: ["Funda", "Mouse USB"] },
    }]) };
    return get(path, config);
  });
  render(<EquipmentPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Ver equipos disponibles" }));
  await waitFor(() => expect(axiosClient.get).toHaveBeenCalledWith(base, expect.objectContaining({
    params: expect.objectContaining({ status: "available" }),
  })));
  fireEvent.click(await screen.findByRole("button", { name: "Ver ficha" }));
  fireEvent.click(await screen.findByRole("button", { name: "Registrar devolución" }));
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.change(dialog.getByLabelText(/condiciones de devolución/i), { target: { value: "Quedó pendiente el mouse" } });
  fireEvent.click(dialog.getByRole("checkbox", { name: "Confirmar recepción de accesorios" }));
  fireEvent.click(dialog.getByRole("checkbox", { name: "Funda" }));
  fireEvent.change(dialog.getByLabelText("Accesorios adicionales recibidos"), { target: { value: "Adaptador" } });
  fireEvent.click(dialog.getByRole("button", { name: "Guardar" }));
  await screen.findByText("Devolución registrada.");
  expect(axiosClient.post).toHaveBeenCalledWith(base + "/12/ordenes/25/cerrar", {
    outcome: "completed", resolution: "Quedó pendiente el mouse", returned_accessories: ["Funda", "Adaptador"],
  });
});
