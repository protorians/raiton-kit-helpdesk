import {defineEvent, t} from "raiton/contracts"

const envelope = {
  eventId: t.string(),
  occurredAt: t.string(),
  tenantId: t.optional(t.string()),
  actorId: t.optional(t.string()),
  correlationId: t.optional(t.string()),
}

export const InstallationCompleted = defineEvent({
  name: "helpdesk.installation.completed",
  version: 1,
  payload: t.object({...envelope, capabilities: t.array(t.string()), adapter: t.string()}),
})

export const Started = defineEvent({
  name: "helpdesk.started",
  version: 1,
  payload: t.object({...envelope, capabilities: t.array(t.string()), adapter: t.string()}),
})

export const TicketCreated = defineEvent({
  name: "helpdesk.ticket.created",
  version: 1,
  payload: t.object({
    ...envelope,
    entityId: t.optional(t.string()),
    data: t.optional(t.any()),
  }),
})
export const TicketUpdated = defineEvent({
  name: "helpdesk.ticket.updated",
  version: 1,
  payload: t.object({
    ...envelope,
    entityId: t.optional(t.string()),
    data: t.optional(t.any()),
  }),
})
export const TicketReplied = defineEvent({
  name: "helpdesk.ticket.replied",
  version: 1,
  payload: t.object({
    ...envelope,
    entityId: t.optional(t.string()),
    data: t.optional(t.any()),
  }),
})
export const SlaApplied = defineEvent({
  name: "helpdesk.sla.applied",
  version: 1,
  payload: t.object({
    ...envelope,
    entityId: t.optional(t.string()),
    data: t.optional(t.any()),
  }),
})
export const SlaBreached = defineEvent({
  name: "helpdesk.sla.breached",
  version: 1,
  payload: t.object({
    ...envelope,
    entityId: t.optional(t.string()),
    data: t.optional(t.any()),
  }),
})
export const SlaEscalated = defineEvent({
  name: "helpdesk.sla.escalated",
  version: 1,
  payload: t.object({
    ...envelope,
    entityId: t.optional(t.string()),
    data: t.optional(t.any()),
  }),
})
export const KbPublished = defineEvent({
  name: "helpdesk.kb.published",
  version: 1,
  payload: t.object({
    ...envelope,
    entityId: t.optional(t.string()),
    data: t.optional(t.any()),
  }),
})
export const CannedCreated = defineEvent({
  name: "helpdesk.canned.created",
  version: 1,
  payload: t.object({
    ...envelope,
    entityId: t.optional(t.string()),
    data: t.optional(t.any()),
  }),
})
export const CsatSent = defineEvent({
  name: "helpdesk.csat.sent",
  version: 1,
  payload: t.object({
    ...envelope,
    entityId: t.optional(t.string()),
    data: t.optional(t.any()),
  }),
})
export const CsatResponded = defineEvent({
  name: "helpdesk.csat.responded",
  version: 1,
  payload: t.object({
    ...envelope,
    entityId: t.optional(t.string()),
    data: t.optional(t.any()),
  }),
})
export const OmnichannelIngested = defineEvent({
  name: "helpdesk.omnichannel.ingested",
  version: 1,
  payload: t.object({
    ...envelope,
    entityId: t.optional(t.string()),
    data: t.optional(t.any()),
  }),
})
export const OmnichannelReplied = defineEvent({
  name: "helpdesk.omnichannel.replied",
  version: 1,
  payload: t.object({
    ...envelope,
    entityId: t.optional(t.string()),
    data: t.optional(t.any()),
  }),
})
export const AuditRecorded = defineEvent({
  name: "helpdesk.audit.recorded",
  version: 1,
  payload: t.object({
    ...envelope,
    entityId: t.optional(t.string()),
    data: t.optional(t.any()),
  }),
})

export const HELPDESK_EVENTS = {
  InstallationCompleted,
  Started,
  TicketCreated,
  TicketUpdated,
  TicketReplied,
  SlaApplied,
  SlaBreached,
  SlaEscalated,
  KbPublished,
  CannedCreated,
  CsatSent,
  CsatResponded,
  OmnichannelIngested,
  OmnichannelReplied,
  AuditRecorded,
} as const

const SENSITIVE_KEY = /(secret|password|passwd|token|authorization|api[-_]?key|signing[-_]?key|encryption[-_]?key|cvv|cvc|security[-_]?code|card[-_]?number|cardnumber|pan|credit[-_]?card|ssn|social[-_]?security)/i

/** Recursively removes secrets, tokens and unnecessary PII from events and audits. */
export function sanitizeHelpdeskData(value: unknown, depth = 0): unknown {
  if (depth > 8) return "[TRUNCATED]"
  if (Array.isArray(value)) return value.map(item => sanitizeHelpdeskData(item, depth + 1))
  if (value && typeof value === "object") {
    const result: Record<string, unknown> = {}
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY.test(key)) result[key] = "[REDACTED]"
      else if (entry && typeof entry === "object") result[key] = sanitizeHelpdeskData(entry, depth + 1)
      else result[key] = entry
    }
    return result
  }
  return value
}

export type KitEventContext = {tenantId?: string | null; actorId?: string | null; correlationId?: string | null}
export type KitEventListener = (name: string, payload: Record<string, unknown>, context?: KitEventContext) => void | Promise<void>
export type KitEventHost = (definition: {name: string; version?: number}, payload: Record<string, unknown>, metadata: Record<string, unknown>) => Promise<void> | void

export class KitEventPublisher {
  private readonly listeners = new Map<string, Set<KitEventListener>>()
  private host: KitEventHost | null = null

  setHost(host: KitEventHost | null): void {
    this.host = host
  }

  on(name: string, listener: KitEventListener): () => void {
    const listeners = this.listeners.get(name) ?? new Set<KitEventListener>()
    listeners.add(listener)
    this.listeners.set(name, listeners)
    return () => listeners.delete(listener)
  }

  async publish(
    definition: {name: string; version?: number},
    payload: Record<string, unknown>,
    context: KitEventContext = {},
    occurredAt: string = new Date().toISOString(),
  ): Promise<Record<string, unknown>> {
    const envelope = {
      eventId: crypto.randomUUID(),
      occurredAt,
      ...(context.tenantId ? {tenantId: context.tenantId} : {}),
      ...(context.actorId ? {actorId: context.actorId} : {}),
      ...(context.correlationId ? {correlationId: context.correlationId} : {}),
      ...(sanitizeHelpdeskData(payload) as Record<string, unknown>),
    }
    for (const listener of this.listeners.get(definition.name) ?? []) await listener(definition.name, envelope, context)
    for (const listener of this.listeners.get("*") ?? []) await listener(definition.name, envelope, context)
    if (this.host) {
      await this.host(definition, envelope, {
        actorId: context.actorId ?? null,
        tenantId: context.tenantId ?? null,
        correlationId: context.correlationId ?? null,
      })
    }
    return envelope
  }
}
