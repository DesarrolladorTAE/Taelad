import { canModifyMovement } from "./clientHistoryMutations";
import ClientHistoryMarkPaidDialog from "./ClientHistoryMarkPaidDialog";
import ClientHistoryProducts, { ProductLine, emptyProductLine, validProductLines } from "./ClientHistoryProducts";
import ClientHistoryProductDetails, { productLabel } from "./ClientHistoryProductDetails";
import FiscalProducts from "./FiscalProducts";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useRef,
} from "react";

import {
  Alert,
  Autocomplete,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  Grid,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Pagination,
  Paper,
  Select,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
} from "@mui/material";

import {
  alpha,
  useTheme,
} from "@mui/material/styles";

import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import {
  vs,
  vscDarkPlus,
} from "react-syntax-highlighter/dist/esm/styles/prism";

import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import AttachFileRoundedIcon from "@mui/icons-material/AttachFileRounded";
import CalendarMonthRoundedIcon from "@mui/icons-material/CalendarMonthRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import DescriptionRoundedIcon from "@mui/icons-material/DescriptionRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import ManageAccountsRoundedIcon from "@mui/icons-material/ManageAccountsRounded";
import PaymentsRoundedIcon from "@mui/icons-material/PaymentsRounded";
import PictureAsPdfRoundedIcon from "@mui/icons-material/PictureAsPdfRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import RequestQuoteRoundedIcon from "@mui/icons-material/RequestQuoteRounded";
import UploadFileRoundedIcon from "@mui/icons-material/UploadFileRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";

import {
  createSuperAdminClientHistory,
  updateSuperAdminClientHistory,
  deleteSuperAdminClientHistory,
  getSuperAdminClientHistoryById,
  createSuperAdminPaymentMethod,
  deleteSuperAdminPaymentMethod,
  downloadSuperAdminClientHistoryPdf,
  getSuperAdminClientHistory,
  getSuperAdminPaymentMethods,
  getSuperAdminUsers,
  searchSuperAdminClientHistoryClients,
  updateSuperAdminPaymentMethod,
  updateSuperAdminPaymentMethodStatus,
  uploadSuperAdminClientHistoryInvoicePdf,
  uploadSuperAdminClientHistoryXml,
  viewSuperAdminClientHistoryInvoicePdf,
  viewSuperAdminClientHistoryPdf,
  viewSuperAdminClientHistoryXml,
  type ClientHistoryClientSearchItem,
  type ClientHistoryMonthlySummary,
  type ClientHistoryRecord,
  type ClientHistoryStatus,
  type SuperAdminPaymentMethod,
} from "../../../../services/superadminService";

import {
  descargarFacturaPdfTaeconta,
  descargarFacturaXmlTaeconta,
  obtenerFacturaPdfTaeconta,
  obtenerFacturaXmlTaeconta,
  obtenerPrevisualizacionFacturaTaeconta,
  timbrarCompraTaeconta,
} from "../../../../services/taecontaTimbrado.service";

import {
  TaecontaFacturaPreviewResponse,
} from "../../../../types/taecontaTimbrado";

type Props = {
  systemName: string;
  onBack: () => void;
};

type UserOption =
  ClientHistoryClientSearchItem;

type HistoryFormState = {
  clienteId: string;
  metodoPagoId: string;
  concepto: string;
  status: ClientHistoryStatus | "";
  fechaOperacion: string;
  folio: string;
  uuidFiscal: string;
  observaciones: string;
};

type PaymentMethodFormState = {
  id: number | null;
  nombre: string;
  descripcion: string;
};

type PdfPreviewState = {
  title: string;
  fileName: string;
  url: string;
};

type XmlPreviewState = {
  recordId: number;
  title: string;
  fileName: string;
  content: string;
};

type FiscalDocumentTab = "pdf" | "xml";

type FiscalDocumentState = {
  record: ClientHistoryRecord;
  tab: FiscalDocumentTab;
  pdfUrl: string | null;
  xmlContent: string | null;
  loadingPdf: boolean;
  loadingXml: boolean;
  error: string | null;
};

type InvoiceFormState = {
  usoCfdi: string;
  formaPago: string;
};

type UsoCfdiOption = {
  codigo: string;
  nombre: string;
  aplicaFisica: boolean;
  aplicaMoral: boolean;
  regimenes?: string[];
};

const USOS_CFDI_FACTURA_INGRESO: UsoCfdiOption[] = [
  { codigo: "G01", nombre: "G01 - Adquisición de mercancías", aplicaFisica: true, aplicaMoral: true },
  { codigo: "G02", nombre: "G02 - Devoluciones, descuentos o bonificaciones", aplicaFisica: true, aplicaMoral: true },
  { codigo: "G03", nombre: "G03 - Gastos en general", aplicaFisica: true, aplicaMoral: true },
  { codigo: "I01", nombre: "I01 - Construcciones", aplicaFisica: true, aplicaMoral: true },
  { codigo: "I02", nombre: "I02 - Mobiliario y equipo de oficina por inversiones", aplicaFisica: true, aplicaMoral: true },
  { codigo: "I03", nombre: "I03 - Equipo de transporte", aplicaFisica: true, aplicaMoral: true },
  { codigo: "I04", nombre: "I04 - Equipo de cómputo y accesorios", aplicaFisica: true, aplicaMoral: true },
  { codigo: "I05", nombre: "I05 - Dados, troqueles, moldes, matrices y herramental", aplicaFisica: true, aplicaMoral: true },
  { codigo: "I06", nombre: "I06 - Comunicaciones telefónicas", aplicaFisica: true, aplicaMoral: true },
  { codigo: "I07", nombre: "I07 - Comunicaciones satelitales", aplicaFisica: true, aplicaMoral: true },
  { codigo: "I08", nombre: "I08 - Otra maquinaria y equipo", aplicaFisica: true, aplicaMoral: true },
  { codigo: "D01", nombre: "D01 - Honorarios médicos, dentales y hospitalarios", aplicaFisica: true, aplicaMoral: false },
  { codigo: "D02", nombre: "D02 - Gastos médicos por incapacidad o discapacidad", aplicaFisica: true, aplicaMoral: false },
  { codigo: "D03", nombre: "D03 - Gastos funerales", aplicaFisica: true, aplicaMoral: false },
  { codigo: "D04", nombre: "D04 - Donativos", aplicaFisica: true, aplicaMoral: false },
  { codigo: "D05", nombre: "D05 - Intereses reales por créditos hipotecarios", aplicaFisica: true, aplicaMoral: false },
  { codigo: "D06", nombre: "D06 - Aportaciones voluntarias al SAR", aplicaFisica: true, aplicaMoral: false },
  { codigo: "D07", nombre: "D07 - Primas por seguros de gastos médicos", aplicaFisica: true, aplicaMoral: false },
  { codigo: "D08", nombre: "D08 - Gastos de transportación escolar obligatoria", aplicaFisica: true, aplicaMoral: false },
  { codigo: "D09", nombre: "D09 - Depósitos para el ahorro, primas, etc.", aplicaFisica: true, aplicaMoral: false },
  { codigo: "D10", nombre: "D10 - Pagos por servicios educativos (colegiaturas)", aplicaFisica: true, aplicaMoral: false },
  { codigo: "S01", nombre: "S01 - Sin efectos fiscales", aplicaFisica: true, aplicaMoral: true },
];

const FORMAS_PAGO_PUE = [
  { codigo: "01", nombre: "01 - Efectivo" },
  { codigo: "02", nombre: "02 - Cheque nominativo" },
  { codigo: "03", nombre: "03 - Transferencia electrónica de fondos" },
  { codigo: "04", nombre: "04 - Tarjeta de crédito" },
  { codigo: "28", nombre: "28 - Tarjeta de débito" },
] as const;

const INITIAL_INVOICE_FORM: InvoiceFormState = {
  usoCfdi: "G03",
  formaPago: "03",
};

function normalizeUsoCfdi(value: string | null | undefined): string {
  const codigo = String(value ?? "").trim().toUpperCase();

  return USOS_CFDI_FACTURA_INGRESO.some(
    (uso) => uso.codigo === codigo,
  )
    ? codigo
    : "G03";
}

function normalizeFormaPagoPue(value: string | null | undefined): string {
  const codigo = String(value ?? "").trim();

  return FORMAS_PAGO_PUE.some(
    (forma) => forma.codigo === codigo,
  )
    ? codigo
    : "03";
}

const desktopActionIconSx =
  (
    tone:
      | "primary"
      | "error"
      | "warning"
      | "success"
      | "info",
  ) =>
  (theme: any) => ({
    width: 34,
    height: 34,
    borderRadius: 2.25,
    border: 0,
    color: theme.palette[tone].main,
    backgroundColor: alpha(
      theme.palette[tone].main,
      theme.palette.mode === "dark"
        ? 0.16
        : 0.09,
    ),
    transition: "0.18s ease",
    "&:hover": {
      backgroundColor: alpha(
        theme.palette[tone].main,
        theme.palette.mode === "dark"
          ? 0.26
          : 0.16,
      ),
      transform: "translateY(-1px)",
    },
  });

function statusDotColor(
  status: string,
): "success" | "error" | "warning" | "info" {
  const normalized = status.toLowerCase().trim();

  if (normalized === "facturado") {
    return "info";
  }

  if (normalized === "pagado") {
    return "success";
  }

  if (
    normalized === "cancelado" ||
    normalized === "rechazado" ||
    normalized === "vencido"
  ) {
    return "error";
  }

  if (normalized === "pendiente") {
    return "warning";
  }

  return "info";
}

function previewTimbradoConfirmado(
  preview: TaecontaFacturaPreviewResponse | null,
): boolean {
  const timbrado =
    preview?.data.timbrado;

  return Boolean(
    timbrado?.estatus === "timbrada" &&
      timbrado.uuid?.trim(),
  );
}

function previewTimbradoProcesando(
  preview: TaecontaFacturaPreviewResponse | null,
): boolean {
  return (
    preview?.data.timbrado?.estatus ===
    "procesando"
  );
}

function previewTimbradoRechazado(
  preview: TaecontaFacturaPreviewResponse | null,
): boolean {
  const estatus =
    preview?.data.timbrado?.estatus;

  return (
    estatus === "rechazado" ||
    estatus === "error"
  );
}

function recordIsFacturado(
  record: ClientHistoryRecord,
): boolean {
  const uuid =
    record.factura?.uuid?.trim() ||
    record.uuid_fiscal?.trim() ||
    "";

  return (
    uuid !== "" &&
    (
      record.facturacion_status === "facturado" ||
      record.factura?.estatus === "timbrada"
    )
  );
}

function recordHasTaecontaDocuments(
  record: ClientHistoryRecord,
): boolean {
  return Boolean(
    recordIsFacturado(record) &&
      (
        record.documentos_fiscales_disponibles ||
        record.factura?.documentos_disponibles
      ) &&
      record.factura?.factura_taeconta_id,
  );
}

function recordHasManualDocuments(
  record: ClientHistoryRecord,
): boolean {
  return Boolean(
    record.factura_pdf_disponible ||
      record.xml_disponible,
  );
}

function recordDisplayStatus(
  record: ClientHistoryRecord,
): string {
  if (recordIsFacturado(record)) {
    return "facturado";
  }

  if (record.facturacion_status === "vencido") {
    return "vencido";
  }

  return record.status;
}

function recordStatusLabel(
  record: ClientHistoryRecord,
): string {
  if (recordIsFacturado(record)) {
    return "Facturado";
  }

  if (record.facturacion_status === "vencido") {
    return "Plazo de facturación vencido";
  }

  return statusLabel(record.status);
}

function invoiceActionTitle(
  record: ClientHistoryRecord,
): string {
  if (recordIsFacturado(record)) {
    return recordHasTaecontaDocuments(record) ||
      recordHasManualDocuments(record)
      ? "Ver factura"
      : "La factura está registrada, pero no tiene documentos disponibles";
  }

  return record.puede_facturar
    ? "Facturar movimiento"
    : record.facturacion_mensaje ||
        "El movimiento no está disponible para facturación";
}

const STATUS_OPTIONS: Array<{
  value: ClientHistoryStatus;
  label: string;
}> = [
  {
    value: "pendiente",
    label: "Pendiente",
  },
  {
    value: "pagado",
    label: "Pagado",
  },
  {
    value: "cancelado",
    label: "Cancelado",
  },
  {
    value: "vencido",
    label: "Vencido",
  },
  {
    value: "reembolsado",
    label: "Reembolsado",
  },
];

const MONTH_OPTIONS = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const currencyFormatter =
  new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
  });

const dateFormatter =
  new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

function currentLocalDateTime(): string {
  const now = new Date();
  const offset =
    now.getTimezoneOffset() * 60_000;

  return new Date(
    now.getTime() - offset,
  )
    .toISOString()
    .slice(0, 16);
}

function toApiDateTime(
  value: string,
): string {
  if (!value) {
    return "";
  }

  return value.replace("T", " ") + ":00";
}

function asNumber(
  value: number | string | null | undefined,
): number {
  const parsed = Number(value);

  return Number.isFinite(parsed)
    ? parsed
    : 0;
}

function formatCurrency(
  value: number | string | null | undefined,
): string {
  return currencyFormatter.format(
    asNumber(value),
  );
}

function formatFiscalAmount(
  value: string | number | null | undefined,
): string {
  const amount = Number(value ?? 0);

  return new Intl.NumberFormat("es-MX", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(
    Number.isFinite(amount)
      ? amount
      : 0,
  );
}

function formatFiscalCurrency(
  value: string | number | null | undefined,
): string {
  return `$${formatFiscalAmount(value)} MXN`;
}

function formatDate(
  value: string | null | undefined,
): string {
  if (!value) {
    return "Sin fecha";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return dateFormatter.format(date);
}

function fullName(
  user: UserOption | null | undefined,
): string {
  if (!user) {
    return "Cliente no disponible";
  }

  const name = [
    user.name,
    user.apellidos,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return name || user.email || `Cliente ${user.id}`;
}

function extractRows<T>(
  response: unknown,
): T[] {
  const payload = response as {
    data?: unknown;
  };

  const first = payload?.data;

  if (Array.isArray(first)) {
    return first as T[];
  }

  if (
    first &&
    typeof first === "object"
  ) {
    const second = (
      first as {
        data?: unknown;
      }
    ).data;

    if (Array.isArray(second)) {
      return second as T[];
    }

    if (
      second &&
      typeof second === "object"
    ) {
      const third = (
        second as {
          data?: unknown;
        }
      ).data;

      if (Array.isArray(third)) {
        return third as T[];
      }
    }
  }

  return [];
}

function errorMessage(
  error: unknown,
  fallback: string,
): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error
  ) {
    const response = (
      error as {
        response?: {
          data?: {
            message?: string;
            errors?: Record<
              string,
              string[]
            >;
          };
        };
      }
    ).response;

    if (response?.data?.message) {
      return response.data.message;
    }

    const firstError =
      response?.data?.errors
        ? Object.values(
            response.data.errors,
          )[0]?.[0]
        : null;

    if (firstError) {
      return firstError;
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
}

function statusLabel(
  status: ClientHistoryStatus,
): string {
  return (
    STATUS_OPTIONS.find(
      (option) =>
        option.value === status,
    )?.label ?? status
  );
}

function statusColor(
  status: ClientHistoryStatus,
):
  | "default"
  | "success"
  | "warning"
  | "error"
  | "info" {
  switch (status) {
    case "pagado":
      return "success";

    case "pendiente":
      return "warning";

    case "cancelado":
      return "error";

    case "vencido":
      return "error";

    case "reembolsado":
      return "info";

    default:
      return "default";
  }
}

function buildPdfFileName(
  record: ClientHistoryRecord,
): string {
  const reference =
    record.folio?.trim() || record.id;

  return `comprobante-historial-${reference}.pdf`;
}

function buildInvoicePdfFileName(
  record: ClientHistoryRecord,
): string {
  const reference =
    record.folio?.trim() || record.id;

  return `factura-historial-${reference}.pdf`;
}

function buildXmlFileName(
  record: ClientHistoryRecord,
): string {
  const reference =
    record.folio?.trim() || record.id;

  return `factura-historial-${reference}.xml`;
}

function buildPdfViewerUrl(url: string): string {
  if (!url) {
    return "";
  }

  const cleanUrl = url.split("#")[0];

  return `${cleanUrl}#page=1&zoom=page-width&view=FitH&toolbar=1&navpanes=0`;
}

function formatXmlForDisplay(
  xmlContent: string,
): string {
  const normalized = xmlContent
    .replace(/^\uFEFF/, "")
    .trim();

  if (!normalized) {
    return "";
  }

  try {
    const parsed = new DOMParser()
      .parseFromString(
        normalized,
        "application/xml",
      );

    if (
      parsed.querySelector(
        "parsererror",
      )
    ) {
      return normalized;
    }

    const serialized =
      new XMLSerializer()
        .serializeToString(
          parsed,
        )
        .replace(/>\s*</g, "><")
        .replace(/(>)(<)(\/?)/g, "$1\n$2$3");

    let depth = 0;

    return serialized
      .split("\n")
      .map((line) => {
        const value = line.trim();

        if (!value) {
          return "";
        }

        const closesNode =
          /^<\//.test(value);

        const opensNode =
          /^<[^!?/][^>]*[^/]?>$/.test(
            value,
          ) &&
          !value.includes("</");

        if (closesNode) {
          depth = Math.max(
            0,
            depth - 1,
          );
        }

        const formatted =
          `${"  ".repeat(depth)}${value}`;

        if (opensNode) {
          depth += 1;
        }

        return formatted;
      })
      .filter(Boolean)
      .join("\n");
  } catch {
    return normalized;
  }
}

function emptyHistoryForm(): HistoryFormState {
  return {
    clienteId: "",
    metodoPagoId: "",
    concepto: "",
    status: "",
    fechaOperacion:
      currentLocalDateTime(),
    folio: "",
    uuidFiscal: "",
    observaciones: "",
  };
}

function emptyPaymentMethodForm(): PaymentMethodFormState {
  return {
    id: null,
    nombre: "",
    descripcion: "",
  };
}

function SummaryCard({
  title,
  value,
  detail,
  icon,
}: {
  title: string;
  value: string;
  detail?: string;
  icon: React.ReactNode;
}) {
  return (
    <Card
      elevation={0}
      sx={{
        height: "100%",
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 3,
      }}
    >
      <CardContent>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="flex-start"
          spacing={2}
        >
          <Box>
            <Typography
              variant="body2"
              color="text.secondary"
              fontWeight={700}
            >
              {title}
            </Typography>

            <Typography
              variant="h5"
              fontWeight={900}
              mt={0.75}
            >
              {value}
            </Typography>

            {detail ? (
              <Typography
                variant="caption"
                color="text.secondary"
              >
                {detail}
              </Typography>
            ) : null}
          </Box>

          <Avatar
            sx={{
              bgcolor: "action.hover",
              color: "primary.main",
            }}
          >
            {icon}
          </Avatar>
        </Stack>
      </CardContent>
    </Card>
  );
}

function EmptyState() {
  return (
    <Paper
      variant="outlined"
      sx={{
        p: 5,
        borderRadius: 3,
        textAlign: "center",
      }}
    >
      <Avatar
        sx={{
          width: 58,
          height: 58,
          mx: "auto",
          mb: 2,
          bgcolor: "action.hover",
          color: "text.secondary",
        }}
      >
        <HistoryRoundedIcon />
      </Avatar>

      <Typography
        variant="h6"
        fontWeight={900}
      >
        No hay movimientos
      </Typography>

      <Typography
        color="text.secondary"
        mt={0.75}
      >
        No se encontraron registros con
        los filtros seleccionados.
      </Typography>
    </Paper>
  );
}

export default function ClientHistoryPage({
  systemName,
  onBack,
}: Props) {
  const theme = useTheme();

  const isMobile =
    useMediaQuery(
      theme.breakpoints.down("sm"),
    );

  const now = new Date();

  const [periodo, setPeriodo] =
    useState<"mes" | "anio">("mes");

  const [anio, setAnio] = useState(
    now.getFullYear(),
  );

  const [mes, setMes] = useState(
    now.getMonth() + 1,
  );

  const [clienteId, setClienteId] =
    useState("");

  const [status, setStatus] =
    useState<ClientHistoryStatus | "">(
      "",
    );

  const [searchInput, setSearchInput] =
    useState("");

  const [search, setSearch] =
    useState("");

  const [page, setPage] = useState(1);

  const [records, setRecords] =
    useState<ClientHistoryRecord[]>([]);

  const [
    monthlySummary,
    setMonthlySummary,
  ] = useState<
    ClientHistoryMonthlySummary[]
  >([]);

  const [summary, setSummary] =
    useState({
      registros: 0,
      cantidad_total: 0,
      importe_total: 0,
      importe_pagado: 0,
      importe_pendiente: 0,
      importe_cancelado: 0,
      importe_vencido: 0,
      importe_reembolsado: 0,
    });

  const [lastPage, setLastPage] =
    useState(1);

  const [total, setTotal] =
    useState(0);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [catalogLoading, setCatalogLoading] =
    useState(true);

  const [users, setUsers] =
    useState<UserOption[]>([]);

  const [
    paymentMethods,
    setPaymentMethods,
  ] = useState<SuperAdminPaymentMethod[]>(
    [],
  );

  const [productLines, setProductLines] = useState<ProductLine[]>(() => [emptyProductLine()]);
  const savingRef = useRef(false);
  const [editingRecord, setEditingRecord] = useState<ClientHistoryRecord | null>(null);
  const editLoadingRef = useRef(false);
  const [editLoading, setEditLoading] = useState(false);
  const [deleteRecord, setDeleteRecord] = useState<ClientHistoryRecord | null>(null);
  const [deleteSaving, setDeleteSaving] = useState(false);
  const deletingRef = useRef(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [createOpen, setCreateOpen] =
    useState(false);

  const [createSaving, setCreateSaving] =
    useState(false);

  const [createError, setCreateError] =
    useState<string | null>(null);

  const [fieldHelpOpen, setFieldHelpOpen] =
    useState(false);

  const [clientSearchInput, setClientSearchInput] =
    useState("");

  const [clientOptions, setClientOptions] =
    useState<UserOption[]>([]);

  const [clientSearchLoading, setClientSearchLoading] =
    useState(false);

  const [clientAutocompleteOpen, setClientAutocompleteOpen] =
    useState(false);

  const [selectedClient, setSelectedClient] =
    useState<UserOption | null>(null);

  const [form, setForm] =
    useState<HistoryFormState>(
      emptyHistoryForm(),
    );

  const [paymentRecord, setPaymentRecord] = useState<ClientHistoryRecord | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState<string | null>(null);

  const [detail, setDetail] =
    useState<ClientHistoryRecord | null>(
      null,
    );

  const [
    paymentMethodsOpen,
    setPaymentMethodsOpen,
  ] = useState(false);

  const [
    paymentMethodForm,
    setPaymentMethodForm,
  ] = useState<PaymentMethodFormState>(
    emptyPaymentMethodForm(),
  );

  const [
    paymentMethodSaving,
    setPaymentMethodSaving,
  ] = useState(false);

  const [
    paymentMethodError,
    setPaymentMethodError,
  ] = useState<string | null>(null);

  const [
    activeFileAction,
    setActiveFileAction,
  ] = useState<string | null>(null);

  const [pdfPreview, setPdfPreview] =
    useState<PdfPreviewState | null>(null);

  const [xmlPreview, setXmlPreview] =
    useState<XmlPreviewState | null>(null);

  const [fiscalDocument, setFiscalDocument] =
    useState<FiscalDocumentState | null>(null);

  const [invoiceRecord, setInvoiceRecord] =
    useState<ClientHistoryRecord | null>(null);

  const [invoicePreview, setInvoicePreview] =
    useState<TaecontaFacturaPreviewResponse | null>(null);

  const [invoicePreviewLoading, setInvoicePreviewLoading] =
    useState(false);

  const [invoiceSubmitting, setInvoiceSubmitting] =
    useState(false);

  const [invoiceError, setInvoiceError] =
    useState<string | null>(null);

  const [invoiceSuccess, setInvoiceSuccess] =
    useState<string | null>(null);

  const [invoiceForm, setInvoiceForm] =
    useState<InvoiceFormState>(
      INITIAL_INVOICE_FORM,
    );

  const yearOptions = useMemo(() => {
    const current = new Date().getFullYear();

    return Array.from(
      {
        length: 8,
      },
      (_, index) => current - index,
    );
  }, []);

  const activePaymentMethods =
    useMemo(
      () =>
        paymentMethods.filter(
          (method) => method.activo,
        ),
      [paymentMethods],
    );

  const invoiceUsoCfdiOptions =
    USOS_CFDI_FACTURA_INGRESO;

  const invoiceSelectMenuProps =
    useMemo(
      () => ({
        PaperProps: {
          sx: {
            mt: 0.5,
            width: isMobile
              ? "calc(100vw - 32px)"
              : 360,
            maxWidth: isMobile
              ? "calc(100vw - 32px)"
              : 360,
            maxHeight: isMobile
              ? 240
              : 280,
            borderRadius: 2,
            overflowY: "auto",
            "& .MuiMenuItem-root": {
              minHeight: isMobile
                ? 40
                : 34,
              px: 1.5,
              py: isMobile
                ? 0.75
                : 0.5,
              fontSize: isMobile
                ? "0.88rem"
                : "0.82rem",
              lineHeight: 1.25,
              whiteSpace: "normal",
            },
          },
        },
        MenuListProps: {
          dense: true,
          sx: {
            py: 0.5,
          },
        },
        anchorOrigin: {
          vertical: "bottom" as const,
          horizontal: "left" as const,
        },
        transformOrigin: {
          vertical: "top" as const,
          horizontal: "left" as const,
        },
      }),
      [isMobile],
    );

  const loadCatalogs =
    useCallback(async () => {
      setCatalogLoading(true);

      try {
        const [
          usersResponse,
          methodsResponse,
        ] = await Promise.all([
          getSuperAdminUsers({
            page: 1,
            perPage: 100,
          }),
          getSuperAdminPaymentMethods(),
        ]);

        setUsers(
          extractRows<UserOption>(
            usersResponse,
          ),
        );

        setPaymentMethods(
          methodsResponse.data ?? [],
        );
      } catch (catalogError) {
        setError(
          errorMessage(
            catalogError,
            "No fue posible cargar los catálogos.",
          ),
        );
      } finally {
        setCatalogLoading(false);
      }
    }, []);

  const loadHistory =
    useCallback(async () => {
      setLoading(true);
      setError(null);

      try {
        const response =
          await getSuperAdminClientHistory({
            clienteId:
              clienteId || undefined,
            periodo,
            anio,
            mes:
              periodo === "mes"
                ? mes
                : undefined,
            status,
            search,
            page,
            perPage: 16,
          });

        setRecords(
          response.data.records.data ?? [],
        );

        setSummary(
          response.data.summary,
        );

        setMonthlySummary(
          response.data.monthly_summary ??
            [],
        );

        setLastPage(
          response.data.records.last_page ??
            1,
        );

        setTotal(
          response.data.records.total ?? 0,
        );
      } catch (historyError) {
        setRecords([]);
        setMonthlySummary([]);
        setError(
          errorMessage(
            historyError,
            "No fue posible consultar el historial.",
          ),
        );
      } finally {
        setLoading(false);
      }
    }, [
      anio,
      clienteId,
      mes,
      page,
      periodo,
      search,
      status,
    ]);

  useEffect(() => {
    void loadCatalogs();
  }, [loadCatalogs]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    setPage(1);
  }, [
    anio,
    clienteId,
    mes,
    periodo,
    search,
    status,
  ]);

  useEffect(() => {
    if (!createOpen) {
      return;
    }

    const term =
      clientSearchInput.trim();

    if (
      selectedClient &&
      term === fullName(selectedClient)
    ) {
      return;
    }

    if (term.length < 3) {
      setClientOptions([]);
      setClientSearchLoading(false);
      return;
    }

    let active = true;

    const timer = window.setTimeout(
      async () => {
        try {
          setClientSearchLoading(true);

          const response =
            await searchSuperAdminClientHistoryClients(
              term,
            );

          if (!active) {
            return;
          }

          setClientOptions(
            response.data ?? [],
          );
        } catch (searchError) {
          if (!active) {
            return;
          }

          setClientOptions([]);
          setCreateError(
            errorMessage(
              searchError,
              "No fue posible buscar clientes.",
            ),
          );
        } finally {
          if (active) {
            setClientSearchLoading(false);
          }
        }
      },
      450,
    );

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [
    clientSearchInput,
    createOpen,
    selectedClient,
  ]);


  useEffect(() => {
    return () => {
      if (pdfPreview?.url) {
        window.URL.revokeObjectURL(
          pdfPreview.url,
        );
      }
    };
  }, [pdfPreview]);

  useEffect(() => {
    return () => {
      if (fiscalDocument?.pdfUrl) {
        window.URL.revokeObjectURL(
          fiscalDocument.pdfUrl,
        );
      }
    };
  }, [fiscalDocument?.pdfUrl]);

  function openCreateDialog() {
    setEditingRecord(null);
    setFormErrors({});
    setProductLines([emptyProductLine()]);
    setCreateError(null);
    setSelectedClient(null);
    setClientSearchInput("");
    setClientOptions([]);
    setClientSearchLoading(false);
    setClientAutocompleteOpen(false);

    const next =
      emptyHistoryForm();

    setForm(next);
    setCreateOpen(true);
  }

  async function openEditDialog(record: ClientHistoryRecord) {
    if (editLoadingRef.current || !canModifyMovement(record)) return;
    editLoadingRef.current = true; setEditLoading(true);
    try {
      const { data: current } = await getSuperAdminClientHistoryById(record.id);
      if (!canModifyMovement(current)) { setError("El movimiento ya no permite edici?n por su estado o referencias fiscales."); return; }
      setEditingRecord(current); setCreateError(null); setFormErrors({});
      const client = { ...current.cliente, id: current.cliente_id, phone: null };
      setSelectedClient(client); setClientOptions([client]); setClientSearchInput(fullName(client));
      setForm({ clienteId: String(current.cliente_id), metodoPagoId: String(current.metodo_pago_id), concepto: current.concepto ?? "", status: current.status,
        fechaOperacion: current.fecha_operacion.replace(" ", "T").slice(0, 16), folio: current.folio ?? "", observaciones: current.observaciones ?? "", uuidFiscal: "" });
      const details = current.detalles?.length ? current.detalles : [{ id: undefined, producto_id: current.producto_id, producto_nombre: current.producto_nombre, concepto: null, cantidad: current.cantidad, precio_unitario: current.precio_unitario }];
      setProductLines(details.map(item => ({ ...emptyProductLine(), detailId: item.id, product: item.producto_id ? { id: item.producto_id, name: item.producto_nombre, precio: item.precio_unitario, descripcion: null, categoria_id: null, url_imagen: null } : null, concept: item.concepto ?? "", quantity: String(item.cantidad), price: Number(item.precio_unitario).toFixed(2) })));
      setCreateOpen(true);
    } catch (err) { setError(errorMessage(err, "No fue posible cargar el movimiento.")); }
    finally { editLoadingRef.current = false; setEditLoading(false); }
  }
  async function handleDelete() {
    if (!deleteRecord || deletingRef.current) return;
    deletingRef.current = true; setDeleteSaving(true); setDeleteError(null);
    try {
      const response = await deleteSuperAdminClientHistory(deleteRecord.id);
      setDeleteRecord(null); setPaymentSuccess(response.message);
      if (detail?.id === deleteRecord.id) setDetail(null);
      if (records.length === 1 && page > 1) setPage(page - 1); else await loadHistory();
    } catch (err) { setDeleteError(errorMessage(err, "No fue posible eliminar el movimiento.")); }
    finally { deletingRef.current = false; setDeleteSaving(false); }
  }
  function renderMutationActions(record: ClientHistoryRecord) {
    const allowed = canModifyMovement(record);
    const reason = "Solo movimientos pendientes o pagados sin referencias fiscales";
    return <>
      <Tooltip title={allowed ? "Editar movimiento" : reason}><span><IconButton size="small" aria-label="Editar movimiento" disabled={!allowed || editLoading} onClick={() => void openEditDialog(record)} sx={desktopActionIconSx("primary")}><EditRoundedIcon fontSize="small" /></IconButton></span></Tooltip>
      <Tooltip title={allowed ? "Eliminar movimiento" : reason}><span><IconButton size="small" aria-label="Eliminar movimiento" disabled={!allowed} onClick={() => { setDeleteError(null); setDeleteRecord(record); }} sx={desktopActionIconSx("error")}><DeleteOutlineRoundedIcon fontSize="small" /></IconButton></span></Tooltip>
    </>;
  }
  async function handleCreate() {
    if (savingRef.current) return;
    const errors: Record<string, string> = {};
    if (!form.clienteId) errors.cliente_id = "Selecciona un cliente.";
    if (!form.metodoPagoId) errors.metodo_pago_id = "Selecciona un m?todo de pago.";
    if (!form.fechaOperacion || !Number.isFinite(Date.parse(form.fechaOperacion))) errors.fecha_operacion = "Ingresa una fecha v?lida.";
    if (!form.status || (editingRecord && !["pendiente", "pagado"].includes(form.status))) errors.status = "Selecciona un estado permitido.";
    setFormErrors(errors);
    if (Object.keys(errors).length) return;
    setCreateError(null);

    if (
      !form.clienteId ||
      !form.metodoPagoId ||
      !form.status
    ) {
      setCreateError(
        "Selecciona cliente, producto, método de pago y estatus.",
      );

      return;
    }

    if (!validProductLines(productLines)) {
      setCreateError("Completa los productos: cantidad mayor que cero y precio no negativo con hasta dos decimales.");
      return;
    }
    savingRef.current = true;
    setCreateSaving(true);

    try {
      const payload = {
        cliente_id: Number(
          form.clienteId,
        ),
        productos: productLines.map((line) => ({
          ...(editingRecord && line.detailId !== undefined ? { id: line.detailId } : {}),
          producto_id: line.product!.id, cantidad: Number(line.quantity),
          precio_unitario: Number(line.price), concepto: line.concept.trim() || null,
        })),
        metodo_pago_id: Number(
          form.metodoPagoId,
        ),
        concepto:
          form.concepto || null,
        status:
          form.status as ClientHistoryStatus,
        fecha_operacion:
          toApiDateTime(
            form.fechaOperacion,
          ),
        folio: form.folio || null,
        uuid_fiscal:
          form.uuidFiscal || null,
        observaciones:
          form.observaciones || null,
      };
      const { uuid_fiscal, ...updatePayload } = payload;
      const response = editingRecord ? await updateSuperAdminClientHistory(editingRecord.id, updatePayload) : await createSuperAdminClientHistory(payload);
      if (editingRecord && detail?.id === editingRecord.id) setDetail(response.data);
      setPaymentSuccess(response.message);
      setCreateOpen(false);
      if (!editingRecord) setPage(1);

      await loadHistory();
    } catch (createHistoryError) {
      const errors = (createHistoryError as { response?: { data?: { errors?: Record<string, string[]> } } }).response?.data?.errors;
      if (errors) setFormErrors(Object.fromEntries(Object.entries(errors).map(([key, values]) => [key, values.join(" ")])));
      setCreateError(
        errorMessage(
          createHistoryError,
          "No fue posible registrar el movimiento.",
        ),
      );
    } finally {
      savingRef.current = false;
      setCreateSaving(false);
    }
  }

  async function executeFileAction(
    actionKey: string,
    action: () => Promise<void>,
  ) {
    setActiveFileAction(actionKey);
    setError(null);

    try {
      await action();
    } catch (fileError) {
      setError(
        errorMessage(
          fileError,
          "No fue posible procesar el archivo.",
        ),
      );
    } finally {
      setActiveFileAction(null);
    }
  }

  async function showPdfInModal(
    actionKey: string,
    title: string,
    fileName: string,
    loader: () => Promise<Blob>,
  ) {
    setActiveFileAction(actionKey);
    setError(null);

    try {
      const blob = await loader();
      const pdfBlob =
        blob.type === "application/pdf"
          ? blob
          : new Blob([blob], {
              type: "application/pdf",
            });

      const url =
        window.URL.createObjectURL(
          pdfBlob,
        );

      setPdfPreview({
        title,
        fileName,
        url,
      });
    } catch (fileError) {
      setError(
        errorMessage(
          fileError,
          "No fue posible mostrar el PDF.",
        ),
      );
    } finally {
      setActiveFileAction(null);
    }
  }

  async function showManualXmlInModal(
    record: ClientHistoryRecord,
  ) {
    const actionKey = `xml-view-${record.id}`;

    setActiveFileAction(actionKey);
    setError(null);

    try {
      const content =
        await viewSuperAdminClientHistoryXml(
          record.id,
        );

      setXmlPreview({
        recordId: record.id,
        title: `XML ${record.folio ?? record.id}`,
        fileName: buildXmlFileName(record),
        content,
      });
    } catch (fileError) {
      setError(
        errorMessage(
          fileError,
          "No fue posible mostrar el XML.",
        ),
      );
    } finally {
      setActiveFileAction(null);
    }
  }

  async function handleInvoicePdfUpload(
    record: ClientHistoryRecord,
    file: File | null,
  ) {
    if (!file) {
      return;
    }

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      setError("Selecciona un archivo PDF válido.");
      return;
    }

    await executeFileAction(
      `invoice-pdf-upload-${record.id}`,
      async () => {
        await uploadSuperAdminClientHistoryInvoicePdf(
          record.id,
          file,
        );

        await loadHistory();
      },
    );
  }

  async function handleXmlUpload(
    record: ClientHistoryRecord,
    file: File | null,
  ) {
    if (!file) {
      return;
    }

    const isXml =
      file.type === "application/xml" ||
      file.type === "text/xml" ||
      file.type === "text/plain" ||
      file.name.toLowerCase().endsWith(".xml");

    if (!isXml) {
      setError("Selecciona un archivo XML válido.");
      return;
    }

    await executeFileAction(
      `xml-upload-${record.id}`,
      async () => {
        await uploadSuperAdminClientHistoryXml(
          record.id,
          file,
        );

        await loadHistory();
      },
    );
  }

  function openAvailableInvoice(
    record: ClientHistoryRecord,
  ) {
    if (recordHasTaecontaDocuments(record)) {
      void openFiscalDocumentDialog(record);
      return;
    }

    if (record.factura_pdf_disponible) {
      void showPdfInModal(
        `invoice-pdf-view-${record.id}`,
        `Factura ${record.folio ?? record.id}`,
        buildInvoicePdfFileName(record),
        () =>
          viewSuperAdminClientHistoryInvoicePdf(
            record.id,
          ),
      );
      return;
    }

    if (record.xml_disponible) {
      void showManualXmlInModal(record);
      return;
    }

    setError(
      "La factura está registrada, pero no tiene documentos disponibles.",
    );
  }

  function renderMarkPaidAction(record: ClientHistoryRecord) {
    if (record.status !== "pendiente") return null;
    const validAmount = Number.isFinite(Number(record.importe)) && Number(record.importe) > 0;
    return <Tooltip title={validAmount ? "Marcar como pagado" : "El importe debe ser mayor que cero"} arrow>
      <span><IconButton size="small" aria-label="Marcar como pagado" disabled={!validAmount} onClick={() => { setPaymentSuccess(null); setPaymentRecord(record); }} sx={desktopActionIconSx("success")}><PaymentsRoundedIcon fontSize="small" /></IconButton></span>
    </Tooltip>;
  }

  function renderInvoiceActions(
    record: ClientHistoryRecord,
  ) {
    const facturado = recordIsFacturado(record);

    const tieneDocumentos =
      recordHasTaecontaDocuments(record) ||
      recordHasManualDocuments(record);

    const cargaManualPermitida =
      !facturado &&
      Boolean(
        record.carga_manual_permitida ??
          record.status === "pagado",
      );

    if (facturado) {
      return (
        <Tooltip
          title={invoiceActionTitle(record)}
          arrow
        >
          <span>
            <IconButton
              size="small"
              disabled={!tieneDocumentos}
              onClick={() =>
                openAvailableInvoice(record)
              }
              sx={desktopActionIconSx("info")}
            >
              <ReceiptLongRoundedIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
      );
    }

    return (
      <>
        <Tooltip
          title={invoiceActionTitle(record)}
          arrow
        >
          <span>
            <IconButton
              size="small"
              disabled={!record.puede_facturar}
              onClick={() =>
                void openInvoiceDialog(record)
              }
              sx={desktopActionIconSx(
                record.facturacion_vencida
                  ? "error"
                  : "info",
              )}
            >
              <RequestQuoteRoundedIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>

        {record.factura_pdf_disponible ? (
          <Tooltip title="Ver factura PDF" arrow>
            <span>
              <IconButton
                size="small"
                disabled={
                  activeFileAction ===
                  `invoice-pdf-view-${record.id}`
                }
                onClick={() =>
                  void showPdfInModal(
                    `invoice-pdf-view-${record.id}`,
                    `Factura ${record.folio ?? record.id}`,
                    buildInvoicePdfFileName(record),
                    () =>
                      viewSuperAdminClientHistoryInvoicePdf(
                        record.id,
                      ),
                  )
                }
                sx={desktopActionIconSx("warning")}
              >
                <ReceiptLongRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        ) : cargaManualPermitida ? (
          <Tooltip title="Subir factura PDF" arrow>
            <IconButton
              component="label"
              size="small"
              disabled={
                activeFileAction ===
                `invoice-pdf-upload-${record.id}`
              }
              sx={desktopActionIconSx("warning")}
            >
              <UploadFileRoundedIcon fontSize="small" />

              <input
                hidden
                type="file"
                accept=".pdf,application/pdf"
                onChange={(event) => {
                  const file =
                    event.target.files?.[0] ?? null;

                  void handleInvoicePdfUpload(
                    record,
                    file,
                  );

                  event.target.value = "";
                }}
              />
            </IconButton>
          </Tooltip>
        ) : null}

        {record.xml_disponible ? (
          <Tooltip title="Ver XML" arrow>
            <span>
              <IconButton
                size="small"
                disabled={
                  activeFileAction ===
                  `xml-view-${record.id}`
                }
                onClick={() =>
                  void showManualXmlInModal(record)
                }
                sx={desktopActionIconSx("success")}
              >
                <DescriptionRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        ) : cargaManualPermitida ? (
          <Tooltip title="Subir XML" arrow>
            <IconButton
              component="label"
              size="small"
              disabled={
                activeFileAction ===
                `xml-upload-${record.id}`
              }
              sx={desktopActionIconSx("success")}
            >
              <AttachFileRoundedIcon fontSize="small" />

              <input
                hidden
                type="file"
                accept=".xml,application/xml,text/xml,text/plain"
                onChange={(event) => {
                  const file =
                    event.target.files?.[0] ?? null;

                  void handleXmlUpload(
                    record,
                    file,
                  );

                  event.target.value = "";
                }}
              />
            </IconButton>
          </Tooltip>
        ) : null}
      </>
    );
  }

  function closeFiscalDocumentDialog() {
    setFiscalDocument((current) => {
      if (current?.pdfUrl) {
        window.URL.revokeObjectURL(
          current.pdfUrl,
        );
      }

      return null;
    });
  }

  async function loadFiscalPdf(
    record: ClientHistoryRecord,
  ) {
    setFiscalDocument((current) =>
      current
        ? {
            ...current,
            loadingPdf: true,
            error: null,
          }
        : current,
    );

    try {
      const blob = await obtenerFacturaPdfTaeconta(
        record.id,
      );

      const pdfUrl = window.URL.createObjectURL(
        blob.type === "application/pdf"
          ? blob
          : new Blob([blob], {
              type: "application/pdf",
            }),
      );

      setFiscalDocument((current) => {
        if (!current || current.record.id !== record.id) {
          window.URL.revokeObjectURL(pdfUrl);
          return current;
        }

        if (current.pdfUrl) {
          window.URL.revokeObjectURL(
            current.pdfUrl,
          );
        }

        return {
          ...current,
          pdfUrl,
          loadingPdf: false,
        };
      });
    } catch (documentError) {
      setFiscalDocument((current) =>
        current && current.record.id === record.id
          ? {
              ...current,
              loadingPdf: false,
              error: errorMessage(
                documentError,
                "No fue posible mostrar el PDF de la factura.",
              ),
            }
          : current,
      );
    }
  }

  async function loadFiscalXml(
    record: ClientHistoryRecord,
  ) {
    setFiscalDocument((current) =>
      current
        ? {
            ...current,
            loadingXml: true,
            error: null,
          }
        : current,
    );

    try {
      const xmlContent =
        await obtenerFacturaXmlTaeconta(
          record.id,
        );

      setFiscalDocument((current) =>
        current && current.record.id === record.id
          ? {
              ...current,
              xmlContent,
              loadingXml: false,
            }
          : current,
      );
    } catch (documentError) {
      setFiscalDocument((current) =>
        current && current.record.id === record.id
          ? {
              ...current,
              loadingXml: false,
              error: errorMessage(
                documentError,
                "No fue posible mostrar el XML de la factura.",
              ),
            }
          : current,
      );
    }
  }

  async function openFiscalDocumentDialog(
    record: ClientHistoryRecord,
  ) {
    if (
      !recordIsFacturado(record) ||
      !recordHasTaecontaDocuments(record)
    ) {
      setError(
        record.facturacion_mensaje ||
          "La factura no tiene documentos fiscales disponibles.",
      );
      return;
    }

    setFiscalDocument((current) => {
      if (current?.pdfUrl) {
        window.URL.revokeObjectURL(
          current.pdfUrl,
        );
      }

      return {
        record,
        tab: "pdf",
        pdfUrl: null,
        xmlContent: null,
        loadingPdf: true,
        loadingXml: false,
        error: null,
      };
    });

    try {
      const blob = await obtenerFacturaPdfTaeconta(
        record.id,
      );

      const pdfUrl = window.URL.createObjectURL(
        blob.type === "application/pdf"
          ? blob
          : new Blob([blob], {
              type: "application/pdf",
            }),
      );

      setFiscalDocument((current) => {
        if (!current || current.record.id !== record.id) {
          window.URL.revokeObjectURL(pdfUrl);
          return current;
        }

        return {
          ...current,
          pdfUrl,
          loadingPdf: false,
        };
      });
    } catch (documentError) {
      setFiscalDocument((current) =>
        current && current.record.id === record.id
          ? {
              ...current,
              loadingPdf: false,
              error: errorMessage(
                documentError,
                "No fue posible mostrar la factura.",
              ),
            }
          : current,
      );
    }
  }

  async function downloadCurrentFiscalPdf() {
    const record = fiscalDocument?.record;

    if (
      !record ||
      fiscalDocument?.loadingPdf
    ) {
      return;
    }

    await executeFileAction(
      `taeconta-pdf-download-${record.id}`,
      async () => {
        await descargarFacturaPdfTaeconta(
          record.id,
        );
      },
    );
  }

  async function downloadCurrentFiscalXml() {
    const record = fiscalDocument?.record;

    if (
      !record ||
      fiscalDocument?.loadingXml
    ) {
      return;
    }

    await executeFileAction(
      `taeconta-xml-download-${record.id}`,
      async () => {
        await descargarFacturaXmlTaeconta(
          record.id,
        );
      },
    );
  }

  async function handleFiscalDocumentTabChange(
    tab: FiscalDocumentTab,
  ) {
    const current = fiscalDocument;

    if (!current) {
      return;
    }

    setFiscalDocument({
      ...current,
      tab,
      error: null,
    });

    if (
      tab === "pdf" &&
      !current.pdfUrl &&
      !current.loadingPdf
    ) {
      await loadFiscalPdf(current.record);
    }

    if (
      tab === "xml" &&
      current.xmlContent === null &&
      !current.loadingXml
    ) {
      await loadFiscalXml(current.record);
    }
  }

  function openNewPaymentMethod() {
    setPaymentMethodError(null);
    setPaymentMethodForm(
      emptyPaymentMethodForm(),
    );
  }

  function openEditPaymentMethod(
    method: SuperAdminPaymentMethod,
  ) {
    setPaymentMethodError(null);
    setPaymentMethodForm({
      id: method.id,
      nombre: method.nombre,
      descripcion:
        method.descripcion ?? "",
    });
  }

  async function savePaymentMethod() {
    if (
      !paymentMethodForm.nombre.trim()
    ) {
      setPaymentMethodError(
        "El nombre es obligatorio.",
      );

      return;
    }

    setPaymentMethodSaving(true);
    setPaymentMethodError(null);

    try {
      if (
        paymentMethodForm.id === null
      ) {
        await createSuperAdminPaymentMethod(
          {
            nombre:
              paymentMethodForm.nombre,
            descripcion:
              paymentMethodForm.descripcion,
            activo: true,
          },
        );
      } else {
        await updateSuperAdminPaymentMethod(
          paymentMethodForm.id,
          {
            nombre:
              paymentMethodForm.nombre,
            descripcion:
              paymentMethodForm.descripcion,
          },
        );
      }

      const response =
        await getSuperAdminPaymentMethods();

      setPaymentMethods(
        response.data ?? [],
      );

      setPaymentMethodForm(
        emptyPaymentMethodForm(),
      );
    } catch (methodError) {
      setPaymentMethodError(
        errorMessage(
          methodError,
          "No fue posible guardar el método de pago.",
        ),
      );
    } finally {
      setPaymentMethodSaving(false);
    }
  }

  async function togglePaymentMethod(
    method: SuperAdminPaymentMethod,
  ) {
    setPaymentMethodError(null);

    try {
      await updateSuperAdminPaymentMethodStatus(
        method.id,
        !method.activo,
      );

      const response =
        await getSuperAdminPaymentMethods();

      setPaymentMethods(
        response.data ?? [],
      );
    } catch (methodError) {
      setPaymentMethodError(
        errorMessage(
          methodError,
          "No fue posible cambiar el estatus.",
        ),
      );
    }
  }

  async function removePaymentMethod(
    method: SuperAdminPaymentMethod,
  ) {
    if (
      !window.confirm(
        `¿Eliminar el método "${method.nombre}"?`,
      )
    ) {
      return;
    }

    setPaymentMethodError(null);

    try {
      await deleteSuperAdminPaymentMethod(
        method.id,
      );

      const response =
        await getSuperAdminPaymentMethods();

      setPaymentMethods(
        response.data ?? [],
      );
    } catch (methodError) {
      setPaymentMethodError(
        errorMessage(
          methodError,
          "No fue posible eliminar el método de pago.",
        ),
      );
    }
  }

  async function openInvoiceDialog(
    record: ClientHistoryRecord,
  ) {
    setInvoiceRecord(record);
    setInvoicePreview(null);
    setInvoiceError(null);
    setInvoiceSuccess(null);
    setInvoiceForm(
      INITIAL_INVOICE_FORM,
    );
    setInvoicePreviewLoading(true);

    try {
      const response =
        await obtenerPrevisualizacionFacturaTaeconta(
          record.id,
        );

      setInvoicePreview(response);

      /*
       * La previsualización es la fuente autoritativa del estado fiscal.
       * Si confirma un timbrado, se sincroniza inmediatamente la fila del
       * historial para ocultar las cargas manuales y mostrar Ver factura.
       */
      const timbradoPreview = response.data.timbrado;

      if (
        timbradoPreview &&
        timbradoPreview.estatus === "timbrada" &&
        Boolean(timbradoPreview.uuid)
      ) {
        const aplicarTimbrado = (
          current: ClientHistoryRecord,
        ): ClientHistoryRecord => ({
          ...current,
          facturacion_status: "facturado",
          facturacion_mensaje:
            "El movimiento ya cuenta con un CFDI timbrado.",
          puede_facturar: false,
          facturacion_vencida: false,
          facturacion_en_prorroga: false,
          periodo_facturacion_valido: false,
          carga_manual_permitida: false,
          horas_restantes_facturacion: 0,
          documentos_fiscales_disponibles:
            timbradoPreview.documentos_disponibles,
          uuid_fiscal:
            timbradoPreview.uuid ??
            current.uuid_fiscal,
          factura: {
            registro_id: timbradoPreview.id,
            factura_taeconta_id:
              timbradoPreview.factura_taeconta_id,
            serie: timbradoPreview.serie,
            folio: timbradoPreview.folio,
            uuid: timbradoPreview.uuid,
            estatus: timbradoPreview.estatus,
            timbrado_at:
              timbradoPreview.timbrado_at,
            documentos_disponibles:
              timbradoPreview.documentos_disponibles,
          },
        });

        setInvoiceRecord((current) =>
          current
            ? aplicarTimbrado(current)
            : current,
        );

        setRecords((current) =>
          current.map((item) =>
            item.id === record.id
              ? aplicarTimbrado(item)
              : item,
          ),
        );
      }

      setInvoiceForm({
        usoCfdi: normalizeUsoCfdi(
          response.data
            .opciones_sugeridas
            .uso_cfdi,
        ),
        formaPago: normalizeFormaPagoPue(
          response.data
            .opciones_sugeridas
            .forma_pago,
        ),
      });
    } catch (previewError) {
      setInvoiceError(
        errorMessage(
          previewError,
          "No fue posible validar la información fiscal.",
        ),
      );
    } finally {
      setInvoicePreviewLoading(false);
    }
  }

  function closeInvoiceDialog() {
    if (invoiceSubmitting) {
      return;
    }

    setInvoiceRecord(null);
    setInvoicePreview(null);
    setInvoiceError(null);
    setInvoiceSuccess(null);
    setInvoiceForm(
      INITIAL_INVOICE_FORM,
    );
  }

  async function handleInvoiceStamp() {
    if (
      !invoiceRecord ||
      !invoicePreview?.can_invoice ||
      (invoiceRecord.detalles?.length ?? 0) > 1 ||
      (invoicePreview.data.productos?.length ?? invoicePreview.data.conceptos?.length ?? 0) > 1 ||
      previewTimbradoConfirmado(
        invoicePreview,
      ) ||
      previewTimbradoProcesando(
        invoicePreview,
      )
    ) {
      return;
    }

    const usoCfdi =
      invoiceForm.usoCfdi
        .trim()
        .toUpperCase();

    if (
      !/^[A-Z0-9]{3,4}$/.test(
        usoCfdi,
      )
    ) {
      setInvoiceError(
        "El uso de CFDI no tiene un formato válido.",
      );

      return;
    }

    setInvoiceSubmitting(true);
    setInvoiceError(null);
    setInvoiceSuccess(null);

    try {
      const response =
        await timbrarCompraTaeconta({
          historial_cliente_id:
            invoiceRecord.id,
          uso_cfdi: usoCfdi,
          metodo_pago: "PUE",
          forma_pago:
            invoiceForm.formaPago,
        });

      setInvoiceSuccess(
        response.message,
      );

      const refreshed =
        await obtenerPrevisualizacionFacturaTaeconta(
          invoiceRecord.id,
        );

      setInvoicePreview(refreshed);

      if (
        refreshed.data.timbrado?.estatus === "timbrada" &&
        refreshed.data.timbrado.uuid
      ) {
        const timbrado = refreshed.data.timbrado;

        setInvoiceRecord((current) =>
          current
            ? {
                ...current,
                facturacion_status: "facturado",
                facturacion_mensaje:
                  "El movimiento ya cuenta con un CFDI timbrado.",
                puede_facturar: false,
                facturacion_vencida: false,
                horas_restantes_facturacion: 0,
                documentos_fiscales_disponibles:
                  timbrado.documentos_disponibles,
                uuid_fiscal:
                  timbrado.uuid ?? current.uuid_fiscal,
                factura: {
                  registro_id: timbrado.id,
                  factura_taeconta_id:
                    timbrado.factura_taeconta_id,
                  serie: timbrado.serie,
                  folio: timbrado.folio,
                  uuid: timbrado.uuid,
                  estatus: timbrado.estatus,
                  timbrado_at: timbrado.timbrado_at,
                  documentos_disponibles:
                    timbrado.documentos_disponibles,
                },
              }
            : current,
        );
      }

      await loadHistory();
    } catch (stampError) {
      setInvoiceError(
        errorMessage(
          stampError,
          "No fue posible generar y timbrar el CFDI.",
        ),
      );

      /*
       * El rechazo no debe convertir el movimiento en Facturado.
       * Se refrescan la tabla y el modal para mostrar el intento rechazado.
       */
      await loadHistory();

      try {
        const refreshed =
          await obtenerPrevisualizacionFacturaTaeconta(
            invoiceRecord.id,
          );

        setInvoicePreview(
          refreshed,
        );
      } catch {
        /*
         * Se conserva el mensaje específico del PAC.
         */
      }
    } finally {
      setInvoiceSubmitting(false);
    }
  }


  return (
    <Box sx={{ width: "100%" }}>
      <Stack spacing={3}>
        <Stack
          direction={{
            xs: "column",
            md: "row",
          }}
          justifyContent="space-between"
          alignItems={{
            xs: "stretch",
            md: "center",
          }}
          spacing={2}
        >
          <Stack
            direction="row"
            alignItems="center"
            spacing={1.5}
          >
            <Avatar
              sx={{
                bgcolor: "primary.main",
              }}
            >
              <HistoryRoundedIcon />
            </Avatar>

            <Box
              sx={{
                minWidth: 0,
                flex: 1,
              }}
            >
              <Typography
                variant="h4"
                fontWeight={900}
              >
                Historial de ventas
              </Typography>

              <Typography
                color="text.secondary"
              >
                {systemName}
              </Typography>
            </Box>
          </Stack>

          <Stack
            direction="row"
            spacing={1.25}
          >
            <Button
              variant="outlined"
              startIcon={
                <ArrowBackRoundedIcon />
              }
              onClick={onBack}
              sx={{
                textTransform: "none",
                fontWeight: 800,
                borderRadius: 2.5,
              }}
            >
              Volver
            </Button>

            <Button
              variant="outlined"
              startIcon={
                <ManageAccountsRoundedIcon />
              }
              onClick={() => {
                setPaymentMethodsOpen(
                  true,
                );
                openNewPaymentMethod();
              }}
              sx={{
                textTransform: "none",
                fontWeight: 800,
                borderRadius: 2.5,
              }}
            >
              Métodos de pago
            </Button>

            <Button
              variant="contained"
              startIcon={<AddRoundedIcon />}
              onClick={openCreateDialog}
              disabled={catalogLoading}
              sx={{
                textTransform: "none",
                fontWeight: 800,
                borderRadius: 2.5,
              }}
            >
              Nuevo movimiento
            </Button>
          </Stack>
        </Stack>

        {paymentSuccess && <Alert severity="success" onClose={() => setPaymentSuccess(null)}>{paymentSuccess}</Alert>}
        {error ? (
          <Alert
            severity="error"
            onClose={() =>
              setError(null)
            }
          >
            {error}
          </Alert>
        ) : null}

        <Paper
          variant="outlined"
          sx={{
            p: 2,
            borderRadius: 3,
          }}
        >
          <Grid container spacing={2}>
            <Grid
              item
              xs={12}
              sm={6}
              md={2}
            >
              <FormControl
                fullWidth
                size="small"
              >
                <InputLabel>
                  Periodo
                </InputLabel>

                <Select
                  value={periodo}
                  label="Periodo"
                  onChange={(event) =>
                    setPeriodo(
                      event.target.value as
                        | "mes"
                        | "anio",
                    )
                  }
                >
                  <MenuItem value="mes">
                    Mensual
                  </MenuItem>

                  <MenuItem value="anio">
                    Anual
                  </MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid
              item
              xs={12}
              sm={6}
              md={2}
            >
              <FormControl
                fullWidth
                size="small"
              >
                <InputLabel>
                  Año
                </InputLabel>

                <Select
                  value={anio}
                  label="Año"
                  onChange={(event) =>
                    setAnio(
                      Number(
                        event.target.value,
                      ),
                    )
                  }
                >
                  {yearOptions.map(
                    (year) => (
                      <MenuItem
                        value={year}
                        key={year}
                      >
                        {year}
                      </MenuItem>
                    ),
                  )}
                </Select>
              </FormControl>
            </Grid>

            {periodo === "mes" ? (
              <Grid
                item
                xs={12}
                sm={6}
                md={2}
              >
                <FormControl
                  fullWidth
                  size="small"
                >
                  <InputLabel>
                    Mes
                  </InputLabel>

                  <Select
                    value={mes}
                    label="Mes"
                    onChange={(event) =>
                      setMes(
                        Number(
                          event.target.value,
                        ),
                      )
                    }
                  >
                    {MONTH_OPTIONS.map(
                      (
                        monthName,
                        index,
                      ) => (
                        <MenuItem
                          value={index + 1}
                          key={monthName}
                        >
                          {monthName}
                        </MenuItem>
                      ),
                    )}
                  </Select>
                </FormControl>
              </Grid>
            ) : null}

            <Grid
              item
              xs={12}
              sm={6}
              md={periodo === "mes" ? 2 : 3}
            >
              <FormControl
                fullWidth
                size="small"
              >
                <InputLabel>
                  Cliente
                </InputLabel>

                <Select
                  value={clienteId}
                  label="Cliente"
                  onChange={(event) =>
                    setClienteId(
                      String(
                        event.target.value,
                      ),
                    )
                  }
                >
                  <MenuItem value="">
                    Todos
                  </MenuItem>

                  {users.map((user) => (
                    <MenuItem
                      value={String(
                        user.id,
                      )}
                      key={user.id}
                    >
                      {fullName(user)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid
              item
              xs={12}
              sm={6}
              md={2}
            >
              <FormControl
                fullWidth
                size="small"
              >
                <InputLabel>
                  Estatus
                </InputLabel>

                <Select
                  value={status}
                  label="Estatus"
                  onChange={(event) =>
                    setStatus(
                      event.target.value as
                        | ClientHistoryStatus
                        | "",
                    )
                  }
                >
                  <MenuItem value="">
                    Todos
                  </MenuItem>

                  {STATUS_OPTIONS.map(
                    (option) => (
                      <MenuItem
                        value={option.value}
                        key={option.value}
                      >
                        {option.label}
                      </MenuItem>
                    ),
                  )}
                </Select>
              </FormControl>
            </Grid>

            <Grid
              item
              xs={12}
              md={
                periodo === "mes" ? 2 : 3
              }
            >
              <TextField
                fullWidth
                size="small"
                value={searchInput}
                placeholder="Buscar..."
                onChange={(event) =>
                  setSearchInput(
                    event.target.value,
                  )
                }
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter"
                  ) {
                    setSearch(
                      searchInput.trim(),
                    );
                  }
                }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchRoundedIcon />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        onClick={() =>
                          setSearch(
                            searchInput.trim(),
                          )
                        }
                      >
                        <SearchRoundedIcon fontSize="small" />
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
          </Grid>
        </Paper>

        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} lg={3}>
            <SummaryCard
              title="Importe total"
              value={formatCurrency(
                summary.importe_total,
              )}
              detail={`${summary.registros} movimientos`}
              icon={<PaymentsRoundedIcon />}
            />
          </Grid>

          <Grid item xs={12} sm={6} lg={3}>
            <SummaryCard
              title="Pagado"
              value={formatCurrency(
                summary.importe_pagado,
              )}
              detail={`Cantidad: ${summary.cantidad_total}`}
              icon={
                <DescriptionRoundedIcon />
              }
            />
          </Grid>

          <Grid item xs={12} sm={6} lg={3}>
            <SummaryCard
              title="Pendiente"
              value={formatCurrency(
                summary.importe_pendiente,
              )}
              icon={
                <CalendarMonthRoundedIcon />
              }
            />
          </Grid>

          <Grid item xs={12} sm={6} lg={3}>
            <SummaryCard
              title="Vencido y cancelado"
              value={formatCurrency(
                summary.importe_vencido +
                  summary.importe_cancelado,
              )}
              detail={`Reembolsado: ${formatCurrency(
                summary.importe_reembolsado,
              )}`}
              icon={<HistoryRoundedIcon />}
            />
          </Grid>
        </Grid>

        {periodo === "anio" &&
        monthlySummary.length > 0 ? (
          <Paper
            variant="outlined"
            sx={{
              p: 2,
              borderRadius: 3,
            }}
          >
            <Typography
              fontWeight={900}
              mb={2}
            >
              Resumen mensual de {anio}
            </Typography>

            <Grid container spacing={1.5}>
              {monthlySummary.map(
                (month) => (
                  <Grid
                    item
                    xs={6}
                    sm={4}
                    md={3}
                    lg={2}
                    key={month.mes}
                  >
                    <Paper
                      variant="outlined"
                      sx={{
                        p: 1.5,
                        borderRadius: 2.5,
                        height: "100%",
                      }}
                    >
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        textTransform="capitalize"
                      >
                        {month.nombre}
                      </Typography>

                      <Typography
                        fontWeight={900}
                      >
                        {formatCurrency(
                          month.importe_total,
                        )}
                      </Typography>

                      <Typography
                        variant="caption"
                        color="text.secondary"
                      >
                        {month.registros} registros
                      </Typography>
                    </Paper>
                  </Grid>
                ),
              )}
            </Grid>
          </Paper>
        ) : null}

        {loading ? (
          <Box
            sx={{
              minHeight: 280,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Stack
              alignItems="center"
              spacing={1.5}
            >
              <CircularProgress />

              <Typography color="text.secondary">
                Consultando historial...
              </Typography>
            </Stack>
          </Box>
        ) : records.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            <Paper
              variant="outlined"
              sx={{
                display: {
                  xs: "none",
                  md: "block",
                },
                borderRadius: 3.5,
                overflow: "hidden",
                bgcolor: "background.paper",
              }}
            >
              <Box
                sx={(theme) => ({
                  display: "grid",
                  gridTemplateColumns:
                    "140px minmax(180px, 1.35fr) minmax(145px, 1fr) 54px minmax(150px, .9fr) 220px",
                  alignItems: "center",
                  columnGap: 1.5,
                  px: 2,
                  py: 1.35,
                  bgcolor: alpha(
                    theme.palette.primary.main,
                    0.045,
                  ),
                  borderBottom: "1px solid",
                  borderColor: "divider",
                })}
              >
                {[
                  "Fecha",
                  "Cliente",
                  "Producto",
                  "Cant.",
                  "Importe / pago",
                  "Acciones",
                ].map((label) => (
                  <Typography
                    key={label}
                    variant="caption"
                    fontWeight={900}
                    color="text.secondary"
                    sx={{
                      textTransform: "uppercase",
                      letterSpacing: 0.4,
                      textAlign:
                        label === "Cant." ||
                        label === "Acciones"
                          ? "center"
                          : "left",
                    }}
                  >
                    {label}
                  </Typography>
                ))}
              </Box>

              <Stack divider={<Divider flexItem />}>
                {records.map((record) => (
                  <Box
                    key={record.id}
                    sx={(theme) => ({
                      display: "grid",
                      gridTemplateColumns:
                        "140px minmax(180px, 1.35fr) minmax(145px, 1fr) 54px minmax(150px, .9fr) 220px",
                      alignItems: "center",
                      columnGap: 1.5,
                      px: 2,
                      py: 1.55,
                      transition: "0.16s ease",
                      "&:hover": {
                        bgcolor: alpha(
                          theme.palette.primary.main,
                          0.025,
                        ),
                      },
                    })}
                  >
                    <Stack spacing={0.55}>
                      <Stack
                        direction="row"
                        spacing={0.85}
                        alignItems="center"
                      >
                        <Tooltip
                          title={recordStatusLabel(record)}
                          arrow
                        >
                          <Box
                            component="span"
                            sx={{
                              width: 9,
                              height: 9,
                              flexShrink: 0,
                              borderRadius: "50%",
                              bgcolor: `${statusDotColor(
                                recordDisplayStatus(record),
                              )}.main`,
                              boxShadow: (theme) =>
                                `0 0 0 4px ${alpha(
                                  theme.palette[
                                    statusDotColor(
                                      recordDisplayStatus(record),
                                    )
                                  ].main,
                                  0.12,
                                )}`,
                            }}
                          />
                        </Tooltip>

                        <Typography
                          variant="body2"
                          fontWeight={900}
                          sx={{ lineHeight: 1.25 }}
                        >
                          {formatDate(
                            record.fecha_operacion,
                          )}
                        </Typography>
                      </Stack>

                      <Stack
                        direction="row"
                        alignItems="center"
                        spacing={0.75}
                        useFlexGap
                        flexWrap="wrap"
                      >
                        <Typography
                          variant="caption"
                          color="text.secondary"
                        >
                          {record.folio
                            ? `Folio: ${record.folio}`
                            : `Movimiento #${record.id}`}
                        </Typography>

                        <Typography
                          variant="caption"
                          fontWeight={900}
                          color={`${statusDotColor(
                            recordDisplayStatus(record),
                          )}.main`}
                        >
                          {recordStatusLabel(record)}
                        </Typography>
                      </Stack>
                    </Stack>

                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        variant="body2"
                        fontWeight={900}
                        sx={{
                          lineHeight: 1.3,
                          mb: 0.35,
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {fullName(
                          record.cliente,
                        )}
                      </Typography>

                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{
                          display: "block",
                          lineHeight: 1.3,
                          wordBreak: "break-word",
                        }}
                      >
                        {record.cliente?.email ??
                          "Sin correo"}
                      </Typography>
                    </Box>

                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        variant="body2"
                        fontWeight={900}
                        sx={{ mb: 0.35 }}
                      >
                        {productLabel(record)}
                      </Typography>

                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{
                          lineHeight: 1.3,
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {record.concepto ??
                          "Sin concepto"}
                      </Typography>
                    </Box>

                    <Box
                      sx={(theme) => ({
                        width: 34,
                        height: 30,
                        mx: "auto",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        borderRadius: 2,
                        bgcolor: alpha(
                          theme.palette.primary.main,
                          0.07,
                        ),
                        fontWeight: 900,
                      })}
                    >
                      {asNumber(record.cantidad_total_productos ?? record.cantidad)}
                    </Box>

                    <Stack spacing={0.55}>
                      <Typography
                        variant="body1"
                        fontWeight={900}
                      >
                        {formatCurrency(
                          record.importe,
                        )}
                      </Typography>

                      <Stack
                        direction="row"
                        spacing={0.7}
                        alignItems="center"
                      >
                        <Avatar
                          sx={{
                            width: 22,
                            height: 22,
                            bgcolor: (theme) =>
                              alpha(
                                theme.palette.success.main,
                                0.11,
                              ),
                            color: "success.main",
                          }}
                        >
                          <PaymentsRoundedIcon
                            sx={{ fontSize: 14 }}
                          />
                        </Avatar>

                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ lineHeight: 1.25 }}
                        >
                          {record.metodo_pago?.nombre ??
                            "No especificado"}
                        </Typography>
                      </Stack>
                    </Stack>

                    <Stack
                      direction="row"
                      justifyContent="center"
                      alignItems="center"
                      spacing={0.45}
                      sx={{
                        flexWrap: "nowrap",
                        whiteSpace: "nowrap",
                      }}
                    >
                      <Tooltip title="Ver detalle" arrow>
                        <IconButton
                          size="small"
                          onClick={() =>
                            setDetail(record)
                          }
                          sx={desktopActionIconSx(
                            "primary",
                          )}
                        >
                          <VisibilityRoundedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>

                      <Tooltip
                        title="Ver comprobante PDF"
                        arrow
                      >
                        <span>
                          <IconButton
                            size="small"
                            disabled={
                              activeFileAction ===
                              `pdf-view-${record.id}`
                            }
                            onClick={() =>
                              void showPdfInModal(
                                `pdf-view-${record.id}`,
                                `Comprobante ${
                                  record.folio ??
                                  record.id
                                }`,
                                buildPdfFileName(
                                  record,
                                ),
                                () =>
                                  viewSuperAdminClientHistoryPdf(
                                    record.id,
                                  ),
                              )
                            }
                            sx={desktopActionIconSx(
                              "error",
                            )}
                          >
                            {activeFileAction ===
                            `pdf-view-${record.id}` ? (
                              <CircularProgress
                                size={15}
                                color="inherit"
                              />
                            ) : (
                              <PictureAsPdfRoundedIcon fontSize="small" />
                            )}
                          </IconButton>
                        </span>
                      </Tooltip>

                      {renderMutationActions(record)}
                      {renderMarkPaidAction(record)}
                      {renderInvoiceActions(record)}
                    </Stack>
                  </Box>
                ))}
              </Stack>
            </Paper>

            <Stack
              spacing={2}
              sx={{
                display: {
                  xs: "flex",
                  md: "none",
                },
              }}
            >
              {records.map((record) => (
                <Card
                  variant="outlined"
                  key={record.id}
                  sx={{
                    borderRadius: 3,
                  }}
                >
                  <CardContent>
                    <Stack spacing={2}>
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="flex-start"
                        spacing={1}
                      >
                        <Box sx={{ minWidth: 0 }}>
                          <Typography
                            fontWeight={900}
                            noWrap
                          >
                            {productLabel(record)}
                          </Typography>

                          <Typography
                            variant="body2"
                            color="text.secondary"
                          >
                            {fullName(
                              record.cliente,
                            )}
                          </Typography>
                        </Box>

                        <Stack
                          alignItems="flex-end"
                          spacing={0.65}
                          flexShrink={0}
                        >
                          <Tooltip
                            title={recordStatusLabel(record)}
                            arrow
                          >
                            <Box
                              component="span"
                              sx={{
                                width: 10,
                                height: 10,
                                mt: 0.6,
                                flexShrink: 0,
                                borderRadius: "50%",
                                bgcolor: `${statusDotColor(
                                  recordDisplayStatus(record),
                                )}.main`,
                                boxShadow: (theme) =>
                                  `0 0 0 4px ${alpha(
                                    theme.palette[
                                      statusDotColor(
                                        recordDisplayStatus(record),
                                      )
                                    ].main,
                                    0.12,
                                  )}`,
                              }}
                            />
                          </Tooltip>

                          <Typography
                            variant="caption"
                            fontWeight={900}
                            color={`${statusDotColor(
                              recordDisplayStatus(record),
                            )}.main`}
                            sx={{ whiteSpace: "nowrap" }}
                          >
                            {recordStatusLabel(record)}
                          </Typography>
                        </Stack>
                      </Stack>

                      <Typography
                        variant="h5"
                        fontWeight={900}
                      >
                        {formatCurrency(
                          record.importe,
                        )}
                      </Typography>

                      <Grid container spacing={1}>
                        <Grid item xs={6}>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                          >
                            Cantidad
                          </Typography>

                          <Typography
                            fontWeight={800}
                          >
                            {asNumber(
                              record.cantidad_total_productos ?? record.cantidad,
                            )}
                          </Typography>
                        </Grid>

                        <Grid item xs={6}>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                          >
                            Método de pago
                          </Typography>

                          <Typography
                            fontWeight={800}
                          >
                            {record.metodo_pago
                              ?.nombre ??
                              "No especificado"}
                          </Typography>
                        </Grid>

                        <Grid item xs={12}>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                          >
                            Fecha
                          </Typography>

                          <Typography
                            fontWeight={800}
                          >
                            {formatDate(
                              record.fecha_operacion,
                            )}
                          </Typography>
                        </Grid>
                      </Grid>

                      <Divider />

                      <Stack
                        direction="row"
                        spacing={0.75}
                        useFlexGap
                        flexWrap="nowrap"
                        justifyContent="flex-end"
                      >
                        <Tooltip title="Ver detalle" arrow>
                          <IconButton
                            size="small"
                            onClick={() =>
                              setDetail(record)
                            }
                            sx={desktopActionIconSx(
                              "primary",
                            )}
                          >
                            <VisibilityRoundedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>

                        <Tooltip
                          title="Ver comprobante PDF"
                          arrow
                        >
                          <IconButton
                            size="small"
                            onClick={() =>
                              void showPdfInModal(
                                `pdf-view-${record.id}`,
                                `Comprobante ${
                                  record.folio ??
                                  record.id
                                }`,
                                buildPdfFileName(
                                  record,
                                ),
                                () =>
                                  viewSuperAdminClientHistoryPdf(
                                    record.id,
                                  ),
                              )
                            }
                            sx={desktopActionIconSx(
                              "error",
                            )}
                          >
                            <PictureAsPdfRoundedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>

                        {renderMutationActions(record)}
                      {renderMarkPaidAction(record)}
                      {renderInvoiceActions(record)}
                      </Stack>
                    </Stack>
                  </CardContent>
                </Card>
              ))}
            </Stack>

            {lastPage > 1 ? (
              <Stack
                direction={{
                  xs: "column",
                  sm: "row",
                }}
                justifyContent="space-between"
                alignItems="center"
                spacing={1.5}
              >
                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  {total} movimientos
                </Typography>

                <Pagination
                  page={page}
                  count={lastPage}
                  onChange={(
                    _event,
                    nextPage,
                  ) =>
                    setPage(nextPage)
                  }
                  color="primary"
                  shape="rounded"
                />
              </Stack>
            ) : null}
          </>
        )}
      </Stack>

      <Dialog
        open={createOpen}
        onClose={() =>
          !createSaving &&
          setCreateOpen(false)
        }
        fullWidth
        fullScreen={isMobile}
        maxWidth="md"
        scroll="paper"
        PaperProps={{
          sx: (theme) => ({
            borderRadius: {
              xs: 0,
              sm: 4,
            },
            width: {
              xs: "100%",
              sm: "auto",
            },
            height: {
              xs: "100dvh",
              sm: "auto",
            },
            maxHeight: {
              xs: "100dvh",
              sm: "calc(100% - 64px)",
            },
            m: {
              xs: 0,
              sm: 2,
            },
            overflow: "hidden",
            border: 0,
            bgcolor:
              theme.palette.mode === "dark"
                ? "#090c11"
                : theme.palette.background.paper,
            boxShadow:
              isMobile
                ? "none"
                : theme.palette.mode === "dark"
                  ? "0 26px 70px rgba(0, 0, 0, 0.48)"
                  : "0 26px 70px rgba(15, 23, 42, 0.18)",
          }),
        }}
      >
        <DialogTitle
          sx={(theme) => ({
            px: {
              xs: 2,
              sm: 3,
            },
            py: {
              xs: 1.5,
              sm: 2.25,
            },
            borderBottom: {
              xs: "1px solid",
              sm: 0,
            },
            borderColor:
              theme.palette.mode === "dark"
                ? "#202730"
                : theme.palette.divider,
            position: {
              xs: "sticky",
              sm: "static",
            },
            top: 0,
            zIndex: 5,
            background:
              theme.palette.mode === "dark"
                ? "#090c11"
              : `linear-gradient(135deg, ${alpha(
                  theme.palette.primary.main,
                  0.12,
                )}, ${alpha(
                  theme.palette.primary.main,
                  0.025,
                )})`,
          })}
        >
          <Stack
            direction={{
              xs: "column",
              sm: "row",
            }}
            justifyContent="space-between"
            alignItems="center"
            spacing={1.5}
          >
            <Box>
              <Typography
                variant="h6"
                fontWeight={900}
                sx={(theme) => ({
                  color:
                    theme.palette.mode === "dark"
                      ? "#f3f6fa"
                      : theme.palette.text.primary,
                })}
              >
                {editingRecord ? "Editar movimiento" : "Nuevo movimiento"}
              </Typography>

              <Typography
                variant="body2"
                color={
                  createSaving
                    ? "text.secondary"
                    : undefined
                }
                sx={(theme) => ({
                  color:
                    theme.palette.mode === "dark"
                      ? "#929aa6"
                      : theme.palette.text.secondary,
                })}
              >
                Registra la venta y genera su comprobante.
              </Typography>
            </Box>

            <Stack
              direction="row"
              spacing={1}
              alignItems="center"
              justifyContent="flex-end"
            >
              <Button
                size="small"
                variant="outlined"
                startIcon={<InfoOutlinedIcon />}
                onClick={() =>
                  setFieldHelpOpen(true)
                }
                sx={(theme) => ({
                  borderRadius: 2.5,
                  textTransform: "none",
                  fontWeight: 800,
                  borderColor:
                    theme.palette.mode === "dark"
                      ? "#384351"
                      : undefined,
                  color:
                    theme.palette.mode === "dark"
                      ? "#b9c1cb"
                      : undefined,
                  bgcolor:
                    theme.palette.mode === "dark"
                      ? "#10151c"
                      : undefined,
                  "&:hover": {
                    borderColor:
                      theme.palette.mode === "dark"
                        ? "#4c5a6b"
                        : undefined,
                    bgcolor:
                      theme.palette.mode === "dark"
                        ? "#141b24"
                        : undefined,
                  },
                })}
              >
                Ayuda de campos
              </Button>

              <IconButton
                onClick={() =>
                  setCreateOpen(false)
                }
                disabled={createSaving}
              >
                <CloseRoundedIcon />
              </IconButton>
            </Stack>
          </Stack>
        </DialogTitle>

        <DialogContent
          onScroll={(event) => {
            if (
              event.currentTarget ===
              event.target
            ) {
              setClientAutocompleteOpen(
                false,
              );
            }
          }}
          sx={(theme) => ({
            px: {
              xs: 1.5,
              sm: 3,
            },
            py: {
              xs: 1.5,
              sm: 3,
            },
            pb: {
              xs: 3,
              sm: 3,
            },
            border: 0,
            overflowY: "auto",
            WebkitOverflowScrolling:
              "touch",
            overscrollBehavior:
              "contain",
            bgcolor:
              theme.palette.mode === "dark"
                ? "#090c11"
                : alpha(
                    theme.palette.primary.main,
                    0.018,
                  ),
            ...(theme.palette.mode === "dark"
              ? {
                  "& .MuiInputLabel-root": {
                    color: "#aeb6c2",
                    fontWeight: 600,
                  },
                  "& .MuiInputLabel-root.Mui-focused": {
                    color: "#64a8e8",
                  },
                  "& .MuiFormHelperText-root": {
                    color: "#7f8997",
                  },
                  "& .MuiOutlinedInput-root": {
                    bgcolor: "#11161d",
                    borderRadius: 2.25,
                    transition: "0.16s ease",
                  },
                  "& .MuiOutlinedInput-input": {
                    color: "#eef2f7",
                  },
                  "& .MuiSelect-select": {
                    color: "#eef2f7",
                  },
                  "& .MuiOutlinedInput-root .MuiOutlinedInput-notchedOutline": {
                    borderColor: "#2b3440",
                  },
                  "& .MuiOutlinedInput-root:hover .MuiOutlinedInput-notchedOutline": {
                    borderColor: "#46515f",
                  },
                  "& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline": {
                    borderColor: "#4d9ad6",
                    borderWidth: 1,
                  },
                  "& .MuiOutlinedInput-root.Mui-focused": {
                    bgcolor: "#121922",
                    boxShadow: `0 0 0 2px ${alpha(
                      "#4d9ad6",
                      0.08,
                    )}`,
                  },
                  "& .MuiSvgIcon-root": {
                    color: "#8c97a5",
                  },
                  "& .MuiTypography-body2, & .MuiTypography-caption": {
                    color: "#8d96a3",
                  },
                }
              : {}),
          })}
        >
          <Stack
            spacing={{
              xs: 1.5,
              sm: 2.5,
            }}
          >
            <Box component="fieldset" disabled={createSaving} sx={{ border: 0, p: 0, m: 0, minWidth: 0, display: "flex", flexDirection: "column", gap: { xs: 1.5, sm: 2.5 } }}>
            {Object.keys(formErrors).length > 0 && <Alert severity="error" sx={{ mb: 2 }}>{Object.entries(formErrors).map(([key, message]) => <Typography key={key} variant="body2">{key}: {message}</Typography>)}</Alert>}
            {createError ? (
              <Alert severity="error">
                {createError}
              </Alert>
            ) : null}

            <Paper
              elevation={0}
              sx={(theme) => ({
                p: {
                  xs: 1.5,
                  sm: 2.25,
                },
                borderRadius: {
                  xs: "14px",
                  sm: "18px",
                },
                border: 0,
                bgcolor:
                  theme.palette.mode === "dark"
                    ? "#0f141b"
                    : alpha(
                        theme.palette.primary.main,
                        0.025,
                      ),
              })}
            >
              <Stack
                direction="row"
                alignItems="center"
                spacing={1}
                mb={1.75}
              >
                <Box
                  sx={{
                    width: 3,
                    height: 22,
                    borderRadius: 999,
                    bgcolor: "primary.main",
                  }}
                />

                <Typography
                  fontWeight={900}
                  sx={(theme) => ({
                    color:
                      theme.palette.mode === "dark"
                        ? "#e7ebf0"
                        : theme.palette.text.primary,
                  })}
                >
                  Cliente y productos
                </Typography>
              </Stack>

              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <Autocomplete<UserOption, false, false, false>
                    size="small"
                    disablePortal
                    openOnFocus={false}
                    open={
                      clientAutocompleteOpen &&
                      clientSearchInput.trim().length >= 3
                    }
                    onOpen={() => {
                      if (
                        clientSearchInput.trim().length >= 3
                      ) {
                        setClientAutocompleteOpen(true);
                      }
                    }}
                    onClose={() =>
                      setClientAutocompleteOpen(false)
                    }
                    value={selectedClient}
                    options={clientOptions}
                    loading={clientSearchLoading}
                    inputValue={clientSearchInput}
                    filterOptions={(options) =>
                      options
                    }
                    isOptionEqualToValue={(option, value) =>
                      option.id === value.id
                    }
                    getOptionLabel={(option) =>
                      fullName(option)
                    }
                    noOptionsText="Sin coincidencias"
                    onInputChange={(
                      _event,
                      value,
                      reason,
                    ) => {
                      if (
                        reason === "input" ||
                        reason === "clear"
                      ) {
                        setClientSearchInput(
                          value,
                        );

                        setClientAutocompleteOpen(
                          value.trim().length >= 3,
                        );

                        if (reason === "clear") {
                          setSelectedClient(null);
                          setForm((current) => ({
                            ...current,
                            clienteId: "",
                          }));
                        }
                      }
                    }}
                    onChange={(_event, value) => {
                      setClientAutocompleteOpen(false);
                      setSelectedClient(value);
                      setClientSearchInput(
                        value
                          ? fullName(value)
                          : "",
                      );
                      setForm((current) => ({
                        ...current,
                        clienteId: value
                          ? String(value.id)
                          : "",
                      }));
                    }}
                    renderOption={(props, option) => (
                      <Box
                        component="li"
                        {...props}
                        key={option.id}
                        sx={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "flex-start !important",
                        }}
                      >
                        <Typography
                          variant="body2"
                          fontWeight={800}
                        >
                          {fullName(option)}
                        </Typography>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                        >
                          {option.email ??
                            "Sin correo"}
                        </Typography>
                      </Box>
                    )}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        error={Boolean(formErrors.cliente_id)}  label="Cliente"
                        placeholder="Escribe 3 letras o más"
                        helperText={formErrors.cliente_id || "La búsqueda inicia a partir de 3 caracteres y espera antes de consultar."}
                        inputProps={{
                          ...params.inputProps,
                          autoComplete:
                            "new-password",
                        }}
                        InputProps={{
                          ...params.InputProps,
                          endAdornment: (
                            <>
                              {clientSearchLoading ? (
                                <CircularProgress
                                  size={18}
                                />
                              ) : null}
                              {params.InputProps
                                .endAdornment}
                            </>
                          ),
                        }}
                      />
                    )}
                  />
                </Grid>

                <Grid item xs={12}>
                  <Divider sx={{ mb: 2.5, mt: 0.5 }} />
                  <ClientHistoryProducts errors={formErrors} lines={productLines} onChange={setProductLines} disabled={createSaving} />
                </Grid>
              </Grid>
            </Paper>

            <Paper
              elevation={0}
              sx={(theme) => ({
                p: {
                  xs: 1.5,
                  sm: 2.25,
                },
                borderRadius: {
                  xs: "14px",
                  sm: "18px",
                },
                border: 0,
                bgcolor:
                  theme.palette.mode === "dark"
                    ? "#0f141b"
                    : alpha(
                        theme.palette.primary.main,
                        0.025,
                      ),
              })}
            >
              <Stack
                direction="row"
                alignItems="center"
                spacing={1}
                mb={1.75}
              >
                <Box
                  sx={{
                    width: 3,
                    height: 22,
                    borderRadius: 999,
                    bgcolor: "primary.main",
                  }}
                />

                <Typography
                  fontWeight={900}
                  sx={(theme) => ({
                    color:
                      theme.palette.mode === "dark"
                        ? "#e7ebf0"
                        : theme.palette.text.primary,
                  })}
                >
                  Condiciones de pago
                </Typography>
              </Stack>

              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <FormControl fullWidth>
                    <InputLabel>
                      Método de pago
                    </InputLabel>

                    <Select
                      error={Boolean(formErrors.metodo_pago_id)}
                      value={form.metodoPagoId}
                      label="Método de pago"
                      inputProps={{
                        autoComplete: "off",
                        name:
                          "sale_payment_method_no_autofill",
                      }}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          metodoPagoId: String(
                            event.target.value,
                          ),
                        }))
                      }
                    >
                      {paymentMethods.filter(method => method.activo || (editingRecord && method.id === editingRecord.metodo_pago_id)).map(
                        (method) => (
                          <MenuItem
                            value={String(
                              method.id,
                            )}
                            key={method.id}
                          >
                            {method.nombre}
                          </MenuItem>
                        ),
                      )}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} md={6}>
                  <FormControl fullWidth>
                    <InputLabel>
                      Estatus
                    </InputLabel>

                    <Select
                      error={Boolean(formErrors.status)}
                      value={form.status}
                      label="Estatus"
                      inputProps={{
                        autoComplete: "off",
                        name:
                          "sale_status_no_autofill",
                      }}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          status:
                            event.target
                              .value as ClientHistoryStatus,
                        }))
                      }
                    >
                      {STATUS_OPTIONS.filter(option => !editingRecord || ["pendiente", "pagado"].includes(option.value)).map(
                        (option) => (
                          <MenuItem
                            value={option.value}
                            key={option.value}
                          >
                            {option.label}
                          </MenuItem>
                        ),
                      )}
                    </Select>
                  </FormControl>
                </Grid>

              </Grid>
            </Paper>

            <Paper
              elevation={0}
              sx={(theme) => ({
                p: {
                  xs: 1.5,
                  sm: 2.25,
                },
                borderRadius: {
                  xs: "14px",
                  sm: "18px",
                },
                border: 0,
                bgcolor:
                  theme.palette.mode === "dark"
                    ? "#0f141b"
                    : alpha(
                        theme.palette.primary.main,
                        0.025,
                      ),
              })}
            >
              <Stack
                direction="row"
                alignItems="center"
                spacing={1}
                mb={1.75}
              >
                <Box
                  sx={{
                    width: 3,
                    height: 22,
                    borderRadius: 999,
                    bgcolor: "primary.main",
                  }}
                />

                <Typography
                  fontWeight={900}
                  sx={(theme) => ({
                    color:
                      theme.palette.mode === "dark"
                        ? "#e7ebf0"
                        : theme.palette.text.primary,
                  })}
                >
                  Datos del movimiento
                </Typography>
              </Stack>

              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    type="datetime-local"
                    label="Fecha de operación"
                    error={Boolean(formErrors.fecha_operacion)}
                    helperText={formErrors.fecha_operacion}
                    value={
                      form.fechaOperacion
                    }
                    InputLabelProps={{
                      shrink: true,
                    }}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        fechaOperacion:
                          event.target.value,
                      }))
                    }
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Folio"
                    value={form.folio}
                    autoComplete="off"
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        folio:
                          event.target.value,
                      }))
                    }
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Concepto (opcional)"
                    value={form.concepto}
                    autoComplete="off"
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        concepto:
                          event.target.value,
                      }))
                    }
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="UUID fiscal (opcional)"
                    disabled={Boolean(editingRecord)}
                    value={form.uuidFiscal}
                    autoComplete="off"
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        uuidFiscal:
                          event.target.value,
                      }))
                    }
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    multiline
                    minRows={3}
                    label="Observaciones (opcional)"
                    value={
                      form.observaciones
                    }
                    autoComplete="off"
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        observaciones:
                          event.target.value,
                      }))
                    }
                  />
                </Grid>
              </Grid>
            </Paper>
            </Box>
          </Stack>
        </DialogContent>

        <DialogActions
          sx={(theme) => ({
            px: {
              xs: 1.5,
              sm: 3,
            },
            pt: {
              xs: 1.25,
              sm: 2,
            },
            pb: {
              xs:
                "calc(12px + env(safe-area-inset-bottom))",
              sm: 2,
            },
            gap: {
              xs: 1,
              sm: 0,
            },
            borderTop: {
              xs: "1px solid",
              sm: 0,
            },
            borderColor:
              theme.palette.mode === "dark"
                ? "#202730"
                : theme.palette.divider,
            position: {
              xs: "sticky",
              sm: "static",
            },
            bottom: 0,
            zIndex: 5,
            bgcolor:
              theme.palette.mode === "dark"
                ? "#090c11"
                : theme.palette.background.paper,
          })}
        >
          <Button
            onClick={() =>
              setCreateOpen(false)
            }
            disabled={createSaving}
            sx={{
              flex: {
                xs: 1,
                sm: "initial",
              },
              minHeight: {
                xs: 44,
                sm: "auto",
              },
              textTransform: "none",
              fontWeight: 800,
            }}
          >
            Cancelar
          </Button>

          <Button
            variant="contained"
            onClick={() =>
              void handleCreate()
            }
            disabled={createSaving || !validProductLines(productLines)}
            startIcon={
              createSaving ? (
                <CircularProgress
                  size={18}
                  color="inherit"
                />
              ) : (
                <AddRoundedIcon />
              )
            }
            sx={(theme) => ({
              borderRadius: 2.5,
              textTransform: "none",
              fontWeight: 900,
              px: 2.2,
              background:
                theme.palette.mode === "dark"
                  ? "#2f80c5"
                  : undefined,
              boxShadow:
                theme.palette.mode === "dark"
                  ? "0 6px 16px rgba(47, 128, 197, 0.20)"
                  : undefined,
              "&:hover": {
                background:
                  theme.palette.mode === "dark"
                    ? "#367fba"
                    : undefined,
              },
            })}
          >
            {editingRecord ? "Guardar cambios" : "Guardar movimiento"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={fieldHelpOpen}
        onClose={() =>
          setFieldHelpOpen(false)
        }
        fullWidth
        maxWidth="sm"
        PaperProps={{
          sx: (theme) => ({
            borderRadius: 3.5,
            overflow: "hidden",
            border: 0,
            bgcolor:
              theme.palette.mode === "dark"
                ? "#0b0f14"
                : theme.palette.background.paper,
            boxShadow:
              theme.palette.mode === "dark"
                ? "0 26px 70px rgba(0, 0, 0, 0.5)"
                : "0 24px 64px rgba(15, 23, 42, 0.16)",
          }),
        }}
      >
        <DialogTitle
          sx={(theme) => ({
            px: 3,
            py: 2.25,
            borderBottom: "1px solid",
            borderColor:
              theme.palette.mode === "dark"
                ? "#222a34"
                : theme.palette.divider,
            bgcolor:
              theme.palette.mode === "dark"
                ? "#0d1218"
                : theme.palette.background.paper,
          })}
        >
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            spacing={2}
          >
            <Stack
              direction="row"
              alignItems="center"
              spacing={1.25}
            >
              <Avatar
                sx={(theme) => ({
                  width: 34,
                  height: 34,
                  bgcolor:
                    theme.palette.mode === "dark"
                      ? "#18222d"
                      : alpha(
                          theme.palette.primary.main,
                          0.08,
                        ),
                  color:
                    theme.palette.mode === "dark"
                      ? "#8aa9c2"
                      : theme.palette.primary.main,
                })}
              >
                <InfoOutlinedIcon
                  sx={{ fontSize: 20 }}
                />
              </Avatar>

              <Box>
                <Typography
                  variant="h6"
                  fontWeight={900}
                  sx={(theme) => ({
                    color:
                      theme.palette.mode === "dark"
                        ? "#eef2f6"
                        : theme.palette.text.primary,
                  })}
                >
                  Ayuda de campos
                </Typography>

                <Typography
                  variant="body2"
                  sx={(theme) => ({
                    color:
                      theme.palette.mode === "dark"
                        ? "#8f99a6"
                        : theme.palette.text.secondary,
                  })}
                >
                  Consulta qué información corresponde a cada campo.
                </Typography>
              </Box>
            </Stack>

            <IconButton
              onClick={() =>
                setFieldHelpOpen(false)
              }
              sx={(theme) => ({
                color:
                  theme.palette.mode === "dark"
                    ? "#aab2bd"
                    : theme.palette.text.secondary,
                bgcolor:
                  theme.palette.mode === "dark"
                    ? "#141a21"
                    : theme.palette.action.hover,
                "&:hover": {
                  bgcolor:
                    theme.palette.mode === "dark"
                      ? "#1c232c"
                      : theme.palette.action.selected,
                },
              })}
            >
              <CloseRoundedIcon />
            </IconButton>
          </Stack>
        </DialogTitle>

        <DialogContent
          sx={(theme) => ({
            px: 3,
            py: 1,
            bgcolor:
              theme.palette.mode === "dark"
                ? "#0b0f14"
                : theme.palette.background.paper,
          })}
        >
          {[
            [
              "Cliente",
              "Persona a la que se asociará la venta. Escribe al menos 3 letras para buscarla.",
            ],
            [
              "Producto",
              "Servicio o producto vendido al cliente.",
            ],
            [
              "Método de pago",
              "Forma utilizada para realizar el pago.",
            ],
            [
              "Estatus",
              "Situación actual de la venta: pagado, pendiente, cancelado, vencido o reembolsado.",
            ],
            [
              "Cantidad",
              "Número de unidades o servicios vendidos.",
            ],
            [
              "Precio unitario",
              "Precio aplicado por cada unidad.",
            ],
            [
              "Importe",
              "Total calculado automáticamente con cantidad × precio unitario.",
            ],
            [
              "Fecha de operación",
              "Fecha en la que se realizó o registró la venta.",
            ],
            [
              "Folio",
              "Referencia interna para identificar el movimiento.",
            ],
            [
              "Concepto (opcional)",
              "Descripción breve adicional de la venta.",
            ],
            [
              "UUID fiscal (opcional)",
              "Folio fiscal del CFDI cuando exista una factura fiscal.",
            ],
            [
              "Observaciones (opcional)",
              "Notas administrativas o información adicional.",
            ],
          ].map(
            (
              [label, description],
              index,
              items,
            ) => (
              <Box
                key={label}
                sx={(theme) => ({
                  py: 1.6,
                  display: "grid",
                  gridTemplateColumns:
                    "28px minmax(0, 1fr)",
                  gap: 1.25,
                  borderBottom:
                    index <
                    items.length - 1
                      ? "1px solid"
                      : "none",
                  borderColor:
                    theme.palette.mode ===
                    "dark"
                      ? "#1d242d"
                      : theme.palette.divider,
                })}
              >
                <Box
                  sx={(theme) => ({
                    width: 24,
                    height: 24,
                    mt: 0.15,
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "0.72rem",
                    fontWeight: 900,
                    bgcolor:
                      theme.palette.mode ===
                      "dark"
                        ? "#171e26"
                        : alpha(
                            theme.palette.primary.main,
                            0.07,
                          ),
                    color:
                      theme.palette.mode ===
                      "dark"
                        ? "#91a5b6"
                        : theme.palette.primary.main,
                  })}
                >
                  {index + 1}
                </Box>

                <Box>
                  <Typography
                    variant="body2"
                    fontWeight={850}
                    sx={(theme) => ({
                      color:
                        theme.palette.mode ===
                        "dark"
                          ? "#e6ebf0"
                          : theme.palette.text.primary,
                    })}
                  >
                    {label}
                  </Typography>

                  <Typography
                    variant="body2"
                    mt={0.25}
                    sx={(theme) => ({
                      lineHeight: 1.5,
                      color:
                        theme.palette.mode ===
                        "dark"
                          ? "#8f99a6"
                          : theme.palette.text.secondary,
                    })}
                  >
                    {description}
                  </Typography>
                </Box>
              </Box>
            ),
          )}
        </DialogContent>

        <DialogActions
          sx={(theme) => ({
            px: 3,
            py: 1.75,
            borderTop: "1px solid",
            borderColor:
              theme.palette.mode === "dark"
                ? "#222a34"
                : theme.palette.divider,
            bgcolor:
              theme.palette.mode === "dark"
                ? "#0d1218"
                : theme.palette.background.paper,
          })}
        >
          <Button
            variant="contained"
            onClick={() =>
              setFieldHelpOpen(false)
            }
            sx={(theme) => ({
              minWidth: 110,
              borderRadius: 2.25,
              textTransform: "none",
              fontWeight: 800,
              bgcolor:
                theme.palette.mode === "dark"
                  ? "#345f82"
                  : undefined,
              boxShadow: "none",
              "&:hover": {
                bgcolor:
                  theme.palette.mode === "dark"
                    ? "#3b6b91"
                    : undefined,
                boxShadow: "none",
              },
            })}
          >
            Entendido
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        fullWidth
        maxWidth="sm"
        PaperProps={{
          sx: {
            borderRadius: 4,
            overflow: "hidden",
          },
        }}
      >
        <DialogTitle
          sx={(theme) => ({
            px: 3,
            py: 2.5,
            borderBottom: "1px solid",
            borderColor: "divider",
            background: `linear-gradient(135deg, ${alpha(
              theme.palette.primary.main,
              0.1,
            )}, ${alpha(
              theme.palette.primary.main,
              0.025,
            )})`,
          })}
        >
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            spacing={2}
          >
            <Stack
              direction="row"
              alignItems="center"
              spacing={1.25}
            >
              <Avatar
                sx={{
                  bgcolor: "primary.main",
                  width: 42,
                  height: 42,
                }}
              >
                <VisibilityRoundedIcon />
              </Avatar>

              <Box>
                <Typography
                  variant="h6"
                  fontWeight={900}
                >
                  Detalle de venta
                </Typography>

                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  {detail?.folio
                    ? `Folio ${detail.folio}`
                    : detail
                      ? `Movimiento #${detail.id}`
                      : ""}
                </Typography>
              </Box>
            </Stack>

            <IconButton
              onClick={() =>
                setDetail(null)
              }
            >
              <CloseRoundedIcon />
            </IconButton>
          </Stack>
        </DialogTitle>

        <DialogContent
          sx={{
            p: 3,
          }}
        >
          {detail ? (
            <Stack spacing={2.5}>
              <Paper
                elevation={0}
                sx={(theme) => ({
                  p: 2.25,
                  borderRadius: 3,
                  border: 0,
                  bgcolor: alpha(
                    theme.palette.primary.main,
                    theme.palette.mode === "dark"
                      ? 0.09
                      : 0.04,
                  ),
                })}
              >
                <Stack
                  direction={{
                    xs: "column",
                    sm: "row",
                  }}
                  justifyContent="space-between"
                  alignItems={{
                    xs: "flex-start",
                    sm: "center",
                  }}
                  spacing={2}
                >
                  <Box>
                    <Stack
                      direction="row"
                      alignItems="center"
                      spacing={1}
                      mb={0.5}
                    >
                      <Typography
                        variant="h6"
                        fontWeight={900}
                      >
                        {productLabel(detail)}
                      </Typography>

                      <Box
                        sx={{
                          width: 10,
                          height: 10,
                          borderRadius: "50%",
                          bgcolor: `${statusDotColor(
                            recordDisplayStatus(detail),
                          )}.main`,
                        }}
                      />
                    </Stack>
                    <ClientHistoryProductDetails record={detail} />

                    <Typography
                      color="text.secondary"
                    >
                      {fullName(
                        detail.cliente,
                      )}
                    </Typography>
                  </Box>

                  <Box
                    sx={{
                      textAlign: {
                        xs: "left",
                        sm: "right",
                      },
                    }}
                  >
                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      Importe total
                    </Typography>

                    <Typography
                      variant="h5"
                      fontWeight={900}
                      color="primary.main"
                    >
                      {formatCurrency(
                        detail.importe,
                      )}
                    </Typography>
                  </Box>
                </Stack>
              </Paper>

              <Grid container spacing={1.5}>
                {[
                  {
                    label: "Fecha",
                    value: formatDate(
                      detail.fecha_operacion,
                    ),
                  },
                  {
                    label: "Cantidad",
                    value: String(
                      asNumber(
                        detail.cantidad_total_productos ?? detail.cantidad,
                      ),
                    ),
                  },
                  {
                    label:
                      "Precio unitario",
                    value: (detail.detalles?.length ?? 0) > 1 ? "Ver desglose por producto" : formatCurrency(detail.detalles?.[0]?.precio_unitario ?? detail.precio_unitario),
                  },
                  {
                    label:
                      "Método de pago",
                    value:
                      detail.metodo_pago
                        ?.nombre ??
                      "No especificado",
                  },
                ].map((item) => (
                  <Grid
                    item
                    xs={12}
                    sm={6}
                    key={item.label}
                  >
                    <Paper
                      elevation={0}
                      sx={(theme) => ({
                        p: 1.75,
                        height: "100%",
                        borderRadius: 2.5,
                        border: 0,
                        bgcolor: alpha(
                          theme.palette.primary.main,
                          theme.palette.mode === "dark"
                            ? 0.065
                            : 0.028,
                        ),
                      })}
                    >
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        fontWeight={700}
                      >
                        {item.label}
                      </Typography>

                      <Typography
                        mt={0.4}
                        fontWeight={800}
                      >
                        {item.value}
                      </Typography>
                    </Paper>
                  </Grid>
                ))}
              </Grid>

              <Paper
                elevation={0}
                sx={(theme) => ({
                  p: 2,
                  borderRadius: 2.5,
                  border: 0,
                  bgcolor: alpha(
                    theme.palette.primary.main,
                    theme.palette.mode === "dark"
                      ? 0.06
                      : 0.025,
                  ),
                })}
              >
                <Typography
                  variant="caption"
                  color="text.secondary"
                  fontWeight={700}
                >
                  Concepto
                </Typography>

                <Typography
                  mt={0.5}
                >
                  {detail.concepto ??
                    "Sin concepto"}
                </Typography>
              </Paper>

              <Paper
                elevation={0}
                sx={(theme) => ({
                  p: 2,
                  borderRadius: 2.5,
                  border: 0,
                  bgcolor: alpha(
                    theme.palette.primary.main,
                    theme.palette.mode === "dark"
                      ? 0.06
                      : 0.025,
                  ),
                })}
              >
                <Typography
                  variant="caption"
                  color="text.secondary"
                  fontWeight={700}
                >
                  Observaciones
                </Typography>

                <Typography
                  mt={0.5}
                  sx={{
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {detail.observaciones ??
                    "Sin observaciones"}
                </Typography>
              </Paper>
            </Stack>
          ) : null}
        </DialogContent>

        <DialogActions
          sx={{
            flexDirection: { xs: "column", sm: "row" },
            alignItems: { xs: "stretch", sm: "center" },
            gap: 1,
            "& > :not(:first-of-type)": { ml: 0 },
            px: 3,
            py: 2,
            borderTop: "1px solid",
            borderColor: "divider",
            justifyContent:
              "space-between",
          }}
        >
          {detail ? (
            <Button
              variant="contained"
              startIcon={
                activeFileAction ===
                `pdf-download-${detail.id}` ? (
                  <CircularProgress
                    size={16}
                    color="inherit"
                  />
                ) : (
                  <DownloadRoundedIcon />
                )
              }
              disabled={
                activeFileAction ===
                `pdf-download-${detail.id}`
              }
              onClick={() =>
                void executeFileAction(
                  `pdf-download-${detail.id}`,
                  () =>
                    downloadSuperAdminClientHistoryPdf(
                      detail.id,
                      buildPdfFileName(
                        detail,
                      ),
                    ),
                )
              }
              sx={{
                borderRadius: 2.5,
                textTransform: "none",
                fontWeight: 900,
              }}
            >
              Descargar comprobante
            </Button>
          ) : (
            <Box />
          )}

          {detail?.status === "pendiente" && <Button variant="contained" color="success" startIcon={<PaymentsRoundedIcon />} disabled={!Number.isFinite(Number(detail.importe)) || Number(detail.importe) <= 0} onClick={() => { setPaymentSuccess(null); setPaymentRecord(detail); }} sx={{ borderRadius: 2, textTransform: "none", fontWeight: 750 }}>Marcar como pagado</Button>}
          <Button
            variant="outlined"
            onClick={() =>
              setDetail(null)
            }
            sx={{
              borderRadius: 2.5,
              textTransform: "none",
              fontWeight: 800,
            }}
          >
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(deleteRecord)} onClose={() => { if (!deleteSaving) setDeleteRecord(null); }} fullWidth maxWidth="xs">
        <DialogTitle sx={{ textAlign: "center", pt: 3 }}>
          <Box sx={{ mx: "auto", mb: 2, width: 64, height: 64, borderRadius: "50%", bgcolor: theme => alpha(theme.palette.error.main, 0.12), color: "error.main", display: "grid", placeItems: "center" }}><DeleteOutlineRoundedIcon sx={{ fontSize: 36 }} /></Box>
          ¿Estás seguro de eliminar este movimiento?
        </DialogTitle>
        <DialogContent><Stack spacing={2}>
          {deleteError && <Alert severity="error">{deleteError}</Alert>}
          <Typography>Cliente: {deleteRecord ? fullName(deleteRecord.cliente) : ""}</Typography>
          <Typography>Movimiento: {deleteRecord?.folio || deleteRecord?.id}</Typography>
          <Typography>Importe total: {formatCurrency(deleteRecord?.importe ?? 0)}</Typography>
          <Alert severity="warning">Esta acción es permanente y no se puede deshacer.</Alert>
        </Stack></DialogContent>
        <DialogActions><Button disabled={deleteSaving} onClick={() => setDeleteRecord(null)}>Cancelar</Button><Button color="error" variant="contained" disabled={deleteSaving} onClick={() => void handleDelete()} startIcon={deleteSaving ? <CircularProgress size={18} /> : <DeleteOutlineRoundedIcon />}>Eliminar movimiento</Button></DialogActions>
      </Dialog>
      <ClientHistoryMarkPaidDialog record={paymentRecord} onClose={() => setPaymentRecord(null)} onPaid={async (updated, message) => {
        setDetail(current => current?.id === updated.id ? updated : current);
        setRecords(current => current.map(record => record.id === updated.id ? updated : record));
        if (status === "pendiente" && page > 1) {
          setPage(1);
        } else {
          await loadHistory();
        }
        setPaymentSuccess(message || "El movimiento se marcó como pagado correctamente.");
      }} />

      <Dialog
        open={Boolean(pdfPreview)}
        onClose={() =>
          setPdfPreview(null)
        }
        fullWidth
        maxWidth="lg"
        PaperProps={{
          sx: {
            height: {
              xs: "92vh",
              md: "88vh",
            },
            borderRadius: 3,
          },
        }}
      >
        <DialogTitle>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            spacing={2}
          >
            <Stack
              direction="row"
              alignItems="center"
              spacing={1.25}
            >
              <PictureAsPdfRoundedIcon
                color="error"
              />

              <Typography
                variant="h6"
                fontWeight={900}
              >
                {pdfPreview?.title ??
                  "Documento PDF"}
              </Typography>
            </Stack>

            <IconButton
              onClick={() =>
                setPdfPreview(null)
              }
            >
              <CloseRoundedIcon />
            </IconButton>
          </Stack>
        </DialogTitle>

        <DialogContent
          dividers
          sx={{
            p: 0,
            display: "flex",
            minHeight: 0,
            bgcolor: "grey.100",
          }}
        >
          {pdfPreview ? (
            <Box
              component="iframe"
              src={pdfPreview.url}
              title={pdfPreview.title}
              sx={{
                width: "100%",
                height: "100%",
                minHeight: {
                  xs: "70vh",
                  md: "74vh",
                },
                border: 0,
                bgcolor: "background.paper",
              }}
            />
          ) : null}
        </DialogContent>

        <DialogActions
          sx={{
            justifyContent: "space-between",
          }}
        >
          {pdfPreview ? (
            <Button
              component="a"
              href={pdfPreview.url}
              download={pdfPreview.fileName}
              startIcon={
                <DownloadRoundedIcon />
              }
            >
              Descargar
            </Button>
          ) : (
            <Box />
          )}

          <Button
            onClick={() =>
              setPdfPreview(null)
            }
          >
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={Boolean(xmlPreview)}
        onClose={() => setXmlPreview(null)}
        fullWidth
        fullScreen={isMobile}
        maxWidth="lg"
        PaperProps={{
          sx: {
            height: {
              xs: "100dvh",
              sm: "88vh",
            },
            borderRadius: {
              xs: 0,
              sm: 3,
            },
          },
        }}
      >
        <DialogTitle>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            spacing={2}
          >
            <Stack
              direction="row"
              alignItems="center"
              spacing={1.25}
            >
              <DescriptionRoundedIcon color="success" />

              <Typography
                variant="h6"
                fontWeight={900}
              >
                {xmlPreview?.title ?? "Documento XML"}
              </Typography>
            </Stack>

            <IconButton
              onClick={() => setXmlPreview(null)}
            >
              <CloseRoundedIcon />
            </IconButton>
          </Stack>
        </DialogTitle>

        <DialogContent
          dividers
          sx={{
            p: 0,
            minHeight: 0,
            display: "flex",
            overflow: "hidden",
          }}
        >
          <Box
            sx={{
              flex: 1,
              minWidth: 0,
              minHeight: 0,
              overflow: "hidden",
            }}
          >
            <SyntaxHighlighter
              language="xml"
              style={
                theme.palette.mode === "dark"
                  ? vscDarkPlus
                  : vs
              }
              showLineNumbers
              wrapLongLines
              customStyle={{
                margin: 0,
                width: "100%",
                height: "100%",
                minHeight: isMobile ? "calc(100dvh - 138px)" : "68vh",
                padding: isMobile ? "12px" : "20px",
                overflow: "auto",
                background:
                  theme.palette.mode === "dark"
                    ? "#0d1117"
                    : "#ffffff",
                fontSize: isMobile ? "0.72rem" : "0.8rem",
                lineHeight: 1.55,
              }}
              codeTagProps={{
                style: {
                  fontFamily: "Consolas, Monaco, monospace",
                },
              }}
              lineNumberStyle={{
                minWidth: "3.25em",
                paddingRight: "1em",
                opacity: 0.55,
                userSelect: "none",
              }}
            >
              {formatXmlForDisplay(xmlPreview?.content ?? "")}
            </SyntaxHighlighter>
          </Box>
        </DialogContent>

        <DialogActions>
          <Button
            onClick={() => setXmlPreview(null)}
          >
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={Boolean(fiscalDocument)}
        onClose={closeFiscalDocumentDialog}
        fullWidth
        fullScreen={isMobile}
        maxWidth="lg"
        scroll="paper"
        PaperProps={{
          sx: {
            m: { xs: 0, sm: 2 },
            width: {
              xs: "100vw",
              sm: "calc(100vw - 32px)",
            },
            maxWidth: {
              xs: "100vw",
              sm: 1200,
            },
            height: {
              xs: "100dvh",
              sm: "calc(100dvh - 32px)",
            },
            maxHeight: {
              xs: "100dvh",
              sm: "calc(100dvh - 32px)",
            },
            borderRadius: {
              xs: 0,
              sm: 3,
            },
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
          },
        }}
      >
        <DialogTitle
          sx={{
            px: { xs: 1.25, sm: 3 },
            pt: { xs: 0.75, sm: 2 },
            pb: 0,
            flexShrink: 0,
            borderBottom: "1px solid",
            borderColor: "divider",
          }}
        >
          <Stack spacing={{ xs: 0.5, sm: 1.5 }}>
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              spacing={1}
            >
              <Stack
                direction="row"
                alignItems="center"
                spacing={{ xs: 0.75, sm: 1.25 }}
                sx={{ minWidth: 0 }}
              >
                <ReceiptLongRoundedIcon
                  color="info"
                  sx={{
                    display: { xs: "none", sm: "block" },
                    flexShrink: 0,
                  }}
                />

                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    variant="h6"
                    fontWeight={900}
                    noWrap
                    sx={{
                      fontSize: { xs: "0.92rem", sm: "1.25rem" },
                      lineHeight: 1.2,
                    }}
                  >
                    Factura {fiscalDocument?.record.factura?.serie ?? "TAE-WEB"}
                    {fiscalDocument?.record.factura?.folio
                      ? `-${fiscalDocument.record.factura.folio}`
                      : ""}
                  </Typography>

                  <Typography
                    variant="caption"
                    color="text.secondary"
                    noWrap
                    sx={{
                      display: { xs: "none", sm: "block" },
                    }}
                  >
                    {fiscalDocument?.record.factura?.uuid
                      ? `UUID ${fiscalDocument.record.factura.uuid}`
                      : `Movimiento #${fiscalDocument?.record.id ?? ""}`}
                  </Typography>
                </Box>
              </Stack>

              <IconButton
                size={isMobile ? "small" : "medium"}
                onClick={closeFiscalDocumentDialog}
                sx={{ flexShrink: 0 }}
              >
                <CloseRoundedIcon />
              </IconButton>
            </Stack>

            <Tabs
              value={fiscalDocument?.tab ?? "pdf"}
              onChange={(_event, value) =>
                void handleFiscalDocumentTabChange(
                  value as FiscalDocumentTab,
                )
              }
              variant="fullWidth"
              sx={{
                minHeight: { xs: 36, sm: 48 },
                "& .MuiTab-root": {
                  minHeight: { xs: 36, sm: 48 },
                  py: { xs: 0.5, sm: 1 },
                  fontSize: { xs: "0.72rem", sm: "0.875rem" },
                },
                "& .MuiTab-iconWrapper": {
                  fontSize: { xs: 18, sm: 20 },
                },
              }}
            >
              <Tab
                value="pdf"
                label="Vista PDF"
                icon={<PictureAsPdfRoundedIcon />}
                iconPosition="start"
              />

              <Tab
                value="xml"
                label="XML"
                icon={<DescriptionRoundedIcon />}
                iconPosition="start"
              />
            </Tabs>
          </Stack>
        </DialogTitle>

        <DialogContent
          sx={{
            p: 0,
            flex: 1,
            minHeight: 0,
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
            bgcolor: "background.default",
          }}
        >
          {fiscalDocument?.error ? (
            <Alert
              severity="error"
              onClose={() =>
                setFiscalDocument((current) =>
                  current
                    ? {
                        ...current,
                        error: null,
                      }
                    : current,
                )
              }
              sx={{ m: 2 }}
            >
              {fiscalDocument.error}
            </Alert>
          ) : null}

          {fiscalDocument?.tab === "pdf" ? (
            fiscalDocument.loadingPdf ? (
              <Stack
                flex={1}
                minHeight={420}
                alignItems="center"
                justifyContent="center"
                spacing={1.5}
              >
                <CircularProgress />
                <Typography color="text.secondary">
                  Consultando PDF en TaeConta...
                </Typography>
              </Stack>
            ) : fiscalDocument.pdfUrl ? (
              <Box
                component="iframe"
                src={buildPdfViewerUrl(fiscalDocument.pdfUrl)}
                title="Factura fiscal PDF"
                allowFullScreen
                sx={{
                  display: "block",
                  width: "100%",
                  height: "100%",
                  flex: 1,
                  minHeight: 0,
                  border: 0,
                  bgcolor: "background.paper",
                }}
              />
            ) : (
              <Stack
                flex={1}
                minHeight={420}
                alignItems="center"
                justifyContent="center"
                spacing={1.5}
              >
                <Typography color="text.secondary">
                  El PDF no está disponible.
                </Typography>

                <Button
                  variant="outlined"
                  onClick={() =>
                    fiscalDocument
                      ? void loadFiscalPdf(
                          fiscalDocument.record,
                        )
                      : undefined
                  }
                >
                  Reintentar
                </Button>
              </Stack>
            )
          ) : fiscalDocument?.loadingXml ? (
            <Stack
              flex={1}
              minHeight={420}
              alignItems="center"
              justifyContent="center"
              spacing={1.5}
            >
              <CircularProgress />
              <Typography color="text.secondary">
                Consultando XML en TaeConta...
              </Typography>
            </Stack>
          ) : fiscalDocument?.xmlContent ? (
            <Box
              sx={{
                flex: 1,
                minWidth: 0,
                minHeight: 0,
                overflow: "hidden",
              }}
            >
              <SyntaxHighlighter
                language="xml"
                style={
                  theme.palette.mode === "dark"
                    ? vscDarkPlus
                    : vs
                }
                showLineNumbers
                wrapLongLines
                customStyle={{
                  margin: 0,
                  width: "100%",
                  height: "100%",
                  minHeight: 0,
                  padding: isMobile ? "12px" : "20px",
                  overflow: "auto",
                  background:
                    theme.palette.mode === "dark"
                      ? "#0d1117"
                      : "#ffffff",
                  fontSize: isMobile ? "0.7rem" : "0.78rem",
                  lineHeight: 1.55,
                }}
                codeTagProps={{
                  style: {
                    fontFamily: "Consolas, Monaco, monospace",
                  },
                }}
                lineNumberStyle={{
                  minWidth: "3.25em",
                  paddingRight: "1em",
                  opacity: 0.55,
                  userSelect: "none",
                }}
              >
                {formatXmlForDisplay(
                  fiscalDocument.xmlContent,
                )}
              </SyntaxHighlighter>
            </Box>
          ) : (
            <Stack
              flex={1}
              minHeight={420}
              alignItems="center"
              justifyContent="center"
              spacing={1.5}
            >
              <Typography color="text.secondary">
                El XML no está disponible.
              </Typography>

              <Button
                variant="outlined"
                onClick={() =>
                  fiscalDocument
                    ? void loadFiscalXml(
                        fiscalDocument.record,
                      )
                    : undefined
                }
              >
                Reintentar
              </Button>
            </Stack>
          )}
        </DialogContent>

        <DialogActions
          sx={{
            px: { xs: 1.25, sm: 2.5 },
            pt: { xs: 0.75, sm: 1.5 },
            pb: {
              xs: "calc(8px + env(safe-area-inset-bottom))",
              sm: 1.5,
            },
            minHeight: { xs: 52, sm: 64 },
            flexShrink: 0,
            gap: 1,
            borderTop: "1px solid",
            borderColor: "divider",
            justifyContent: "space-between",
            bgcolor: "background.paper",
          }}
        >
          {fiscalDocument?.tab === "pdf" ? (
            <Button
              variant="contained"
              startIcon={
                activeFileAction ===
                `taeconta-pdf-download-${fiscalDocument.record.id}` ? (
                  <CircularProgress
                    size={17}
                    color="inherit"
                  />
                ) : (
                  <DownloadRoundedIcon />
                )
              }
              disabled={
                !fiscalDocument.pdfUrl ||
                fiscalDocument.loadingPdf ||
                activeFileAction ===
                  `taeconta-pdf-download-${fiscalDocument.record.id}`
              }
              onClick={() =>
                void downloadCurrentFiscalPdf()
              }
              sx={{
                minHeight: { xs: 36, sm: 40 },
                px: { xs: 1.5, sm: 2 },
                fontSize: { xs: "0.78rem", sm: "0.875rem" },
              }}
            >
              {activeFileAction ===
              `taeconta-pdf-download-${fiscalDocument.record.id}`
                ? "Descargando..."
                : "Descargar PDF"}
            </Button>
          ) : (
            <Button
              variant="contained"
              startIcon={
                activeFileAction ===
                `taeconta-xml-download-${fiscalDocument?.record.id}` ? (
                  <CircularProgress
                    size={17}
                    color="inherit"
                  />
                ) : (
                  <DownloadRoundedIcon />
                )
              }
              disabled={
                !fiscalDocument?.xmlContent ||
                fiscalDocument.loadingXml ||
                activeFileAction ===
                  `taeconta-xml-download-${fiscalDocument.record.id}`
              }
              onClick={() =>
                void downloadCurrentFiscalXml()
              }
              sx={{
                minHeight: { xs: 36, sm: 40 },
                px: { xs: 1.5, sm: 2 },
                fontSize: { xs: "0.78rem", sm: "0.875rem" },
              }}
            >
              {activeFileAction ===
              `taeconta-xml-download-${fiscalDocument?.record.id}`
                ? "Descargando..."
                : "Descargar XML"}
            </Button>
          )}

          <Button
            onClick={closeFiscalDocumentDialog}
            sx={{
              display: { xs: "none", sm: "inline-flex" },
            }}
          >
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={Boolean(invoiceRecord)}
        onClose={closeInvoiceDialog}
        fullWidth
        fullScreen={isMobile}
        maxWidth="md"
        scroll="paper"
        PaperProps={{
          sx: {
            borderRadius: {
              xs: 0,
              sm: 4,
            },
            height: {
              xs: "100dvh",
              sm: "auto",
            },
            maxHeight: {
              xs: "100dvh",
              sm: "calc(100% - 64px)",
            },
            overflow: "hidden",
          },
        }}
      >
        <DialogTitle
          sx={{
            borderBottom: "1px solid",
            borderColor: "divider",
          }}
        >
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            spacing={2}
          >
            <Stack
              direction="row"
              spacing={1.25}
              alignItems="center"
            >
              <Avatar
                sx={{
                  bgcolor: "info.main",
                }}
              >
                <RequestQuoteRoundedIcon />
              </Avatar>

              <Box>
                <Typography
                  variant="h6"
                  fontWeight={900}
                >
                  {previewTimbradoConfirmado(
                    invoicePreview,
                  )
                    ? "Detalle del CFDI"
                    : previewTimbradoRechazado(
                          invoicePreview,
                        )
                      ? "Corregir facturación"
                      : "Facturar movimiento"}
                </Typography>

                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  {invoiceRecord
                    ? `Movimiento #${invoiceRecord.id}`
                    : ""}
                </Typography>
              </Box>
            </Stack>

            <IconButton
              onClick={closeInvoiceDialog}
              disabled={invoiceSubmitting}
            >
              <CloseRoundedIcon />
            </IconButton>
          </Stack>
        </DialogTitle>

        <DialogContent
          dividers
          sx={{
            p: {
              xs: 2,
              sm: 3,
            },
          }}
        >
          {invoicePreviewLoading ? (
            <Stack
              minHeight={320}
              alignItems="center"
              justifyContent="center"
              spacing={1.5}
            >
              <CircularProgress />

              <Typography color="text.secondary">
                Validando información fiscal...
              </Typography>
            </Stack>
          ) : (
            <Stack spacing={2.5}>
              {invoiceError ? (
                <Alert
                  severity="error"
                  onClose={() =>
                    setInvoiceError(null)
                  }
                >
                  {invoiceError}
                </Alert>
              ) : null}

              {invoiceSuccess ? (
                <Alert severity="success">
                  {invoiceSuccess}
                </Alert>
              ) : null}

              {invoicePreview ? (
                <>
                  <FiscalProducts preview={invoicePreview} multiproduct={(invoiceRecord?.detalles?.length ?? 0) > 1} />
                  <Alert
                    severity={
                      previewTimbradoConfirmado(
                        invoicePreview,
                      )
                        ? "success"
                        : previewTimbradoProcesando(
                              invoicePreview,
                            )
                          ? "info"
                          : previewTimbradoRechazado(
                                invoicePreview,
                              )
                            ? "error"
                            : invoicePreview.can_invoice
                              ? "success"
                              : "warning"
                    }
                  >
                    {previewTimbradoConfirmado(
                      invoicePreview,
                    )
                      ? "El movimiento ya cuenta con un CFDI timbrado."
                      : previewTimbradoProcesando(
                            invoicePreview,
                          )
                        ? "El CFDI se encuentra en proceso de timbrado."
                        : previewTimbradoRechazado(
                              invoicePreview,
                            )
                          ? "El intento de timbrado fue rechazado. No se generó un CFDI ni documentos fiscales. Corrige los datos indicados y vuelve a intentarlo."
                          : invoicePreview.message}
                  </Alert>

                  {!previewTimbradoConfirmado(
                    invoicePreview,
                  ) &&
                  invoicePreview.data.faltantes.length >
                    0 ? (
                    <Alert severity="error">
                      <Typography
                        fontWeight={900}
                        mb={0.75}
                      >
                        Corrige lo siguiente:
                      </Typography>

                      <Stack
                        component="ul"
                        sx={{
                          m: 0,
                          pl: 2.5,
                        }}
                      >
                        {invoicePreview.data.faltantes.map(
                          (item) => (
                            <Typography
                              component="li"
                              variant="body2"
                              key={item}
                            >
                              {item}
                            </Typography>
                          ),
                        )}
                      </Stack>
                    </Alert>
                  ) : null}

                  {invoicePreview.data.advertencias.length >
                  0 ? (
                    <Alert severity="warning">
                      <Stack
                        component="ul"
                        sx={{
                          m: 0,
                          pl: 2.5,
                        }}
                      >
                        {invoicePreview.data.advertencias.map(
                          (item) => (
                            <Typography
                              component="li"
                              variant="body2"
                              key={item}
                            >
                              {item}
                            </Typography>
                          ),
                        )}
                      </Stack>
                    </Alert>
                  ) : null}

                  <Paper
                    variant="outlined"
                    sx={{
                      p: 2,
                      borderRadius: 3,
                    }}
                  >
                    <Typography
                      fontWeight={900}
                      mb={1.5}
                    >
                      Receptor
                    </Typography>

                    <Grid container spacing={1.5}>
                      <Grid item xs={12} sm={6}>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                        >
                          Nombre o razón social
                        </Typography>

                        <Typography fontWeight={800}>
                          {invoicePreview.data.cliente.nombre ||
                            "—"}
                        </Typography>
                      </Grid>

                      <Grid item xs={12} sm={6}>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                        >
                          RFC
                        </Typography>

                        <Typography fontWeight={800}>
                          {invoicePreview.data.cliente.rfc ||
                            "—"}
                        </Typography>
                      </Grid>

                      <Grid item xs={12} sm={6}>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                        >
                          Régimen fiscal
                        </Typography>

                        <Typography fontWeight={800}>
                          {invoicePreview.data.cliente
                            .regimen_fiscal || "—"}
                        </Typography>
                      </Grid>

                      <Grid item xs={12} sm={6}>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                        >
                          Código postal fiscal
                        </Typography>

                        <Typography fontWeight={800}>
                          {invoicePreview.data.cliente
                            .codigo_postal_fiscal || "—"}
                        </Typography>
                      </Grid>

                      <Grid item xs={12}>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                        >
                          Correo
                        </Typography>

                        <Typography fontWeight={800}>
                          {invoicePreview.data.cliente.correo ||
                            "—"}
                        </Typography>
                      </Grid>
                    </Grid>
                  </Paper>

                  <Paper
                    variant="outlined"
                    sx={{
                      p: 2,
                      borderRadius: 3,
                    }}
                  >
                    <Typography
                      fontWeight={900}
                      mb={1.5}
                    >
                      Producto
                    </Typography>

                    <Grid container spacing={1.5}>
                      <Grid item xs={12}>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                        >
                          Descripción
                        </Typography>

                        <Typography fontWeight={800}>
                          {invoicePreview.data.producto?.nombre ||
                            "—"}
                        </Typography>
                      </Grid>

                      <Grid item xs={6} sm={3}>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                        >
                          Cantidad
                        </Typography>

                        <Typography fontWeight={800}>
                          {formatFiscalAmount(
                            invoicePreview.data.producto?.cantidad,
                          )}
                        </Typography>
                      </Grid>

                      <Grid item xs={6} sm={3}>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                        >
                          Clave SAT
                        </Typography>

                        <Typography fontWeight={800}>
                          {invoicePreview.data.producto?.clave_producto || "—"}
                        </Typography>
                      </Grid>

                      <Grid item xs={6} sm={3}>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                        >
                          Unidad SAT
                        </Typography>

                        <Typography fontWeight={800}>
                          {invoicePreview.data.producto?.clave_unidad || "—"}
                        </Typography>
                      </Grid>

                      <Grid item xs={6} sm={3}>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                        >
                          IVA
                        </Typography>

                        <Typography fontWeight={800}>
                          16.00 %
                        </Typography>
                      </Grid>
                    </Grid>
                  </Paper>

                  <Paper
                    variant="outlined"
                    sx={{
                      p: 2,
                      borderRadius: 3,
                    }}
                  >
                    <Typography
                      fontWeight={900}
                      mb={1.5}
                    >
                      Desglose fiscal
                    </Typography>

                    <Stack spacing={1}>
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        spacing={2}
                      >
                        <Typography color="text.secondary">
                          Precio unitario con IVA
                        </Typography>

                        <Typography fontWeight={900}>
                          {formatFiscalCurrency(
                            invoicePreview.data.producto?.precio_unitario_con_iva,
                          )}
                        </Typography>
                      </Stack>

                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        spacing={2}
                      >
                        <Typography color="text.secondary">
                          Precio unitario sin IVA
                        </Typography>

                        <Typography fontWeight={900}>
                          {formatFiscalCurrency(
                            invoicePreview.data.producto?.precio_unitario_sin_iva,
                          )}
                        </Typography>
                      </Stack>

                      <Divider />

                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        spacing={2}
                      >
                        <Typography>
                          Subtotal
                        </Typography>

                        <Typography fontWeight={900}>
                          {formatFiscalCurrency(
                            invoicePreview.data.totales
                              .subtotal,
                          )}
                        </Typography>
                      </Stack>

                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        spacing={2}
                      >
                        <Typography>
                          IVA 16 %
                        </Typography>

                        <Typography fontWeight={900}>
                          {formatFiscalCurrency(
                            invoicePreview.data.totales.iva,
                          )}
                        </Typography>
                      </Stack>

                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        spacing={2}
                      >
                        <Typography
                          variant="h6"
                          fontWeight={900}
                        >
                          Total
                        </Typography>

                        <Typography
                          variant="h6"
                          fontWeight={900}
                          color="primary.main"
                        >
                          {formatFiscalCurrency(
                            invoicePreview.data.totales
                              .total,
                          )}
                        </Typography>
                      </Stack>
                    </Stack>
                  </Paper>

                  {!previewTimbradoConfirmado(
                    invoicePreview,
                  ) &&
                  !previewTimbradoProcesando(
                    invoicePreview,
                  ) ? (
                    <Paper
                      variant="outlined"
                      sx={{
                        p: 2,
                        borderRadius: 3,
                      }}
                    >
                      <Stack
                        direction={{
                          xs: "column",
                          sm: "row",
                        }}
                        justifyContent="space-between"
                        alignItems={{
                          xs: "flex-start",
                          sm: "center",
                        }}
                        spacing={1}
                        mb={1.5}
                      >
                        <Box>
                          <Typography
                            fontWeight={900}
                          >
                            Configuración del CFDI
                          </Typography>

                          <Typography
                            variant="caption"
                            color="text.secondary"
                          >
                            Selecciona el uso del CFDI y la forma de pago.
                          </Typography>
                        </Box>

                        <Chip
                          size="small"
                          label="Método PUE"
                          color="info"
                          variant="outlined"
                          sx={{
                            height: 24,
                            fontWeight: 800,
                          }}
                        />
                      </Stack>

                      <Grid
                        container
                        spacing={{ xs: 1.5, sm: 2 }}
                        alignItems="stretch"
                      >
                        <Grid item xs={12} sm={6}>
                          <FormControl
                            fullWidth
                            size="small"
                          >
                            <InputLabel>
                              Uso de CFDI
                            </InputLabel>

                            <Select
                              value={invoiceForm.usoCfdi}
                              label="Uso de CFDI"
                              MenuProps={
                                invoiceSelectMenuProps
                              }
                              renderValue={(value) => {
                                const selected =
                                  invoiceUsoCfdiOptions.find(
                                    (uso) =>
                                      uso.codigo ===
                                      String(value),
                                  );

                                return (
                                  <Typography
                                    variant="body2"
                                    noWrap
                                    title={
                                      selected?.nombre ??
                                      String(value)
                                    }
                                    sx={{
                                      minWidth: 0,
                                      fontSize: {
                                        xs: "0.88rem",
                                        sm: "0.86rem",
                                      },
                                    }}
                                  >
                                    {selected?.nombre ??
                                      String(value)}
                                  </Typography>
                                );
                              }}
                              onChange={(event) =>
                                setInvoiceForm(
                                  (current) => ({
                                    ...current,
                                    usoCfdi: String(
                                      event.target.value,
                                    ),
                                  }),
                                )
                              }
                              sx={{
                                "& .MuiSelect-select": {
                                  minWidth: 0,
                                  pr: 4.5,
                                },
                              }}
                            >
                              {invoiceUsoCfdiOptions.map(
                                (uso) => (
                                  <MenuItem
                                    key={uso.codigo}
                                    value={uso.codigo}
                                  >
                                    {uso.nombre}
                                  </MenuItem>
                                ),
                              )}
                            </Select>
                          </FormControl>
                        </Grid>

                        <Grid item xs={12} sm={6}>
                          <FormControl
                            fullWidth
                            size="small"
                          >
                            <InputLabel>
                              Forma de pago
                            </InputLabel>

                            <Select
                              value={invoiceForm.formaPago}
                              label="Forma de pago"
                              MenuProps={
                                invoiceSelectMenuProps
                              }
                              renderValue={(value) => {
                                const selected =
                                  FORMAS_PAGO_PUE.find(
                                    (forma) =>
                                      forma.codigo ===
                                      String(value),
                                  );

                                return (
                                  <Typography
                                    variant="body2"
                                    noWrap
                                    title={
                                      selected?.nombre ??
                                      String(value)
                                    }
                                    sx={{
                                      minWidth: 0,
                                      fontSize: {
                                        xs: "0.88rem",
                                        sm: "0.86rem",
                                      },
                                    }}
                                  >
                                    {selected?.nombre ??
                                      String(value)}
                                  </Typography>
                                );
                              }}
                              onChange={(event) =>
                                setInvoiceForm(
                                  (current) => ({
                                    ...current,
                                    formaPago: String(
                                      event.target.value,
                                    ),
                                  }),
                                )
                              }
                              sx={{
                                "& .MuiSelect-select": {
                                  minWidth: 0,
                                  pr: 4.5,
                                },
                              }}
                            >
                              {FORMAS_PAGO_PUE.map(
                                (forma) => (
                                  <MenuItem
                                    key={forma.codigo}
                                    value={forma.codigo}
                                  >
                                    {forma.nombre}
                                  </MenuItem>
                                ),
                              )}
                            </Select>
                          </FormControl>
                        </Grid>
                      </Grid>
                    </Paper>
                  ) : previewTimbradoConfirmado(
                    invoicePreview,
                  ) ? (
                    <Alert severity="success">
                      CFDI timbrado:{" "}
                      {
                        invoicePreview.data.timbrado
                          ?.serie
                      }
                      {invoicePreview.data.timbrado
                        ?.folio
                        ? `-${invoicePreview.data.timbrado.folio}`
                        : ""}
                      {invoicePreview.data.timbrado
                        ?.uuid
                        ? ` · UUID ${invoicePreview.data.timbrado.uuid}`
                        : ""}
                    </Alert>
                  ) : previewTimbradoProcesando(
                    invoicePreview,
                  ) ? (
                    <Alert severity="info">
                      Timbrado en proceso:{" "}
                      {
                        invoicePreview.data.timbrado
                          ?.serie
                      }
                      {invoicePreview.data.timbrado
                        ?.folio
                        ? `-${invoicePreview.data.timbrado.folio}`
                        : ""}
                    </Alert>
                  ) : (
                    <Alert severity="error">
                      Intento rechazado:{" "}
                      {
                        invoicePreview.data.timbrado
                          ?.serie
                      }
                      {invoicePreview.data.timbrado
                        ?.folio
                        ? `-${invoicePreview.data.timbrado.folio}`
                        : ""}
                      . No se generó UUID, PDF ni XML.
                    </Alert>
                  )}
                </>
              ) : null}
            </Stack>
          )}
        </DialogContent>

        <DialogActions
          sx={{
            px: 3,
            py: 2,
            borderTop: "1px solid",
            borderColor: "divider",
          }}
        >
          <Button
            onClick={closeInvoiceDialog}
            disabled={invoiceSubmitting}
          >
            Cerrar
          </Button>

          {previewTimbradoConfirmado(
            invoicePreview,
          ) &&
          invoicePreview?.data.timbrado
            ?.documentos_disponibles &&
          invoiceRecord ? (
            <Button
              variant="contained"
              color="info"
              startIcon={<ReceiptLongRoundedIcon />}
              onClick={() => {
                closeInvoiceDialog();
                void openFiscalDocumentDialog(
                  invoiceRecord,
                );
              }}
            >
              Ver factura
            </Button>
          ) : null}

          {invoicePreview &&
          !previewTimbradoConfirmado(
            invoicePreview,
          ) &&
          !previewTimbradoProcesando(
            invoicePreview,
          ) ? (
            <Button
              variant="contained"
              startIcon={
                invoiceSubmitting ? (
                  <CircularProgress
                    size={17}
                    color="inherit"
                  />
                ) : (
                  <RequestQuoteRoundedIcon />
                )
              }
              disabled={
                invoiceSubmitting ||
                (invoiceRecord?.detalles?.length ?? 0) > 1 ||
                (invoicePreview.data.productos?.length ?? invoicePreview.data.conceptos?.length ?? 0) > 1 ||
                !invoicePreview.can_invoice
              }
              onClick={() =>
                void handleInvoiceStamp()
              }
            >
              {invoiceSubmitting
                ? "Timbrando..."
                : previewTimbradoRechazado(
                      invoicePreview,
                    )
                  ? "Corregir y volver a intentar"
                  : "Confirmar y timbrar CFDI"}
            </Button>
          ) : null}
        </DialogActions>
      </Dialog>

      <Dialog
        open={paymentMethodsOpen}
        onClose={() =>
          !paymentMethodSaving &&
          setPaymentMethodsOpen(false)
        }
        fullWidth
        fullScreen={isMobile}
        maxWidth="md"
        scroll="paper"
        PaperProps={{
          sx: (theme) => ({
            borderRadius: {
              xs: 0,
              sm: 4,
            },
            overflow: "hidden",
            border: 0,
            bgcolor:
              theme.palette.mode === "dark"
                ? "#0b0f14"
                : theme.palette.background.paper,
            boxShadow:
              isMobile
                ? "none"
                : theme.palette.mode === "dark"
                  ? "0 26px 70px rgba(0, 0, 0, 0.5)"
                  : "0 24px 64px rgba(15, 23, 42, 0.16)",
          }),
        }}
      >
        <DialogTitle
          sx={(theme) => ({
            px: {
              xs: 2,
              sm: 3,
            },
            py: 2,
            borderBottom: "1px solid",
            borderColor:
              theme.palette.mode === "dark"
                ? "#202731"
                : theme.palette.divider,
            bgcolor:
              theme.palette.mode === "dark"
                ? "#0d1218"
                : theme.palette.background.paper,
          })}
        >
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            spacing={2}
          >
            <Stack
              direction="row"
              alignItems="center"
              spacing={1.25}
              sx={{ minWidth: 0 }}
            >
              <Avatar
                sx={(theme) => ({
                  width: 38,
                  height: 38,
                  flexShrink: 0,
                  bgcolor:
                    theme.palette.mode === "dark"
                      ? "#17212b"
                      : alpha(
                          theme.palette.primary.main,
                          0.08,
                        ),
                  color:
                    theme.palette.mode === "dark"
                      ? "#8fb4d1"
                      : theme.palette.primary.main,
                })}
              >
                <PaymentsRoundedIcon
                  sx={{ fontSize: 21 }}
                />
              </Avatar>

              <Box sx={{ minWidth: 0 }}>
                <Typography
                  variant="h6"
                  fontWeight={900}
                  sx={(theme) => ({
                    color:
                      theme.palette.mode === "dark"
                        ? "#edf1f5"
                        : theme.palette.text.primary,
                  })}
                >
                  Métodos de pago
                </Typography>

                <Typography
                  variant="body2"
                  sx={(theme) => ({
                    color:
                      theme.palette.mode === "dark"
                        ? "#8d97a4"
                        : theme.palette.text.secondary,
                  })}
                >
                  Administra las formas de pago disponibles para las ventas.
                </Typography>
              </Box>
            </Stack>

            <IconButton
              onClick={() =>
                setPaymentMethodsOpen(false)
              }
              disabled={paymentMethodSaving}
              sx={(theme) => ({
                flexShrink: 0,
                color:
                  theme.palette.mode === "dark"
                    ? "#aab3bd"
                    : theme.palette.text.secondary,
                bgcolor:
                  theme.palette.mode === "dark"
                    ? "#151a21"
                    : theme.palette.action.hover,
                "&:hover": {
                  bgcolor:
                    theme.palette.mode === "dark"
                      ? "#1b222b"
                      : theme.palette.action.selected,
                },
              })}
            >
              <CloseRoundedIcon />
            </IconButton>
          </Stack>
        </DialogTitle>

        <DialogContent
          sx={(theme) => ({
            p: {
              xs: 1.5,
              sm: 3,
            },
            bgcolor:
              theme.palette.mode === "dark"
                ? "#0b0f14"
                : "#f7f9fb",
          })}
        >
          <Stack spacing={2.25}>
            {paymentMethodError ? (
              <Alert
                severity="error"
                onClose={() =>
                  setPaymentMethodError(null)
                }
              >
                {paymentMethodError}
              </Alert>
            ) : null}

            <Paper
              elevation={0}
              sx={(theme) => ({
                p: {
                  xs: 1.5,
                  sm: 2,
                },
                borderRadius: 3,
                border: 0,
                bgcolor:
                  theme.palette.mode === "dark"
                    ? "#11161d"
                    : theme.palette.background.paper,
              })}
            >
              <Stack
                direction={{
                  xs: "column",
                  sm: "row",
                }}
                justifyContent="space-between"
                alignItems={{
                  xs: "flex-start",
                  sm: "center",
                }}
                spacing={0.75}
                mb={1.75}
              >
                <Box>
                  <Typography
                    fontWeight={900}
                    sx={(theme) => ({
                      color:
                        theme.palette.mode === "dark"
                          ? "#e7ebef"
                          : theme.palette.text.primary,
                    })}
                  >
                    {paymentMethodForm.id ===
                    null
                      ? "Nuevo método"
                      : "Editar método"}
                  </Typography>

                  <Typography
                    variant="caption"
                    sx={(theme) => ({
                      color:
                        theme.palette.mode === "dark"
                          ? "#7f8995"
                          : theme.palette.text.secondary,
                    })}
                  >
                    {paymentMethodForm.id ===
                    null
                      ? "Agrega una nueva forma de pago."
                      : "Actualiza la información del método seleccionado."}
                  </Typography>
                </Box>

                {paymentMethodForm.id !==
                null ? (
                  <Button
                    size="small"
                    variant="text"
                    startIcon={
                      <RefreshRoundedIcon />
                    }
                    onClick={
                      openNewPaymentMethod
                    }
                    sx={{
                      textTransform: "none",
                      fontWeight: 800,
                    }}
                  >
                    Nuevo
                  </Button>
                ) : null}
              </Stack>

              <Grid
                container
                spacing={1.5}
                alignItems="center"
              >
                <Grid
                  item
                  xs={12}
                  sm={5}
                >
                  <TextField
                    fullWidth
                    size="small"
                    label="Nombre"
                    placeholder="Ej. Transferencia"
                    value={
                      paymentMethodForm.nombre
                    }
                    onChange={(event) =>
                      setPaymentMethodForm(
                        (current) => ({
                          ...current,
                          nombre:
                            event.target
                              .value,
                        }),
                      )
                    }
                    sx={(theme) => ({
                      "& .MuiOutlinedInput-root": {
                        borderRadius: 2.25,
                        bgcolor:
                          theme.palette.mode === "dark"
                            ? "#0d1218"
                            : theme.palette.background.default,
                      },
                    })}
                  />
                </Grid>

                <Grid
                  item
                  xs={12}
                  sm={5}
                >
                  <TextField
                    fullWidth
                    size="small"
                    label="Descripción"
                    placeholder="Descripción breve"
                    value={
                      paymentMethodForm.descripcion
                    }
                    onChange={(event) =>
                      setPaymentMethodForm(
                        (current) => ({
                          ...current,
                          descripcion:
                            event.target
                              .value,
                        }),
                      )
                    }
                    sx={(theme) => ({
                      "& .MuiOutlinedInput-root": {
                        borderRadius: 2.25,
                        bgcolor:
                          theme.palette.mode === "dark"
                            ? "#0d1218"
                            : theme.palette.background.default,
                      },
                    })}
                  />
                </Grid>

                <Grid
                  item
                  xs={12}
                  sm={2}
                >
                  <Button
                    fullWidth
                    variant="contained"
                    onClick={() =>
                      void savePaymentMethod()
                    }
                    disabled={
                      paymentMethodSaving
                    }
                    startIcon={
                      paymentMethodSaving ? (
                        <CircularProgress
                          size={16}
                          color="inherit"
                        />
                      ) : paymentMethodForm.id ===
                        null ? (
                        <AddRoundedIcon />
                      ) : (
                        <EditRoundedIcon />
                      )
                    }
                    sx={{
                      minHeight: 40,
                      borderRadius: 2.25,
                      textTransform: "none",
                      fontWeight: 900,
                      boxShadow: "none",
                    }}
                  >
                    {paymentMethodForm.id ===
                    null
                      ? "Agregar"
                      : "Guardar"}
                  </Button>
                </Grid>
              </Grid>
            </Paper>

            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              spacing={2}
            >
              <Box>
                <Typography
                  fontWeight={900}
                  sx={(theme) => ({
                    color:
                      theme.palette.mode === "dark"
                        ? "#dfe4e9"
                        : theme.palette.text.primary,
                  })}
                >
                  Métodos registrados
                </Typography>

                <Typography
                  variant="caption"
                  sx={(theme) => ({
                    color:
                      theme.palette.mode === "dark"
                        ? "#7f8995"
                        : theme.palette.text.secondary,
                  })}
                >
                  Activa, desactiva o edita cada método.
                </Typography>
              </Box>

              <Chip
                size="small"
                label={`${paymentMethods.length} ${
                  paymentMethods.length === 1
                    ? "método"
                    : "métodos"
                }`}
                sx={(theme) => ({
                  fontWeight: 800,
                  bgcolor:
                    theme.palette.mode === "dark"
                      ? "#151b23"
                      : theme.palette.action.hover,
                  color:
                    theme.palette.mode === "dark"
                      ? "#9ca6b2"
                      : theme.palette.text.secondary,
                })}
              />
            </Stack>

            <Stack spacing={0.85}>
              {paymentMethods.map(
                (method) => (
                  <Paper
                    elevation={0}
                    key={method.id}
                    sx={(theme) => ({
                      px: {
                        xs: 1.25,
                        sm: 1.75,
                      },
                      py: 1.35,
                      borderRadius: 2.5,
                      border: "1px solid",
                      borderColor:
                        theme.palette.mode ===
                        "dark"
                          ? "#1c242d"
                          : theme.palette.divider,
                      bgcolor:
                        theme.palette.mode ===
                        "dark"
                          ? "#10151b"
                          : theme.palette.background.paper,
                      transition:
                        "background-color .15s ease, border-color .15s ease",
                      "&:hover": {
                        bgcolor:
                          theme.palette.mode ===
                          "dark"
                            ? "#121820"
                            : theme.palette.action.hover,
                        borderColor:
                          theme.palette.mode ===
                          "dark"
                            ? "#2a3541"
                            : theme.palette.divider,
                      },
                    })}
                  >
                    <Stack
                      direction={{
                        xs: "column",
                        sm: "row",
                      }}
                      justifyContent="space-between"
                      alignItems={{
                        xs: "stretch",
                        sm: "center",
                      }}
                      spacing={{
                        xs: 1.25,
                        sm: 2,
                      }}
                    >
                      <Stack
                        direction="row"
                        spacing={1.25}
                        alignItems="center"
                        sx={{
                          minWidth: 0,
                          flex: 1,
                        }}
                      >
                        <Avatar
                          sx={(theme) => ({
                            width: 36,
                            height: 36,
                            flexShrink: 0,
                            bgcolor:
                              theme.palette.mode ===
                              "dark"
                                ? "#17212a"
                                : alpha(
                                    theme.palette.primary.main,
                                    0.07,
                                  ),
                            color:
                              method.activo
                                ? theme.palette.primary.main
                                : theme.palette.text.disabled,
                          })}
                        >
                          <PaymentsRoundedIcon
                            sx={{
                              fontSize: 19,
                            }}
                          />
                        </Avatar>

                        <Box
                          sx={{
                            minWidth: 0,
                            flex: 1,
                          }}
                        >
                          <Stack
                            direction="row"
                            spacing={0.75}
                            alignItems="center"
                            useFlexGap
                            flexWrap="wrap"
                          >
                            <Typography
                              fontWeight={900}
                              sx={(theme) => ({
                                color:
                                  theme.palette.mode ===
                                  "dark"
                                    ? "#e6eaee"
                                    : theme.palette.text.primary,
                              })}
                            >
                              {method.nombre}
                            </Typography>

                            <Chip
                              size="small"
                              label={
                                method.activo
                                  ? "Activo"
                                  : "Inactivo"
                              }
                              color={
                                method.activo
                                  ? "success"
                                  : "default"
                              }
                              variant="outlined"
                              sx={{
                                height: 22,
                                fontSize: "0.69rem",
                                fontWeight: 800,
                              }}
                            />
                          </Stack>

                          <Typography
                            variant="body2"
                            noWrap
                            sx={(theme) => ({
                              mt: 0.2,
                              color:
                                theme.palette.mode ===
                                "dark"
                                  ? "#8a949f"
                                  : theme.palette.text.secondary,
                            })}
                          >
                            {method.descripcion ??
                              "Sin descripción"}
                          </Typography>

                          <Typography
                            variant="caption"
                            sx={(theme) => ({
                              display: "block",
                              mt: 0.25,
                              color:
                                theme.palette.mode ===
                                "dark"
                                  ? "#68727d"
                                  : theme.palette.text.disabled,
                            })}
                          >
                            {method.historiales_count ??
                              0}{" "}
                            movimientos relacionados
                          </Typography>
                        </Box>
                      </Stack>

                      <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent={{
                          xs: "space-between",
                          sm: "flex-end",
                        }}
                        spacing={0.4}
                      >
                        <Tooltip
                          title={
                            method.activo
                              ? "Desactivar"
                              : "Activar"
                          }
                        >
                          <Switch
                            size="small"
                            checked={method.activo}
                            onChange={() =>
                              void togglePaymentMethod(
                                method,
                              )
                            }
                          />
                        </Tooltip>

                        <Stack
                          direction="row"
                          spacing={0.35}
                        >
                          <Tooltip title="Editar">
                            <IconButton
                              size="small"
                              onClick={() =>
                                openEditPaymentMethod(
                                  method,
                                )
                              }
                              sx={(theme) => ({
                                color:
                                  theme.palette.mode ===
                                  "dark"
                                    ? "#9ca7b3"
                                    : theme.palette.text.secondary,
                                bgcolor:
                                  theme.palette.mode ===
                                  "dark"
                                    ? "#151b22"
                                    : theme.palette.action.hover,
                                "&:hover": {
                                  color:
                                    theme.palette.primary.main,
                                  bgcolor:
                                    theme.palette.mode ===
                                    "dark"
                                      ? "#1a222b"
                                      : theme.palette.action.selected,
                                },
                              })}
                            >
                              <EditRoundedIcon
                                fontSize="small"
                              />
                            </IconButton>
                          </Tooltip>

                          <Tooltip
                            title={
                              method.historiales_count >
                              0
                                ? "No se puede eliminar porque tiene movimientos relacionados"
                                : "Eliminar"
                            }
                          >
                            <span>
                              <IconButton
                                size="small"
                                disabled={
                                  method.historiales_count >
                                  0
                                }
                                onClick={() =>
                                  void removePaymentMethod(
                                    method,
                                  )
                                }
                                sx={(theme) => ({
                                  color:
                                    theme.palette.mode ===
                                    "dark"
                                      ? "#b07d7d"
                                      : theme.palette.error.main,
                                  bgcolor:
                                    theme.palette.mode ===
                                    "dark"
                                      ? "#1a1518"
                                      : alpha(
                                          theme.palette.error.main,
                                          0.05,
                                        ),
                                  "&:hover": {
                                    bgcolor:
                                      alpha(
                                        theme.palette.error.main,
                                        0.11,
                                      ),
                                  },
                                })}
                              >
                                <DeleteOutlineRoundedIcon
                                  fontSize="small"
                                />
                              </IconButton>
                            </span>
                          </Tooltip>
                        </Stack>
                      </Stack>
                    </Stack>
                  </Paper>
                ),
              )}
            </Stack>
          </Stack>
        </DialogContent>

        <DialogActions
          sx={(theme) => ({
            px: {
              xs: 1.5,
              sm: 3,
            },
            py: 1.5,
            borderTop: "1px solid",
            borderColor:
              theme.palette.mode === "dark"
                ? "#202731"
                : theme.palette.divider,
            bgcolor:
              theme.palette.mode === "dark"
                ? "#0d1218"
                : theme.palette.background.paper,
          })}
        >
          <Button
            onClick={() =>
              setPaymentMethodsOpen(false)
            }
            sx={(theme) => ({
              borderRadius: 2.25,
              textTransform: "none",
              fontWeight: 800,
              color:
                theme.palette.mode === "dark"
                  ? "#9ca6b2"
                  : theme.palette.text.secondary,
            })}
          >
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
