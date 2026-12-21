import fs from "node:fs"
import path from "node:path"
import {
  MANIFEST_FILE,
  resolveHelpdeskConfig,
  validateCapabilityComposition,
  validateHelpdeskSecrets,
} from "./config.ts"
import {MemoryKitHelpdeskAdapter, validateKitHelpdeskAdapter} from "./adapters/memory.ts"
import {HELPDESK_ERRORS, HelpdeskError} from "./errors.ts"
import {KitEventPublisher, sanitizeHelpdeskData} from "./events.ts"
import * as eventsModule from "./events.ts"
import {TicketsService, SlaService, KnowledgeBaseService, CannedResponsesService, CsatService, OmnichannelService} from "./services/domain.ts"
import type {
  Audit,
  CapabilityId,
  KitHelpdeskAdapter,
  HelpdeskConfig,
  HelpdeskConfigInput,
  HelpdeskContext,
  HelpdeskHealthCheck,
  HelpdeskHealthReport,
  HelpdeskHooks,
  HelpdeskService,
} from "./types.ts"

let providedAdapter: KitHelpdeskAdapter | (() => KitHelpdeskAdapter) | null = null
let lastKernel: KitHelpdeskKernel | null = null

export function setKitHelpdeskAdapter(adapter: KitHelpdeskAdapter | (() => KitHelpdeskAdapter) | null): void {
  providedAdapter = adapter
}

export function getKitHelpdeskAdapter(): KitHelpdeskAdapter {
  if (!providedAdapter) return new MemoryKitHelpdeskAdapter()
  return typeof providedAdapter === "function" ? providedAdapter() : providedAdapter
}

export function getKitHelpdeskKernel(): KitHelpdeskKernel | null {
  return lastKernel
}

export function pendingMigrations(config: HelpdeskConfig, workdir: string = process.cwd()): string[] {
  const orm = config.persistence.orm
  if (!orm) return []
  const manifestPath = path.join(workdir, config.persistence.manifest || MANIFEST_FILE)
  if (!fs.existsSync(manifestPath)) return [`${orm}:initial`]
  try {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8"))
    const declared = Array.isArray(manifest.capabilities) ? manifest.capabilities : []
    return config.capabilities.filter(capability => !declared.includes(capability)).map(capability => `${orm}:${capability}`)
  } catch {
    return [`${orm}:manifest-invalid`]
  }
}

function isResolvedConfig(value: unknown): value is HelpdeskConfig {
  const candidate = value as HelpdeskConfig | undefined
  return Boolean(candidate && Array.isArray(candidate.capabilities) && candidate.persistence && candidate.secrets && candidate.quotas)
}

export interface KitHelpdeskKernelOptions {
  adapter?: KitHelpdeskAdapter
  now?: () => number
  validateSecrets?: boolean
  hooks?: HelpdeskHooks
  env?: NodeJS.ProcessEnv
}

export class KitHelpdeskKernel {
  readonly config: HelpdeskConfig
  readonly adapter: KitHelpdeskAdapter
  readonly hooks: HelpdeskHooks
  readonly events: KitEventPublisher






  readonly tickets: TicketsService
  readonly sla: SlaService
  readonly knowledgeBase: KnowledgeBaseService
  readonly cannedResponses: CannedResponsesService
  readonly csat: CsatService
  readonly omnichannel: OmnichannelService
  readonly eventsModule = eventsModule

  private readonly clock: () => number
  private readonly metricCounters = new Map<string, {success: number; error: number}>()

  constructor(
    config: HelpdeskConfig,
    adapter: KitHelpdeskAdapter,
    clock: () => number = () => Date.now(),
    hooks: HelpdeskHooks = {},
  ) {
    validateKitHelpdeskAdapter(adapter)
    validateCapabilityComposition(config)
    const supported = new Set(adapter.capabilities.map(capability => String(capability)))
    const missing = config.capabilities.filter(capability => !supported.has(capability))
    if (missing.length) {
      throw new HelpdeskError(HELPDESK_ERRORS.ADAPTER_INCOMPLETE, {
        adapter: adapter.name,
        missingCapabilities: missing,
        supported: adapter.capabilities,
        hint: "Activez uniquement les capacités prises en charge ou régénérez l'adaptateur.",
      })
    }
    this.config = config
    this.adapter = adapter
    this.hooks = hooks
    this.clock = clock
    this.events = new KitEventPublisher()
    this.tickets = new TicketsService(this)
    this.sla = new SlaService(this)
    this.knowledgeBase = new KnowledgeBaseService(this)
    this.cannedResponses = new CannedResponsesService(this)
    this.csat = new CsatService(this)
    this.omnichannel = new OmnichannelService(this)
  }

  now(): number { return this.clock() }
  iso(at?: number): string { return new Date(at ?? this.now()).toISOString() }

  tenantOf(ctx: HelpdeskContext = {}): string | null {
    if (!this.config.multiTenant) return null
    if (!ctx.tenantId || !String(ctx.tenantId).trim()) {
      throw new HelpdeskError(HELPDESK_ERRORS.TENANT_REQUIRED, {hint: "Le mode multi-tenant exige un tenant résolu côté serveur."})
    }
    return String(ctx.tenantId)
  }

  assertCapability(capability: CapabilityId): void {
    if (!this.config.capabilities.includes(capability)) {
      throw new HelpdeskError(HELPDESK_ERRORS.CAPABILITY_DISABLED, {
        capability,
        active: this.config.capabilities,
        hint: "Activez la capacité dans la configuration ou via la CLI.",
      })
    }
  }

  serviceFor(capability: CapabilityId): HelpdeskService {
    this.assertCapability(capability)
    switch (capability) {
      case "tickets": return this.tickets as unknown as HelpdeskService
      case "sla": return this.sla as unknown as HelpdeskService
      case "knowledge-base": return this.knowledgeBase as unknown as HelpdeskService
      case "canned-responses": return this.cannedResponses as unknown as HelpdeskService
      case "csat": return this.csat as unknown as HelpdeskService
      case "omnichannel": return this.omnichannel as unknown as HelpdeskService
      default: throw new HelpdeskError(HELPDESK_ERRORS.CAPABILITY_UNKNOWN, {capability})
    }
  }

  async emit(definition: {name: string; version?: number}, payload: Record<string, unknown>, ctx: HelpdeskContext = {}): Promise<void> {
    const tenantId = this.config.multiTenant ? ctx.tenantId ?? null : null
    await this.events.publish(definition, payload, {
      tenantId,
      actorId: ctx.actorId ?? null,
      correlationId: ctx.correlationId ?? ctx.requestId ?? null,
    }, this.iso())
  }

  async audit(
    resourceType: string,
    resourceId: string,
    action: string,
    decision: string,
    ctx: HelpdeskContext = {},
    metadata?: Record<string, unknown>,
  ): Promise<Audit> {
    const tenantId = this.config.multiTenant ? ctx.tenantId ?? null : null
    const safeMetadata = metadata ? sanitizeHelpdeskData(metadata) as Record<string, unknown> : undefined
    let signature: string | null = null
    if (this.hooks.vault?.sign) {
      try {
        const signed = await this.hooks.vault.sign({resourceType, resourceId, action, decision, tenantId, metadata: safeMetadata})
        if (typeof signed === "string" && signed.length) signature = signed
      } catch { /* optional signer */ }
    }
    const audit = await this.adapter.audits.create({
      tenantId,
      actorId: ctx.actorId ?? null,
      resourceType,
      resourceId,
      action,
      decision,
      correlationId: ctx.correlationId ?? ctx.requestId ?? null,
      at: this.iso(),
      metadata: safeMetadata,
      signature,
    })
    await this.emit(eventsModule.AuditRecorded, {
      entityId: audit.id,
      data: {resourceType, resourceId, action, decision},
    }, ctx)
    if (this.hooks.compliance?.evidence) {
      try {
        await this.hooks.compliance.evidence({
          resourceType, resourceId, action, decision,
          actorId: audit.actorId ?? null,
          tenantId: audit.tenantId ?? null,
          correlationId: audit.correlationId ?? null,
          metadata: audit.metadata,
        })
      } catch { /* optional evidence hook */ }
    }
    return audit
  }

  async notify(template: string, to: string | null | undefined, data?: Record<string, unknown>): Promise<void> {
    if (!this.hooks.notify?.send) return
    try {
      await this.hooks.notify.send({channel: "email", template, to: to ?? null, data: data ?? {}})
    } catch { /* optional notify hook */ }
  }

  async safeHook(name: string, fn: () => unknown): Promise<void> {
    if (!fn) return
    try { await fn() } catch { void name }
  }

  recordMetric(operation: string, outcome: "success" | "error"): void {
    if (!this.config.observability.metrics) return
    const current = this.metricCounters.get(operation) ?? {success: 0, error: 0}
    current[outcome] += 1
    this.metricCounters.set(operation, current)
  }

  async track<T>(operation: string, fn: () => Promise<T> | T): Promise<T> {
    try {
      const result = await fn()
      this.recordMetric(operation, "success")
      return result
    } catch (error) {
      this.recordMetric(operation, "error")
      throw error
    }
  }

  metrics(): {enabled: boolean; counters: Record<string, {success: number; error: number}>} {
    return {
      enabled: this.config.observability.metrics,
      counters: Object.fromEntries([...this.metricCounters.entries()].map(([key, value]) => [key, {...value}])),
    }
  }

  async health(): Promise<HelpdeskHealthReport> {
    const checks: HelpdeskHealthCheck[] = []
    checks.push({
      name: "adapter",
      status: this.adapter.name ? "pass" : "fail",
      message: `Adaptateur ${this.adapter.name} ${this.adapter.version}`,
    })
    const supported = new Set(this.adapter.capabilities.map(capability => String(capability)))
    for (const capability of this.config.capabilities) {
      checks.push(supported.has(capability)
        ? {name: `capability:${capability}`, status: "pass"}
        : {name: `capability:${capability}`, status: "fail", message: "Capacité non prise en charge par l'adaptateur"})
    }
    for (const name of [this.config.secrets.signingKeyEnv, this.config.secrets.encryptionKeyEnv]) {
      checks.push(process.env[name]
        ? {name: `secret:${name}`, status: "pass"}
        : {name: `secret:${name}`, status: "fail", message: `Secret ${name} absent`, remediation: `Définissez ${name} dans l'environnement.`})
    }
    const migrations = pendingMigrations(this.config)
    if (migrations.length > 0) {
      checks.push({
        name: "migrations",
        status: "warn",
        message: `Migrations en attente: ${migrations.join(", ")}`,
        remediation: `Exécutez \`raiton kit-helpdesk generate\`.`,
      })
    }
    const failed = checks.some(check => check.status === "fail")
    const warned = checks.some(check => check.status === "warn")
    return {
      status: failed ? "unhealthy" : warned ? "degraded" : "healthy",
      adapter: this.adapter.name,
      adapterVersion: this.adapter.version,
      capabilities: [...this.config.capabilities],
      pendingMigrations: migrations,
      checks,
    }
  }
}

export function createKitHelpdeskKernel(
  input: HelpdeskConfigInput | HelpdeskConfig,
  options: KitHelpdeskKernelOptions = {},
): KitHelpdeskKernel {
  const config = isResolvedConfig(input) ? input : resolveHelpdeskConfig(input)
  if (options.validateSecrets !== false) validateHelpdeskSecrets(config, options.env)
  const adapter = options.adapter ?? getKitHelpdeskAdapter()
  return new KitHelpdeskKernel(config, adapter, options.now, options.hooks)
}

/** Process-wide runtime consumed by handlers, controllers, MCP tools and CLI. */
export class KitHelpdeskRuntime {
  private static _instance: KitHelpdeskKernel | null = null

  static get current(): KitHelpdeskKernel | null {
    return this._instance
  }

  static configure(input: HelpdeskConfigInput | HelpdeskConfig, options: KitHelpdeskKernelOptions = {}): KitHelpdeskKernel {
    const kernel = createKitHelpdeskKernel(input, options)
    this._instance = kernel
    lastKernel = kernel
    return kernel
  }

  static use(kernel: KitHelpdeskKernel): KitHelpdeskKernel {
    this._instance = kernel
    lastKernel = kernel
    return kernel
  }

  static require(): KitHelpdeskKernel {
    if (!this._instance) {
      throw new HelpdeskError(HELPDESK_ERRORS.ADAPTER_MISSING, {
        hint: "Montez le plugin ou appelez KitHelpdeskRuntime.configure() avant utilisation.",
      })
    }
    return this._instance
  }

  static reset(): void {
    this._instance = null
  }
}
