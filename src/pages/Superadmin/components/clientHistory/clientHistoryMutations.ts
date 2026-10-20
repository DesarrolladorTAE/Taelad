import { ClientHistoryRecord } from "../../../../services/superadminService";

export function canModifyMovement(record: ClientHistoryRecord) {
  const factura = record.factura;
  // Un intento fallido o pendiente de timbrado no constituye un CFDI.
  const fiscalReference = record.facturacion_status === "facturado" ||
    Boolean(record.uuid_fiscal?.trim() || factura?.uuid?.trim() || factura?.timbrado_at) ||
    factura?.estatus === "timbrada" || factura?.documentos_disponibles ||
    record.factura_pdf_disponible || record.xml_disponible ||
    record.documentos_manuales_disponibles || record.documentos_fiscales_disponibles;
  return ["pendiente", "pagado"].includes(record.status) && !fiscalReference;
}
