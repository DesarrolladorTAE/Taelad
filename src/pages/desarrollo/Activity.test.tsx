import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import client from "../../services/axiosClient";
import { ActivityCard } from "./Activity";
const activity = {
  id: 12,
  code: "ACT-001",
  name: "Diseñar formulario",
  template_id: 2,
  status: "active",
};
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
it("mantiene la selección entre búsquedas y asigna los expedientes de varias páginas", async () => {
  const get = vi
    .spyOn(client, "get")
    .mockResolvedValueOnce({
      data: {
        data: [{ id: 7, user_id: 41, name: "María Soto" }],
        meta: { last_page: 2 },
      },
    })
    .mockResolvedValueOnce({
      data: {
        data: [{ id: 8, user_id: 42, name: "Luis Cruz", enrollment: "R002" }],
        meta: { last_page: 2 },
      },
    });
  const post = vi.spyOn(client, "post").mockResolvedValue({ data: {} });
  const assigned = vi.fn();
  render(
    <ActivityCard
      activity={activity}
      edit={<button>Editar</button>}
      assigned={assigned}
    />,
  );
  fireEvent.click(screen.getByText("Asignar residentes"));
  expect(screen.getByText("Asignar").closest("button")).toBeDisabled();
  const field = screen.getByLabelText("Buscar residentes");
  fireEvent.change(field, { target: { value: "maria" } });
  fireEvent.click(await screen.findByText("María Soto"));
  fireEvent.change(field, { target: { value: "R002" } });
  fireEvent.click(screen.getByText("Luis Cruz"));
  fireEvent.click(screen.getByText("Asignar a 2 residentes"));
  await waitFor(() => expect(assigned).toHaveBeenCalled());
  expect(get).toHaveBeenCalledTimes(2);
  expect(post).toHaveBeenCalledWith("residency-activities/12/assign", {
    resident_ids: [7, 8],
  });
});
it("la vista de consulta conserva los detalles sin ofrecer asignación", () => {
  render(
    <ActivityCard
      activity={{ ...activity, requirements: "Entregar pruebas" }}
      assigned={vi.fn()}
    />,
  );
  expect(screen.queryByText("Asignar residentes")).toBeNull();
  fireEvent.click(screen.getByText("Ver detalles"));
  expect(screen.getByText("Entregar pruebas")).toBeVisible();
});
