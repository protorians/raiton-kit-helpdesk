import type {CapabilityId, HelpdeskConfig} from "./types.ts"

export interface KitJobDefinition {
  name: string
  queue: string
  capability: CapabilityId
  description: string
  deduplicationKey: string
  retry: {attempts: number; backoffMs: number}
  dlq: boolean
  timeoutMs: number
  schedule: string | null
}

/** Job descriptors consumed by the host Raiton queue (dedupe, retry, DLQ, timeout). */
export const HELPDESK_JOBS: readonly KitJobDefinition[] = [
  {
    name: "helpdesk.tickets.maintenance",
    queue: "helpdesk-tickets",
    capability: "tickets",
    description: "Maintenance et nettoyage pour Tickets.",
    deduplicationKey: "helpdesk:tickets:maintenance:{tenantId}:{bucket}",
    retry: {attempts: 3, backoffMs: 30_000},
    dlq: true,
    timeoutMs: 60_000,
    schedule: "0 * * * *",
  },
  {
    name: "helpdesk.sla.maintenance",
    queue: "helpdesk-sla",
    capability: "sla",
    description: "Maintenance et nettoyage pour SLA.",
    deduplicationKey: "helpdesk:sla:maintenance:{tenantId}:{bucket}",
    retry: {attempts: 3, backoffMs: 30_000},
    dlq: true,
    timeoutMs: 60_000,
    schedule: "0 * * * *",
  },
  {
    name: "helpdesk.knowledge-base.maintenance",
    queue: "helpdesk-knowledge-base",
    capability: "knowledge-base",
    description: "Maintenance et nettoyage pour Knowledge base.",
    deduplicationKey: "helpdesk:knowledge-base:maintenance:{tenantId}:{bucket}",
    retry: {attempts: 3, backoffMs: 30_000},
    dlq: true,
    timeoutMs: 60_000,
    schedule: "0 * * * *",
  },
  {
    name: "helpdesk.canned-responses.maintenance",
    queue: "helpdesk-canned-responses",
    capability: "canned-responses",
    description: "Maintenance et nettoyage pour Canned responses.",
    deduplicationKey: "helpdesk:canned-responses:maintenance:{tenantId}:{bucket}",
    retry: {attempts: 3, backoffMs: 30_000},
    dlq: true,
    timeoutMs: 60_000,
    schedule: "0 * * * *",
  },
  {
    name: "helpdesk.csat.maintenance",
    queue: "helpdesk-csat",
    capability: "csat",
    description: "Maintenance et nettoyage pour CSAT.",
    deduplicationKey: "helpdesk:csat:maintenance:{tenantId}:{bucket}",
    retry: {attempts: 3, backoffMs: 30_000},
    dlq: true,
    timeoutMs: 60_000,
    schedule: "0 * * * *",
  },
  {
    name: "helpdesk.omnichannel.maintenance",
    queue: "helpdesk-omnichannel",
    capability: "omnichannel",
    description: "Maintenance et nettoyage pour Omnichannel.",
    deduplicationKey: "helpdesk:omnichannel:maintenance:{tenantId}:{bucket}",
    retry: {attempts: 3, backoffMs: 30_000},
    dlq: true,
    timeoutMs: 60_000,
    schedule: "0 * * * *",
  },
]

export const HELPDESK_JOB_NAMES = [
  "helpdesk.tickets.maintenance",
  "helpdesk.sla.maintenance",
  "helpdesk.knowledge-base.maintenance",
  "helpdesk.canned-responses.maintenance",
  "helpdesk.csat.maintenance",
  "helpdesk.omnichannel.maintenance",
] as const

export interface KitJobPlan {
  jobs: KitJobDefinition[]
  queues: string[]
  outbox: boolean
}

export function planKitHelpdeskJobs(config: Pick<HelpdeskConfig, "capabilities">): KitJobPlan {
  const enabled = new Set(config.capabilities)
  const jobs = HELPDESK_JOBS.filter(job => enabled.has(job.capability))
  return {
    jobs: jobs.map(job => ({...job, retry: {...job.retry}})),
    queues: [...new Set(jobs.map(job => job.queue))],
    outbox: enabled.size > 2,
  }
}
