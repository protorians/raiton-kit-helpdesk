import "reflect-metadata"
import {afterEach, describe, expect, it} from "bun:test"
import {
  CAPABILITIES,
  DEFAULT_HELPDESK_CONFIG,
  HELPDESK_ERRORS,
  HelpdeskError,
  MemoryKitHelpdeskAdapter,
  createKitHelpdeskKernel,
  kitHelpdeskHealth,
  normalizeCapability,
  resolveCapabilities,
  resolveHelpdeskConfig,
  validateHelpdeskSecrets,
  validateKitHelpdeskAdapter,
} from "../source/index.ts"
import {adminContext, clean, makeKernel, seedTicket} from "./helpers.ts"

afterEach(() => clean())

describe("Helpdesk foundation", () => {
  it("resolves configuration, defaults and capabilities fail-closed", () => {
    const config = resolveHelpdeskConfig({})
    expect(config.capabilities).toEqual([...CAPABILITIES])
    expect(config.defaultLocale).toBe("fr-FR")
    expect(config.tickets.defaultPriority).toBe("normal")
    expect(config.tickets.maxSubjectLength).toBe(200)
    expect(config.sla.defaultFirstResponseMinutes).toBe(60)
    expect(config.sla.pauseStatuses).toEqual(["pending"])
    expect(config.knowledgeBase.minSearchLength).toBe(2)
    expect(config.csat.scaleMax).toBe(5)
    expect(config.omnichannel.dedupeWindowMinutes).toBe(60)
    expect(DEFAULT_HELPDESK_CONFIG.quotas.maxRecords).toBe(100000)
    expect(normalizeCapability("001")).toBe("foundation")
    expect(normalizeCapability("002")).toBe("tickets")
    expect(normalizeCapability("004")).toBe("knowledge-base")
    expect(normalizeCapability("kb")).toBe("knowledge-base")
    expect(normalizeCapability("templates")).toBe("canned-responses")
    expect(normalizeCapability("satisfaction")).toBe("csat")
    expect(normalizeCapability("canaux")).toBe("omnichannel")
    expect(resolveCapabilities(["tickets"])).toEqual(["foundation", "tickets"])
    expect(() => resolveCapabilities(["sla"])).toThrow(HelpdeskError)
    expect(() => resolveCapabilities(["knowledge-base"])).toThrow(HelpdeskError)
    expect(resolveCapabilities(["tickets", "sla", "csat"])).toEqual(["foundation", "tickets", "sla", "csat"])
    expect(() => resolveCapabilities(["unknown"])).toThrow(HELPDESK_ERRORS.CAPABILITY_UNKNOWN.message)
    expect(() => resolveHelpdeskConfig({currency: "euro", quotas: {maxRecords: 0}})).toThrow(HELPDESK_ERRORS.CONFIG_INVALID.message)
    expect(() => resolveHelpdeskConfig({defaultLocale: "!!"})).toThrow(HELPDESK_ERRORS.CONFIG_INVALID.message)
  })

  it("validates secrets, adapters and health", async () => {
    const config = resolveHelpdeskConfig({})
    const error = (() => { try { validateHelpdeskSecrets(config, {}) } catch (e) { return e as HelpdeskError } })() as HelpdeskError
    expect(error.code).toBe(HELPDESK_ERRORS.SECRET_MISSING.code)
    expect(error.details?.missing).toEqual(["HELPDESK_SIGNING_KEY", "HELPDESK_ENCRYPTION_KEY"])
    expect(() => validateHelpdeskSecrets(config, {HELPDESK_SIGNING_KEY: "a", HELPDESK_ENCRYPTION_KEY: "b"})).not.toThrow()
    expect(() => createKitHelpdeskKernel({capabilities: ["foundation"]}, {adapter: new MemoryKitHelpdeskAdapter(), env: {}})).toThrow(HELPDESK_ERRORS.SECRET_MISSING.message)
    const adapter = new MemoryKitHelpdeskAdapter()
    expect(() => validateKitHelpdeskAdapter(adapter)).not.toThrow()
    const partial = new Proxy(adapter as any, {get(target, key) { return key === "channels" ? undefined : target[key] }})
    expect(() => validateKitHelpdeskAdapter(partial)).toThrow(HELPDESK_ERRORS.ADAPTER_INCOMPLETE.message)
    expect(() => validateKitHelpdeskAdapter(null)).toThrow(HELPDESK_ERRORS.ADAPTER_MISSING.message)
    const {kernel} = makeKernel()
    const health = await kitHelpdeskHealth(kernel)
    expect(health.status).toBe("healthy")
    expect(health.capabilities).toEqual([...CAPABILITIES])
    expect(health.checks.some(check => check.name === "adapter")).toBe(true)
  })

  it("isolates tenants, gates capabilities, audits and emits events", async () => {
    const {kernel} = makeKernel({capabilities: ["foundation", "tickets"], multiTenant: true})
    const events: string[] = []
    kernel.events.on("*", name => { events.push(name) })
    const a = adminContext({tenantId: "tenant-a"})
    const b = adminContext({tenantId: "tenant-b"})
    const ticket = await seedTicket(kernel, a)
    expect(await kernel.tickets.list({}, b)).toHaveLength(0)
    await expect(kernel.tickets.get(ticket.id, b)).rejects.toMatchObject({code: HELPDESK_ERRORS.TICKET_NOT_FOUND.code})
    await expect(kernel.tickets.list({}, {})).rejects.toMatchObject({code: HELPDESK_ERRORS.TENANT_REQUIRED.code})
    await expect(kernel.sla.listPolicies(b)).rejects.toMatchObject({code: HELPDESK_ERRORS.CAPABILITY_DISABLED.code})
    expect(events).toContain("helpdesk.ticket.created")
    const audits = await kernel.adapter.audits.findMany({tenantId: "tenant-a"})
    expect(audits.some(audit => audit.resourceType === "ticket")).toBe(true)
  })
})
