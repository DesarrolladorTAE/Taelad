import { defenseResults } from "./fields";
import ProjectSelect from "./ProjectSelect";
import { spanish } from "./spanish";
import { useState } from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { choices, dates, jsonFields, labels, payload } from "./fields";
import client from "../../services/axiosClient";
import { message } from "./api";

export type Action = {
  title: string;
  url: string;
  fields?: string;
  initial?: Record<string, unknown>;
  original?: any;
  body?: any;
  rubric?: any;
  patch?: boolean;
};
export function scores(form: FormData, criteria: any[], saved: any) {
  return criteria.flatMap((c) => {
    const previous = saved[c.key];
    const raw = form.get("score-" + c.key);
    const score = raw === "" || raw === null ? null : Number(raw);
    const observations = String(form.get("notes-" + c.key) ?? "");
    const old =
      previous?.score ?? (typeof previous === "object" ? null : previous);
    if (
      (old == null ? null : Number(old)) === score &&
      (previous?.observations ?? "") === observations
    )
      return [];
    return [{ key: c.key, score, observations }];
  });
}

export default function Editor({
  action,
  close,
  done,
}: {
  action: Action;
  close: () => void;
  done: (data: any) => void;
}) {
  const { url, title, fields, original, rubric } = action;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const categories = rubric?.snapshot?.categories ?? [];
  const current = rubric?.scores ?? {};
  const saved = Array.isArray(current)
    ? Object.fromEntries(current.map((s) => [s.key, s]))
    : current;
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      let data: any = action.body ?? payload(form, original);
      if (url.endsWith("/evidence")) {
        const file = form.get("file") as File;
        if (file?.size > 10 * 1024 * 1024)
          throw Error("El archivo supera los 10 MiB.");
        if (Boolean(file?.size) === Boolean(data.url))
          throw Error("Elige un archivo o un enlace HTTPS.");
        if (data.url && !/^https:\/\//i.test(data.url))
          throw Error("Usa un enlace HTTPS.");
        for (const key of Array.from(form.keys()))
          if (!form.get(key)) form.delete(key);
        if (!file?.size) form.delete("file");
        data = form;
      }
      if (rubric) {
        data = {
          scores: scores(
            form,
            categories.flatMap((c: any) => c.criteria),
            saved,
          ),
        };
        if (!data.scores.length) throw Error("No hay cambios en la rúbrica.");
      }

      if (url === "residents" || /^residents\/\d+$/.test(url)) {
        const next = { ...original, ...data };
        if (
          next.end_date &&
          next.start_date &&
          next.end_date.slice(0, 10) < next.start_date.slice(0, 10)
        )
          throw Error(
            "La fecha de término debe ser igual o posterior al inicio.",
          );
        if (
          next.status &&
          next.status !== "pending" &&
          (!next.enrollment || !next.advisor_id || !next.start_date)
        )
          throw Error(
            "Completa matrícula, fecha de inicio y asesor para cambiar el estado.",
          );
      }
      const response = await client.request({
        url,
        method: rubric ? "put" : action.patch ? "patch" : "post",
        data,
      });
      done(response.data?.data ?? response.data);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open fullWidth maxWidth="sm" onClose={() => !busy && close()}>
      <form
        onSubmit={submit}
        style={{ display: "flex", flexDirection: "column", minHeight: 0 }}
      >
        <DialogTitle>{title}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} pt={1}>
            {!fields && !rubric && (
              <Typography>
                ¿Confirmas esta acción sobre el folio seleccionado?
              </Typography>
            )}
            {fields?.split(" ").map((k) => {
              if (url.endsWith("/answer") && k === "result")
                return (
                  <TextField
                    key={k}
                    select
                    required
                    name={k}
                    label="Resultado"
                    defaultValue=""
                  >
                    <MenuItem disabled value="">
                      Selecciona un resultado
                    </MenuItem>
                    {defenseResults.map((r) => (
                      <MenuItem key={r} value={r}>
                        {r}
                      </MenuItem>
                    ))}
                  </TextField>
                );
              let options = choices(url, k);
              if (
                options &&
                original?.[k] &&
                !options.split(" ").includes(String(original[k]))
              )
                options += " " + original[k];
              const date = dates.includes(k);
              const value = original?.[k] ?? action.initial?.[k];
              const initial = date
                ? value?.slice(0, 10)
                : jsonFields[k] && value
                  ? JSON.stringify(value, null, 2)
                  : String(value ?? "");
              if (k === "project_id" || k === "suggested_project_id")
                return (
                  <ProjectSelect
                    key={k}
                    name={k}
                    initial={initial}
                    required={url.endsWith("/project")}
                  />
                );
              const number =
                k.endsWith("_id") ||
                ["progress", "minutes", "attempts", "max_score"].includes(k);
              return (
                <TextField
                  key={k}
                  name={k}
                  label={
                    url.endsWith("/answer") &&
                    ["answer", "observations"].includes(k)
                      ? labels[k] + " (opcional)"
                      : labels[k]
                  }
                  defaultValue={
                    initial ||
                    (url === "residents" && k === "status" ? "pending" : "")
                  }
                  InputProps={{
                    readOnly:
                      !!action.initial && (k === "user_id" || k === "email"),
                  }}
                  required={
                    (url.endsWith("/answer") && k === "question_id") ||
                    (k === "reason" && !url.endsWith("/project")) ||
                    (url === "residents" &&
                      ["name", "institution", "career", "email"].includes(k))
                  }
                  select={!!options}
                  InputLabelProps={{ shrink: true }}
                  type={
                    date
                      ? "date"
                      : number
                        ? "number"
                        : ["file", "email", "url"].includes(k)
                          ? k
                          : "text"
                  }
                  inputProps={
                    number
                      ? {
                          min: 0,
                          max: k === "progress" ? 100 : undefined,
                          step: k === "max_score" ? "0.01" : 1,
                        }
                      : undefined
                  }
                  multiline={
                    !!jsonFields[k] ||
                    [
                      "observations",
                      "description",
                      "notes",
                      "answer",
                      "requirements",
                      "rules",
                      "deliverables",
                      "recommendations",
                      "strengths",
                      "opportunities",
                    ].includes(k)
                  }
                  helperText={
                    jsonFields[k]
                      ? k === "weights"
                        ? "Indica el peso de cada competencia."
                        : k === "levels"
                          ? "Incluye el nombre y la puntuación mínima de cada nivel."
                          : "Define las categorías y sus criterios de evaluación."
                      : k.endsWith("_ids")
                        ? "Separa los IDs con comas"
                        : k === "user_id"
                          ? "Usa el correo exacto de la cuenta. Si no tiene nivel se asignará Junior."
                          : k === "status" && url.startsWith("residents")
                            ? "Para iniciar la evaluación, completa la matrícula, la fecha de inicio y el asesor."
                            : undefined
                  }
                >
                  {options
                    ? options.split(" ").map((o) => (
                        <MenuItem key={o} value={o}>
                          {spanish(o)}
                        </MenuItem>
                      ))
                    : undefined}
                </TextField>
              );
            })}
            {categories.map((cat: any) => (
              <Stack spacing={2} key={cat.key}>
                <Typography variant="h6">
                  {cat.name} · {cat.max_score} puntos
                </Typography>
                {cat.criteria.map((c: any) => {
                  const prev = saved[c.key];
                  return (
                    <Stack spacing={1} key={c.key}>
                      <Typography fontWeight={600}>{c.name}</Typography>
                      <Typography variant="body2">{c.description}</Typography>
                      <TextField
                        name={"score-" + c.key}
                        label={"Puntos de " + c.max_score}
                        type="number"
                        inputProps={{ min: 0, max: c.max_score, step: 0.01 }}
                        defaultValue={
                          typeof prev === "object"
                            ? (prev?.score ?? "")
                            : (prev ?? "")
                        }
                        helperText="Deja vacío para marcar como pendiente"
                      />
                      <TextField
                        name={"notes-" + c.key}
                        label="Observación por criterio (visible al publicar)"
                        defaultValue={prev?.observations ?? ""}
                        multiline
                      />
                    </Stack>
                  );
                })}
              </Stack>
            ))}
          </Stack>
        </DialogContent>
        {error && <Alert severity="error">{error}</Alert>}
        <DialogActions>
          <Button disabled={busy} onClick={close}>
            Volver
          </Button>
          <Button type="submit" disabled={busy} variant="contained">
            {fields || rubric ? "Guardar" : "Confirmar"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
