import { beforeEach, expect, it, vi } from "vitest";
import { canModifyMovement } from "./clientHistoryMutations";
import { useState } from "react";
import ClientHistoryMarkPaidDialog from "./ClientHistoryMarkPaidDialog";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import ClientHistoryProductDetails, { productLabel } from "./ClientHistoryProductDetails";
import ClientHistoryProducts, { ProductLine, emptyProductLine, productLinesTotal, validProductLines } from "./ClientHistoryProducts";
import { ClientHistoryRecord, createSuperAdminClientHistory, updateSuperAdminClientHistory, deleteSuperAdminClientHistory, getSuperAdminClientHistoryById } from "../../../../services/superadminService";
import axiosClient from "../../../../services/axiosClient";
vi.mock("axios", () => ({ __esModule: true, default: { isAxiosError: vi.fn() } }));
vi.mock("../../../../services/axiosClient", () => ({ __esModule: true, default: { post: vi.fn(), patch: vi.fn(), put: vi.fn(), delete: vi.fn(), get: vi.fn() } }));
const product = { id: 10, name: "Servicio", precio: 500, descripcion: null, categoria_id: null, url_imagen: null };
const line = () => ({ ...emptyProductLine(), product, price: "500", quantity: "1" });
it("valida productos completos y rechaza cantidades y precios invalidos", () => {
  expect(validProductLines([line()])).toBe(true);
  expect(validProductLines([])).toBe(false);
  for (const quantity of ["", "0", "-1", "NaN", "Infinity"]) expect(validProductLines([{ ...line(), quantity }])).toBe(false);
  for (const price of ["", "-1", "NaN", "Infinity", "1.234"]) expect(validProductLines([{ ...line(), price }])).toBe(false);
  expect(validProductLines([{ ...line(), product: null }])).toBe(false);
  expect(validProductLines([{ ...line(), price: "0" }])).toBe(true);
});
it("suma importes por renglon y conserva productos repetidos independientes", () => {
  expect(productLinesTotal([{ ...line(), price: "0.10", quantity: "3" }, { ...line(), price: "0.20" }])).toBe(0.5);
  expect(productLinesTotal([line(), { ...line(), quantity: "2", price: "250" }])).toBe(1000);
});
it("cuenta detalles y presenta todos los productos con compatibilidad historica", () => {
  const historical = { id: 1, producto_nombre: "Servicio anterior", cantidad: "2", precio_unitario: "100", importe: "200", concepto: "Concepto anterior" } as ClientHistoryRecord;
  expect(productLabel(historical)).toBe("Servicio anterior");
  const { unmount } = render(<ClientHistoryProductDetails record={{ ...historical, detalles: [] }} />);
  expect(screen.getByText("Servicio anterior")).toBeInTheDocument();
  expect(screen.getByText("Concepto anterior")).toBeInTheDocument();
  unmount();
  const multiple = { ...historical, cantidad_total_productos: 7, detalles: [
    { id: 1, producto_id: 10, producto_nombre: "Principal", concepto: "Uno", cantidad: 3, precio_unitario: 10, importe: 30, orden: 1 },
    { id: 2, producto_id: 20, producto_nombre: "Adicional", concepto: "Dos", cantidad: 4, precio_unitario: 10, importe: 40, orden: 2 },
  ] };
  expect(productLabel(multiple)).toBe("2 productos");
  render(<ClientHistoryProductDetails record={multiple} />);
  expect(screen.getByText("Principal")).toBeInTheDocument();
  expect(screen.getByText("Adicional")).toBeInTheDocument();
});
it("envia incluso un solo producto en productos sin campos monetarios raiz", async () => {
  vi.mocked(axiosClient.post).mockResolvedValue({ data: { data: {} } });
  await createSuperAdminClientHistory({ cliente_id: 15, metodo_pago_id: 2, status: "pendiente", fecha_operacion: "2026-10-19", productos: [{ producto_id: 10, cantidad: 1, precio_unitario: 500, concepto: " Principal " }] });
  const [endpoint, payload] = vi.mocked(axiosClient.post).mock.calls[0];
  expect(endpoint).toBe("/superadmin/client-history");
  expect(payload).toHaveProperty("productos", [{ producto_id: 10, cantidad: 1, precio_unitario: 500, concepto: "Principal" }]);
  for (const field of ["producto_id", "cantidad", "precio_unitario", "importe"]) expect(payload).not.toHaveProperty(field);
});

const pendingRecord = { id: 7, folio: "COT-007", status: "pendiente", producto_nombre: "Servicio", importe: "750.00", cliente: { name: "Cliente", apellidos: "Prueba" } } as ClientHistoryRecord;
beforeEach(() => vi.clearAllMocks());
it("permite editar un renglon sin modificar los demas, agregar y eliminar productos", () => {
  function Editor() {
    const [lines, setLines] = useState<ProductLine[]>([line(), { ...line(), quantity: "2" }]);
    return <ClientHistoryProducts lines={lines} onChange={setLines} disabled={false} />;
  }
  render(<Editor />);
  fireEvent.change(screen.getAllByLabelText(/Cantidad/)[0], { target: { value: "3" } });
  expect(screen.getAllByLabelText(/Cantidad/)[0]).toHaveValue(3);
  expect(screen.getAllByLabelText(/Cantidad/)[1]).toHaveValue(2);
  expect(screen.getByText("$2,500.00")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Agregar producto" }));
  expect(screen.getAllByLabelText(/Cantidad/)).toHaveLength(3);
  fireEvent.click(screen.getAllByRole("button", { name: /Eliminar Servicio/ })[0]);
  expect(screen.getAllByLabelText(/Cantidad/)).toHaveLength(2);
}, 15_000);
it("solicita confirmacion y registra el pago una sola vez en la ruta proporcionada", async () => {
  const paid = { ...pendingRecord, status: "pagado" };
  vi.mocked(axiosClient.patch).mockResolvedValue({ data: { data: paid, message: "Pago confirmado" } });
  const onClose = vi.fn(), onPaid = vi.fn().mockResolvedValue(undefined);
  render(<ClientHistoryMarkPaidDialog record={pendingRecord} onClose={onClose} onPaid={onPaid} />);
  expect(axiosClient.patch).not.toHaveBeenCalled();
  const confirm = screen.getByRole("button", { name: /marcar como pagado/i });
  fireEvent.click(confirm);
  fireEvent.click(confirm);
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  expect(axiosClient.patch).toHaveBeenCalledTimes(1);
  expect(axiosClient.patch).toHaveBeenCalledWith("/superadmin/historial-clientes/7/marcar-pagado", {});
  expect(onPaid).toHaveBeenCalledWith(paid, "Pago confirmado");
});
it("cancelar la confirmacion no modifica el movimiento", () => {
  const onClose = vi.fn();
  render(<ClientHistoryMarkPaidDialog record={pendingRecord} onClose={onClose} onPaid={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(axiosClient.patch).not.toHaveBeenCalled();
});
it("muestra el error de validacion del backend y conserva la confirmacion abierta", async () => {
  vi.mocked(axiosClient.patch).mockRejectedValue({ response: { data: { errors: { status: ["Solo se pueden marcar como pagados los movimientos pendientes."] } } } });
  const onClose = vi.fn();
  render(<ClientHistoryMarkPaidDialog record={pendingRecord} onClose={onClose} onPaid={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: /marcar como pagado/i }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Solo se pueden marcar como pagados los movimientos pendientes.");
  expect(onClose).not.toHaveBeenCalled();
});
it("bloquea confirmar movimientos pagados o con importe cero", () => {
  const { rerender } = render(<ClientHistoryMarkPaidDialog record={{ ...pendingRecord, status: "pagado" }} onClose={vi.fn()} onPaid={vi.fn()} />);
  expect(screen.getByRole("button", { name: /marcar como pagado/i })).toBeDisabled();
  rerender(<ClientHistoryMarkPaidDialog record={{ ...pendingRecord, importe: "0" }} onClose={vi.fn()} onPaid={vi.fn()} />);
  expect(screen.getByRole("button", { name: /marcar como pagado/i })).toBeDisabled();
  expect(axiosClient.patch).not.toHaveBeenCalled();
});

it("bloquea movimientos con estados o referencias fiscales incompatibles", () => {
  const record = { status: "pendiente" } as ClientHistoryRecord;
  expect(canModifyMovement(record)).toBe(true);
  expect(canModifyMovement({ ...record, status: "pagado" })).toBe(true);
  for (const status of ["cancelado", "vencido", "reembolsado"] as const) expect(canModifyMovement({ ...record, status })).toBe(false);
  for (const fiscal of [{ facturacion_status: "facturado" }, { factura: { estatus: "timbrada" } }, { uuid_fiscal: "UUID" }, { factura_pdf_disponible: true }, { xml_disponible: true }, { documentos_manuales_disponibles: true }, { documentos_fiscales_disponibles: true }]) expect(canModifyMovement({ ...record, ...fiscal } as ClientHistoryRecord)).toBe(false);
});
it("actualiza por PUT conservando IDs de detalle y elimina por DELETE", async () => {
  const payload = { cliente_id: 15, metodo_pago_id: 2, status: "pendiente" as const, fecha_operacion: "2026-10-20", productos: [{ id: 350, producto_id: 25, cantidad: 3, precio_unitario: 200, concepto: "Existente cambiado" }, { producto_id: 10, cantidad: 2, precio_unitario: 150, concepto: null }] };
  vi.mocked(axiosClient.put).mockResolvedValue({ data: { message: "Actualizado", data: {} } });
  vi.mocked(axiosClient.delete).mockResolvedValue({ data: { message: "Eliminado" } });
  await updateSuperAdminClientHistory(7, payload);
  expect(axiosClient.put).toHaveBeenCalledWith("/superadmin/client-history/client-history/historial-clientes/7", payload);
  await deleteSuperAdminClientHistory(7);
  expect(axiosClient.delete).toHaveBeenCalledWith("/superadmin/client-history/client-history/historial-clientes/7");
});

it("permite editar intentos de timbrado pendientes o fallidos sin CFDI", () => {
  for (const estatus of ["pendiente", "error"]) {
    const record = { status: "pagado", factura: { estatus, uuid: null, timbrado_at: null, documentos_disponibles: false } } as ClientHistoryRecord;
    expect(canModifyMovement(record)).toBe(true);
    expect(canModifyMovement({ ...record, factura: { ...record.factura!, uuid: "UUID" } })).toBe(false);
  }
});

it("consulta el detalle en el grupo anidado sin duplicar api de Axios", async () => {
  vi.mocked(axiosClient.get).mockResolvedValue({ data: { data: { id: 44 } } });
  await getSuperAdminClientHistoryById(44);
  expect(axiosClient.get).toHaveBeenCalledWith("/superadmin/client-history/client-history/44");
});
