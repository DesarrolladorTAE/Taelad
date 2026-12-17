import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import ResidentCard from "./ResidentCard";
import { message } from "./api";
import { spanish } from "./spanish";
import { payload } from "./fields";
afterEach(cleanup);
it("muestra el expediente en español y abre las actividades por ID de residente", () => {
  const go = vi.fn();
  render(
    <ResidentCard
      resident={{
        id: 7,
        user_id: 41,
        name: "Ana Ruiz",
        email: "ana@example.org",
        status: "under_evaluation",
        career: "Sistemas",
        institution: "Instituto",
      }}
      go={go}
    />,
  );
  expect(screen.getByText("En evaluación")).toBeVisible();
  expect(screen.queryByText("under_evaluation")).toBeNull();
  expect(screen.queryByText("Editar")).toBeNull();
  fireEvent.click(screen.getByText("Ver expediente"));
  expect(screen.getByRole("dialog", { name: /Expediente #7/ })).toBeVisible();
  fireEvent.click(screen.getByText("Cerrar"));
  expect(screen.queryByRole("dialog")).toBeNull();
  fireEvent.click(screen.getByText("Ver expediente"));
  fireEvent.click(screen.getByText("Actividades"));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(go).toHaveBeenCalledWith(
    "residents/7/activities",
    "Ana Ruiz · Actividades",
  );
});
it("traduce opciones y validaciones sin modificar los valores enviados", () => {
  expect(spanish("corrections_required")).toBe("Requiere correcciones");
  expect(
    message({
      response: {
        data: { errors: { start_date: ["The start date field is required."] } },
      },
    }),
  ).toBe("Fecha de inicio · Campo obligatorio.");
  const form = new FormData();
  form.append("status", "under_evaluation");
  expect(payload(form)).toEqual({ status: "under_evaluation" });
});
