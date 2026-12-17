import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import client from "../../services/axiosClient";
import Residency from "./Residency";
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
it("filtra residentes por nombre de proyecto de otra página y conserva el proyecto al elegir pendientes", async () => {
  const get = vi
    .spyOn(client, "get")
    .mockImplementation(async (url, config) => {
      if (url === "residency-projects")
        return {
          data: {
            data:
              config?.params.page === 1
                ? [{ id: 3, name: "Inventario" }]
                : [{ id: 72, name: "Ventas" }],
            meta: { last_page: 2 },
          },
        } as any;
      return { data: { data: [] } } as any;
    });
  render(<Residency mode="manage" />);
  const selector = await screen.findByText("Todos los proyectos");
  fireEvent.mouseDown(selector);
  fireEvent.click(await screen.findByRole("option", { name: "Ventas" }));
  await waitFor(() =>
    expect(get).toHaveBeenCalledWith(
      "residents?project_id=72&page=1",
      expect.anything(),
    ),
  );
  fireEvent.click(screen.getByText("Solo pendientes"));
  await waitFor(() =>
    expect(get).toHaveBeenCalledWith(
      "residents?project_id=72&status=pending&page=1",
      expect.anything(),
    ),
  );
  fireEvent.click(screen.getByText("Limpiar filtros"));
  await waitFor(() =>
    expect(get).toHaveBeenLastCalledWith("residents?page=1", expect.anything()),
  );
  expect(selector).toHaveTextContent("Todos los proyectos");
});
