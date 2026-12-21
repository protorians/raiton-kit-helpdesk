import crypto from "node:crypto"
import type {KitHelpdeskKernel} from "../kernel.ts"
import {HELPDESK_ERRORS, HelpdeskError} from "../errors.ts"
import {
  assertNonEmptyString,
  assertNonNegativeInteger,
  assertOptionalString,
  assertPositiveInteger,
  isPlainObject,
  normalizeDate,
  normalizeEmail,
  normalizeLocale,
  normalizeStringArray,
  scopedFind,
} from "./helpers.ts"
import {
  CannedCreated,
  CsatResponded,
  CsatSent,
  KbPublished,
  OmnichannelIngested,
  OmnichannelReplied,
  SlaApplied,
  SlaBreached,
  SlaEscalated,
  TicketCreated,
  TicketReplied,
  TicketUpdated,
} from "../events.ts"
import type {
  CannedResponse,
  CsatSurvey,
  HelpdeskContext,
  KbArticle,
  OmnichannelChannel,
  SlaEvent,
  SlaPolicy,
  TicketMessage,
  TicketPriority,
  TicketStatus,
  HelpdeskTicket,
} from "../types.ts"

function err(suffix: keyof typeof HELPDESK_ERRORS, details?: Record<string, unknown>, message?: string): HelpdeskError {
  return new HelpdeskError(HELPDESK_ERRORS[suffix], details, message)
}

function tenantOf(kernel: KitHelpdeskKernel, ctx: HelpdeskContext): string | null {
  return kernel.tenantOf(ctx)
}

function sortByCreated<T extends {createdAt: string; id: string}>(items: T[]): T[] {
  return items.sort((left, right) => left.createdAt.localeCompare(right.createdAt) || left.id.localeCompare(right.id))
}

function latestForTicket(events: SlaEvent[], ticketId: string): SlaEvent | null {
  const found = events.filter(event => event.ticketId === ticketId)
  if (!found.length) return null
  return sortByCreated(found).at(-1) ?? null
}

const PRIORITIES: TicketPriority[] = ["low", "normal", "high", "urgent"]
const STATUSES: TicketStatus[] = ["new", "open", "pending", "resolved", "closed"]

const TICKET_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  new: ["open", "pending", "resolved", "closed"],
  open: ["pending", "resolved", "closed"],
  pending: ["open", "resolved", "closed"],
  resolved: ["open", "closed"],
  closed: [],
}

function extractVariables(body: string): string[] {
  const names = new Set<string>()
  const pattern = /\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g
  let match: RegExpExecArray | null
  while ((match = pattern.exec(body)) !== null) names.add(match[1])
  return [...names]
}

function normalizeSlug(value: unknown): string {
  const slug = assertNonEmptyString(value, "slug").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  if (!slug) throw err("KB_ARTICLE_INVALID", {field: "slug"})
  return slug
}

export class TicketsService {
  constructor(private readonly kernel: KitHelpdeskKernel) {}
  private get adapter() { return this.kernel.adapter }

  async findRecord(ticketId: string, tenantId: string | null): Promise<HelpdeskTicket> {
    const ticket = await scopedFind(this.adapter.tickets, String(ticketId ?? ""), tenantId)
    if (!ticket) throw err("TICKET_NOT_FOUND", {ticketId})
    return ticket
  }

  private validatePriority(value: unknown): TicketPriority {
    const priority = String(value ?? this.kernel.config.tickets.defaultPriority) as TicketPriority
    if (!PRIORITIES.includes(priority)) throw err("TICKET_INVALID", {field: "priority", value})
    return priority
  }

  async create(input: any, ctx: HelpdeskContext = {}): Promise<HelpdeskTicket> {
    this.kernel.assertCapability("tickets")
    const tenantId = tenantOf(this.kernel, ctx)
    const subject = assertNonEmptyString(input.subject, "subject")
    if (subject.length > this.kernel.config.tickets.maxSubjectLength) {
      throw err("TICKET_INVALID", {field: "subject", max: this.kernel.config.tickets.maxSubjectLength})
    }
    const description = assertNonEmptyString(input.description, "description")
    if (description.length > this.kernel.config.tickets.maxMessageLength) {
      throw err("TICKET_INVALID", {field: "description", max: this.kernel.config.tickets.maxMessageLength})
    }
    const requesterEmail = normalizeEmail(input.requesterEmail, "requesterEmail")
    const now = this.kernel.iso()
    const ticket = await this.adapter.tickets.create({
      tenantId,
      subject,
      description,
      priority: this.validatePriority(input.priority),
      status: "new",
      channel: input.channel ? assertNonEmptyString(input.channel, "channel") : "web",
      requesterName: assertOptionalString(input.requesterName, "requesterName"),
      requesterEmail,
      queue: input.queue ? assertNonEmptyString(input.queue, "queue") : "general",
      assigneeId: assertOptionalString(input.assigneeId, "assigneeId"),
      tags: normalizeStringArray(input.tags, "tags"),
      metadata: isPlainObject(input.metadata) ? input.metadata : {},
      history: [{at: now, action: "created", actorId: ctx.actorId ?? null}],
      firstResponseAt: null,
      resolvedAt: null,
      closedAt: null,
      redactedAt: null,
      eraseReason: null,
    })
    await this.kernel.audit("ticket", ticket.id, "create", "allow", ctx, {priority: ticket.priority, queue: ticket.queue, channel: ticket.channel})
    await this.kernel.emit(TicketCreated, {entityId: ticket.id, data: {priority: ticket.priority, queue: ticket.queue, channel: ticket.channel}}, ctx)
    return ticket
  }

  async get(ticketId: string, ctx: HelpdeskContext = {}): Promise<HelpdeskTicket> {
    this.kernel.assertCapability("tickets")
    return this.findRecord(ticketId, tenantOf(this.kernel, ctx))
  }

  async list(filters: {status?: string; priority?: string; queue?: string; assigneeId?: string; search?: string} = {}, ctx: HelpdeskContext = {}): Promise<HelpdeskTicket[]> {
    this.kernel.assertCapability("tickets")
    const tenantId = tenantOf(this.kernel, ctx)
    const where: any = {tenantId}
    if (filters.status) where.status = filters.status
    if (filters.priority) where.priority = filters.priority
    if (filters.queue) where.queue = filters.queue
    if (filters.assigneeId) where.assigneeId = filters.assigneeId
    let tickets = await this.adapter.tickets.findMany(where)
    if (filters.search?.trim()) {
      const text = filters.search.trim().toLowerCase()
      tickets = tickets.filter((ticket: HelpdeskTicket) =>
        [ticket.subject, ticket.description, ticket.requesterEmail, ticket.requesterName ?? "", ...ticket.tags]
          .some(value => String(value).toLowerCase().includes(text)))
    }
    return sortByCreated(tickets as HelpdeskTicket[])
  }

  async update(input: any, ctx: HelpdeskContext = {}): Promise<HelpdeskTicket> {
    this.kernel.assertCapability("tickets")
    const tenantId = tenantOf(this.kernel, ctx)
    const ticket = await this.findRecord(input.ticketId, tenantId)
    if (ticket.status === "closed") throw err("TICKET_INVALID_STATE", {ticketId: ticket.id, status: ticket.status})
    if (ticket.redactedAt) throw err("TICKET_INVALID_STATE", {ticketId: ticket.id, reason: "redacted"})
    const patch = isPlainObject(input.patch) ? input.patch : input
    const next: Partial<HelpdeskTicket> = {}
    if (patch.subject !== undefined) {
      const subject = assertNonEmptyString(patch.subject, "subject")
      if (subject.length > this.kernel.config.tickets.maxSubjectLength) throw err("TICKET_INVALID", {field: "subject"})
      next.subject = subject
    }
    if (patch.description !== undefined) {
      const description = assertNonEmptyString(patch.description, "description")
      if (description.length > this.kernel.config.tickets.maxMessageLength) throw err("TICKET_INVALID", {field: "description"})
      next.description = description
    }
    if (patch.priority !== undefined) next.priority = this.validatePriority(patch.priority)
    if (patch.queue !== undefined) next.queue = assertNonEmptyString(patch.queue, "queue")
    if (patch.assigneeId !== undefined) next.assigneeId = assertOptionalString(patch.assigneeId, "assigneeId")
    if (patch.requesterName !== undefined) next.requesterName = assertOptionalString(patch.requesterName, "requesterName")
    if (patch.tags !== undefined) next.tags = normalizeStringArray(patch.tags, "tags")
    if (patch.metadata !== undefined) next.metadata = isPlainObject(patch.metadata) ? patch.metadata : {}
    next.history = [...ticket.history, {at: this.kernel.iso(), action: "updated", actorId: ctx.actorId ?? null}]
    const updated = (await this.adapter.tickets.update(ticket.id, next))!
    await this.kernel.audit("ticket", ticket.id, "update", "allow", ctx, {fields: Object.keys(next)})
    await this.kernel.emit(TicketUpdated, {entityId: ticket.id, data: {fields: Object.keys(next)}}, ctx)
    return updated
  }

  async reply(input: any, ctx: HelpdeskContext = {}): Promise<TicketMessage> {
    this.kernel.assertCapability("tickets")
    const tenantId = tenantOf(this.kernel, ctx)
    const ticket = await this.findRecord(input.ticketId, tenantId)
    if (ticket.status === "closed") throw err("TICKET_REPLY_FORBIDDEN", {ticketId: ticket.id})
    const body = assertNonEmptyString(input.body, "body")
    if (body.length > this.kernel.config.tickets.maxMessageLength) {
      throw err("TICKET_INVALID", {field: "body", max: this.kernel.config.tickets.maxMessageLength})
    }
    const authorType = (input.authorType ? String(input.authorType) : "agent") as TicketMessage["authorType"]
    if (!["requester", "agent", "system"].includes(authorType)) throw err("TICKET_INVALID", {field: "authorType", value: authorType})
    const visibility = (input.visibility ? String(input.visibility) : "public") as TicketMessage["visibility"]
    if (!["public", "internal"].includes(visibility)) throw err("TICKET_INVALID", {field: "visibility", value: visibility})
    const now = this.kernel.iso()
    const message = await this.adapter.ticketMessages.create({
      tenantId,
      ticketId: ticket.id,
      direction: authorType === "requester" ? "inbound" : "outbound",
      authorType,
      authorId: input.authorId ? String(input.authorId) : ctx.actorId ?? null,
      body,
      visibility,
      channel: input.channel ? assertNonEmptyString(input.channel, "channel") : ticket.channel,
      channelId: null,
      externalId: null,
      metadata: {},
      redactedAt: null,
    })
    const nextStatus: TicketStatus = ticket.status === "new" || ticket.status === "pending" ? "open" : ticket.status
    const firstResponseAt = !ticket.firstResponseAt && authorType === "agent" ? now : ticket.firstResponseAt ?? null
    const updated = (await this.adapter.tickets.update(ticket.id, {
      status: nextStatus,
      firstResponseAt,
      history: [...ticket.history, {at: now, action: "replied", actorId: ctx.actorId ?? null, note: visibility}],
    }))!
    if (this.kernel.config.capabilities.includes("sla")) {
      const event = latestForTicket(await this.adapter.slaEvents.findMany({tenantId, ticketId: ticket.id}), ticket.id)
      if (event && !event.firstResponseAt && authorType === "agent") {
        await this.adapter.slaEvents.update(event.id, {
          firstResponseAt: now,
          history: [...event.history, {at: now, action: "first-response", actorId: ctx.actorId ?? null, note: visibility}],
        })
      }
    }
    await this.kernel.audit("ticket", ticket.id, "reply", "allow", ctx, {messageId: message.id, visibility})
    await this.kernel.emit(TicketUpdated, {entityId: ticket.id, data: {status: updated.status}}, ctx)
    await this.kernel.emit(TicketReplied, {entityId: ticket.id, data: {messageId: message.id, visibility, authorType}}, ctx)
    return message
  }

  async transition(input: any, ctx: HelpdeskContext = {}): Promise<HelpdeskTicket> {
    this.kernel.assertCapability("tickets")
    const tenantId = tenantOf(this.kernel, ctx)
    const ticket = await this.findRecord(input.ticketId, tenantId)
    const status = String(input.status ?? "") as TicketStatus
    if (!STATUSES.includes(status)) throw err("TICKET_INVALID", {field: "status", value: status})
    if (ticket.status === status) return ticket
    if (!TICKET_TRANSITIONS[ticket.status].includes(status)) {
      throw err("TICKET_INVALID_STATE", {ticketId: ticket.id, from: ticket.status, to: status})
    }
    const reason = assertOptionalString(input.reason, "reason")
    const now = this.kernel.iso()
    const patch: Partial<HelpdeskTicket> = {
      status,
      history: [...ticket.history, {at: now, action: `transition:${status}`, actorId: ctx.actorId ?? null, note: reason}],
    }
    if (status === "resolved") patch.resolvedAt = now
    if (status === "closed") patch.closedAt = now
    if (status === "open" && ticket.status === "resolved") patch.resolvedAt = null
    const updated = (await this.adapter.tickets.update(ticket.id, patch))!
    if (this.kernel.config.capabilities.includes("sla")) {
      const event = latestForTicket(await this.adapter.slaEvents.findMany({tenantId, ticketId: ticket.id}), ticket.id)
      if (event) {
        const pauseStatuses = this.kernel.config.sla.pauseStatuses
        if (pauseStatuses.includes(status) && event.state === "active") {
          await this.adapter.slaEvents.update(event.id, {
            state: "paused",
            pausedAt: now,
            pauseReason: `status:${status}`,
            history: [...event.history, {at: now, action: "paused", actorId: ctx.actorId ?? null, note: `status:${status}`}],
          })
        } else if (!pauseStatuses.includes(status) && event.state === "paused" && event.pauseReason?.startsWith("status:")) {
          const pausedAt = Date.parse(event.pausedAt ?? now)
          const elapsed = Math.max(0, Date.parse(now) - pausedAt)
          await this.adapter.slaEvents.update(event.id, {
            state: "active",
            pausedAt: null,
            pauseReason: null,
            totalPausedMs: event.totalPausedMs + elapsed,
            firstResponseDueAt: new Date(Date.parse(event.firstResponseDueAt) + elapsed).toISOString(),
            resolutionDueAt: new Date(Date.parse(event.resolutionDueAt) + elapsed).toISOString(),
            history: [...event.history, {at: now, action: "resumed", actorId: ctx.actorId ?? null, note: `status:${status}`}],
          })
        }
        if (status === "resolved" && !event.resolvedAt) {
          const current = (await this.adapter.slaEvents.findById(event.id)) ?? event
          await this.adapter.slaEvents.update(event.id, {
            resolvedAt: now,
            state: current.breachedAt ? current.state : "met",
            history: [...current.history, {at: now, action: "resolved", actorId: ctx.actorId ?? null}],
          })
        }
      }
    }
    await this.kernel.audit("ticket", ticket.id, "transition", "allow", ctx, {from: ticket.status, to: status, reason})
    await this.kernel.emit(TicketUpdated, {entityId: ticket.id, data: {status}}, ctx)
    if (status === "resolved") await this.kernel.notify("ticket_resolved", updated.requesterEmail, {ticketId: updated.id, subject: updated.subject})
    return updated
  }

  async assign(input: any, ctx: HelpdeskContext = {}): Promise<HelpdeskTicket> {
    this.kernel.assertCapability("tickets")
    const tenantId = tenantOf(this.kernel, ctx)
    const ticket = await this.findRecord(input.ticketId, tenantId)
    if (ticket.status === "closed") throw err("TICKET_INVALID_STATE", {ticketId: ticket.id, status: ticket.status})
    const assigneeId = assertNonEmptyString(input.assigneeId, "assigneeId")
    const queue = input.queue !== undefined ? assertNonEmptyString(input.queue, "queue") : ticket.queue
    const now = this.kernel.iso()
    const updated = (await this.adapter.tickets.update(ticket.id, {
      assigneeId,
      queue,
      status: ticket.status === "new" ? "open" : ticket.status,
      history: [...ticket.history, {at: now, action: "assigned", actorId: ctx.actorId ?? null, note: assigneeId}],
    }))!
    await this.kernel.audit("ticket", ticket.id, "assign", "allow", ctx, {assigneeId, queue})
    await this.kernel.emit(TicketUpdated, {entityId: ticket.id, data: {assigneeId, queue}}, ctx)
    return updated
  }

  async messages(ticketId: string, ctx: HelpdeskContext = {}): Promise<TicketMessage[]> {
    this.kernel.assertCapability("tickets")
    const tenantId = tenantOf(this.kernel, ctx)
    const ticket = await this.findRecord(ticketId, tenantId)
    return sortByCreated(await this.adapter.ticketMessages.findMany({tenantId, ticketId: ticket.id}) as TicketMessage[])
  }

  async redact(ticketId: string, reason: string, ctx: HelpdeskContext = {}): Promise<HelpdeskTicket> {
    this.kernel.assertCapability("tickets")
    const tenantId = tenantOf(this.kernel, ctx)
    const normalizedReason = assertNonEmptyString(reason, "reason")
    const ticket = await this.findRecord(ticketId, tenantId)
    if (ticket.redactedAt) return ticket
    const now = this.kernel.iso()
    const messages = await this.adapter.ticketMessages.findMany({tenantId, ticketId: ticket.id})
    for (const message of messages) {
      await this.adapter.ticketMessages.update(message.id, {
        body: "[REDACTED]",
        authorId: null,
        metadata: {},
        redactedAt: now,
      })
    }
    const redacted = (await this.adapter.tickets.update(ticket.id, {
      subject: "[REDACTED]",
      description: "[REDACTED]",
      requesterName: null,
      requesterEmail: `redacted+${ticket.id}@invalid.local`,
      tags: [],
      metadata: {},
      redactedAt: now,
      eraseReason: normalizedReason,
      history: [...ticket.history, {at: now, action: "redacted", actorId: ctx.actorId ?? null, note: normalizedReason}],
    }))!
    await this.kernel.audit("ticket", ticket.id, "redact", "allow", ctx, {reason: normalizedReason, messages: messages.length})
    await this.kernel.emit(TicketUpdated, {entityId: ticket.id, data: {redacted: true}}, ctx)
    return redacted
  }

  async execute(action: string, input: any, ctx: HelpdeskContext = {}): Promise<unknown> {
    const data = input ?? {}
    switch (action) {
      case "create": return this.create(data, ctx)
      case "get": return this.get(data.ticketId, ctx)
      case "list": return this.list(data, ctx)
      case "update": return this.update(data, ctx)
      case "reply": return this.reply(data, ctx)
      case "transition": return this.transition(data, ctx)
      case "assign": return this.assign(data, ctx)
      case "messages": return this.messages(data.ticketId, ctx)
      case "redact": return this.redact(data.ticketId, data.reason, ctx)
      default: throw err("VALIDATION_FAILED", {field: "action", value: action})
    }
  }
}

export class SlaService {
  constructor(private readonly kernel: KitHelpdeskKernel) {}
  private get adapter() { return this.kernel.adapter }

  async findPolicy(policyId: string, tenantId: string | null): Promise<SlaPolicy> {
    const policy = await scopedFind(this.adapter.slaPolicies, String(policyId ?? ""), tenantId)
    if (!policy) throw err("SLA_POLICY_NOT_FOUND", {policyId})
    return policy as SlaPolicy
  }

  private validatePolicyInput(input: any, base?: Partial<SlaPolicy>): {
    name: string
    priorities: string[]
    firstResponseMinutes: number
    resolutionMinutes: number
    pauseStatuses: string[]
    escalateAfterMinutes: number | null
    escalateTo: string | null
    active: boolean
  } {
    const name = input.name !== undefined ? assertNonEmptyString(input.name, "name") : assertNonEmptyString(base?.name, "name")
    const firstResponseMinutes = input.firstResponseMinutes !== undefined
      ? assertPositiveInteger(input.firstResponseMinutes, "firstResponseMinutes", 525_600)
      : (base?.firstResponseMinutes as number)
    const resolutionMinutes = input.resolutionMinutes !== undefined
      ? assertPositiveInteger(input.resolutionMinutes, "resolutionMinutes", 525_600)
      : (base?.resolutionMinutes as number)
    if (resolutionMinutes < firstResponseMinutes) throw err("SLA_POLICY_INVALID", {field: "resolutionMinutes", hint: "resolutionMinutes doit être supérieur ou égal à firstResponseMinutes."})
    const priorities = input.priorities !== undefined
      ? normalizeStringArray(input.priorities, "priorities")
      : base?.priorities ?? []
    for (const priority of priorities) if (!PRIORITIES.includes(priority as TicketPriority)) throw err("SLA_POLICY_INVALID", {field: "priorities", value: priority})
    const pauseStatuses = input.pauseStatuses !== undefined
      ? normalizeStringArray(input.pauseStatuses, "pauseStatuses")
      : base?.pauseStatuses ?? [...this.kernel.config.sla.pauseStatuses]
    for (const status of pauseStatuses) if (!STATUSES.includes(status as TicketStatus)) throw err("SLA_POLICY_INVALID", {field: "pauseStatuses", value: status})
    const escalateAfterMinutes = input.escalateAfterMinutes !== undefined
      ? (input.escalateAfterMinutes === null ? null : assertNonNegativeInteger(input.escalateAfterMinutes, "escalateAfterMinutes", 525_600))
      : base?.escalateAfterMinutes ?? null
    const escalateTo = input.escalateTo !== undefined ? assertOptionalString(input.escalateTo, "escalateTo") : base?.escalateTo ?? null
    const active = input.active !== undefined ? Boolean(input.active) : base?.active ?? true
    return {name, priorities, firstResponseMinutes, resolutionMinutes, pauseStatuses, escalateAfterMinutes, escalateTo, active}
  }

  async createPolicy(input: any, ctx: HelpdeskContext = {}): Promise<SlaPolicy> {
    this.kernel.assertCapability("sla")
    const tenantId = tenantOf(this.kernel, ctx)
    const values = this.validatePolicyInput(input)
    if (await this.adapter.slaPolicies.findOne({tenantId, name: values.name})) {
      throw err("SLA_POLICY_CONFLICT", {name: values.name})
    }
    const policy = await this.adapter.slaPolicies.create({tenantId, ...values}) as SlaPolicy
    await this.kernel.audit("slaPolicy", policy.id, "create", "allow", ctx, {name: policy.name})
    return policy
  }

  async updatePolicy(input: any, ctx: HelpdeskContext = {}): Promise<SlaPolicy> {
    this.kernel.assertCapability("sla")
    const tenantId = tenantOf(this.kernel, ctx)
    const existing = await this.findPolicy(input.policyId, tenantId)
    const patch = isPlainObject(input.patch) ? input.patch : input
    const values = this.validatePolicyInput(patch, existing)
    if (values.name !== existing.name) {
      const duplicate = await this.adapter.slaPolicies.findOne({tenantId, name: values.name})
      if (duplicate && duplicate.id !== existing.id) throw err("SLA_POLICY_CONFLICT", {name: values.name})
    }
    const updated = (await this.adapter.slaPolicies.update(existing.id, values))! as SlaPolicy
    await this.kernel.audit("slaPolicy", existing.id, "update", "allow", ctx, {fields: Object.keys(values)})
    return updated
  }

  async listPolicies(ctx: HelpdeskContext = {}): Promise<SlaPolicy[]> {
    this.kernel.assertCapability("sla")
    const tenantId = tenantOf(this.kernel, ctx)
    return sortByCreated(await this.adapter.slaPolicies.findMany({tenantId}) as SlaPolicy[])
  }

  private async findTicket(ticketId: string, tenantId: string | null): Promise<HelpdeskTicket> {
    const ticket = await scopedFind(this.adapter.tickets, String(ticketId ?? ""), tenantId)
    if (!ticket) throw err("TICKET_NOT_FOUND", {ticketId})
    return ticket as HelpdeskTicket
  }

  async apply(input: any, ctx: HelpdeskContext = {}): Promise<SlaEvent> {
    this.kernel.assertCapability("sla")
    const tenantId = tenantOf(this.kernel, ctx)
    const ticket = await this.findTicket(input.ticketId, tenantId)
    let policy: SlaPolicy | null
    if (input.policyId) {
      policy = await this.findPolicy(input.policyId, tenantId)
      if (!policy.active) throw err("SLA_POLICY_INVALID", {policyId: policy.id, reason: "inactive"})
    } else {
      const policies = (await this.adapter.slaPolicies.findMany({tenantId, active: true}) as SlaPolicy[])
      const matching = policies.filter(entry => entry.priorities.length === 0 || entry.priorities.includes(ticket.priority))
      policy = matching.find(entry => entry.priorities.includes(ticket.priority)) ?? matching.find(entry => entry.priorities.length === 0) ?? null
      if (!policy) throw err("SLA_NOT_APPLIED", {ticketId: ticket.id, reason: "no_policy"})
    }
    const existing = latestForTicket(await this.adapter.slaEvents.findMany({tenantId, ticketId: ticket.id}) as SlaEvent[], ticket.id)
    if (existing && ["active", "paused", "breached", "escalated"].includes(existing.state)) {
      throw err("SLA_INVALID_STATE", {ticketId: ticket.id, state: existing.state})
    }
    const nowMs = this.kernel.now()
    const now = new Date(nowMs).toISOString()
    const event = await this.adapter.slaEvents.create({
      tenantId,
      ticketId: ticket.id,
      policyId: policy.id,
      state: "active",
      firstResponseDueAt: new Date(nowMs + policy.firstResponseMinutes * 60_000).toISOString(),
      resolutionDueAt: new Date(nowMs + policy.resolutionMinutes * 60_000).toISOString(),
      firstResponseAt: ticket.firstResponseAt ?? null,
      resolvedAt: ticket.resolvedAt ?? null,
      pausedAt: null,
      pauseReason: null,
      totalPausedMs: 0,
      breachedAt: null,
      breachedType: null,
      escalatedAt: null,
      history: [{at: now, action: "applied", actorId: ctx.actorId ?? null, note: policy.name}],
    }) as SlaEvent
    await this.kernel.audit("slaEvent", event.id, "apply", "allow", ctx, {ticketId: ticket.id, policyId: policy.id})
    await this.kernel.emit(SlaApplied, {entityId: event.id, data: {ticketId: ticket.id, policyId: policy.id, firstResponseDueAt: event.firstResponseDueAt, resolutionDueAt: event.resolutionDueAt}}, ctx)
    return event
  }

  async status(ticketId: string, ctx: HelpdeskContext = {}): Promise<SlaEvent> {
    this.kernel.assertCapability("sla")
    const tenantId = tenantOf(this.kernel, ctx)
    const ticket = await this.findTicket(ticketId, tenantId)
    const event = latestForTicket(await this.adapter.slaEvents.findMany({tenantId, ticketId: ticket.id}) as SlaEvent[], ticket.id)
    if (!event) throw err("SLA_NOT_APPLIED", {ticketId: ticket.id})
    return event
  }

  async pause(ticketId: string, reason: string, ctx: HelpdeskContext = {}): Promise<SlaEvent> {
    this.kernel.assertCapability("sla")
    const tenantId = tenantOf(this.kernel, ctx)
    const normalizedReason = assertNonEmptyString(reason, "reason")
    const ticket = await this.findTicket(ticketId, tenantId)
    const event = latestForTicket(await this.adapter.slaEvents.findMany({tenantId, ticketId: ticket.id}) as SlaEvent[], ticket.id)
    if (!event) throw err("SLA_NOT_APPLIED", {ticketId: ticket.id})
    if (event.state !== "active") throw err("SLA_INVALID_STATE", {ticketId: ticket.id, state: event.state})
    const now = this.kernel.iso()
    const updated = (await this.adapter.slaEvents.update(event.id, {
      state: "paused",
      pausedAt: now,
      pauseReason: normalizedReason,
      history: [...event.history, {at: now, action: "paused", actorId: ctx.actorId ?? null, note: normalizedReason}],
    }))! as SlaEvent
    await this.kernel.audit("slaEvent", event.id, "pause", "allow", ctx, {reason: normalizedReason})
    return updated
  }

  async resume(ticketId: string, ctx: HelpdeskContext = {}): Promise<SlaEvent> {
    this.kernel.assertCapability("sla")
    const tenantId = tenantOf(this.kernel, ctx)
    const ticket = await this.findTicket(ticketId, tenantId)
    const event = latestForTicket(await this.adapter.slaEvents.findMany({tenantId, ticketId: ticket.id}) as SlaEvent[], ticket.id)
    if (!event) throw err("SLA_NOT_APPLIED", {ticketId: ticket.id})
    if (event.state !== "paused" || !event.pausedAt) throw err("SLA_INVALID_STATE", {ticketId: ticket.id, state: event.state})
    const nowMs = this.kernel.now()
    const elapsed = Math.max(0, nowMs - Date.parse(event.pausedAt))
    const now = new Date(nowMs).toISOString()
    const updated = (await this.adapter.slaEvents.update(event.id, {
      state: "active",
      pausedAt: null,
      pauseReason: null,
      totalPausedMs: event.totalPausedMs + elapsed,
      firstResponseDueAt: new Date(Date.parse(event.firstResponseDueAt) + elapsed).toISOString(),
      resolutionDueAt: new Date(Date.parse(event.resolutionDueAt) + elapsed).toISOString(),
      history: [...event.history, {at: now, action: "resumed", actorId: ctx.actorId ?? null, note: `pausedMs:${elapsed}`}],
    }))! as SlaEvent
    await this.kernel.audit("slaEvent", event.id, "resume", "allow", ctx, {pausedMs: elapsed})
    return updated
  }

  async scan(ctx: HelpdeskContext = {}): Promise<{checked: number; breached: string[]; escalated: string[]; warned: Array<{ticketId: string; type: string; dueAt: string}>}> {
    this.kernel.assertCapability("sla")
    const tenantId = tenantOf(this.kernel, ctx)
    const nowMs = this.kernel.now()
    const now = new Date(nowMs).toISOString()
    const events = await this.adapter.slaEvents.findMany({tenantId}) as SlaEvent[]
    const policies = new Map<string, SlaPolicy>()
    for (const policy of await this.adapter.slaPolicies.findMany({tenantId}) as SlaPolicy[]) policies.set(policy.id, policy)
    const breached: string[] = []
    const escalated: string[] = []
    const warned: Array<{ticketId: string; type: string; dueAt: string}> = []
    let checked = 0
    for (const event of events) {
      if (!["active", "breached"].includes(event.state)) continue
      checked += 1
      let current = event
      if (current.state === "active" && !current.breachedAt) {
        const firstDue = Date.parse(current.firstResponseDueAt)
        const resolutionDue = Date.parse(current.resolutionDueAt)
        const firstLate = !current.firstResponseAt && nowMs >= firstDue
        const resolutionLate = !current.resolvedAt && nowMs >= resolutionDue
        if (firstLate || resolutionLate) {
          const type = firstLate ? "first-response" : "resolution"
          const dueAt = firstLate ? current.firstResponseDueAt : current.resolutionDueAt
          current = (await this.adapter.slaEvents.update(current.id, {
            state: "breached",
            breachedAt: now,
            breachedType: type,
            history: [...current.history, {at: now, action: "breached", note: type}],
          }))! as SlaEvent
          breached.push(current.id)
          await this.kernel.audit("slaEvent", current.id, "breach", "allow", ctx, {ticketId: current.ticketId, type, dueAt})
          await this.kernel.emit(SlaBreached, {entityId: current.id, data: {ticketId: current.ticketId, policyId: current.policyId, type, dueAt}}, ctx)
          await this.kernel.notify("sla_breached", null, {ticketId: current.ticketId, policyId: current.policyId, type, dueAt})
        }
      }
      if (current.state === "breached" && !current.escalatedAt) {
        const policy = policies.get(current.policyId)
        const delayMs = (policy?.escalateAfterMinutes ?? 0) * 60_000
        const breachedAt = Date.parse(current.breachedAt ?? now)
        if (nowMs >= breachedAt + delayMs) {
          current = (await this.adapter.slaEvents.update(current.id, {
            state: "escalated",
            escalatedAt: now,
            history: [...current.history, {at: now, action: "escalated", actorId: ctx.actorId ?? null, note: policy?.escalateTo ?? null}],
          }))! as SlaEvent
          escalated.push(current.id)
          await this.kernel.audit("slaEvent", current.id, "escalate", "allow", ctx, {ticketId: current.ticketId, escalateTo: policy?.escalateTo ?? null})
          await this.kernel.emit(SlaEscalated, {entityId: current.id, data: {ticketId: current.ticketId, policyId: current.policyId, escalateTo: policy?.escalateTo ?? null}}, ctx)
          await this.kernel.notify("sla_escalated", null, {ticketId: current.ticketId, escalateTo: policy?.escalateTo ?? null})
        }
      }
      if (current.state === "active" && !current.breachedAt) {
        const threshold = nowMs + this.kernel.config.sla.warnBeforeBreachMinutes * 60_000
        if (!current.firstResponseAt && Date.parse(current.firstResponseDueAt) <= threshold && Date.parse(current.firstResponseDueAt) > nowMs) {
          warned.push({ticketId: current.ticketId, type: "first-response", dueAt: current.firstResponseDueAt})
        }
        if (!current.resolvedAt && Date.parse(current.resolutionDueAt) <= threshold && Date.parse(current.resolutionDueAt) > nowMs) {
          warned.push({ticketId: current.ticketId, type: "resolution", dueAt: current.resolutionDueAt})
        }
      }
    }
    return {checked, breached, escalated, warned}
  }

  async execute(action: string, input: any, ctx: HelpdeskContext = {}): Promise<unknown> {
    const data = input ?? {}
    switch (action) {
      case "create-policy": return this.createPolicy(data, ctx)
      case "update-policy": return this.updatePolicy(data, ctx)
      case "list-policies": return this.listPolicies(ctx)
      case "apply": return this.apply(data, ctx)
      case "status": return this.status(data.ticketId, ctx)
      case "pause": return this.pause(data.ticketId, data.reason, ctx)
      case "resume": return this.resume(data.ticketId, ctx)
      case "scan": return this.scan(ctx)
      default: throw err("VALIDATION_FAILED", {field: "action", value: action})
    }
  }
}

export class KnowledgeBaseService {
  constructor(private readonly kernel: KitHelpdeskKernel) {}
  private get adapter() { return this.kernel.adapter }

  async findArticle(articleId: string, tenantId: string | null): Promise<KbArticle> {
    const article = await scopedFind(this.adapter.kbArticles, String(articleId ?? ""), tenantId)
    if (!article) throw err("KB_ARTICLE_NOT_FOUND", {articleId})
    return article as KbArticle
  }

  private normalizeStatus(value: unknown, fallback: KbArticle["status"]): KbArticle["status"] {
    const status = String(value ?? fallback) as KbArticle["status"]
    if (!["draft", "published", "archived"].includes(status)) throw err("KB_ARTICLE_INVALID", {field: "status", value: status})
    return status
  }

  async createArticle(input: any, ctx: HelpdeskContext = {}): Promise<KbArticle> {
    this.kernel.assertCapability("knowledge-base")
    const tenantId = tenantOf(this.kernel, ctx)
    const title = assertNonEmptyString(input.title, "title")
    const slug = normalizeSlug(input.slug)
    const body = assertNonEmptyString(input.body, "body")
    const locale = input.locale ? normalizeLocale(input.locale) : this.kernel.config.defaultLocale
    if (await this.adapter.kbArticles.findOne({tenantId, slug, locale})) throw err("KB_ARTICLE_CONFLICT", {slug, locale})
    const status = this.normalizeStatus(input.status, this.kernel.config.knowledgeBase.publicByDefault ? "published" : "draft")
    const now = this.kernel.iso()
    const article = await this.adapter.kbArticles.create({
      tenantId,
      title,
      slug,
      body,
      category: assertOptionalString(input.category, "category"),
      tags: normalizeStringArray(input.tags, "tags"),
      locale,
      status,
      publishedAt: status === "published" ? now : null,
      authorId: ctx.actorId ?? null,
      helpfulCount: 0,
      unhelpfulCount: 0,
      feedback: [],
    }) as KbArticle
    await this.kernel.audit("kbArticle", article.id, "create", "allow", ctx, {slug, locale, status})
    if (status === "published") await this.kernel.emit(KbPublished, {entityId: article.id, data: {slug, locale}}, ctx)
    return article
  }

  async updateArticle(input: any, ctx: HelpdeskContext = {}): Promise<KbArticle> {
    this.kernel.assertCapability("knowledge-base")
    const tenantId = tenantOf(this.kernel, ctx)
    const article = await this.findArticle(input.articleId, tenantId)
    const patch = isPlainObject(input.patch) ? input.patch : input
    const next: Partial<KbArticle> = {}
    if (patch.title !== undefined) next.title = assertNonEmptyString(patch.title, "title")
    if (patch.slug !== undefined) next.slug = normalizeSlug(patch.slug)
    if (patch.body !== undefined) next.body = assertNonEmptyString(patch.body, "body")
    if (patch.category !== undefined) next.category = assertOptionalString(patch.category, "category")
    if (patch.tags !== undefined) next.tags = normalizeStringArray(patch.tags, "tags")
    if (patch.locale !== undefined) next.locale = normalizeLocale(patch.locale)
    if (patch.status !== undefined) {
      const status = this.normalizeStatus(patch.status, article.status)
      next.status = status
      if (status === "published" && article.status !== "published") next.publishedAt = this.kernel.iso()
    }
    const slug = next.slug ?? article.slug
    const locale = next.locale ?? article.locale
    if (slug !== article.slug || locale !== article.locale) {
      const duplicate = await this.adapter.kbArticles.findOne({tenantId, slug, locale})
      if (duplicate && duplicate.id !== article.id) throw err("KB_ARTICLE_CONFLICT", {slug, locale})
    }
    const updated = (await this.adapter.kbArticles.update(article.id, next))! as KbArticle
    await this.kernel.audit("kbArticle", article.id, "update", "allow", ctx, {fields: Object.keys(next)})
    if (updated.status === "published" && article.status !== "published") {
      await this.kernel.emit(KbPublished, {entityId: updated.id, data: {slug: updated.slug, locale: updated.locale}}, ctx)
    }
    return updated
  }

  async publish(articleId: string, ctx: HelpdeskContext = {}): Promise<KbArticle> {
    this.kernel.assertCapability("knowledge-base")
    const tenantId = tenantOf(this.kernel, ctx)
    const article = await this.findArticle(articleId, tenantId)
    if (article.status === "published") return article
    const now = this.kernel.iso()
    const updated = (await this.adapter.kbArticles.update(article.id, {
      status: "published",
      publishedAt: article.publishedAt ?? now,
    }))! as KbArticle
    await this.kernel.audit("kbArticle", article.id, "publish", "allow", ctx, {slug: article.slug})
    await this.kernel.emit(KbPublished, {entityId: article.id, data: {slug: article.slug, locale: article.locale}}, ctx)
    return updated
  }

  async get(articleId: string, ctx: HelpdeskContext = {}): Promise<KbArticle> {
    this.kernel.assertCapability("knowledge-base")
    return this.findArticle(articleId, tenantOf(this.kernel, ctx))
  }

  async search(input: any, ctx: HelpdeskContext = {}): Promise<KbArticle[]> {
    this.kernel.assertCapability("knowledge-base")
    const tenantId = tenantOf(this.kernel, ctx)
    const query = assertNonEmptyString(input.query, "query")
    if (query.length < this.kernel.config.knowledgeBase.minSearchLength) return []
    const limit = input.limit === undefined ? 20 : assertPositiveInteger(input.limit, "limit", 100)
    const tokens = query.toLowerCase().split(/\s+/).filter(Boolean)
    const articles = await this.adapter.kbArticles.findMany({tenantId, status: "published"}) as KbArticle[]
    const scored = articles.map(article => {
      const title = article.title.toLowerCase()
      const slug = article.slug.toLowerCase()
      const body = article.body.toLowerCase()
      const tags = article.tags.join(" ").toLowerCase()
      const category = (article.category ?? "").toLowerCase()
      let score = 0
      for (const token of tokens) {
        if (title.includes(token)) score += 5
        if (slug.includes(token)) score += 3
        if (tags.includes(token)) score += 2
        if (category.includes(token)) score += 2
        if (body.includes(token)) score += 1
      }
      return {article, score}
    }).filter(entry => entry.score > 0)
    scored.sort((left, right) => right.score - left.score || (right.article.publishedAt ?? "").localeCompare(left.article.publishedAt ?? ""))
    return scored.slice(0, limit).map(entry => entry.article)
  }

  async feedback(input: any, ctx: HelpdeskContext = {}): Promise<KbArticle> {
    this.kernel.assertCapability("knowledge-base")
    const tenantId = tenantOf(this.kernel, ctx)
    const article = await this.findArticle(input.articleId, tenantId)
    if (typeof input.helpful !== "boolean") throw err("KB_ARTICLE_INVALID", {field: "helpful"})
    const comment = assertOptionalString(input.comment, "comment")
    const entry = {
      id: crypto.randomUUID(),
      helpful: input.helpful,
      comment,
      at: this.kernel.iso(),
      actorId: ctx.actorId ?? null,
    }
    const updated = (await this.adapter.kbArticles.update(article.id, {
      helpfulCount: article.helpfulCount + (entry.helpful ? 1 : 0),
      unhelpfulCount: article.unhelpfulCount + (entry.helpful ? 0 : 1),
      feedback: [...article.feedback, entry],
    }))! as KbArticle
    await this.kernel.audit("kbArticle", article.id, "feedback", "allow", ctx, {helpful: entry.helpful})
    return updated
  }

  async execute(action: string, input: any, ctx: HelpdeskContext = {}): Promise<unknown> {
    const data = input ?? {}
    switch (action) {
      case "create-article": return this.createArticle(data, ctx)
      case "update-article": return this.updateArticle(data, ctx)
      case "publish": return this.publish(data.articleId, ctx)
      case "get": return this.get(data.articleId, ctx)
      case "search": return this.search(data, ctx)
      case "feedback": return this.feedback(data, ctx)
      default: throw err("VALIDATION_FAILED", {field: "action", value: action})
    }
  }
}

export class CannedResponsesService {
  constructor(private readonly kernel: KitHelpdeskKernel) {}
  private get adapter() { return this.kernel.adapter }

  async findResponse(responseId: string, tenantId: string | null): Promise<CannedResponse> {
    const response = await scopedFind(this.adapter.cannedResponses, String(responseId ?? ""), tenantId)
    if (!response) throw err("CANNED_RESPONSE_NOT_FOUND", {responseId})
    return response as CannedResponse
  }

  async create(input: any, ctx: HelpdeskContext = {}): Promise<CannedResponse> {
    this.kernel.assertCapability("canned-responses")
    const tenantId = tenantOf(this.kernel, ctx)
    const name = assertNonEmptyString(input.name, "name")
    const body = assertNonEmptyString(input.body, "body")
    const language = input.language ? normalizeLocale(input.language) : this.kernel.config.defaultLocale
    if (await this.adapter.cannedResponses.findOne({tenantId, name, language})) {
      throw err("CANNED_RESPONSE_CONFLICT", {name, language})
    }
    const response = await this.adapter.cannedResponses.create({
      tenantId,
      name,
      body,
      language,
      category: assertOptionalString(input.category, "category"),
      allowedRoles: input.allowedRoles ? normalizeStringArray(input.allowedRoles, "allowedRoles") : [],
      variables: extractVariables(body),
      active: true,
      archivedAt: null,
    }) as CannedResponse
    await this.kernel.audit("cannedResponse", response.id, "create", "allow", ctx, {name, language})
    await this.kernel.emit(CannedCreated, {entityId: response.id, data: {name, language}}, ctx)
    return response
  }

  async update(input: any, ctx: HelpdeskContext = {}): Promise<CannedResponse> {
    this.kernel.assertCapability("canned-responses")
    const tenantId = tenantOf(this.kernel, ctx)
    const existing = await this.findResponse(input.responseId, tenantId)
    const patch = isPlainObject(input.patch) ? input.patch : input
    const next: Partial<CannedResponse> = {}
    if (patch.name !== undefined) next.name = assertNonEmptyString(patch.name, "name")
    if (patch.body !== undefined) {
      next.body = assertNonEmptyString(patch.body, "body")
      next.variables = extractVariables(next.body)
    }
    if (patch.language !== undefined) next.language = normalizeLocale(patch.language)
    if (patch.category !== undefined) next.category = assertOptionalString(patch.category, "category")
    if (patch.allowedRoles !== undefined) next.allowedRoles = normalizeStringArray(patch.allowedRoles, "allowedRoles")
    const name = next.name ?? existing.name
    const language = next.language ?? existing.language
    if (name !== existing.name || language !== existing.language) {
      const duplicate = await this.adapter.cannedResponses.findOne({tenantId, name, language})
      if (duplicate && duplicate.id !== existing.id) throw err("CANNED_RESPONSE_CONFLICT", {name, language})
    }
    const updated = (await this.adapter.cannedResponses.update(existing.id, next))! as CannedResponse
    await this.kernel.audit("cannedResponse", existing.id, "update", "allow", ctx, {fields: Object.keys(next)})
    return updated
  }

  async get(responseId: string, ctx: HelpdeskContext = {}): Promise<CannedResponse> {
    this.kernel.assertCapability("canned-responses")
    return this.findResponse(responseId, tenantOf(this.kernel, ctx))
  }

  async list(filters: {language?: string; category?: string} = {}, ctx: HelpdeskContext = {}): Promise<CannedResponse[]> {
    this.kernel.assertCapability("canned-responses")
    const tenantId = tenantOf(this.kernel, ctx)
    const where: any = {tenantId, active: true}
    if (filters.language) where.language = filters.language
    if (filters.category) where.category = filters.category
    return sortByCreated(await this.adapter.cannedResponses.findMany(where) as CannedResponse[])
  }

  async render(input: any, ctx: HelpdeskContext = {}): Promise<{responseId: string; name: string; language: string; text: string; variables: string[]}> {
    this.kernel.assertCapability("canned-responses")
    const tenantId = tenantOf(this.kernel, ctx)
    const response = await this.findResponse(input.responseId, tenantId)
    if (!response.active) throw err("CANNED_RESPONSE_INVALID", {responseId: response.id, reason: "archived"})
    if (response.allowedRoles.length > 0) {
      const raw = (ctx.metadata as any)?.roles ?? (ctx.metadata as any)?.role
      const roles = Array.isArray(raw) ? raw.map(String) : raw ? [String(raw)] : []
      const allowed = response.allowedRoles.includes("*") || roles.some(role => response.allowedRoles.includes(role))
      if (!allowed) throw err("PERMISSION_DENIED", {responseId: response.id, allowedRoles: response.allowedRoles})
    }
    const variables = isPlainObject(input.variables) ? input.variables : {}
    const missing = response.variables.filter(name => variables[name] === undefined || variables[name] === null || String(variables[name]).trim() === "")
    if (missing.length) throw err("CANNED_VARIABLE_MISSING", {missing, responseId: response.id})
    const text = response.body.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (_match, name: string) => String(variables[name]))
    await this.kernel.audit("cannedResponse", response.id, "render", "allow", ctx, {variables: response.variables})
    return {responseId: response.id, name: response.name, language: response.language, text, variables: [...response.variables]}
  }

  async delete(responseId: string, ctx: HelpdeskContext = {}): Promise<CannedResponse> {
    this.kernel.assertCapability("canned-responses")
    const tenantId = tenantOf(this.kernel, ctx)
    const response = await this.findResponse(responseId, tenantId)
    if (!response.active) return response
    const updated = (await this.adapter.cannedResponses.update(response.id, {
      active: false,
      archivedAt: this.kernel.iso(),
    }))! as CannedResponse
    await this.kernel.audit("cannedResponse", response.id, "archive", "allow", ctx, {})
    return updated
  }

  async execute(action: string, input: any, ctx: HelpdeskContext = {}): Promise<unknown> {
    const data = input ?? {}
    switch (action) {
      case "create": return this.create(data, ctx)
      case "update": return this.update(data, ctx)
      case "get": return this.get(data.responseId, ctx)
      case "list": return this.list(data, ctx)
      case "render": return this.render(data, ctx)
      case "delete": return this.delete(data.responseId, ctx)
      default: throw err("VALIDATION_FAILED", {field: "action", value: action})
    }
  }
}

export class CsatService {
  constructor(private readonly kernel: KitHelpdeskKernel) {}
  private get adapter() { return this.kernel.adapter }

  async findSurvey(surveyId: string, tenantId: string | null): Promise<CsatSurvey> {
    const survey = await scopedFind(this.adapter.csatSurveys, String(surveyId ?? ""), tenantId)
    if (!survey) throw err("CSAT_SURVEY_NOT_FOUND", {surveyId})
    return survey as CsatSurvey
  }

  private async requireTicket(ticketId: string, tenantId: string | null): Promise<HelpdeskTicket> {
    const ticket = await scopedFind(this.adapter.tickets, String(ticketId ?? ""), tenantId)
    if (!ticket) throw err("TICKET_NOT_FOUND", {ticketId})
    return ticket as HelpdeskTicket
  }

  async createSurvey(input: any, ctx: HelpdeskContext = {}): Promise<CsatSurvey> {
    this.kernel.assertCapability("csat")
    const tenantId = tenantOf(this.kernel, ctx)
    const ticket = await this.requireTicket(input.ticketId, tenantId)
    const days = input.expiresInDays === undefined
      ? this.kernel.config.csat.surveyExpiryDays
      : assertPositiveInteger(input.expiresInDays, "expiresInDays", 365)
    const nowMs = this.kernel.now()
    const survey = await this.adapter.csatSurveys.create({
      tenantId,
      ticketId: ticket.id,
      status: "created",
      expiresAt: new Date(nowMs + days * 86_400_000).toISOString(),
      sentAt: null,
      respondedAt: null,
      score: null,
      comment: null,
    }) as CsatSurvey
    await this.kernel.audit("csatSurvey", survey.id, "create", "allow", ctx, {ticketId: ticket.id})
    return survey
  }

  async send(surveyId: string, ctx: HelpdeskContext = {}): Promise<CsatSurvey> {
    this.kernel.assertCapability("csat")
    const tenantId = tenantOf(this.kernel, ctx)
    const survey = await this.findSurvey(surveyId, tenantId)
    if (survey.status === "responded") throw err("CSAT_INVALID", {surveyId: survey.id, reason: "already_responded"})
    if (survey.status === "expired" || this.kernel.now() > Date.parse(survey.expiresAt)) {
      if (survey.status !== "expired") await this.adapter.csatSurveys.update(survey.id, {status: "expired"})
      throw err("CSAT_SURVEY_EXPIRED", {surveyId: survey.id})
    }
    const ticket = await this.requireTicket(survey.ticketId, tenantId)
    const now = this.kernel.iso()
    const updated = (await this.adapter.csatSurveys.update(survey.id, {status: "sent", sentAt: now}))! as CsatSurvey
    await this.kernel.notify("csat_survey", ticket.requesterEmail, {surveyId: survey.id, ticketId: ticket.id, expiresAt: survey.expiresAt})
    await this.kernel.audit("csatSurvey", survey.id, "send", "allow", ctx, {ticketId: ticket.id})
    await this.kernel.emit(CsatSent, {entityId: survey.id, data: {ticketId: ticket.id}}, ctx)
    return updated
  }

  async submit(input: any, ctx: HelpdeskContext = {}): Promise<CsatSurvey> {
    this.kernel.assertCapability("csat")
    const tenantId = tenantOf(this.kernel, ctx)
    const survey = await this.findSurvey(input.surveyId, tenantId)
    if (survey.status === "responded") throw err("CSAT_ALREADY_RESPONDED", {surveyId: survey.id})
    if (survey.status === "expired" || this.kernel.now() > Date.parse(survey.expiresAt)) {
      if (survey.status !== "expired") await this.adapter.csatSurveys.update(survey.id, {status: "expired"})
      throw err("CSAT_SURVEY_EXPIRED", {surveyId: survey.id})
    }
    if (survey.status !== "sent") throw err("CSAT_INVALID", {surveyId: survey.id, reason: "not_sent"})
    const score = input.score
    if (typeof score !== "number" || !Number.isInteger(score) || score < this.kernel.config.csat.scaleMin || score > this.kernel.config.csat.scaleMax) {
      throw err("CSAT_INVALID", {field: "score", min: this.kernel.config.csat.scaleMin, max: this.kernel.config.csat.scaleMax})
    }
    const comment = assertOptionalString(input.comment, "comment")
    const now = this.kernel.iso()
    const updated = (await this.adapter.csatSurveys.update(survey.id, {
      status: "responded",
      respondedAt: now,
      score,
      comment,
    }))! as CsatSurvey
    await this.kernel.audit("csatSurvey", survey.id, "respond", "allow", ctx, {score})
    await this.kernel.emit(CsatResponded, {entityId: survey.id, data: {ticketId: survey.ticketId, score}}, ctx)
    return updated
  }

  async get(surveyId: string, ctx: HelpdeskContext = {}): Promise<CsatSurvey> {
    this.kernel.assertCapability("csat")
    const tenantId = tenantOf(this.kernel, ctx)
    const survey = await this.findSurvey(surveyId, tenantId)
    if (["created", "sent"].includes(survey.status) && this.kernel.now() > Date.parse(survey.expiresAt)) {
      return (await this.adapter.csatSurveys.update(survey.id, {status: "expired"}))! as CsatSurvey
    }
    return survey
  }

  async aggregate(filters: {from?: string; to?: string} = {}, ctx: HelpdeskContext = {}): Promise<{count: number; average: number | null; min: number | null; max: number | null; scaleMin: number; scaleMax: number; distribution: Record<string, number>}> {
    this.kernel.assertCapability("csat")
    const tenantId = tenantOf(this.kernel, ctx)
    const from = filters.from ? Date.parse(normalizeDate(filters.from, "from")) : null
    const to = filters.to ? Date.parse(normalizeDate(filters.to, "to")) : null
    const surveys = (await this.adapter.csatSurveys.findMany({tenantId, status: "responded"}) as CsatSurvey[])
      .filter(survey => {
        const at = Date.parse(survey.respondedAt ?? survey.createdAt)
        if (from !== null && at < from) return false
        if (to !== null && at > to) return false
        return true
      })
    const distribution: Record<string, number> = {}
    let sum = 0
    let min: number | null = null
    let max: number | null = null
    for (const survey of surveys) {
      const score = survey.score as number
      sum += score
      min = min === null ? score : Math.min(min, score)
      max = max === null ? score : Math.max(max, score)
      distribution[String(score)] = (distribution[String(score)] ?? 0) + 1
    }
    return {
      count: surveys.length,
      average: surveys.length ? Number((sum / surveys.length).toFixed(2)) : null,
      min,
      max,
      scaleMin: this.kernel.config.csat.scaleMin,
      scaleMax: this.kernel.config.csat.scaleMax,
      distribution,
    }
  }

  async execute(action: string, input: any, ctx: HelpdeskContext = {}): Promise<unknown> {
    const data = input ?? {}
    switch (action) {
      case "create-survey": return this.createSurvey(data, ctx)
      case "send": return this.send(data.surveyId, ctx)
      case "submit": return this.submit(data, ctx)
      case "get": return this.get(data.surveyId, ctx)
      case "aggregate": return this.aggregate(data, ctx)
      default: throw err("VALIDATION_FAILED", {field: "action", value: action})
    }
  }
}

export class OmnichannelService {
  constructor(private readonly kernel: KitHelpdeskKernel) {}
  private get adapter() { return this.kernel.adapter }

  async findChannel(channelId: string, tenantId: string | null): Promise<OmnichannelChannel> {
    const channel = await scopedFind(this.adapter.channels, String(channelId ?? ""), tenantId)
    if (!channel) throw err("CHANNEL_NOT_FOUND", {channelId})
    return channel as OmnichannelChannel
  }

  private async findTicket(ticketId: string, tenantId: string | null): Promise<HelpdeskTicket> {
    const ticket = await scopedFind(this.adapter.tickets, String(ticketId ?? ""), tenantId)
    if (!ticket) throw err("TICKET_NOT_FOUND", {ticketId})
    return ticket as HelpdeskTicket
  }

  async createChannel(input: any, ctx: HelpdeskContext = {}): Promise<OmnichannelChannel> {
    this.kernel.assertCapability("omnichannel")
    const tenantId = tenantOf(this.kernel, ctx)
    const key = assertNonEmptyString(input.key, "key").toLowerCase().replace(/\s+/g, "-")
    const type = assertNonEmptyString(input.type, "type").toLowerCase()
    const name = assertNonEmptyString(input.name, "name")
    if (!/^[a-z0-9][a-z0-9_.-]*$/.test(key)) throw err("OMNICHANNEL_INVALID", {field: "key", value: key})
    if (await this.adapter.channels.findOne({tenantId, key})) throw err("CHANNEL_CONFLICT", {key})
    const channel = await this.adapter.channels.create({
      tenantId,
      key,
      type,
      name,
      config: isPlainObject(input.config) ? input.config : {},
      active: input.active === undefined ? true : Boolean(input.active),
    }) as OmnichannelChannel
    await this.kernel.audit("channel", channel.id, "create", "allow", ctx, {key, type})
    return channel
  }

  async updateChannel(input: any, ctx: HelpdeskContext = {}): Promise<OmnichannelChannel> {
    this.kernel.assertCapability("omnichannel")
    const tenantId = tenantOf(this.kernel, ctx)
    const channel = await this.findChannel(input.channelId, tenantId)
    const patch = isPlainObject(input.patch) ? input.patch : input
    const next: Partial<OmnichannelChannel> = {}
    if (patch.name !== undefined) next.name = assertNonEmptyString(patch.name, "name")
    if (patch.type !== undefined) next.type = assertNonEmptyString(patch.type, "type").toLowerCase()
    if (patch.config !== undefined) next.config = isPlainObject(patch.config) ? patch.config : {}
    if (patch.active !== undefined) next.active = Boolean(patch.active)
    const updated = (await this.adapter.channels.update(channel.id, next))! as OmnichannelChannel
    await this.kernel.audit("channel", channel.id, "update", "allow", ctx, {fields: Object.keys(next)})
    return updated
  }

  async listChannels(ctx: HelpdeskContext = {}): Promise<OmnichannelChannel[]> {
    this.kernel.assertCapability("omnichannel")
    const tenantId = tenantOf(this.kernel, ctx)
    return sortByCreated(await this.adapter.channels.findMany({tenantId}) as OmnichannelChannel[])
  }

  private parseFrom(value: unknown, channelKey: string, externalId: string): {email: string; name: string | null} {
    let email: string | null = null
    let name: string | null = null
    if (typeof value === "string") {
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) email = value.trim().toLowerCase()
      else name = value.trim() || null
    } else if (isPlainObject(value)) {
      if (typeof value.email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email.trim())) email = value.email.trim().toLowerCase()
      if (typeof value.name === "string" && value.name.trim()) name = value.name.trim()
    }
    if (!email) {
      const safeKey = channelKey.replace(/[^a-z0-9-]/g, "")
      const safeId = externalId.replace(/[^a-zA-Z0-9-]/g, "").toLowerCase()
      email = `${safeKey}+${safeId}@omnichannel.local`
    }
    return {email, name}
  }

  async ingest(input: any, ctx: HelpdeskContext = {}): Promise<{ticket: HelpdeskTicket; message: TicketMessage; channel: OmnichannelChannel}> {
    this.kernel.assertCapability("omnichannel")
    const tenantId = tenantOf(this.kernel, ctx)
    const channel = await this.findChannel(input.channelId, tenantId)
    if (!channel.active) throw err("CHANNEL_INACTIVE", {channelId: channel.id})
    const externalId = assertNonEmptyString(input.externalId, "externalId")
    const body = assertNonEmptyString(input.body, "body")
    if (body.length > this.kernel.config.omnichannel.maxMessageLength) {
      throw err("OMNICHANNEL_INVALID", {field: "body", max: this.kernel.config.omnichannel.maxMessageLength})
    }
    const nowMs = this.kernel.now()
    const windowMs = this.kernel.config.omnichannel.dedupeWindowMinutes * 60_000
    const existingMessages = await this.adapter.ticketMessages.findMany({tenantId, channelId: channel.id, externalId}) as TicketMessage[]
    for (const message of existingMessages) {
      const ingestedAt = Date.parse(String((message.metadata as any)?.ingestedAt ?? message.createdAt))
      if (Number.isFinite(ingestedAt) && Math.abs(nowMs - ingestedAt) < windowMs) {
        throw err("OMNICHANNEL_DUPLICATE", {channelId: channel.id, externalId})
      }
    }
    const from = this.parseFrom(input.from, channel.key, externalId)
    const subject = input.subject ? assertNonEmptyString(input.subject, "subject") : `[${channel.name}] ${body.slice(0, 80)}`
    const ticket = await this.kernel.tickets.create({
      subject,
      description: body,
      channel: channel.key,
      requesterName: from.name,
      requesterEmail: from.email,
      priority: input.priority,
      queue: input.queue,
      tags: ["omnichannel", channel.type],
      metadata: {channelId: channel.id, channelKey: channel.key, externalId, ...(isPlainObject(input.metadata) ? input.metadata : {})},
    }, ctx)
    const message = await this.adapter.ticketMessages.create({
      tenantId,
      ticketId: ticket.id,
      direction: "inbound",
      authorType: "requester",
      authorId: externalId,
      body,
      visibility: "public",
      channel: channel.key,
      channelId: channel.id,
      externalId,
      metadata: {ingestedAt: this.kernel.iso()},
      redactedAt: null,
    }) as TicketMessage
    await this.kernel.audit("channel", channel.id, "ingest", "allow", ctx, {ticketId: ticket.id, externalId})
    await this.kernel.emit(OmnichannelIngested, {entityId: ticket.id, data: {channelId: channel.id, externalId, messageId: message.id}}, ctx)
    return {ticket, message, channel}
  }

  async reply(input: any, ctx: HelpdeskContext = {}): Promise<TicketMessage> {
    this.kernel.assertCapability("omnichannel")
    const tenantId = tenantOf(this.kernel, ctx)
    const ticket = await this.findTicket(input.ticketId, tenantId)
    let channel: OmnichannelChannel | null = null
    if (input.channelId) {
      channel = await this.findChannel(input.channelId, tenantId)
    } else {
      const ticketMetadata = ticket.metadata ?? {}
      const channelId = (ticketMetadata as any).channelId
      if (channelId) channel = await scopedFind(this.adapter.channels, channelId, tenantId) as OmnichannelChannel | null
      if (!channel) {
        const channels = await this.adapter.channels.findMany({tenantId, key: ticket.channel}) as OmnichannelChannel[]
        channel = channels[0] ?? null
      }
      if (!channel) throw err("CHANNEL_NOT_FOUND", {ticketId: ticket.id, channel: ticket.channel})
    }
    if (!channel.active) throw err("CHANNEL_INACTIVE", {channelId: channel.id})
    const body = assertNonEmptyString(input.body, "body")
    if (body.length > this.kernel.config.omnichannel.maxMessageLength) {
      throw err("OMNICHANNEL_INVALID", {field: "body", max: this.kernel.config.omnichannel.maxMessageLength})
    }
    if (ticket.status === "closed") throw err("TICKET_REPLY_FORBIDDEN", {ticketId: ticket.id})
    if (this.kernel.hooks.omnichannel?.send) {
      try {
        await this.kernel.hooks.omnichannel.send({
          channel: channel.type,
          channelKey: channel.key,
          channelId: channel.id,
          ticketId: ticket.id,
          to: ticket.requesterEmail,
          body,
          metadata: ticket.metadata,
        })
      } catch (error: any) {
        throw err("OMNICHANNEL_INVALID", {reason: "provider_unavailable", message: error?.message ?? String(error)})
      }
    }
    const message = await this.kernel.tickets.reply({
      ticketId: ticket.id,
      body,
      authorType: "agent",
      authorId: input.authorId,
      visibility: "public",
      channel: channel.key,
    }, ctx)
    await this.adapter.ticketMessages.update(message.id, {channelId: channel.id, metadata: {...(message.metadata ?? {}), provider: channel.type}})
    await this.kernel.audit("channel", channel.id, "reply", "allow", ctx, {ticketId: ticket.id, messageId: message.id})
    await this.kernel.emit(OmnichannelReplied, {entityId: ticket.id, data: {channelId: channel.id, messageId: message.id}}, ctx)
    return (await this.adapter.ticketMessages.findById(message.id)) as TicketMessage
  }

  async messages(ticketId: string, ctx: HelpdeskContext = {}): Promise<TicketMessage[]> {
    this.kernel.assertCapability("omnichannel")
    const tenantId = tenantOf(this.kernel, ctx)
    const ticket = await this.findTicket(ticketId, tenantId)
    return sortByCreated(await this.adapter.ticketMessages.findMany({tenantId, ticketId: ticket.id}) as TicketMessage[])
  }

  async redactConversation(ticketId: string, reason: string, ctx: HelpdeskContext = {}): Promise<HelpdeskTicket> {
    this.kernel.assertCapability("omnichannel")
    const tenantId = tenantOf(this.kernel, ctx)
    const ticket = await this.findTicket(ticketId, tenantId)
    const redacted = await this.kernel.tickets.redact(ticket.id, reason, ctx)
    await this.kernel.audit("channel", ticket.channel, "redact-conversation", "allow", ctx, {ticketId: ticket.id})
    return redacted
  }

  async execute(action: string, input: any, ctx: HelpdeskContext = {}): Promise<unknown> {
    const data = input ?? {}
    switch (action) {
      case "create-channel": return this.createChannel(data, ctx)
      case "update-channel": return this.updateChannel(data, ctx)
      case "list-channels": return this.listChannels(ctx)
      case "ingest": return this.ingest(data, ctx)
      case "reply": return this.reply(data, ctx)
      case "messages": return this.messages(data.ticketId, ctx)
      case "redact-conversation": return this.redactConversation(data.ticketId, data.reason, ctx)
      default: throw err("VALIDATION_FAILED", {field: "action", value: action})
    }
  }
}

export async function seedDemo(kernel: KitHelpdeskKernel, ctx: HelpdeskContext = {}): Promise<Record<string, unknown>> {
  const capabilities = kernel.config.capabilities
  if (!capabilities.includes("tickets")) return {seeded: false, reason: "tickets capability disabled"}
  const existing = await kernel.tickets.list({}, ctx)
  if (existing.length > 0) return {seeded: false, ticketId: existing[0].id}
  const ticket = await kernel.tickets.create({
    subject: "Demo support ticket",
    description: "How can I reset my password?",
    priority: "high",
    requesterName: "Demo Requester",
    requesterEmail: "demo.requester@example.test",
    queue: "support",
    tags: ["demo"],
  }, ctx)
  let slaPolicyId: string | null = null
  let slaEventId: string | null = null
  if (capabilities.includes("sla")) {
    const policies = await kernel.sla.listPolicies(ctx)
    const policy = policies[0] ?? await kernel.sla.createPolicy({
      name: "Demo SLA",
      priorities: ["urgent", "high"],
      firstResponseMinutes: 30,
      resolutionMinutes: 240,
      escalateAfterMinutes: 15,
      escalateTo: "support-lead",
    }, ctx)
    slaPolicyId = policy.id
    const event = await kernel.sla.apply({ticketId: ticket.id, policyId: policy.id}, ctx)
    slaEventId = event.id
  }
  let articleId: string | null = null
  if (capabilities.includes("knowledge-base")) {
    const article = await kernel.knowledgeBase.createArticle({
      title: "How to reset your password",
      slug: "reset-password",
      body: "Open the account settings and choose Reset password.",
      category: "account",
      tags: ["password", "account"],
    }, ctx)
    articleId = (await kernel.knowledgeBase.publish(article.id, ctx)).id
  }
  let cannedResponseId: string | null = null
  if (capabilities.includes("canned-responses")) {
    const response = await kernel.cannedResponses.create({
      name: "Password reset",
      body: "Hello {{requester}}, please use {{link}} to reset your password.",
      variables: [],
      allowedRoles: [],
    }, ctx)
    cannedResponseId = response.id
  }
  return {seeded: true, ticketId: ticket.id, slaPolicyId, slaEventId, articleId, cannedResponseId}
}
