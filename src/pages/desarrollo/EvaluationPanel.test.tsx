import { Preview } from "./FolioReport";
import { afterEach, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  render,
  screen,
  fireEvent,
  waitFor,
  renderHook,
} from "@testing-library/react";
import client from "../../services/axiosClient";
import EvaluationPanel from "./EvaluationPanel";
import { useSaveQueue, preferred, percent } from "./folio";
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
const resident = { id: 7, name: "Dania", status: "under_evaluation" };
const folio = {
  id: 30,
  resident_id: 7,
  template_id: 1,
  activity_ids: [11],
  status: "draft",
  snapshot: {
    categories: [
      {
        key: "logic",
        name: "Técnica",
        max_score: 10,
        criteria: [{ key: "logic", name: "Lógica", max_score: 10 }],
      },
    ],
  },
  result: { pending: 1, total: 0, progress: 0 },
};
function mockPanel() {
  const routes: Record<string, any> = {
    residents: [resident, { id: 8, name: "Maximiliano" }],
    "residents/7/evaluations": [{ id: 31, status: "finalized" }, folio],
    "residents/7/activities": [
      {
        id: 21,
        activity_id: 11,
        activity: { id: 11, name: "Ventas", template_id: 1 },
      },
    ],
    "resident-evaluations/30": folio,
    "defense-questions?activity_id=11": [
      {
        id: 45,
        competency: "logic",
        question: "¿Qué validarías?",
        expected_answer: "El total",
      },
    ],
    "practical-exercises?activity_id=11": [{ id: 5, name: "Registrar venta" }],
    "residents/8/evaluations": [{ id: 40, status: "draft" }],
    "resident-evaluations/40": {
      ...folio,
      id: 40,
      resident_id: 8,
      result: { percentage: 75, progress: 80 },
    },
  };
  vi.spyOn(client, "get").mockImplementation(
    async (url) => ({ data: { data: routes[url] ?? [] } }) as any,
  );
  return vi.spyOn(client, "request").mockImplementation(
    async (config) =>
      ({
        data: {
          data: {
            result:
              config.method === "put"
                ? {
                    pending: 0,
                    total: 0,
                    progress: 100,
                    affinity: [
                      { name: "Tienda", affinity: null, coverage: 25 },
                    ],
                  }
                : "Correcta",
          },
        },
      }) as any,
  );
}
it("recupera el borrador y separa la defensa de la calificación compartida", async () => {
  const send = mockPanel();
  render(<EvaluationPanel admin onBusy={vi.fn()} />);
  await screen.findByText("Continuar evaluación");
  await waitFor(() =>
    expect(screen.getByText("Defensa técnica")).toBeEnabled(),
  );
  fireEvent.click(screen.getByText("Defensa técnica"));
  await screen.findByText("¿Qué validarías?");
  fireEvent.change(screen.getByLabelText(/Respuesta del residente/), {
    target: { value: "Total" },
  });
  fireEvent.click(screen.getByText("Correcta"));
  await waitFor(() => expect(send).toHaveBeenCalledTimes(1), { timeout: 2500 });
  expect(send).toHaveBeenCalledWith(
    expect.objectContaining({
      url: "resident-evaluations/30/answer",
      data: expect.objectContaining({
        question_id: 45,
        result: "Correcta",
        answer: "Total",
      }),
    }),
  );
  fireEvent.change(screen.getByLabelText("Puntos de 10"), {
    target: { value: "0" },
  });
  fireEvent.click(screen.getByText("Calificación"));
  expect(screen.getByLabelText("Puntos de 10")).toHaveValue(0);
  await screen.findByText("Tienda", {}, { timeout: 2500 });
  expect(send).toHaveBeenLastCalledWith(
    expect.objectContaining({
      method: "put",
      data: { scores: [{ key: "logic", score: 0, observations: "" }] },
    }),
  );
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "Comparar residentes" }),
    ).toBeEnabled(),
  );
  fireEvent.click(screen.getByText("Comparar residentes"));
  await screen.findByRole("dialog");
  expect(await screen.findByText("75%")).toBeVisible();
}, 10000);
it("agrupa cambios 600 ms, espera escrituras y fuerza el guardado antes del informe", async () => {
  vi.useFakeTimers();
  let finish!: () => void;
  const send = vi
    .spyOn(client, "request")
    .mockImplementationOnce(
      () =>
        new Promise<any>((resolve) => {
          finish = () => resolve({ data: {} });
        }),
    )
    .mockResolvedValue({ data: {} });
  const { result } = renderHook(() => useSaveQueue(vi.fn(), vi.fn()));
  const write = {
    url: "resident-evaluations/30",
    method: "patch" as const,
    data: { strengths: "A" },
  };
  act(() => {
    result.current.queue("a", write);
    result.current.queue("a", { ...write, data: { strengths: "B" } });
    vi.advanceTimersByTime(599);
  });
  expect(send).not.toHaveBeenCalled();
  act(() => {
    vi.advanceTimersByTime(1);
    result.current.queue("b", write);
  });
  expect(send).toHaveBeenCalledTimes(1);
  await act(async () => {
    const saving = result.current.flush();
    finish();
    await saving;
  });
  expect(send).toHaveBeenCalledTimes(2);
  expect(result.current.state).toBe("Guardado");
});
it("distingue cero de afinidad desconocida y prioriza borradores", () => {
  expect(percent(null)).toBe("Sin datos");
  expect(percent(0)).toBe("0%");
  expect(
    preferred([
      { id: 1, status: "draft" },
      { id: 2, status: "finalized" },
    ]).id,
  ).toBe(1);
});

it("renueva y libera la vista previa al guardar y cerrar", async () => {
  const create = vi
    .fn()
    .mockReturnValueOnce("blob:first")
    .mockReturnValueOnce("blob:second");
  const revoke = vi.fn();
  vi.stubGlobal(
    "URL",
    class extends URL {
      static createObjectURL = create;
      static revokeObjectURL = revoke;
    },
  );
  try {
    const get = vi.spyOn(client, "get").mockResolvedValue({
      data: new Blob(["%PDF"], { type: "application/pdf" }),
    });
    const view = render(<Preview id={30} version={1} close={vi.fn()} />);
    expect(
      await screen.findByTitle("Vista previa del informe"),
    ).toHaveAttribute("src", "blob:first");
    view.rerender(<Preview id={30} version={2} close={vi.fn()} />);
    await waitFor(() =>
      expect(screen.getByTitle("Vista previa del informe")).toHaveAttribute(
        "src",
        "blob:second",
      ),
    );
    expect(get).toHaveBeenCalledTimes(2);
    expect(revoke).toHaveBeenCalledWith("blob:first");
    view.unmount();
    expect(revoke).toHaveBeenCalledWith("blob:second");
  } finally {
    vi.unstubAllGlobals();
  }
});
it("conserva el cambio rechazado para corregir y recarga ante conflicto", async () => {
  const conflict = vi.fn();
  vi.spyOn(client, "request")
    .mockRejectedValueOnce({
      response: {
        status: 422,
        data: { errors: { "scores.0.score": ["Revisa la puntuación"] } },
      },
    })
    .mockRejectedValueOnce({ response: { status: 409 } });
  const { result } = renderHook(() => useSaveQueue(vi.fn(), conflict));
  await act(async () => {
    result.current.queue("score:logic", {
      url: "resident-evaluations/30/scores",
      method: "put",
      data: {},
    });
    await result.current.flush();
  });
  expect(result.current.fields).toEqual(["score"]);
  expect(result.current.state).toBe("Reintentar");
  await act(async () => {
    await result.current.flush();
  });
  expect(conflict).toHaveBeenCalledOnce();
});

it("guarda solo el resultado, actualiza el progreso y permite volver", async () => {
  const send = mockPanel();
  const back = vi.fn();
  render(<EvaluationPanel admin initial={7} onBusy={vi.fn()} onBack={back} />);
  await screen.findByText("Continuar evaluación");
  await waitFor(() =>
    expect(screen.getByText("Defensa técnica")).toBeEnabled(),
  );
  fireEvent.click(screen.getByText("Defensa técnica"));
  fireEvent.click(await screen.findByText("Parcial"));
  expect(screen.getByText("1 / 1")).toBeVisible();
  await waitFor(
    () =>
      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          url: "resident-evaluations/30/answer",
          data: {
            question_id: 45,
            result: "Parcial",
            answer: "",
            observations: "",
          },
        }),
      ),
    { timeout: 2500 },
  );

  fireEvent.change(screen.getByLabelText("Puntos de 10"), {
    target: { value: "0" },
  });
  fireEvent.click(screen.getByText("Dictamen"));
  await waitFor(
    () =>
      expect(
        screen.getByRole("button", { name: "Finalizar evaluación" }),
      ).toBeEnabled(),
    { timeout: 2500 },
  );
  vi.stubGlobal(
    "URL",
    class extends URL {
      static createObjectURL = vi.fn(() => "blob:preview");
      static revokeObjectURL = vi.fn();
    },
  );
  const get = vi.mocked(client.get);
  get.mockResolvedValueOnce({
    data: new Blob(["%PDF"], { type: "application/pdf" }),
  });
  fireEvent.click(screen.getByText("Vista previa del PDF"));
  await waitFor(() =>
    expect(get).toHaveBeenCalledWith(
      "resident-evaluations/30/pdf",
      expect.anything(),
    ),
  );
  expect(await screen.findByTitle("Vista previa del informe")).toHaveAttribute(
    "src",
    "blob:preview",
  );
  fireEvent.click(await screen.findByText("Cerrar"));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  fireEvent.click(screen.getByText("Volver a residentes"));
  await waitFor(() => expect(back).toHaveBeenCalledOnce());
  expect(send).toHaveBeenCalledTimes(2);
}, 10000);
it("conserva el texto sin resultado hasta elegir una opción", async () => {
  const send = mockPanel();
  const back = vi.fn();
  render(<EvaluationPanel admin initial={7} onBusy={vi.fn()} onBack={back} />);
  await screen.findByText("Continuar evaluación");
  await waitFor(() =>
    expect(screen.getByText("Defensa técnica")).toBeEnabled(),
  );
  fireEvent.click(screen.getByText("Defensa técnica"));
  fireEvent.change(await screen.findByLabelText(/Respuesta del residente/), {
    target: { value: "Verificar el total" },
  });
  fireEvent.click(screen.getByText("Volver a residentes"));
  fireEvent.click(await screen.findByText("Seguir editando"));
  expect(send).not.toHaveBeenCalled();
  expect(back).not.toHaveBeenCalled();
  expect(screen.getByLabelText(/Respuesta del residente/)).toHaveValue(
    "Verificar el total",
  );
}, 10000);
