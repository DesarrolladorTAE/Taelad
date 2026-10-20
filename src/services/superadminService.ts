import axios from "axios";
import axiosClient from "./axiosClient";

const API_URL =
  "https://api.tecnologiasadministrativas.com/api";

function headers() {
  const token =
    localStorage.getItem("TOKEN") ||
    localStorage.getItem("token") ||
    localStorage.getItem("AUTH_TOKEN");

  return {
    Accept: "application/json",
    ...(token
      ? {
          Authorization: `Bearer ${token}`,
        }
      : {}),
  };
}

// =========================
// TAECONTA
// =========================

export const getEmpresasTaeconta = async () => {
  const res = await axiosClient.get(
    "/superadmin/taeconta/empresas",
  );

  return res.data;
};

// =========================
// TAECONTA EMPRESAS
// =========================

export async function fetchTaecontaEmpresas(
  page = 1,
) {
  const res = await axiosClient.get(
    "/taeconta/empresas",
    {
      params: {
        page,
      },
    },
  );

  return res.data;
}

// =========================
// DASHBOARD
// =========================

export async function getSuperAdminDashboard() {
  const res = await axios.get(
    `${API_URL}/superadmin/dashboard`,
    {
      headers: headers(),
    },
  );

  return res.data;
}

// =========================
// SYSTEMS
// =========================

export async function getSuperAdminSystems() {
  const res = await axios.get(
    `${API_URL}/superadmin/systems`,
    {
      headers: headers(),
    },
  );

  return res.data;
}

// =========================
// SYSTEMS - TAECONTA
// =========================

/*
 * Integración aislada para:
 * Superadmin -> Sistemas -> TAECONTA
 *
 * IMPORTANTE:
 * - Todas las llamadas pasan por el backend de Tecnologías.
 * - El token privado de TAECONTA nunca se expone al frontend.
 * - TAECONTA continúa siendo la fuente real de los datos.
 * - Las operaciones de escritura se reflejan directamente en TAECONTA.
 */

const TAECONTA_SYSTEM_BASE_PATH =
  "/superadmin/systems/taeconta";

export type TaecontaSystemRecord =
  Record<string, unknown>;

export type TaecontaSystemBaseResponse = {
  success: boolean;
  message?: string;
  meta?: {
    total?: number;
    generated_at?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
};

export type TaecontaSystemHealthResponse =
  TaecontaSystemBaseResponse & {
    system?: string;
    service?: string;
    status?: string;
    timestamp?: string;
  };

export type TaecontaSystemListResponse<
  T = TaecontaSystemRecord,
> = TaecontaSystemBaseResponse & {
  data?: T[];
};

export type TaecontaSystemCuentaVigencia =
  | "todas"
  | "vigentes"
  | "proximas7"
  | "proximas30"
  | "vencidas";

export type TaecontaSystemEmpresasParams = {
  vigencia?: TaecontaSystemCuentaVigencia;
};

export type TaecontaSystemEmpresasMeta =
  TaecontaSystemBaseResponse["meta"] & {
    total?: number;
    filter?: {
      vigencia?: TaecontaSystemCuentaVigencia;
    };
    counts?: {
      todas?: number;
      vigentes?: number;
      proximas7?: number;
      proximas30?: number;
      vencidas?: number;
    };
    today?: string;
    next_7_date?: string;
    next_30_date?: string;
    generated_at?: string;
  };

export type TaecontaSystemEmpresasResponse =
  Omit<TaecontaSystemListResponse, "meta"> & {
    meta?: TaecontaSystemEmpresasMeta;
  };


// =========================
// TAECONTA - ADMINISTRACIÓN DE CUENTAS
// =========================

export type TaecontaSystemEmpresaPagosResponse =
  TaecontaSystemBaseResponse & {
    data?: TaecontaSystemRecord[];
  };

export type TaecontaSystemEmpresaSocioData = {
  empresa?: TaecontaSystemRecord | null;
  usuario?: TaecontaSystemRecord | null;
  sellos?: TaecontaSystemRecord | null;
};

export type TaecontaSystemEmpresaSocioResponse =
  TaecontaSystemBaseResponse & {
    data?: TaecontaSystemEmpresaSocioData | null;
  };

export type TaecontaSystemEmpresaWriteResponse =
  TaecontaSystemBaseResponse & {
    data?: TaecontaSystemRecord | null;
  };


export type TaecontaSystemEmpresaSocioUpdatePayload = {
  /*
   * Datos generales de la empresa.
   */
  nombre?: string | null;
  rfc?: string | null;
  telefono?: string | null;
  codigo_postal_id?: string | number | null;
  regimen_sat_id?: string | number | null;
  tipo_persona_id?: number | string | null;

  /*
   * Módulo principal habilitado por TAECONTA.
   */
  modulo?: number | string | null;

  /*
   * Usuario principal.
   */
  nuevoCorreo?: string | null;
  nombreUsuario?: string | null;
  contrasena?: string | null;

  /*
   * CSD.
   */
  certificado?: File | null;
  llave?: File | null;
  contrasenaLlave?: string | null;
  contrasenaLlave_confirmation?: string | null;

  /*
   * e.firma.
   */
  certificado2?: File | null;
  llave2?: File | null;
  contrasenaLlave2?: string | null;
  contrasenaLlave_confirmation2?: string | null;

  /*
   * Identidad gráfica.
   */
  logo?: File | null;
};

export type TaecontaSystemEmpresaVigenciaPayload = {
  fecha: string;
};

export type TaecontaSystemEmpresaIndicadoresPayload = {
  indicador: string;
};

export type TaecontaSystemEmpresaAsignacionTipo =
  | "timbres"
  | "paquete"
  | "plan";

export type TaecontaSystemEmpresaAsignacionPayload = {
  tipo_asignacion?: TaecontaSystemEmpresaAsignacionTipo;
  cantidad?: number;
  montoFolio?: number;
  metodoPago?: string;
  bancoSelect?: string;
  paquete_id?: number;
  plan_id?: number;
};

export type TaecontaSystemEmpresaEliminarTimbresPayload = {
  cantidad: number;
};

export type TaecontaSystemEmpresaContabilidadPayload = {
  hab: boolean;
};

export type TaecontaSystemEmpresaCertificadoTipo =
  | "cert"
  | "llave"
  | "cert2"
  | "llave2";

export type TaecontaSystemEmpresaEliminarCertificadoPayload = {
  archivo: TaecontaSystemEmpresaCertificadoTipo;
};

// =========================
// TAECONTA - PAQUETES
// =========================

export type TaecontaSystemPaquete = {
  id: number;
  nombre: string;
  costo: number | null;
  cantidad_timbres: number | null;
  activo: boolean;
  tipo_timbre_id: number | null;
  ruta: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

export type TaecontaSystemPaquetesResponse =
  TaecontaSystemBaseResponse & {
    data?: TaecontaSystemPaquete[];
  };

export type TaecontaSystemPaqueteResponse =
  TaecontaSystemBaseResponse & {
    data?: TaecontaSystemPaquete | null;
  };

export type TaecontaSystemPaqueteCreatePayload = {
  nombre: string;
  costo: number | string;
  cantidad_timbres: number | string;
  imagen?: File | null;
};

export type TaecontaSystemPaqueteUpdatePayload = {
  nombre?: string;
  costo?: number | string;
  cantidad_timbres?: number | string;
  imagen?: File | null;
};

export type TaecontaSystemPaqueteDeleteResponse =
  TaecontaSystemBaseResponse & {
    data?: {
      id: number;
    };
  };

// =========================
// TAECONTA - BANNER
// =========================

export type TaecontaSystemBanner = {
  id: number;
  nombre_imagen?: string | null;
  url_imagen?: string | null;
  fecha_inicio?: string | null;
  fecha_fin?: string | null;
  activo?: boolean;
  created_at?: string | null;
  updated_at?: string | null;
};

export type TaecontaSystemBannerResponse =
  TaecontaSystemBaseResponse & {
    activo?: boolean;
    data?: TaecontaSystemBanner | null;
  };

export type TaecontaSystemBannersResponse =
  TaecontaSystemBaseResponse & {
    data?: TaecontaSystemBanner[];
  };

export type TaecontaSystemBannerWriteResponse =
  TaecontaSystemBaseResponse & {
    data?: TaecontaSystemBanner | null;
  };

export type TaecontaSystemBannerCreatePayload = {
  imagen: File;
  fecha_inicio: string;
  fecha_fin: string;
  activo?: boolean;
};

export type TaecontaSystemBannerUpdatePayload = {
  imagen?: File | null;
  fecha_inicio: string;
  fecha_fin: string;
  activo?: boolean;
};


// =========================
// TAECONTA - CONFIGURACIÓN
// =========================

export type TaecontaSystemConfiguracionLogin = {
  exists: boolean;
  type: "image" | "video" | null;
  extension?: string | null;
  url?: string | null;
  file_name?: string | null;
  mime_type?: string | null;
  size_mb?: number | null;
};

export type TaecontaSystemConfiguracionLoginResponse =
  TaecontaSystemBaseResponse & {
    data?: TaecontaSystemConfiguracionLogin | null;
  };

export type TaecontaSystemConfiguracionLoginUpdatePayload = {
  archivo: File;
};

export type TaecontaSystemConfiguracionIndicador = {
  id: number;
  nombre: string;
  color: string;
  created_at?: string | null;
  updated_at?: string | null;
};

export type TaecontaSystemConfiguracionIndicadoresResponse =
  TaecontaSystemBaseResponse & {
    data?: TaecontaSystemConfiguracionIndicador[];
  };

export type TaecontaSystemConfiguracionIndicadorResponse =
  TaecontaSystemBaseResponse & {
    data?: TaecontaSystemConfiguracionIndicador | null;
  };

export type TaecontaSystemConfiguracionIndicadorPayload = {
  nombre: string;
  color: string;
};

export type TaecontaSystemConfiguracionIndicadorDeleteResponse =
  TaecontaSystemBaseResponse;

export type TaecontaSystemConfiguracionTerminos = {
  id: number;
  contenido: string;
  created_at?: string | null;
  updated_at?: string | null;
};

export type TaecontaSystemConfiguracionTerminosResponse =
  TaecontaSystemBaseResponse & {
    data?: TaecontaSystemConfiguracionTerminos | null;
  };

export type TaecontaSystemConfiguracionTerminosUpdatePayload = {
  contenido: string;
};

// =========================
// TAECONTA - TIMBRADOS
// =========================

export type TaecontaSystemTimbradosParams = {
  page?: number;
  perPage?: number;
  pacId?: number | string;
  empresaId?: number | string;
  search?: string;
  from?: string;
  to?: string;
  orderBy?:
    | "created_at"
    | "fecha"
    | "uuid"
    | "serie"
    | "folio"
    | "pac_created_at";
  order?: "asc" | "desc";
};

export type TaecontaSystemPagination = {
  current_page?: number;
  last_page?: number;
  per_page?: number;
  total?: number;
  from?: number | null;
  to?: number | null;
  [key: string]: unknown;
};

export type TaecontaSystemTimbradosResponse =
  TaecontaSystemBaseResponse & {
    data?: TaecontaSystemRecord[];
    pagination?: TaecontaSystemPagination;
  };

export async function getTaecontaSystemHealth(): Promise<TaecontaSystemHealthResponse> {
  const response =
    await axiosClient.get<TaecontaSystemHealthResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/health`,
    );

  return response.data;
}

export async function getTaecontaSystemTimbres(): Promise<TaecontaSystemListResponse> {
  const response =
    await axiosClient.get<TaecontaSystemListResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/timbres`,
    );

  return response.data;
}

export async function getTaecontaSystemEmpresas(
  params: TaecontaSystemEmpresasParams = {},
): Promise<TaecontaSystemEmpresasResponse> {
  const {
    vigencia = "todas",
  } = params;

  const response =
    await axiosClient.get<TaecontaSystemEmpresasResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/empresas`,
      {
        params: {
          vigencia,
        },
      },
    );

  return response.data;
}


// =========================
// TAECONTA - CUENTAS / ACCIONES ADMINISTRATIVAS
// =========================

/** Consulta los pagos registrados de una cuenta. */
export async function getTaecontaSystemEmpresaPagos(
  id: number | string,
): Promise<TaecontaSystemEmpresaPagosResponse> {
  const response =
    await axiosClient.get<TaecontaSystemEmpresaPagosResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/empresas/${id}/pagos`,
    );

  return response.data;
}

/** Consulta empresa, usuario y estado seguro de sellos del socio. */
export async function getTaecontaSystemEmpresaSocio(
  id: number | string,
): Promise<TaecontaSystemEmpresaSocioResponse> {
  const response =
    await axiosClient.get<TaecontaSystemEmpresaSocioResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/empresas/${id}/socio`,
    );

  return response.data;
}


/**
 * Actualiza la información completa del socio en TAECONTA.
 *
 * Se utiliza FormData porque el contrato puede incluir simultáneamente:
 * datos de empresa, usuario, módulo, logo, CSD y e.firma.
 *
 * No se establece manualmente Content-Type para permitir que Axios/el
 * navegador genere correctamente el boundary de multipart/form-data.
 */
export async function updateTaecontaSystemEmpresaSocio(
  id: number | string,
  payload: TaecontaSystemEmpresaSocioUpdatePayload,
): Promise<TaecontaSystemEmpresaSocioResponse> {
  const formData = new FormData();

  const appendText = (
    key: string,
    value: unknown,
  ) => {
    if (
      value === undefined ||
      value === null
    ) {
      return;
    }

    formData.append(
      key,
      String(value),
    );
  };

  appendText(
    "nombre",
    payload.nombre,
  );

  appendText(
    "rfc",
    payload.rfc,
  );

  appendText(
    "telefono",
    payload.telefono,
  );

  appendText(
    "codigo_postal_id",
    payload.codigo_postal_id,
  );

  appendText(
    "regimen_sat_id",
    payload.regimen_sat_id,
  );

  appendText(
    "tipo_persona_id",
    payload.tipo_persona_id,
  );

  appendText(
    "modulo",
    payload.modulo,
  );

  appendText(
    "nuevoCorreo",
    payload.nuevoCorreo,
  );

  appendText(
    "nombreUsuario",
    payload.nombreUsuario,
  );

  /*
   * Las contraseñas vacías no se envían.
   * Así evitamos reemplazar credenciales existentes por una cadena vacía.
   */
  if (payload.contrasena?.trim()) {
    formData.append(
      "contrasena",
      payload.contrasena,
    );
  }

  if (payload.contrasenaLlave?.trim()) {
    formData.append(
      "contrasenaLlave",
      payload.contrasenaLlave,
    );
  }

  if (
    payload.contrasenaLlave_confirmation
      ?.trim()
  ) {
    formData.append(
      "contrasenaLlave_confirmation",
      payload.contrasenaLlave_confirmation,
    );
  }

  if (payload.contrasenaLlave2?.trim()) {
    formData.append(
      "contrasenaLlave2",
      payload.contrasenaLlave2,
    );
  }

  if (
    payload.contrasenaLlave_confirmation2
      ?.trim()
  ) {
    formData.append(
      "contrasenaLlave_confirmation2",
      payload.contrasenaLlave_confirmation2,
    );
  }

  if (payload.logo instanceof File) {
    formData.append(
      "logo",
      payload.logo,
      payload.logo.name,
    );
  }

  if (
    payload.certificado instanceof File
  ) {
    formData.append(
      "certificado",
      payload.certificado,
      payload.certificado.name,
    );
  }

  if (payload.llave instanceof File) {
    formData.append(
      "llave",
      payload.llave,
      payload.llave.name,
    );
  }

  if (
    payload.certificado2 instanceof File
  ) {
    formData.append(
      "certificado2",
      payload.certificado2,
      payload.certificado2.name,
    );
  }

  if (payload.llave2 instanceof File) {
    formData.append(
      "llave2",
      payload.llave2,
      payload.llave2.name,
    );
  }

  const response =
    await axiosClient.post<TaecontaSystemEmpresaSocioResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/empresas/${id}/socio`,
      formData,
    );

  return response.data;
}

/** Actualiza la fecha de vigencia real de la cuenta en TAECONTA. */
export async function updateTaecontaSystemEmpresaVigencia(
  id: number | string,
  payload: TaecontaSystemEmpresaVigenciaPayload,
): Promise<TaecontaSystemEmpresaWriteResponse> {
  const response =
    await axiosClient.post<TaecontaSystemEmpresaWriteResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/empresas/${id}/vigencia`,
      {
        fecha: payload.fecha,
      },
    );

  return response.data;
}

/** Actualiza el valor serializado de indicadores de la cuenta. */
export async function updateTaecontaSystemEmpresaIndicadores(
  id: number | string,
  payload: TaecontaSystemEmpresaIndicadoresPayload,
): Promise<TaecontaSystemEmpresaWriteResponse> {
  const response =
    await axiosClient.post<TaecontaSystemEmpresaWriteResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/empresas/${id}/indicadores`,
      {
        indicador: payload.indicador,
      },
    );

  return response.data;
}

/** Activa o desactiva la cuenta usando el toggle real de TAECONTA. */
export async function toggleTaecontaSystemEmpresaEstado(
  id: number | string,
): Promise<TaecontaSystemEmpresaWriteResponse> {
  const response =
    await axiosClient.post<TaecontaSystemEmpresaWriteResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/empresas/${id}/estado`,
    );

  return response.data;
}

/** Asigna timbres, paquete o plan a la cuenta. */
export async function assignTaecontaSystemEmpresa(
  id: number | string,
  payload: TaecontaSystemEmpresaAsignacionPayload,
): Promise<TaecontaSystemEmpresaWriteResponse> {
  const response =
    await axiosClient.post<TaecontaSystemEmpresaWriteResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/empresas/${id}/asignacion`,
      payload,
    );

  return response.data;
}

/** Retira una cantidad de timbres de la cuenta. */
export async function deleteTaecontaSystemEmpresaTimbres(
  id: number | string,
  payload: TaecontaSystemEmpresaEliminarTimbresPayload,
): Promise<TaecontaSystemEmpresaWriteResponse> {
  const response =
    await axiosClient.post<TaecontaSystemEmpresaWriteResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/empresas/${id}/timbres/eliminar`,
      {
        cantidad: payload.cantidad,
      },
    );

  return response.data;
}

/** Habilita o deshabilita Contabilidad para la cuenta. */
export async function updateTaecontaSystemEmpresaContabilidad(
  id: number | string,
  payload: TaecontaSystemEmpresaContabilidadPayload,
): Promise<TaecontaSystemEmpresaWriteResponse> {
  const response =
    await axiosClient.post<TaecontaSystemEmpresaWriteResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/empresas/${id}/contabilidad`,
      {
        hab: payload.hab,
      },
    );

  return response.data;
}

/** Elimina la referencia del certificado o llave seleccionada. */
export async function deleteTaecontaSystemEmpresaCertificado(
  id: number | string,
  payload: TaecontaSystemEmpresaEliminarCertificadoPayload,
): Promise<TaecontaSystemEmpresaWriteResponse> {
  const response =
    await axiosClient.post<TaecontaSystemEmpresaWriteResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/empresas/${id}/certificados/eliminar`,
      {
        archivo: payload.archivo,
      },
    );

  return response.data;
}

export async function getTaecontaSystemIndicadores(): Promise<TaecontaSystemListResponse> {
  const response =
    await axiosClient.get<TaecontaSystemListResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/indicadores`,
    );

  return response.data;
}

export async function getTaecontaSystemTimbrados(
  params: TaecontaSystemTimbradosParams = {},
): Promise<TaecontaSystemTimbradosResponse> {
  const {
    page = 1,
    perPage = 25,
    pacId,
    empresaId,
    search,
    from,
    to,
    orderBy = "created_at",
    order = "desc",
  } = params;

  const response =
    await axiosClient.get<TaecontaSystemTimbradosResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/timbrados`,
      {
        params: {
          page,
          per_page: perPage,
          pac_id:
            pacId !== undefined &&
            pacId !== null &&
            pacId !== ""
              ? pacId
              : undefined,
          empresa_id:
            empresaId !== undefined &&
            empresaId !== null &&
            empresaId !== ""
              ? empresaId
              : undefined,
          search:
            search?.trim() || undefined,
          from: from || undefined,
          to: to || undefined,
          order_by: orderBy,
          order,
        },
      },
    );

  return response.data;
}

export async function getTaecontaSystemPlanes(): Promise<TaecontaSystemListResponse> {
  const response =
    await axiosClient.get<TaecontaSystemListResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/planes`,
    );

  return response.data;
}

// =========================
// TAECONTA - PAQUETES
// =========================

export async function getTaecontaSystemPaquetes(): Promise<TaecontaSystemPaquetesResponse> {
  const response =
    await axiosClient.get<TaecontaSystemPaquetesResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/paquetes`,
    );

  return response.data;
}

export async function getTaecontaSystemPaquete(
  id: number | string,
): Promise<TaecontaSystemPaqueteResponse> {
  const response =
    await axiosClient.get<TaecontaSystemPaqueteResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/paquetes/${id}`,
    );

  return response.data;
}

export async function createTaecontaSystemPaquete(
  payload: TaecontaSystemPaqueteCreatePayload,
): Promise<TaecontaSystemPaqueteResponse> {
  const formData = new FormData();

  formData.append(
    "nombre",
    payload.nombre.trim(),
  );

  formData.append(
    "costo",
    String(payload.costo),
  );

  formData.append(
    "cantidad_timbres",
    String(payload.cantidad_timbres),
  );

  if (payload.imagen instanceof File) {
    formData.append(
      "imagen",
      payload.imagen,
      payload.imagen.name,
    );
  }

  const response =
    await axiosClient.post<TaecontaSystemPaqueteResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/paquetes`,
      formData,
    );

  return response.data;
}

export async function updateTaecontaSystemPaquete(
  id: number | string,
  payload: TaecontaSystemPaqueteUpdatePayload,
): Promise<TaecontaSystemPaqueteResponse> {
  const formData = new FormData();

  if (payload.nombre !== undefined) {
    formData.append(
      "nombre",
      payload.nombre.trim(),
    );
  }

  if (payload.costo !== undefined) {
    formData.append(
      "costo",
      String(payload.costo),
    );
  }

  if (
    payload.cantidad_timbres !== undefined
  ) {
    formData.append(
      "cantidad_timbres",
      String(payload.cantidad_timbres),
    );
  }

  if (payload.imagen instanceof File) {
    formData.append(
      "imagen",
      payload.imagen,
      payload.imagen.name,
    );
  }

  const response =
    await axiosClient.post<TaecontaSystemPaqueteResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/paquetes/${id}`,
      formData,
    );

  return response.data;
}

export async function deleteTaecontaSystemPaquete(
  id: number | string,
): Promise<TaecontaSystemPaqueteDeleteResponse> {
  const response =
    await axiosClient.delete<TaecontaSystemPaqueteDeleteResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/paquetes/${id}`,
    );

  return response.data;
}

// =========================
// TAECONTA - BANNER VIGENTE
// =========================

export async function getTaecontaSystemBanner(): Promise<TaecontaSystemBannerResponse> {
  const response =
    await axiosClient.get<TaecontaSystemBannerResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/banner`,
    );

  return response.data;
}

// =========================
// TAECONTA - BANNERS ADMIN
// =========================

export async function getTaecontaSystemBanners(): Promise<TaecontaSystemBannersResponse> {
  const response =
    await axiosClient.get<TaecontaSystemBannersResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/banners`,
    );

  return response.data;
}

export async function getTaecontaSystemBannerDetalle(
  id: number | string,
): Promise<TaecontaSystemBannerWriteResponse> {
  const response =
    await axiosClient.get<TaecontaSystemBannerWriteResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/banners/${id}`,
    );

  return response.data;
}

export async function createTaecontaSystemBanner(
  payload: TaecontaSystemBannerCreatePayload,
): Promise<TaecontaSystemBannerWriteResponse> {
  const formData = new FormData();

  formData.append(
    "imagen",
    payload.imagen,
    payload.imagen.name,
  );

  formData.append(
    "fecha_inicio",
    payload.fecha_inicio,
  );

  formData.append(
    "fecha_fin",
    payload.fecha_fin,
  );

  formData.append(
    "activo",
    payload.activo === false
      ? "0"
      : "1",
  );

  const response =
    await axiosClient.post<TaecontaSystemBannerWriteResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/banners`,
      formData,
    );

  return response.data;
}

export async function updateTaecontaSystemBanner(
  id: number | string,
  payload: TaecontaSystemBannerUpdatePayload,
): Promise<TaecontaSystemBannerWriteResponse> {
  const formData = new FormData();

  formData.append(
    "fecha_inicio",
    payload.fecha_inicio,
  );

  formData.append(
    "fecha_fin",
    payload.fecha_fin,
  );

  if (payload.activo !== undefined) {
    formData.append(
      "activo",
      payload.activo
        ? "1"
        : "0",
    );
  }

  if (payload.imagen instanceof File) {
    formData.append(
      "imagen",
      payload.imagen,
      payload.imagen.name,
    );
  }

  const response =
    await axiosClient.post<TaecontaSystemBannerWriteResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/banners/${id}`,
      formData,
    );

  return response.data;
}

export async function toggleTaecontaSystemBannerActivo(
  id: number | string,
): Promise<TaecontaSystemBannerWriteResponse> {
  const response =
    await axiosClient.patch<TaecontaSystemBannerWriteResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/banners/${id}/toggle-activo`,
    );

  return response.data;
}


// =========================
// TAECONTA - CONFIGURACIÓN
// =========================

export async function getTaecontaSystemConfiguracionLogin(): Promise<TaecontaSystemConfiguracionLoginResponse> {
  const response =
    await axiosClient.get<TaecontaSystemConfiguracionLoginResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/configuracion/login`,
    );

  return response.data;
}

export async function updateTaecontaSystemConfiguracionLogin(
  payload: TaecontaSystemConfiguracionLoginUpdatePayload,
): Promise<TaecontaSystemConfiguracionLoginResponse> {
  const formData = new FormData();

  formData.append(
    "archivo",
    payload.archivo,
    payload.archivo.name,
  );

  const response =
    await axiosClient.post<TaecontaSystemConfiguracionLoginResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/configuracion/login`,
      formData,
    );

  return response.data;
}

export async function getTaecontaSystemConfiguracionIndicadores(): Promise<TaecontaSystemConfiguracionIndicadoresResponse> {
  const response =
    await axiosClient.get<TaecontaSystemConfiguracionIndicadoresResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/configuracion/indicadores`,
    );

  return response.data;
}

export async function createTaecontaSystemConfiguracionIndicador(
  payload: TaecontaSystemConfiguracionIndicadorPayload,
): Promise<TaecontaSystemConfiguracionIndicadorResponse> {
  const response =
    await axiosClient.post<TaecontaSystemConfiguracionIndicadorResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/configuracion/indicadores`,
      {
        nombre: payload.nombre.trim(),
        color: payload.color.trim(),
      },
    );

  return response.data;
}

export async function updateTaecontaSystemConfiguracionIndicador(
  id: number | string,
  payload: TaecontaSystemConfiguracionIndicadorPayload,
): Promise<TaecontaSystemConfiguracionIndicadorResponse> {
  const response =
    await axiosClient.post<TaecontaSystemConfiguracionIndicadorResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/configuracion/indicadores/${id}`,
      {
        nombre: payload.nombre.trim(),
        color: payload.color.trim(),
      },
    );

  return response.data;
}

export async function deleteTaecontaSystemConfiguracionIndicador(
  id: number | string,
): Promise<TaecontaSystemConfiguracionIndicadorDeleteResponse> {
  const response =
    await axiosClient.delete<TaecontaSystemConfiguracionIndicadorDeleteResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/configuracion/indicadores/${id}`,
    );

  return response.data;
}

export async function getTaecontaSystemConfiguracionTerminos(): Promise<TaecontaSystemConfiguracionTerminosResponse> {
  const response =
    await axiosClient.get<TaecontaSystemConfiguracionTerminosResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/configuracion/terminos`,
    );

  return response.data;
}

export async function updateTaecontaSystemConfiguracionTerminos(
  payload: TaecontaSystemConfiguracionTerminosUpdatePayload,
): Promise<TaecontaSystemConfiguracionTerminosResponse> {
  const response =
    await axiosClient.post<TaecontaSystemConfiguracionTerminosResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/configuracion/terminos`,
      {
        contenido: payload.contenido,
      },
    );

  return response.data;
}

// =========================
// SYSTEMS - TAECONTA
// REPORTE DE VENTAS
// =========================

export type TaecontaSystemReporteVentasData = {
  years: number[];
  year: number;
  meses: string[];
  ventas_anuales: Record<string, number>;
};

export type TaecontaSystemReporteVentasResponse =
  TaecontaSystemBaseResponse & {
    data?: TaecontaSystemReporteVentasData;
  };

export type TaecontaSystemReporteVentaRegistro = {
  id: number;
  empresa: string;
  fecha: string | null;
  paquete: string;
  correo: string;
  monto: number;
  cfdi_id: number | null;
};

export type TaecontaSystemReporteVentasDetalleData = {
  year: number;
  month: number;
  month_name: string;
  grafica: Record<string, number>;
  registros: TaecontaSystemReporteVentaRegistro[];
};

export type TaecontaSystemReporteVentasDetalleResponse =
  TaecontaSystemBaseResponse & {
    data?: TaecontaSystemReporteVentasDetalleData;
  };

export async function getTaecontaSystemReporteVentas(
  year?: number,
): Promise<TaecontaSystemReporteVentasResponse> {
  const response =
    await axiosClient.get<TaecontaSystemReporteVentasResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/reporte-ventas`,
      {
        params: {
          year: year ?? undefined,
        },
      },
    );

  return response.data;
}

export async function getTaecontaSystemReporteVentasDetalle(
  year: number,
  month: number,
): Promise<TaecontaSystemReporteVentasDetalleResponse> {
  const response =
    await axiosClient.get<TaecontaSystemReporteVentasDetalleResponse>(
      `${TAECONTA_SYSTEM_BASE_PATH}/reporte-ventas/detalle`,
      {
        params: {
          year,
          month,
        },
      },
    );

  return response.data;
}

// =========================
// USERS
// =========================

export type GetSuperAdminUsersParams = {
  page?: number;
  perPage?: number;
  search?: string;
  role?: number | string;
};

export async function getSuperAdminUsers(
  params: GetSuperAdminUsersParams = {},
) {
  const {
    page = 1,
    perPage = 16,
    search,
    role,
  } = params;

  const res = await axiosClient.get(
    "/superadmin/users",
    {
      params: {
        page,
        per_page: perPage,
        search: search?.trim() || undefined,
        role: role || undefined,
      },
    },
  );

  return res.data;
}

// =========================
// CREATE USER
// =========================

export async function createUser(data: any) {
  try {
    const res = await axiosClient.post(
      "/superadmin/users",
      data,
    );

    return res.data;
  } catch (error: any) {
    console.error(
      "CREATE USER ERROR:",
      error.response?.data || error,
    );

    throw error;
  }
}

// =========================
// UPDATE USER
// =========================

export async function updateUser(
  id: number,
  data: any,
) {
  try {
    const res = await axiosClient.put(
      `/superadmin/users/${id}`,
      data,
    );

    return res.data;
  } catch (error: any) {
    console.error(
      "UPDATE USER ERROR:",
      error.response?.data || error,
    );

    throw error;
  }
}

// =========================
// DELETE USER
// =========================

export async function deleteUser(id: number) {
  try {
    const res = await axiosClient.delete(
      `/superadmin/users/${id}`,
    );

    return res.data;
  } catch (error: any) {
    console.error(
      "DELETE USER ERROR:",
      error.response?.data || error,
    );

    throw error;
  }
}

// =========================
// CÓDIGO ESPECIAL
// =========================

export type AsignarCodigoEspecialPayload = {
  codigo_ref: string;
  aplica_comision: boolean;
};

export async function asignarCodigoEspecial(
  userId: number,
  data: AsignarCodigoEspecialPayload,
) {
  try {
    const payload: AsignarCodigoEspecialPayload = {
      codigo_ref: data.codigo_ref
        .trim()
        .toUpperCase(),
      aplica_comision: Boolean(
        data.aplica_comision,
      ),
    };

    const res = await axiosClient.post(
      `/superadmin/users/${userId}/codigo-ref-especial`,
      payload,
    );

    return res.data;
  } catch (error: any) {
    console.error(
      "ASIGNAR CODIGO ESPECIAL ERROR:",
      error.response?.data || error,
    );

    throw error;
  }
}

// =========================
// ADMINISTRATORS - LEGACY
// =========================

export async function getSuperAdminAdministrators() {
  const res = await axios.get(
    `${API_URL}/superadmin/administrators`,
    {
      headers: headers(),
    },
  );

  return res.data;
}

// =========================
// SERVICE CATEGORIES
// =========================

export type SuperAdminServiceCategory = {
  id: number;
  nombre: string;
  slug: string;
  productos_count: number;
  created_at: string | null;
  updated_at: string | null;
};

export type ServiceCategoryPayload = {
  nombre: string;
};

export type SuperAdminServiceCategoriesResponse = {
  message: string;
  data: SuperAdminServiceCategory[];
};

export type SuperAdminServiceCategoryResponse = {
  message: string;
  data: SuperAdminServiceCategory;
};

export type SuperAdminServiceCategoryDeleteProduct = {
  id: number;
  name: string;
  categoria_id: number | null;
};

export type SuperAdminServiceCategoryDeletePreview = {
  categoria: SuperAdminServiceCategory;
  productos_count: number;
  productos: SuperAdminServiceCategoryDeleteProduct[];
};

export type SuperAdminServiceCategoryDeletePreviewResponse = {
  message: string;
  data: SuperAdminServiceCategoryDeletePreview;
};

export type DeleteSuperAdminServiceCategoryResponse = {
  message: string;
  data: {
    productos_desvinculados: number;
  };
};

export async function getSuperAdminServiceCategories(): Promise<SuperAdminServiceCategoriesResponse> {
  const response = await axiosClient.get(
    "/superadmin/service-categories",
  );

  return response.data;
}

export async function createSuperAdminServiceCategory(
  data: ServiceCategoryPayload,
): Promise<SuperAdminServiceCategoryResponse> {
  const response = await axiosClient.post(
    "/superadmin/service-categories",
    data,
  );

  return response.data;
}

export async function updateSuperAdminServiceCategory(
  id: number | string,
  data: ServiceCategoryPayload,
): Promise<SuperAdminServiceCategoryResponse> {
  const response = await axiosClient.put(
    `/superadmin/service-categories/${id}`,
    data,
  );

  return response.data;
}

export async function getSuperAdminServiceCategoryDeletePreview(
  id: number | string,
): Promise<SuperAdminServiceCategoryDeletePreviewResponse> {
  const response = await axiosClient.get(
    `/superadmin/service-categories/${id}/delete-preview`,
  );

  return response.data;
}

export async function deleteSuperAdminServiceCategory(
  id: number | string,
): Promise<DeleteSuperAdminServiceCategoryResponse> {
  const response = await axiosClient.delete(
    `/superadmin/service-categories/${id}`,
    {
      data: {
        confirmar: true,
      },
    },
  );

  return response.data;
}
// =========================
// SERVICES
// =========================

export type SuperAdminService = {
  id: number;
  name: string;
  descripcion: string | null;
  categoria_id: number | null;
  categoria: SuperAdminServiceCategory | null;
  precio: number | string;
  clave_producto: string | null;
  clave_unidad: string | null;
  url_imagen: string | null;
  created_at: string | null;
  updated_at: string | null;
};

export type SuperAdminServiceResponse = {
  message: string;
  data: SuperAdminService;
};

export type DeleteSuperAdminServiceResponse = {
  message: string;
  data: {
    id: number;
    categoria_id: number | null;
  };
};

export type GetSuperAdminServicesParams = {
  page?: number;
  perPage?: number;
  search?: string;
  categoriaId?: number | string;
};

export async function getSuperAdminServices(
  params: GetSuperAdminServicesParams = {},
) {
  const {
    page = 1,
    perPage = 16,
    search,
    categoriaId,
  } = params;

  const response = await axiosClient.get(
    "/superadmin/services",
    {
      params: {
        page,
        per_page: perPage,
        search: search?.trim() || undefined,
        categoria_id:
          categoriaId !== undefined &&
          categoriaId !== null &&
          categoriaId !== "" &&
          categoriaId !== "todos"
            ? categoriaId
            : undefined,
      },
    },
  );

  return response.data;
}

export async function createSuperAdminService(
  data: FormData,
): Promise<SuperAdminServiceResponse> {
  const response = await axiosClient.post(
    "/superadmin/services",
    data,
  );

  return response.data;
}

export async function updateSuperAdminService(
  id: number | string,
  data: FormData,
): Promise<SuperAdminServiceResponse> {
  data.set("_method", "PUT");

  const response = await axiosClient.post(
    `/superadmin/services/${id}`,
    data,
  );

  return response.data;
}

export async function deleteSuperAdminService(
  id: number | string,
): Promise<DeleteSuperAdminServiceResponse> {
  const response = await axiosClient.delete(
    `/superadmin/services/${id}`,
  );

  return response.data;
}
// =========================
// PAYMENT METHODS
// =========================

export type SuperAdminPaymentMethod = {
  id: number;
  nombre: string;
  slug: string;
  descripcion: string | null;
  activo: boolean;
  historiales_count: number;
  created_at: string | null;
  updated_at: string | null;
};

export type SuperAdminPaymentMethodPayload = {
  nombre: string;
  descripcion?: string | null;
  activo?: boolean;
};

export type SuperAdminPaymentMethodsResponse = {
  message: string;
  data: SuperAdminPaymentMethod[];
};

export type SuperAdminPaymentMethodResponse = {
  message: string;
  data: SuperAdminPaymentMethod;
};

export async function getSuperAdminPaymentMethods(
  onlyActive = false,
): Promise<SuperAdminPaymentMethodsResponse> {
  const response = await axiosClient.get(
    "/superadmin/payment-methods",
    {
      params: {
        solo_activos: onlyActive
          ? 1
          : undefined,
      },
    },
  );

  return response.data;
}

export async function createSuperAdminPaymentMethod(
  data: SuperAdminPaymentMethodPayload,
): Promise<SuperAdminPaymentMethodResponse> {
  const response = await axiosClient.post(
    "/superadmin/payment-methods",
    {
      nombre: data.nombre.trim(),
      descripcion:
        data.descripcion?.trim() || null,
      activo:
        data.activo === undefined
          ? true
          : Boolean(data.activo),
    },
  );

  return response.data;
}

export async function updateSuperAdminPaymentMethod(
  id: number | string,
  data: Pick<
    SuperAdminPaymentMethodPayload,
    "nombre" | "descripcion"
  >,
): Promise<SuperAdminPaymentMethodResponse> {
  const response = await axiosClient.put(
    `/superadmin/payment-methods/${id}`,
    {
      nombre: data.nombre.trim(),
      descripcion:
        data.descripcion?.trim() || null,
    },
  );

  return response.data;
}

export async function updateSuperAdminPaymentMethodStatus(
  id: number | string,
  activo: boolean,
): Promise<SuperAdminPaymentMethodResponse> {
  const response = await axiosClient.patch(
    `/superadmin/payment-methods/${id}/status`,
    {
      activo,
    },
  );

  return response.data;
}

export async function deleteSuperAdminPaymentMethod(
  id: number | string,
): Promise<{ message: string }> {
  const response = await axiosClient.delete(
    `/superadmin/payment-methods/${id}`,
  );

  return response.data;
}

// =========================
// CLIENT HISTORY
// =========================

export type ClientHistoryPeriod =
  | "mes"
  | "anio";

export type ClientHistoryStatus =
  | "pendiente"
  | "pagado"
  | "cancelado"
  | "vencido"
  | "reembolsado";

export type ClientHistoryFacturacionStatus =
  | "disponible"
  | "facturado"
  | "vencido"
  | "no_disponible";

export type ClientHistoryClient = {
  id: number;
  name: string | null;
  apellidos: string | null;
  email: string | null;
  phone: string | null;
};

export type ClientHistoryProduct = {
  id: number;
  name: string;
  descripcion: string | null;
  categoria_id: number | null;
  precio: number | string;
  url_imagen: string | null;
};

export type ClientHistoryFactura = {
  registro_id: number;
  factura_taeconta_id: string | null;
  serie: string;
  folio: string | null;
  uuid: string | null;
  estatus: string;
  timbrado_at: string | null;
  documentos_disponibles: boolean;
};

export type ClientHistoryDetalle = {
  id: number;
  producto_id: number | null;
  producto_nombre: string;
  concepto: string | null;
  cantidad: number | string;
  precio_unitario: number | string;
  importe: number | string;
  orden: number;
};
export type ClientHistoryRecord = {
  detalles?: ClientHistoryDetalle[];
  cantidad_total_productos?: number | string;
  id: number;
  cliente_id: number;
  producto_id: number | null;
  metodo_pago_id: number;
  producto_nombre: string;
  tipo_producto: string | null;
  concepto: string | null;
  cantidad: number | string;
  precio_unitario: number | string;
  importe: number | string;

  /** Estado comercial del movimiento. */
  status: ClientHistoryStatus;

  fecha_operacion: string;
  folio: string | null;
  uuid_fiscal: string | null;
  observaciones: string | null;

  /** Comprobante administrativo generado por Laravel. */
  pdf_disponible: boolean;

  /** Documentos fiscales cargados manualmente. */
  factura_pdf_disponible: boolean;
  xml_disponible: boolean;
  documentos_manuales_disponibles: boolean;
  carga_manual_permitida: boolean;

  /** Estado fiscal derivado, independiente de status. */
  facturacion_status: ClientHistoryFacturacionStatus;
  facturacion_mensaje: string;
  puede_facturar: boolean;
  facturacion_vencida: boolean;
  facturacion_en_prorroga: boolean;
  periodo_facturacion_valido: boolean;

  /** Fechas calculadas con America/Mexico_City. */
  fecha_venta_facturacion: string | null;
  fin_mes_venta: string | null;
  inicio_prorroga_facturacion: string | null;
  fecha_limite_facturacion: string | null;
  fecha_cfdi_sugerida: string | null;
  horas_restantes_facturacion: number;

  /** CFDI timbrado mediante TaeConta. */
  documentos_fiscales_disponibles: boolean;
  factura: ClientHistoryFactura | null;

  cliente: ClientHistoryClient;
  producto: ClientHistoryProduct | null;
  metodo_pago: SuperAdminPaymentMethod;

  created_at: string | null;
  updated_at: string | null;
  deleted_at: string | null;
};

export type ClientHistorySummary = {
  registros: number;
  cantidad_total: number;
  importe_total: number;
  importe_pagado: number;
  importe_pendiente: number;
  importe_cancelado: number;
  importe_vencido: number;
  importe_reembolsado: number;
};

export type ClientHistoryMonthlySummary = {
  mes: number;
  nombre: string;
  registros: number;
  cantidad_total: number;
  importe_total: number;
};

export type ClientHistoryPagination = {
  current_page: number;
  data: ClientHistoryRecord[];
  first_page_url: string | null;
  from: number | null;
  last_page: number;
  last_page_url: string | null;
  links: Array<{
    url: string | null;
    label: string;
    active: boolean;
  }>;
  next_page_url: string | null;
  path: string;
  per_page: number;
  prev_page_url: string | null;
  to: number | null;
  total: number;
};

export type GetClientHistoryParams = {
  clienteId?: number | string;
  periodo?: ClientHistoryPeriod;
  anio?: number;
  mes?: number;
  status?: ClientHistoryStatus | "";
  search?: string;
  page?: number;
  perPage?: number;
};

export type GetClientHistoryResponse = {
  message: string;
  data: {
    periodo: {
      tipo: ClientHistoryPeriod;
      anio: number;
      mes: number | null;
    };
    summary: ClientHistorySummary;
    monthly_summary: ClientHistoryMonthlySummary[];
    records: ClientHistoryPagination;
  };
};

export type CreateClientHistoryPayload = {
  cliente_id: number;
  productos: {
    producto_id: number;
    cantidad: number;
    precio_unitario: number;
    concepto: string | null;
  }[];
  metodo_pago_id: number;
  concepto?: string | null;
  status: ClientHistoryStatus;
  fecha_operacion: string;
  folio?: string | null;
  uuid_fiscal?: string | null;
  observaciones?: string | null;
};

export type ClientHistoryRecordResponse = {
  message: string;
  data: ClientHistoryRecord;
};

export type ClientHistoryClientSearchItem = {
  id: number;
  name: string | null;
  apellidos: string | null;
  email: string | null;
  phone: string | null;
};

export type ClientHistoryProductSearchItem = {
  id: number;
  name: string;
  precio: number | string;
  descripcion: string | null;
  categoria_id: number | null;
  url_imagen: string | null;
};

export type ClientHistoryClientSearchResponse = {
  message: string;
  data: ClientHistoryClientSearchItem[];
};

export type ClientHistoryProductSearchResponse = {
  message: string;
  data: ClientHistoryProductSearchItem[];
};

export async function searchSuperAdminClientHistoryClients(
  query: string,
): Promise<ClientHistoryClientSearchResponse> {
  const q = query.trim();

  if (q.length < 3) {
    return {
      message: "Escribe al menos 3 caracteres.",
      data: [],
    };
  }

  const response = await axiosClient.get<ClientHistoryClientSearchResponse>(
    "/superadmin/client-history/search-clients",
    {
      params: {
        q,
      },
    },
  );

  return response.data;
}

export async function searchSuperAdminClientHistoryProducts(
  query: string,
): Promise<ClientHistoryProductSearchResponse> {
  const q = query.trim();

  if (q.length < 3) {
    return {
      message: "Escribe al menos 3 caracteres.",
      data: [],
    };
  }

  const response = await axiosClient.get<ClientHistoryProductSearchResponse>(
    "/superadmin/client-history/search-products",
    {
      params: {
        q,
      },
    },
  );

  return response.data;
}

export async function getSuperAdminClientHistory(
  params: GetClientHistoryParams = {},
): Promise<GetClientHistoryResponse> {
  const {
    clienteId,
    periodo = "mes",
    anio,
    mes,
    status,
    search,
    page = 1,
    perPage = 16,
  } = params;

  const response = await axiosClient.get<GetClientHistoryResponse>(
    "/superadmin/client-history",
    {
      params: {
        cliente_id:
          clienteId !== undefined &&
          clienteId !== null &&
          clienteId !== ""
            ? clienteId
            : undefined,
        periodo,
        anio,
        mes:
          periodo === "mes"
            ? mes
            : undefined,
        status: status || undefined,
        search: search?.trim() || undefined,
        page,
        per_page: perPage,
      },
    },
  );

  return response.data;
}

export async function createSuperAdminClientHistory(
  data: CreateClientHistoryPayload,
): Promise<ClientHistoryRecordResponse> {
  const response = await axiosClient.post<ClientHistoryRecordResponse>(
    "/superadmin/client-history",
    {
      ...data,
      concepto: data.concepto?.trim() || null,
      folio: data.folio?.trim() || null,
      uuid_fiscal: data.uuid_fiscal?.trim() || null,
      observaciones: data.observaciones?.trim() || null,
      productos: data.productos.map((producto) => ({
        ...producto,
        concepto: producto.concepto?.trim() || null,
      })),
    },
  );

  return response.data;
}

/** Confirma el pago de un movimiento pendiente mediante la ruta de Laravel. */
export async function markSuperAdminClientHistoryPaid(
  id: number,
  fechaPago?: string,
): Promise<ClientHistoryRecordResponse> {
  const response = await axiosClient.patch<ClientHistoryRecordResponse>(
    "/superadmin/historial-clientes/" + id + "/marcar-pagado",
    fechaPago ? { fecha_pago: fechaPago } : {},
  );
  return response.data;
}

export async function getSuperAdminClientHistoryById(
  id: number | string,
): Promise<ClientHistoryRecordResponse> {
  const response = await axiosClient.get<ClientHistoryRecordResponse>(
    `/superadmin/client-history/client-history/${id}`,
  );

  return response.data;
}

// =========================
// CLIENT HISTORY FILES
// =========================

function ensureBrowser(): void {
  if (
    typeof window === "undefined" ||
    typeof document === "undefined"
  ) {
    throw new Error(
      "Esta acción solo está disponible en el navegador.",
    );
  }
}

function downloadBlob(
  blob: Blob,
  fileName: string,
): void {
  ensureBrowser();

  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = fileName;

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.URL.revokeObjectURL(url);
}

/**
 * Muestra el comprobante administrativo generado por Laravel.
 * Este documento no es el CFDI de TaeConta.
 */
export async function viewSuperAdminClientHistoryPdf(
  id: number | string,
): Promise<Blob> {
  const response = await axiosClient.get<Blob>(
    `/superadmin/client-history/${id}/pdf/view`,
    {
      responseType: "blob",
      headers: {
        Accept: "application/pdf",
      },
    },
  );

  return response.data;
}

/**
 * Descarga el comprobante administrativo generado por Laravel.
 * El PDF fiscal de TaeConta se consulta desde taecontaTimbrado.service.ts.
 */
export async function downloadSuperAdminClientHistoryPdf(
  id: number | string,
  fileName?: string,
): Promise<void> {
  const response = await axiosClient.get<Blob>(
    `/superadmin/client-history/${id}/pdf/download`,
    {
      responseType: "blob",
      headers: {
        Accept: "application/pdf",
      },
    },
  );

  downloadBlob(
    response.data,
    fileName || `comprobante-historial-${id}.pdf`,
  );
}

/**
 * Carga manualmente el PDF fiscal de un movimiento pagado
 * que todavía no está timbrado mediante TaeConta.
 */
export async function uploadSuperAdminClientHistoryInvoicePdf(
  id: number | string,
  file: File,
): Promise<ClientHistoryRecordResponse> {
  const formData = new FormData();

  formData.append(
    "factura_pdf",
    file,
  );

  const response =
    await axiosClient.post<ClientHistoryRecordResponse>(
      `/superadmin/client-history/${id}/invoice-pdf`,
      formData,
    );

  return response.data;
}

/**
 * Muestra el PDF fiscal cargado manualmente.
 */
export async function viewSuperAdminClientHistoryInvoicePdf(
  id: number | string,
): Promise<Blob> {
  const response = await axiosClient.get<Blob>(
    `/superadmin/client-history/${id}/invoice-pdf/view`,
    {
      responseType: "blob",
      headers: {
        Accept: "application/pdf",
      },
    },
  );

  return response.data;
}

/**
 * Descarga el PDF fiscal cargado manualmente.
 */
export async function downloadSuperAdminClientHistoryInvoicePdf(
  id: number | string,
  fileName?: string,
): Promise<void> {
  const response = await axiosClient.get<Blob>(
    `/superadmin/client-history/${id}/invoice-pdf/download`,
    {
      responseType: "blob",
      headers: {
        Accept: "application/pdf",
      },
    },
  );

  downloadBlob(
    response.data,
    fileName || `factura-historial-${id}.pdf`,
  );
}

/**
 * Carga manualmente el XML fiscal de un movimiento pagado
 * que todavía no está timbrado mediante TaeConta.
 */
export async function uploadSuperAdminClientHistoryXml(
  id: number | string,
  file: File,
): Promise<ClientHistoryRecordResponse> {
  const formData = new FormData();

  formData.append(
    "factura_xml",
    file,
  );

  const response =
    await axiosClient.post<ClientHistoryRecordResponse>(
      `/superadmin/client-history/${id}/xml`,
      formData,
    );

  return response.data;
}

/**
 * Muestra el XML fiscal cargado manualmente.
 */
export async function viewSuperAdminClientHistoryXml(
  id: number | string,
): Promise<string> {
  const response = await axiosClient.get<string>(
    `/superadmin/client-history/${id}/xml/view`,
    {
      responseType: "text",
      transformResponse: [
        (data) => data,
      ],
      headers: {
        Accept:
          "application/xml,text/xml,text/plain",
      },
    },
  );

  return typeof response.data === "string"
    ? response.data
    : String(response.data ?? "");
}

/**
 * Descarga el XML fiscal cargado manualmente.
 */
export async function downloadSuperAdminClientHistoryXml(
  id: number | string,
  fileName?: string,
): Promise<void> {
  const response = await axiosClient.get<Blob>(
    `/superadmin/client-history/${id}/xml/download`,
    {
      responseType: "blob",
      headers: {
        Accept:
          "application/xml,text/xml",
      },
    },
  );

  downloadBlob(
    response.data,
    fileName || `factura-historial-${id}.xml`,
  );
}
export type UpdateClientHistoryPayload = Omit<CreateClientHistoryPayload, "productos" | "uuid_fiscal"> & { productos: (CreateClientHistoryPayload["productos"][number] & { id?: number })[] };
// api.php declara dos grupos client-history anidados.
const historyMutationUrl = (id: number) => `/superadmin/client-history/client-history/historial-clientes/${id}`;
export async function updateSuperAdminClientHistory(id: number, data: UpdateClientHistoryPayload): Promise<ClientHistoryRecordResponse> {
  return (await axiosClient.put<ClientHistoryRecordResponse>(historyMutationUrl(id), data)).data;
}
export async function deleteSuperAdminClientHistory(id: number): Promise<{ message: string }> {
  return (await axiosClient.delete<{ message: string }>(historyMutationUrl(id))).data;
}
