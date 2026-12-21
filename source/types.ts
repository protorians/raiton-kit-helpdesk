/**
 * Public domain types of @raiton/kit-helpdesk.
 * ORM agnostic: optional Raiton Bolts are reached through injected hooks only.
 */

export const CAPABILITIES = [
  "foundation",
  "tickets",
  "sla",
  "knowledge-base",
  "canned-responses",
  "csat",
  "omnichannel",
] as const

export type CapabilityId = (typeof CAPABILITIES)[number]

export const CAPABILITY_CODES = {
  "foundation": "001",
  "tickets": "002",
  "sla": "003",
  "knowledge-base": "004",
  "canned-responses": "005",
  "csat": "006",
  "omnichannel": "007",
} as const

export type CapabilityCode = (typeof CAPABILITY_CODES)[CapabilityId]
export type CapabilityInput = CapabilityId | CapabilityCode | string

export interface CapabilityDefinition {
  id: CapabilityId
  code: CapabilityCode
  label: string
  summary: string
  requires: readonly CapabilityId[]
  aliases: readonly string[]
  routes: readonly string[]
  commands: readonly string[]
  mcpTools: readonly string[]
  events: readonly string[]
}

export const CAPABILITY_DEFINITIONS = [
  {
    id: "foundation",
    code: "001",
    label: "Foundation",
    summary: "Noyau, configuration, adaptateur, plugin, santé, audit, événements et CLI.",
    requires: [],
    aliases: ["core", "socle"],
    routes: ["/helpdesk/health"],
    commands: ["raiton kit-helpdesk doctor"],
    mcpTools: [],
    events: [],
  },
  {
    id: "tickets",
    code: "002",
    label: "Tickets",
    summary: "Tickets, statuts, priorit\u00e9s, files, assignation, messages et historique.",
    requires: ["foundation"],
    aliases: ["ticket", "tickets"],
    routes: ["/helpdesk/tickets"],
    commands: ["raiton kit-helpdesk tickets"],
    mcpTools: ["helpdesk.tickets"],
    events: ["helpdesk.ticket.created", "helpdesk.ticket.updated", "helpdesk.ticket.replied"],
  },
  {
    id: "sla",
    code: "003",
    label: "SLA",
    summary: "Politiques SLA, \u00e9ch\u00e9ances, pauses, escalades et preuves.",
    requires: ["foundation", "tickets"],
    aliases: ["sla", "sla-policies"],
    routes: ["/helpdesk/sla"],
    commands: ["raiton kit-helpdesk sla"],
    mcpTools: ["helpdesk.sla"],
    events: ["helpdesk.sla.applied", "helpdesk.sla.breached", "helpdesk.sla.escalated"],
  },
  {
    id: "knowledge-base",
    code: "004",
    label: "Knowledge base",
    summary: "Articles, cat\u00e9gories, publication, recherche et feedback.",
    requires: ["foundation", "tickets"],
    aliases: ["knowledgebase", "kb", "base-connaissances"],
    routes: ["/helpdesk/knowledge-base"],
    commands: ["raiton kit-helpdesk knowledge-base"],
    mcpTools: ["helpdesk.knowledge-base"],
    events: ["helpdesk.kb.published"],
  },
  {
    id: "canned-responses",
    code: "005",
    label: "Canned responses",
    summary: "R\u00e9ponses types, variables, langues et permissions.",
    requires: ["foundation", "tickets"],
    aliases: ["canned", "reponses-types", "templates"],
    routes: ["/helpdesk/canned-responses"],
    commands: ["raiton kit-helpdesk canned-responses"],
    mcpTools: ["helpdesk.canned-responses"],
    events: ["helpdesk.canned.created"],
  },
  {
    id: "csat",
    code: "006",
    label: "CSAT",
    summary: "Enqu\u00eates CSAT, envoi, collecte, score et commentaires.",
    requires: ["foundation", "tickets"],
    aliases: ["survey", "satisfaction", "csat-surveys"],
    routes: ["/helpdesk/csat"],
    commands: ["raiton kit-helpdesk csat"],
    mcpTools: ["helpdesk.csat"],
    events: ["helpdesk.csat.sent", "helpdesk.csat.responded"],
  },
  {
    id: "omnichannel",
    code: "007",
    label: "Omnichannel",
    summary: "Email, chat, formulaire, r\u00e9seaux et normalisation des messages.",
    requires: ["foundation", "tickets"],
    aliases: ["omnichanel", "channels", "canaux"],
    routes: ["/helpdesk/omnichannel"],
    commands: ["raiton kit-helpdesk omnichannel"],
    mcpTools: ["helpdesk.omnichannel"],
    events: ["helpdesk.omnichannel.ingested", "helpdesk.omnichannel.replied"],
  },
] as const

export interface BaseRecord {
  id: string
  createdAt: string
  updatedAt: string
  tenantId?: string | null
}

export interface Audit extends BaseRecord {
  actorId?: string | null
  resourceType: string
  resourceId: string
  action: string
  decision: string
  correlationId?: string | null
  at: string
  metadata?: Record<string, unknown>
  signature?: string | null
}

export interface HelpdeskContext {
  actorId?: string | null
  tenantId?: string | null
  correlationId?: string | null
  requestId?: string | null
  ip?: string | null
  metadata?: Record<string, unknown>
}

export interface HelpdeskHooks {
  payments?: { capture?(input: any): Promise<any> | any; refund?(input: any): Promise<any> | any }
  storage?: { put?(input: any): Promise<any> | any; remove?(reference: string): Promise<void> | void; resolveUrl?(reference: string): Promise<string> | string }
  search?: { index?(document: any): Promise<void> | void; remove?(id: string): Promise<void> | void; query?(input: any): Promise<any> | any }
  notify?: { send?(message: {channel: string; template: string; to?: string | null; data?: Record<string, unknown>}): Promise<void> | void }
  workflow?: { start?(input: any): Promise<any> | any }
  compliance?: { evidence?(entry: any): Promise<void> | void }
  vault?: { encrypt?(value: unknown, input: {tenantId?: string | null; purpose: string}): Promise<unknown> | unknown; sign?(value: unknown): Promise<string> | string }
  trust?: { verifyIdentity?(input: any): Promise<any> | any; screen?(input: any): Promise<any> | any }
  calendar?: { sync?(input: any): Promise<any> | any }
  teleconsultation?: { createSession?(input: any): Promise<any> | any }
  emailSync?: { fetch?(input: any): Promise<any> | any }
  omnichannel?: { send?(input: any): Promise<any> | any }
  delivery?: { publish?(input: any): Promise<void> | void }
  cache?: { get?(key: string): Promise<any> | any; set?(key: string, value: unknown, ttlSeconds?: number): Promise<void> | void; delete?(key: string): Promise<void> | void }
  [key: string]: unknown
}

export interface HelpdeskPersistenceConfig {
  orm?: "prisma" | "drizzle" | "typeorm" | "kysely" | "sequelize" | "generic"
  dialect: "postgres" | "mysql" | "sqlite"
  directory: string
  tablePrefix: string
  strategy: "row" | "schema" | "database"
  manifest: string
}

export interface HelpdeskObservabilityConfig {
  logLevel: "debug" | "info" | "warn" | "error" | "silent"
  metrics: boolean
  traces: boolean
}

export interface HelpdeskQuotasConfig {
  maxRecords: number
  maxRequestsPerMinute: number
}

export interface HelpdeskTicketsConfig {
  maxSubjectLength: number
  maxMessageLength: number
  defaultPriority: string
}
export interface HelpdeskSlaConfig {
  defaultFirstResponseMinutes: number
  defaultResolutionMinutes: number
  pauseStatuses: Array<string>
  warnBeforeBreachMinutes: number
}
export interface HelpdeskKnowledgebaseConfig {
  publicByDefault: boolean
  minSearchLength: number
}
export interface HelpdeskCsatConfig {
  surveyExpiryDays: number
  scaleMin: number
  scaleMax: number
}
export interface HelpdeskOmnichannelConfig {
  maxMessageLength: number
  retentionDays: number
  dedupeWindowMinutes: number
}

export interface HelpdeskConfig {
  capabilities: CapabilityId[]
  multiTenant: boolean
  currency: string
  defaultLocale: string
  defaultRegion: string
  persistence: HelpdeskPersistenceConfig
  secrets: { signingKeyEnv: string; encryptionKeyEnv: string }
  observability: HelpdeskObservabilityConfig
  quotas: HelpdeskQuotasConfig
  tickets: HelpdeskTicketsConfig
  sla: HelpdeskSlaConfig
  knowledgeBase: HelpdeskKnowledgebaseConfig
  csat: HelpdeskCsatConfig
  omnichannel: HelpdeskOmnichannelConfig
}

export interface HelpdeskConfigInput {
  capabilities?: CapabilityInput[] | string
  multiTenant?: boolean
  currency?: string
  defaultLocale?: string
  defaultRegion?: string
  persistence?: Partial<HelpdeskPersistenceConfig>
  secrets?: Partial<{ signingKeyEnv: string; encryptionKeyEnv: string }>
  observability?: Partial<HelpdeskObservabilityConfig>
  quotas?: Partial<HelpdeskQuotasConfig>
  tickets?: Partial<HelpdeskTicketsConfig>
  sla?: Partial<HelpdeskSlaConfig>
  knowledgeBase?: Partial<HelpdeskKnowledgebaseConfig>
  csat?: Partial<HelpdeskCsatConfig>
  omnichannel?: Partial<HelpdeskOmnichannelConfig>
  adapter?: unknown
  hooks?: HelpdeskHooks
  [key: string]: unknown
}

export interface RepositoryQuery {
  limit?: number
  offset?: number
  orderBy?: string
  order?: "asc" | "desc"
}

export interface Repository<T extends BaseRecord> {
  findById(id: string): Promise<T | null>
  findOne(where: Partial<T>): Promise<T | null>
  findMany(where?: Partial<T>, query?: RepositoryQuery): Promise<T[]>
  count(where?: Partial<T>): Promise<number>
  create(data: Omit<T, "id" | "createdAt" | "updatedAt"> & Partial<Pick<T, "id" | "createdAt" | "updatedAt">>): Promise<T>
  update(id: string, patch: Partial<T>): Promise<T | null>
  delete(id: string): Promise<boolean>
  clear(): Promise<void>
}

export const ADAPTER_COLLECTIONS = [
  "tickets",
  "ticketMessages",
  "slaPolicies",
  "slaEvents",
  "kbArticles",
  "cannedResponses",
  "csatSurveys",
  "channels",
  "audits",
] as const

export type AdapterCollection = (typeof ADAPTER_COLLECTIONS)[number]

export interface KitHelpdeskAdapter {
  readonly name: string
  readonly version: string
  readonly capabilities: CapabilityId[]
  tickets: Repository<any>
  ticketMessages: Repository<any>
  slaPolicies: Repository<any>
  slaEvents: Repository<any>
  kbArticles: Repository<any>
  cannedResponses: Repository<any>
  csatSurveys: Repository<any>
  channels: Repository<any>
  audits: Repository<any>
  transaction<T>(fn: (adapter: KitHelpdeskAdapter) => Promise<T>): Promise<T>
}

export interface HelpdeskHealthCheck {
  name: string
  status: "pass" | "warn" | "fail"
  message?: string
  remediation?: string
}

export interface HelpdeskHealthReport {
  status: "healthy" | "degraded" | "unhealthy"
  adapter: string
  adapterVersion: string
  capabilities: CapabilityId[]
  pendingMigrations: string[]
  checks: HelpdeskHealthCheck[]
}

export interface HelpdeskService {
  execute(action: string, input: any, ctx: HelpdeskContext): Promise<unknown>
}

export * from "./domain-types.ts"
