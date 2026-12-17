import { useEffect, useRef, useState } from "react";
import client from "../../services/axiosClient";
import { message } from "./api";
export type Row = Record<string, any>;
export const base = "resident-evaluations/";
export const list = (v: any): Row[] => (Array.isArray(v) ? v : (v?.data ?? []));
export async function pages(url: string, signal?: AbortSignal) {
  const rows: Row[] = [];
  for (let page = 1; ; page++) {
    const { data } = await client.get(url, { params: { page }, signal });
    const body = data.data ?? data;
    if (Array.isArray(body) || Array.isArray(body?.data))
      rows.push(...list(body));
    else
      for (const key of [
        "answers",
        "questions",
        "exercises",
        "practices",
        "records",
      ])
        rows.push(...list(body[key]));
    if (page >= Number(data.meta?.last_page ?? body.last_page ?? 1))
      return rows;
  }
}
export async function detail(id: number, signal?: AbortSignal) {
  return (await client.get(base + id, { signal })).data.data as Row;
}
export function activityIds(f: Row) {
  return (
    f.activity_ids ?? list(f.activities).map((a) => a.activity_id ?? a.id)
  ).map(Number) as number[];
}
export function preferred(rows: Row[]) {
  return [...rows].sort(
    (a, b) =>
      Number(b.status === "draft") - Number(a.status === "draft") ||
      b.id - a.id,
  )[0];
}
export async function dossier(id: number, signal?: AbortSignal) {
  const [assigned, folios] = await Promise.all(
    ["activities", "evaluations"].map((k) =>
      pages("residents/" + id + "/" + k, signal),
    ),
  );
  const activities = assigned.map((a) => ({
    ...a.activity,
    id: a.activity_id ?? a.activity?.id ?? a.id,
    name: a.activity?.name ?? a.name,
    template_id: a.activity?.template_id ?? a.template_id,
    assignment: a,
  }));
  return { activities, folios };
}
export function normalizeScores(raw: any): Record<string, Row> {
  const entries: [string, any][] = Array.isArray(raw)
    ? raw.map((s) => [s.key, s])
    : Object.entries(raw ?? {});
  return Object.fromEntries(
    entries.map(([k, v]) => [k, v && typeof v === "object" ? v : { score: v }]),
  );
}
export function affinities(raw: any): Row[] {
  const data = raw?.projects ?? raw?.affinities ?? raw?.data ?? raw ?? [];
  return Array.isArray(data)
    ? data
    : Object.entries(data).map(([key, v]) =>
        typeof v === "object" ? { key, ...(v as Row) } : { key, affinity: v },
      );
}
export const percent = (v: any) =>
  v == null
    ? "Sin datos"
    : Number(v).toLocaleString("es-MX", { maximumFractionDigits: 2 }) + "%";
export const projectName = (p: Row) =>
  p.project_name ??
  p.name ??
  p.project?.name ??
  (typeof p.project === "string" ? p.project : null) ??
  p.key ??
  "Proyecto " + p.project_id;
export type Write = {
  method: "post" | "put" | "patch";
  url: string;
  data: Row;
};
export function useSaveQueue(
  saved: (result?: Row) => void,
  conflict: () => void,
) {
  const pending = useRef(new Map<string, Write>());
  const incomplete = useRef(new Set<string>());
  const running = useRef<Promise<boolean> | null>(null);
  const timer = useRef<number>();
  const [state, setState] = useState("Guardado");
  const [error, setError] = useState("");
  const [failedKey, setFailedKey] = useState("");
  const [fields, setFields] = useState<string[]>([]);
  const failed = useRef(false);
  const mounted = useRef(true);
  async function drain() {
    while (pending.current.size) {
      const [key, write] = pending.current.entries().next().value!;
      try {
        const response = await client.request(write);
        if (pending.current.get(key) === write) pending.current.delete(key);
        if (mounted.current) saved(response.data?.data?.result);
      } catch (e: any) {
        if (e.response?.status === 409) {
          pending.current.clear();
          if (mounted.current) conflict();
          return false;
        }
        if (pending.current.get(key) !== write) continue;
        if (mounted.current) {
          failed.current = true;
          setFailedKey(key);
          setError(message(e));
          setFields(
            Object.keys(e.response?.data?.errors ?? {}).map((k) =>
              k.split(".").at(-1)!,
            ),
          );
          setState("Reintentar");
        }
        return false;
      }
    }
    if (mounted.current) {
      setState(incomplete.current.size ? "Incompleto" : "Guardado");
      failed.current = false;
      setFailedKey("");
      setFields([]);
      setError("");
    }
    return incomplete.current.size === 0;
  }
  function flush() {
    window.clearTimeout(timer.current);
    if (running.current) return running.current;
    if (!pending.current.size) return Promise.resolve(!incomplete.current.size);
    setState("Guardando…");
    running.current = drain().finally(() => {
      running.current = null;
    });
    return running.current;
  }
  function defer(key: string, dirty = true) {
    pending.current.delete(key);
    if (dirty) incomplete.current.add(key);
    else incomplete.current.delete(key);
    if (failedKey === key) {
      setFailedKey("");
      setFields([]);
      setError("");
    }
    if (!pending.current.size)
      setState(incomplete.current.size ? "Incompleto" : "Guardado");
  }
  function queue(key: string, write: Write) {
    incomplete.current.delete(key);
    pending.current.set(key, write);
    setState("Guardando…");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 600);
  }
  useEffect(() => {
    mounted.current = true;
    function leave(e: BeforeUnloadEvent) {
      if (pending.current.size || incomplete.current.size) {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", leave);
    return () => {
      mounted.current = false;
      window.removeEventListener("beforeunload", leave);
      window.clearTimeout(timer.current);
      if (!running.current && pending.current.size && !failed.current)
        void drain();
    };
  }, []);
  return { queue, defer, flush, state, error, fields, failedKey };
}
