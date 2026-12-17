import { residentStates } from "./spanish";
export const catalogs: Record<string, [string, string]> = {
  residents: [
    "Residentes",
    "user_id name enrollment institution career email phone start_date end_date advisor_id status notes",
  ],
  "residency-activities": [
    "Actividades",
    "code name description objective requirements rules deliverables assigned_at template_id deadline project_id status",
  ],
  "residency-projects": ["Proyectos", "name description weights"],
  "evaluation-templates": [
    "Plantillas",
    "name version max_score valid_from active categories levels",
  ],
  "defense-questions": [
    "Preguntas",
    "activity_id question competency difficulty expected_answer",
  ],
  "practical-exercises": [
    "Ejercicios",
    "activity_id name description difficulty expected_result",
  ],
};
export const labels: Record<string, string> = {
  id: "ID",
  user_id: "ID de Desarrollo (opcional)",
  name: "Nombre",
  enrollment: "Matrícula",
  institution: "Institución",
  career: "Carrera",
  email: "Correo",
  phone: "Teléfono",
  end_date: "Fecha de término",
  start_date: "Fecha de inicio",
  advisor_id: "ID del asesor",
  status: "Estado",
  resident_id: "ID del residente",
  resident_ids: "IDs de residentes",
  template_id: "ID de plantilla",
  activity_ids: "IDs de actividades",
  evaluated_at: "Fecha de evaluación",
  activity_id: "ID de actividad",
  project_id: "ID de proyecto",
  reason: "Motivo",
  strengths: "Fortalezas",
  opportunities: "Áreas de oportunidad",
  observations: "Observaciones internas",
  recommendations: "Recomendaciones",
  suggested_project_id: "ID de proyecto sugerido",
  progress: "Avance (%)",
  notes: "Notas",
  question_id: "ID de pregunta",
  answer: "Respuesta",
  result: "Resultado",
  exercise_id: "ID de ejercicio",
  actual_result: "Resultado obtenido",
  minutes: "Minutos",
  attempts: "Intentos",
  assistance: "Asistencia",
  evaluation_id: "ID de evaluación",
  delivered_at: "Fecha de entrega",
  type: "Tipo",
  file: "Archivo",
  url: "Enlace HTTPS",
  description: "Descripción",
  code: "Código",
  objective: "Objetivo",
  requirements: "Requisitos",
  rules: "Reglas",
  deliverables: "Entregables",
  assigned_at: "Fecha de asignación",
  deadline: "Fecha límite",
  weights: "Ponderaciones",
  version: "Versión",
  max_score: "Máximo",
  valid_from: "Vigente desde",
  active: "Activa",
  categories: "Categorías",
  levels: "Niveles",
  question: "Pregunta",
  competency: "Competencia",
  difficulty: "Dificultad",
  expected_answer: "Respuesta esperada",
  expected_result: "Resultado esperado",
  evaluator_id: "ID del evaluador",
  from: "Desde",
  to: "Hasta",
  total: "Total",
  percentage: "Porcentaje",
  pending: "Pendientes",
  level: "Nivel",
  criteria: "Criterios",
  published: "Publicado",
  scores: "Calificaciones",
  activity: "Actividad",
  history: "Historial",
  evaluated_max: "Máximo evaluado",
  affinity: "Afinidad",
  coverage: "Cobertura",
  unassessed: "Sin evaluar",
  comparison: "Comparación",
  activities: "Actividades",
  resident: "Residente",
  project: "Proyecto",
  created_at: "Fecha de registro",
  updated_at: "Último cambio",
};
export const dates =
  "start_date end_date evaluated_at delivered_at assigned_at deadline valid_from from to".split(
    " ",
  );
export const jsonFields: Record<string, string> = {
  weights: '{"logic":4,"autonomy":2}',
  levels: '[{"min":80,"name":"Logrado"},{"min":0,"name":"En proceso"}]',
  categories:
    '[{"key":"technical","name":"Técnica","max_score":5,"criteria":[{"key":"api","name":"Consumo de API","max_score":5,"description":"Maneja errores"}]}]',
};
export function choices(url: string, key: string) {
  if (key === "type")
    return "pdf screenshot git diagram postman documentation source link tests";
  if (key === "assistance") return "none minimal moderate high";
  if (key === "active") return "true false";
  if (key !== "status") return "";
  if (url === "residents" || url.startsWith("residents/"))
    return residentStates;
  if (url.startsWith("resident-activities"))
    return "pending in_progress submitted under_review evaluated corrections_required approved";
  if (url.startsWith("residency-activities")) return "active inactive";
  if (url.startsWith("resident-evidence")) return "pending approved rejected";
  if (url.endsWith("/practice"))
    return "pending completed partially_completed not_completed";
  return "";
}
export function payload(form: FormData, original?: Record<string, any>) {
  const body: Record<string, unknown> = {};
  form.forEach((raw, k) => {
    if (typeof raw !== "string") return;
    const value = raw.trim();
    if (!value && original?.[k] == null) return;
    if (!value) body[k] = null;
    else if (k.endsWith("_ids")) {
      const ids = value.split(/[,\s]+/).map(Number);
      if (ids.some((id) => !Number.isSafeInteger(id) || id < 1))
        throw Error("Usa IDs positivos separados por comas.");
      body[k] = ids;
    } else if (jsonFields[k]) {
      try {
        body[k] = JSON.parse(value);
      } catch {
        throw Error("Revisa el JSON de " + labels[k]);
      }
    } else if (k === "active") body[k] = value === "true";
    else
      body[k] =
        k.endsWith("_id") ||
        ["progress", "minutes", "attempts", "max_score"].includes(k)
          ? Number(value)
          : value;
    if (JSON.stringify(original?.[k]) === JSON.stringify(body[k]))
      delete body[k];
  });
  return body;
}

export const defenseResults = ["Correcta", "Parcial", "Por reforzar"];
