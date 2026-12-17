import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import client from "../../services/axiosClient";
import Residency from "./Residency";
import { matches } from "../Superadmin/components/SideNav";
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
const people = [
  {
    id: 7,
    name: "Dania",
    email: "d@example.org",
    enrollment: "D3",
    advisor_id: 5,
    start_date: "2026-12-01",
    status: "pending",
  },
  {
    id: 8,
    name: "Maximiliano",
    email: "m@example.org",
    status: "assigned",
    project_id: 13,
  },
];
function mock() {
  return vi.spyOn(client, "get").mockImplementation(
    async (url) =>
      ({
        data: {
          data:
            url === "residency-projects"
              ? [{ id: 13, name: "Ventas" }]
              : url.startsWith("residents?") || url === "residents"
                ? people
                : [],
        },
      }) as any,
  );
}
it("entra directamente al residente y conserva el filtro al volver", async () => {
  const get = mock();
  render(<Residency mode="manage" />);
  expect(screen.queryByText("Sección de residencia")).toBeNull();
  fireEvent.click(screen.getByText("Solo pendientes"));
  fireEvent.click((await screen.findAllByText("Evaluar"))[1]);
  expect(await screen.findByText("Resumen")).toBeVisible();
  await waitFor(() =>
    expect(get).toHaveBeenCalledWith(
      "residents/8/evaluations",
      expect.anything(),
    ),
  );
  expect(screen.queryByLabelText("Residente")).toBeNull();
  await waitFor(() =>
    expect(screen.getByText("Volver a residentes")).toBeEnabled(),
  );
  fireEvent.click(screen.getByText("Volver a residentes"));
  expect(screen.getByText("Solo pendientes")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
it("asigna un proyecto solo después de confirmar el expediente", async () => {
  mock();
  const post = vi.spyOn(client, "post").mockResolvedValue({});
  render(<Residency mode="manage" section="proyectos-residencia" />);
  fireEvent.click(await screen.findByText("Asignar residente"));
  fireEvent.click(await screen.findByText("Seleccionar"));
  expect(post).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Confirmar asignación"));
  await waitFor(() =>
    expect(post).toHaveBeenCalledWith("residents/7/project", {
      project_id: 13,
    }),
  );
});
it("compara sin pedir folios manualmente", async () => {
  const get = mock();
  render(<Residency mode="evaluate" section="comparativa" />);
  expect(await screen.findAllByText("Sin evaluación")).toHaveLength(2);
  for (const id of [7, 8])
    expect(get).toHaveBeenCalledWith(
      "residents/" + id + "/evaluations",
      expect.anything(),
    );
});
it("oculta los módulos de gestión en el menú personal", () => {
  const ids = matches("", false, "personal").map((item) => item.id);
  expect(ids).toContain("residencias");
  for (const id of [
    "comparativa",
    "proyectos-residencia",
    "config-evaluaciones",
  ]) {
    expect(ids).not.toContain(id);
    expect(matches("", false, "manage").some((i) => i.id === id)).toBe(true);
  }
});

it("cierra el expediente al navegar y vuelve al listado sin reabrir el modal", async () => {
  mock().mockImplementation(
    async (url) =>
      ({
        data: {
          data: url.startsWith("residents?")
            ? people
            : url.includes("residents/7/activities")
              ? [
                  {
                    id: 55,
                    status: "in_progress",
                    progress: 40,
                    activity: {
                      name: "Ventas",
                      code: "ACT-002",
                      deliverables: "Comprobante",
                    },
                  },
                ]
              : [],
        },
      }) as any,
  );
  render(<Residency mode="manage" />);
  fireEvent.click((await screen.findAllByText("Ver expediente"))[0]);
  fireEvent.click(screen.getByText("Actividades"));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(await screen.findByText("Ventas")).toBeVisible();
  expect(screen.getByText("40%")).toBeVisible();
  fireEvent.click(screen.getByText("Volver a residentes"));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.getAllByText("Ver expediente")[0]).toBeVisible();
});
