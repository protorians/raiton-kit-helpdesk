import type {BaseRecord} from "./types.ts"

export type TicketPriority = "low" | "normal" | "high" | "urgent"
export type TicketStatus = "new" | "open" | "pending" | "resolved" | "closed"

export interface TicketHistoryEntry {
  at: string
  action: string
  actorId?: string | null
  note?: string | null
}

export interface HelpdeskTicket extends BaseRecord {
  subject: string
  description: string
  priority: TicketPriority
  status: TicketStatus
  channel: string
  requesterName?: string | null
  requesterEmail: string
  queue: string
  assigneeId?: string | null
  tags: string[]
  metadata?: Record<string, unknown>
  history: TicketHistoryEntry[]
  firstResponseAt?: string | null
  resolvedAt?: string | null
  closedAt?: string | null
  redactedAt?: string | null
  eraseReason?: string | null
}

export interface TicketMessage extends BaseRecord {
  ticketId: string
  direction: "inbound" | "outbound"
  authorType: "requester" | "agent" | "system"
  authorId?: string | null
  body: string
  visibility: "public" | "internal"
  channel: string
  channelId?: string | null
  externalId?: string | null
  metadata?: Record<string, unknown>
  redactedAt?: string | null
}

export interface SlaPolicy extends BaseRecord {
  name: string
  priorities: string[]
  firstResponseMinutes: number
  resolutionMinutes: number
  pauseStatuses: string[]
  escalateAfterMinutes?: number | null
  escalateTo?: string | null
  active: boolean
}

export type SlaState = "active" | "paused" | "breached" | "escalated" | "met" | "cancelled"

export interface SlaEvent extends BaseRecord {
  ticketId: string
  policyId: string
  state: SlaState
  firstResponseDueAt: string
  resolutionDueAt: string
  firstResponseAt?: string | null
  resolvedAt?: string | null
  pausedAt?: string | null
  pauseReason?: string | null
  totalPausedMs: number
  breachedAt?: string | null
  breachedType?: "first-response" | "resolution" | null
  escalatedAt?: string | null
  history: TicketHistoryEntry[]
}

export interface KbFeedback {
  id: string
  helpful: boolean
  comment?: string | null
  at: string
  actorId?: string | null
}

export interface KbArticle extends BaseRecord {
  title: string
  slug: string
  body: string
  category?: string | null
  tags: string[]
  locale: string
  status: "draft" | "published" | "archived"
  publishedAt?: string | null
  authorId?: string | null
  helpfulCount: number
  unhelpfulCount: number
  feedback: KbFeedback[]
}

export interface CannedResponse extends BaseRecord {
  name: string
  body: string
  language: string
  category?: string | null
  allowedRoles: string[]
  variables: string[]
  active: boolean
  archivedAt?: string | null
}

export interface CsatSurvey extends BaseRecord {
  ticketId: string
  status: "created" | "sent" | "responded" | "expired"
  expiresAt: string
  sentAt?: string | null
  respondedAt?: string | null
  score?: number | null
  comment?: string | null
}

export interface OmnichannelChannel extends BaseRecord {
  key: string
  type: string
  name: string
  config: Record<string, unknown>
  active: boolean
}
