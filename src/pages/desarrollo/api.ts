import { labels } from "./fields";
import { spanish } from "./spanish";
import { useEffect, useState } from "react";
import client from "../../services/axiosClient";

function validation(field: string, raw: string) {
  const name = labels[field] ?? spanish(field).replaceAll("_", " ");
  const text = String(raw);
  if (/is required|validation.required/i.test(text))
    return name + " · Campo obligatorio.";
  if (/already been taken|validation.unique/i.test(text))
    return name + " · Este dato ya está registrado.";
  if (/must be a valid email/i.test(text))
    return name + " · Escribe un correo válido.";
  if (/is invalid|validation.exists|validation.in/i.test(text))
    return name + " · Elige un valor válido.";
  if (/must be|^validation\./i.test(text))
    return name + " · Revisa el formato del dato.";
  return name + " · " + text.replaceAll(field, name);
}
export function message(e: any): string {
  const data = e.response?.data;
  if (e.response?.status === 401) return "Inicia sesión para continuar.";
  if (e.response?.status === 403)
    return "Tu cuenta no tiene acceso a esta sección.";
  return (
    Object.entries(data?.errors ?? {})
      .map(([field, messages]) =>
        (Array.isArray(messages) ? messages : [messages])
          .map((m) => validation(field, String(m)))
          .join(" "),
      )
      .join(" ") ||
    (data?.message === "Server Error"
      ? "Error del servidor. Inténtalo de nuevo."
      : data?.message) ||
    (e.isAxiosError
      ? "No se pudo completar la solicitud. Revisa tu conexión e inténtalo de nuevo."
      : "") ||
    e.message ||
    "No se pudo completar la operación."
  );
}

export function useResource(url: string) {
  const [revision, refresh] = useState(0);
  const [state, set] = useState<{ url: string; value?: any; error?: string }>({
    url: "",
  });
  useEffect(() => {
    if (!url) {
      set({ url });
      return;
    }
    const controller = new AbortController();
    set({ url });
    client
      .get(url, { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) set({ url, value: data });
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          set({
            url,
            error:
              e.response?.status === 404 && url.startsWith("residency/me/")
                ? "Tu cuenta aún no está vinculada a un expediente de residencia."
                : message(e),
          });
      });
    return () => controller.abort();
  }, [url, revision]);
  const value = state.url === url ? state.value : undefined;
  const body = value?.data ?? value;
  return {
    data: body?.data ?? body,
    total: value?.total ?? value?.meta?.total,
    pages: Number(
      value?.meta?.last_page ??
        body?.meta?.last_page ??
        body?.last_page ??
        value?.last_page ??
        1,
    ),
    error: state.url === url ? state.error : "",
    reload: () => refresh((n) => n + 1),
  };
}

export async function download(url: string, name: string) {
  const response = await client.get(url, { responseType: "blob" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(response.data);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export function options(source: any): Record<string, string> {
  return Object.fromEntries(
    Object.entries(source ?? {}).map(([id, item]: [string, any]) => [
      item?.key ?? item?.value ?? (Array.isArray(source) ? item : id),
      item?.label ?? item?.name ?? item,
    ]),
  );
}
