import type {CapabilityId, HelpdeskContext} from "./types.ts"

const DOCS = "https://github.com/protorians/raiton-kit-helpdesk/blob/main/docs/errors.md"

export interface HelpdeskErrorDefinition {
  code: string
  status: number
  message: string
  docsUrl: string
}

function define(code: string, status: number, message: string): HelpdeskErrorDefinition {
  return {code, status, message, docsUrl: `${DOCS}#${code.toLowerCase()}`}
}

export const HELPDESK_ERRORS = {
  CONFIG_INVALID: define("HELPDESK_CONFIG_INVALID", 500, "La configuration est invalide."),
  CONTRACT_INCOMPATIBLE: define("HELPDESK_CONTRACT_INCOMPATIBLE", 500, "Le contrat du kit est incompatible avec cette version du runtime."),
  CAPABILITY_UNKNOWN: define("HELPDESK_CAPABILITY_UNKNOWN", 500, "La capacit\u00e9 demand\u00e9e est inconnue."),
  CAPABILITY_DEPENDENCY: define("HELPDESK_CAPABILITY_DEPENDENCY", 500, "Une d\u00e9pendance de capacit\u00e9 est manquante."),
  CAPABILITY_DISABLED: define("HELPDESK_CAPABILITY_DISABLED", 403, "Cette capacit\u00e9 est d\u00e9sactiv\u00e9e."),
  SECRET_MISSING: define("HELPDESK_SECRET_MISSING", 500, "Un secret requis est absent de l'environnement."),
  ADAPTER_MISSING: define("HELPDESK_ADAPTER_MISSING", 500, "Aucun adaptateur de persistance n'est configur\u00e9."),
  ADAPTER_INCOMPLETE: define("HELPDESK_ADAPTER_INCOMPLETE", 500, "L'adaptateur de persistance est incomplet."),
  TENANT_REQUIRED: define("HELPDESK_TENANT_REQUIRED", 403, "Un tenant est requis pour cette op\u00e9ration."),
  TENANT_FORBIDDEN: define("HELPDESK_TENANT_FORBIDDEN", 403, "Acc\u00e8s refus\u00e9."),
  PERMISSION_DENIED: define("HELPDESK_PERMISSION_DENIED", 403, "Permission refus\u00e9e."),
  VALIDATION_FAILED: define("HELPDESK_VALIDATION_FAILED", 422, "La requ\u00eate est invalide."),
  IDEMPOTENCY_CONFLICT: define("HELPDESK_IDEMPOTENCY_CONFLICT", 409, "Cette op\u00e9ration a d\u00e9j\u00e0 \u00e9t\u00e9 trait\u00e9e avec un autre contenu."),
  NOT_IMPLEMENTED: define("HELPDESK_NOT_IMPLEMENTED", 501, "Cette op\u00e9ration n'est pas impl\u00e9ment\u00e9e."),
  TICKET_NOT_FOUND: define("HELPDESK_TICKET_NOT_FOUND", 404, "Ticket introuvable."),
  TICKET_INVALID: define("HELPDESK_TICKET_INVALID", 422, "Le ticket est invalide."),
  TICKET_INVALID_STATE: define("HELPDESK_TICKET_INVALID_STATE", 409, "Cette transition n'est pas autoris\u00e9e depuis le statut actuel du ticket."),
  TICKET_REPLY_FORBIDDEN: define("HELPDESK_TICKET_REPLY_FORBIDDEN", 403, "Le ticket est clos et ne peut plus recevoir de r\u00e9ponse."),
  MESSAGE_NOT_FOUND: define("HELPDESK_MESSAGE_NOT_FOUND", 404, "Message introuvable."),
  SLA_POLICY_NOT_FOUND: define("HELPDESK_SLA_POLICY_NOT_FOUND", 404, "Politique SLA introuvable."),
  SLA_POLICY_CONFLICT: define("HELPDESK_SLA_POLICY_CONFLICT", 409, "Une politique SLA existe d\u00e9j\u00e0 avec ce nom."),
  SLA_POLICY_INVALID: define("HELPDESK_SLA_POLICY_INVALID", 422, "La politique SLA est invalide."),
  SLA_NOT_APPLIED: define("HELPDESK_SLA_NOT_APPLIED", 409, "Aucune politique SLA n'est appliqu\u00e9e \u00e0 ce ticket."),
  SLA_NOT_FOUND: define("HELPDESK_SLA_NOT_FOUND", 404, "Calendrier SLA introuvable."),
  SLA_INVALID_STATE: define("HELPDESK_SLA_INVALID_STATE", 409, "Cette action n'est pas autoris\u00e9e dans l'\u00e9tat courant du SLA."),
  KB_ARTICLE_NOT_FOUND: define("HELPDESK_KB_ARTICLE_NOT_FOUND", 404, "Article de connaissance introuvable."),
  KB_ARTICLE_CONFLICT: define("HELPDESK_KB_ARTICLE_CONFLICT", 409, "Un article existe d\u00e9j\u00e0 avec ce slug."),
  KB_ARTICLE_INVALID: define("HELPDESK_KB_ARTICLE_INVALID", 422, "L'article est invalide."),
  CANNED_RESPONSE_NOT_FOUND: define("HELPDESK_CANNED_RESPONSE_NOT_FOUND", 404, "R\u00e9ponse type introuvable."),
  CANNED_RESPONSE_CONFLICT: define("HELPDESK_CANNED_RESPONSE_CONFLICT", 409, "Une r\u00e9ponse type existe d\u00e9j\u00e0 avec ce nom."),
  CANNED_RESPONSE_INVALID: define("HELPDESK_CANNED_RESPONSE_INVALID", 422, "La r\u00e9ponse type est invalide."),
  CANNED_VARIABLE_MISSING: define("HELPDESK_CANNED_VARIABLE_MISSING", 422, "Une variable requise est manquante pour le rendu."),
  CSAT_SURVEY_NOT_FOUND: define("HELPDESK_CSAT_SURVEY_NOT_FOUND", 404, "Enqu\u00eate CSAT introuvable."),
  CSAT_SURVEY_EXPIRED: define("HELPDESK_CSAT_SURVEY_EXPIRED", 410, "L'enqu\u00eate CSAT a expir\u00e9."),
  CSAT_ALREADY_RESPONDED: define("HELPDESK_CSAT_ALREADY_RESPONDED", 409, "Une r\u00e9ponse a d\u00e9j\u00e0 \u00e9t\u00e9 enregistr\u00e9e pour cette enqu\u00eate."),
  CSAT_INVALID: define("HELPDESK_CSAT_INVALID", 422, "La r\u00e9ponse CSAT est invalide."),
  CHANNEL_NOT_FOUND: define("HELPDESK_CHANNEL_NOT_FOUND", 404, "Canal introuvable."),
  CHANNEL_CONFLICT: define("HELPDESK_CHANNEL_CONFLICT", 409, "Un canal existe d\u00e9j\u00e0 avec cette cl\u00e9."),
  CHANNEL_INACTIVE: define("HELPDESK_CHANNEL_INACTIVE", 409, "Ce canal est d\u00e9sactiv\u00e9."),
  OMNICHANNEL_INVALID: define("HELPDESK_OMNICHANNEL_INVALID", 422, "Le message omnicanal est invalide."),
  OMNICHANNEL_DUPLICATE: define("HELPDESK_OMNICHANNEL_DUPLICATE", 409, "Ce message omnicanal est d\u00e9j\u00e0 ing\u00e9r\u00e9."),
  CONVERSATION_NOT_FOUND: define("HELPDESK_CONVERSATION_NOT_FOUND", 404, "Conversation introuvable."),
} as const

export type HelpdeskErrorCode = (typeof HELPDESK_ERRORS)[keyof typeof HELPDESK_ERRORS]["code"]

export class HelpdeskError extends Error {
  public readonly code: string
  public readonly status: number
  public readonly details?: Record<string, unknown>
  public readonly docsUrl: string

  constructor(definition: HelpdeskErrorDefinition | string, details?: Record<string, unknown>, message?: string) {
    const resolved = typeof definition === "string"
      ? Object.values(HELPDESK_ERRORS).find(error => error.code === definition) ?? HELPDESK_ERRORS.NOT_IMPLEMENTED
      : definition
    const hint = details?.hint ? ` ${String(details.hint)}` : ""
    super(message ?? `${resolved.message}${hint}`)
    this.name = "HelpdeskError"
    this.code = resolved.code
    this.status = resolved.status
    this.details = details
    this.docsUrl = resolved.docsUrl
  }

  toJSON(): Record<string, unknown> {
    return {
      error: true,
      code: this.code,
      status: this.status,
      statusCode: this.status,
      message: this.message,
      ...(this.details ? {details: this.details} : {}),
      docsUrl: this.docsUrl,
    }
  }
}

export function isHelpdeskError(error: unknown): error is HelpdeskError {
  return error instanceof HelpdeskError
    || Boolean(error && typeof error === "object" && (error as any).name === "HelpdeskError" && typeof (error as any).code === "string")
}

export function helpdeskErrorFor(code: string): HelpdeskErrorDefinition {
  return Object.values(HELPDESK_ERRORS).find(error => error.code === code) ?? HELPDESK_ERRORS.NOT_IMPLEMENTED
}

export function assertCapabilityError(capability: CapabilityId, active: CapabilityId[]): void {
  if (!active.includes(capability)) {
    throw new HelpdeskError(HELPDESK_ERRORS.CAPABILITY_DISABLED, {capability, active})
  }
}

export type {CapabilityId, HelpdeskContext}
