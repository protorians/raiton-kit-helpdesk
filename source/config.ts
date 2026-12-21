import fs from "node:fs"
import path from "node:path"
import {
  CAPABILITIES,
  CAPABILITY_DEFINITIONS,
  type CapabilityCode,
  type CapabilityId,
  type CapabilityInput,
  type HelpdeskConfig,
  type HelpdeskConfigInput,
} from "./types.ts"
import {HELPDESK_ERRORS, HelpdeskError} from "./errors.ts"

export const CONTRACT_VERSION = "1.0.0"
export const CONFIG_VERSION = 1
export const CONFIG_FILE = "raiton-kit-helpdesk.config.json"
export const MANIFEST_FILE = "raiton-kit-helpdesk.persistence.json"

const DEPENDENCIES: Record<CapabilityId, CapabilityId[]> = {
  "foundation": [],
  "tickets": ["foundation"],
  "sla": ["foundation", "tickets"],
  "knowledge-base": ["foundation", "tickets"],
  "canned-responses": ["foundation", "tickets"],
  "csat": ["foundation", "tickets"],
  "omnichannel": ["foundation", "tickets"],
} as Record<CapabilityId, CapabilityId[]>

const CAPABILITY_ALIASES: Record<string, CapabilityId> = Object.fromEntries([
  ["foundation", "foundation"],
  ["tickets", "tickets"],
    ["ticket", "tickets"],
    ["tickets", "tickets"],
    ["sla", "sla"],
    ["sla", "sla"],
    ["sla-policies", "sla"],
    ["knowledge-base", "knowledge-base"],
    ["knowledgebase", "knowledge-base"],
    ["kb", "knowledge-base"],
    ["base-connaissances", "knowledge-base"],
    ["canned-responses", "canned-responses"],
    ["canned", "canned-responses"],
    ["reponses-types", "canned-responses"],
    ["templates", "canned-responses"],
    ["csat", "csat"],
    ["survey", "csat"],
    ["satisfaction", "csat"],
    ["csat-surveys", "csat"],
    ["omnichannel", "omnichannel"],
    ["omnichanel", "omnichannel"],
    ["channels", "omnichannel"],
    ["canaux", "omnichannel"],
] as Array<[string, CapabilityId]>)

const CAPABILITY_BY_CODE: Record<string, CapabilityId> = {
  "001": "foundation",
  "002": "tickets",
  "003": "sla",
  "004": "knowledge-base",
  "005": "canned-responses",
  "006": "csat",
  "007": "omnichannel",
}

export const DEFAULT_HELPDESK_CONFIG: HelpdeskConfig = {
  capabilities: ["tickets", "sla", "knowledge-base", "canned-responses", "csat", "omnichannel"],
  multiTenant: false,
  currency: "EUR",
  defaultLocale: "fr-FR",
  defaultRegion: "FR",
  persistence: {
    orm: undefined,
    dialect: "postgres",
    directory: "source/helpdesk",
    tablePrefix: "helpdesk_",
    strategy: "row",
    manifest: MANIFEST_FILE,
  },
  secrets: {
    signingKeyEnv: "HELPDESK_SIGNING_KEY",
    encryptionKeyEnv: "HELPDESK_ENCRYPTION_KEY",
  },
  observability: { logLevel: "info", metrics: false, traces: false },
  quotas: { maxRecords: 100000, maxRequestsPerMinute: 600 },
  tickets: {"maxSubjectLength": 200, "maxMessageLength": 50000, "defaultPriority": "normal"},
  sla: {"defaultFirstResponseMinutes": 60, "defaultResolutionMinutes": 480, "pauseStatuses": ["pending"], "warnBeforeBreachMinutes": 15},
  knowledgeBase: {"publicByDefault": false, "minSearchLength": 2},
  csat: {"surveyExpiryDays": 7, "scaleMin": 1, "scaleMax": 5},
  omnichannel: {"maxMessageLength": 50000, "retentionDays": 730, "dedupeWindowMinutes": 60},
}

function isPlainObject(value: unknown): value is Record<string, any> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function mergeDefined<T extends Record<string, any>>(base: T, patch?: Record<string, any>): T {
  const result: Record<string, any> = {...base}
  if (!patch) return result as T
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue
    if (isPlainObject(value) && isPlainObject(base[key])) result[key] = mergeDefined(base[key], value)
    else result[key] = value
  }
  return result as T
}

export function normalizeCapability(value: CapabilityInput): CapabilityId {
  const raw = String(value ?? "").trim().toLowerCase().replace(/[\s_]+/g, "-")
  if (raw === "foundation") return "foundation"
  if (CAPABILITY_ALIASES[raw]) return CAPABILITY_ALIASES[raw]
  const padded = /^[0-9]{1,3}$/.test(raw) ? raw.padStart(3, "0") : raw
  if (CAPABILITY_BY_CODE[padded]) return CAPABILITY_BY_CODE[padded as string]
  throw new HelpdeskError(HELPDESK_ERRORS.CAPABILITY_UNKNOWN, {
    capability: value,
    available: CAPABILITIES,
    hint: `Capacités disponibles: ${CAPABILITIES.join(", ")}.`,
  })
}

export function capabilityCode(capability: CapabilityInput): CapabilityCode {
  return CAPABILITY_DEFINITIONS.find(definition => definition.id === normalizeCapability(capability))!.code
}

export function resolveCapabilities(input?: CapabilityInput[] | string): CapabilityId[] {
  const values = Array.isArray(input) ? input : typeof input === "string" ? input.split(",") : []
  const selected = new Set<CapabilityId>(["foundation"])
  for (const value of values) {
    if (value === undefined || value === null || String(value).trim() === "") continue
    selected.add(normalizeCapability(value))
  }
  for (const capability of selected) {
    for (const dependency of DEPENDENCIES[capability]) {
      if (!selected.has(dependency)) {
        throw new HelpdeskError(HELPDESK_ERRORS.CAPABILITY_DEPENDENCY, {
          capability,
          dependency,
          hint: `Activez "${dependency}" ou retirez "${capability}".`,
        })
      }
    }
  }
  return CAPABILITIES.filter(capability => selected.has(capability))
}

export function validateCapabilityComposition(config: Pick<HelpdeskConfig, "capabilities">): void {
  for (const capability of config.capabilities) {
    for (const dependency of DEPENDENCIES[capability]) {
      if (!config.capabilities.includes(dependency)) {
        throw new HelpdeskError(HELPDESK_ERRORS.CAPABILITY_DEPENDENCY, {capability, dependency})
      }
    }
  }
}

function invalid(field: string, message?: string): never {
  throw new HelpdeskError(HELPDESK_ERRORS.CONFIG_INVALID, {field, message: message ?? `Valeur invalide pour ${field}.`})
}

function assertBounds(value: number, field: string, min: number, max: number): void {
  if (!Number.isFinite(value) || value < min || value > max || !Number.isInteger(value)) invalid(field, `Entier entre ${min} et ${max} attendu.`)
}

function validateValues(config: HelpdeskConfig): void {
  if (!/^[A-Z]{3}$/.test(config.currency)) invalid("currency", "Code devise ISO 4217 attendu.")
  if (!/^[a-zA-Z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(config.defaultLocale)) invalid("defaultLocale")
  if (!/^[A-Z]{2}$/.test(config.defaultRegion)) invalid("defaultRegion")
  if (!["prisma","drizzle","typeorm","kysely","sequelize","generic"].includes(config.persistence.orm ?? "generic")) invalid("persistence.orm")
  if (!["postgres","mysql","sqlite"].includes(config.persistence.dialect)) invalid("persistence.dialect")
  if (!["row","schema","database"].includes(config.persistence.strategy)) invalid("persistence.strategy")
  if (!["debug","info","warn","error","silent"].includes(config.observability.logLevel)) invalid("observability.logLevel")
  assertBounds(config.quotas.maxRecords, "quotas.maxRecords", 1, 100000000)
  assertBounds(config.quotas.maxRequestsPerMinute, "quotas.maxRequestsPerMinute", 1, 1000000)
  if (!config.secrets.signingKeyEnv?.trim()) invalid("secrets.signingKeyEnv")
  if (!config.secrets.encryptionKeyEnv?.trim()) invalid("secrets.encryptionKeyEnv")
}

export function resolveHelpdeskConfig(input: HelpdeskConfigInput = {}): HelpdeskConfig {
  const base = DEFAULT_HELPDESK_CONFIG
  const capabilities = resolveCapabilities((input.capabilities ?? base.capabilities) as CapabilityInput[] | string)
  const config = {
    capabilities,
    multiTenant: input.multiTenant ?? base.multiTenant,
    currency: String(input.currency ?? base.currency).trim().toUpperCase(),
    defaultLocale: String(input.defaultLocale ?? base.defaultLocale).trim(),
    defaultRegion: String(input.defaultRegion ?? base.defaultRegion).trim().toUpperCase(),
    persistence: mergeDefined(base.persistence as any, input.persistence),
    secrets: mergeDefined(base.secrets as any, input.secrets),
    observability: mergeDefined(base.observability as any, input.observability),
    quotas: mergeDefined(base.quotas as any, input.quotas),
    tickets: mergeDefined((base as any).tickets, (input as any).tickets),
    sla: mergeDefined((base as any).sla, (input as any).sla),
    knowledgeBase: mergeDefined((base as any).knowledgeBase, (input as any).knowledgeBase),
    csat: mergeDefined((base as any).csat, (input as any).csat),
    omnichannel: mergeDefined((base as any).omnichannel, (input as any).omnichannel),
  } as HelpdeskConfig
  validateCapabilityComposition(config)
  validateValues(config)
  return config
}

export function validateHelpdeskSecrets(config: HelpdeskConfig, env: NodeJS.ProcessEnv = process.env): void {
  const missing: string[] = []
  if (!env[config.secrets.signingKeyEnv]) missing.push(config.secrets.signingKeyEnv)
  if (!env[config.secrets.encryptionKeyEnv]) missing.push(config.secrets.encryptionKeyEnv)
  if (missing.length) {
    throw new HelpdeskError(HELPDESK_ERRORS.SECRET_MISSING, {
      missing,
      issues: missing.map(name => ({name, description: "Secret requis par @raiton/kit-helpdesk."})),
      hint: `Définissez ${missing.join(" et ")} dans l'environnement.`,
    })
  }
}

export function capabilityDefinition(capability: CapabilityInput) {
  return CAPABILITY_DEFINITIONS.find(definition => definition.id === normalizeCapability(capability))!
}

export function configPath(workdir: string): string | null {
  for (const candidate of [CONFIG_FILE, "raiton.kit-helpdesk.json"]) {
    const target = path.join(workdir, candidate)
    if (fs.existsSync(target)) return target
  }
  return null
}

export async function loadHelpdeskConfig(workdir: string): Promise<HelpdeskConfigInput | null> {
  const file = configPath(workdir)
  if (!file) return null
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf-8"))
    if (!isPlainObject(parsed)) throw new Error("La configuration doit être un objet JSON.")
    if (parsed.configVersion !== undefined && parsed.configVersion !== CONFIG_VERSION) {
      throw new HelpdeskError(HELPDESK_ERRORS.CONTRACT_INCOMPATIBLE, {file: path.relative(workdir, file), configVersion: parsed.configVersion, supported: CONFIG_VERSION})
    }
    return parsed as HelpdeskConfigInput
  } catch (error: any) {
    if (error instanceof HelpdeskError) throw error
    throw new HelpdeskError(HELPDESK_ERRORS.CONFIG_INVALID, {file: path.relative(workdir, file), message: error?.message ?? String(error)})
  }
}

export async function loadResolvedHelpdeskConfig(workdir: string): Promise<HelpdeskConfig> {
  return resolveHelpdeskConfig((await loadHelpdeskConfig(workdir)) ?? {})
}

export function writeHelpdeskConfig(workdir: string, config: HelpdeskConfigInput, force = false): string {
  const existing = configPath(workdir)
  if (existing && !force) {
    throw new HelpdeskError(HELPDESK_ERRORS.IDEMPOTENCY_CONFLICT, {file: path.relative(workdir, existing), hint: "Utilisez --force pour remplacer la configuration."})
  }
  const target = path.join(workdir, CONFIG_FILE)
  fs.writeFileSync(target, `${JSON.stringify({configVersion: CONFIG_VERSION, ...config}, null, 2)}\n`, "utf-8")
  return target
}
