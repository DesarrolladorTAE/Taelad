import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import client from "../../services/axiosClient";
import Desarrollo from "./index";
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
const manager = {
  id: 41,
  role: 4,
  full_name: "Ana Ruiz",
  level: "project_manager",
  level_label: "Project Manager",
  specialties: [],
};
function mock(
  own: boolean,
  team: boolean,
  manage: boolean,
  level = "project_manager",
) {
  return vi.spyOn(client, "get").mockImplementation(async (url) => {
    if (url === "desarrollo/catalogo")
      return {
        data: {
          levels: { project_manager: "Project Manager" },
          specialties: {},
          permissions: {
            view_own_profile: own,
            view_team: team,
            manage_profiles: manage,
          },
        },
      } as any;
    if (url === "desarrollo/perfil")
      return { data: { data: { ...manager, level } } } as any;
    if (url.startsWith("desarrollo/equipo"))
      return {
        data: {
          data: [
            {
              id: 1,
              full_name: "Luis Admin",
              level: null,
              level_label: "Super Admin",
              role: 3,
            },
            manager,
            {
              id: 42,
              role: 4,
              full_name: "Ana Ruiz",
              level: null,
              level_label: "Sin nivel",
            },
          ],
          last_page: 2,
          total: 32,
        },
      } as any;
    if (url === "residents")
      return { data: { data: [], meta: { last_page: 1 } } } as any;
    return { data: { data: [] } } as any;
  });
}
it("Project Manager conserva perfil y equipo y solo edita cuentas de Desarrollo", async () => {
  const get = mock(true, true, true);
  render(<Desarrollo section="desarrollo" />);
  await screen.findByText("Super Admin");
  expect(get.mock.calls[0][0]).toBe("desarrollo/catalogo");
  expect(screen.getAllByText("Ana Ruiz")).toHaveLength(2);
  expect(screen.getAllByText("Editar")).toHaveLength(2);
  expect(screen.getByText("Sin nivel")).toBeTruthy();
  fireEvent.click(screen.getByText("Mi perfil"));
  expect(screen.queryByText("Luis Admin")).toBeNull();
});
it("Administración puede consultar sin editar ni solicitar perfil", async () => {
  const get = mock(false, true, false);
  render(<Desarrollo />);
  await screen.findByText("Luis Admin");
  expect(screen.queryByText("Editar")).toBeNull();
  expect(get.mock.calls.some(([url]) => url === "desarrollo/perfil")).toBe(
    false,
  );
});
it("Junior usa solo consultas personales", async () => {
  const get = mock(true, false, false, "junior");
  render(<Desarrollo section="residencias" />);
  await screen.findByText("Sin registros.");
  expect(get.mock.calls.map(([url]) => url)).toEqual([
    "desarrollo/catalogo",
    "desarrollo/perfil",
    "residency/me/activities?page=1",
  ]);
});
it("Project Manager puede administrar expedientes", async () => {
  mock(true, true, true);
  render(<Desarrollo section="residencias" />);
  expect(await screen.findByText("Crear expediente sin cuenta")).toBeTruthy();
});

it("Super Admin localiza el expediente por cuenta en la segunda página", async () => {
  const get = mock(false, true, true);
  render(<Desarrollo section="desarrollo" />);
  const open = await screen.findByText("Expediente");
  get
    .mockResolvedValueOnce({
      data: { data: [], meta: { last_page: 2 } },
    } as any)
    .mockResolvedValueOnce({
      data: {
        data: [{ id: 7, user_id: 42, name: "Ana Ruiz" }],
        meta: { last_page: 2 },
      },
    } as any);
  fireEvent.click(open);
  expect(await screen.findByText("Editar expediente #7")).toBeTruthy();
  expect(get).toHaveBeenLastCalledWith("residents", { params: { page: 2 } });
});
