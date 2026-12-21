import "reflect-metadata"
import {afterEach, describe, expect, it} from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import {CommandBus, PluginScope, RaitonConfig} from "raiton/core"
import * as Contracts from "../source/cqrs/contracts.ts"
import * as Handlers from "../source/cqrs/handlers.ts"
import {
  HELPDESK_AGENT_TOOLS,
  HELPDESK_CQRS_CONTRACTS,
  HELPDESK_ERRORS,
  HELPDESK_GRAPHQL_FIELDS,
  HELPDESK_HTTP_CONTRACTS,
  HELPDESK_JOBS,
  HELPDESK_MCP_TOOLS,
  HELPDESK_STUDIO_RESOURCES,
  KitHelpdeskController,
  KitHelpdeskGraphQLResolver,
  KitHelpdeskMcpServer,
  KitHelpdeskPlugin,
  KitHelpdeskRuntime,
  MemoryKitHelpdeskAdapter,
  applyPlan,
  buildPlan,
  checkAgainstManifest,
  kitHelpdeskHealth,
  planKitHelpdeskJobs,
  planPersistence,
  requestContext,
  resolveHelpdeskConfig,
  run,
  setKitHelpdeskAdapter,
  writePersistence,
} from "../source/index.ts"
import {ALL_CAPABILITIES, adminContext, clean, makeKernel} from "./helpers.ts"

const dirs: string[] = []
const tmp = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "raiton-helpdesk-surface-")); dirs.push(d); return d }
afterEach(() => {
  clean(); setKitHelpdeskAdapter(null); RaitonConfig.reset()
  for (const d of dirs.splice(0)) fs.rmSync(d, {recursive: true, force: true})
})

describe("Helpdesk surfaces", () => {
  it("validates contracts, routes, context and error serialization", async () => {
    expect(Contracts.TicketsCreateCommand.validate({subject: "x", description: "y", requesterEmail: "a@b.test"}).success).toBe(true)
    expect(Contracts.TicketsCreateCommand.validate({}).success).toBe(false)
    for (const contract of Object.values(HELPDESK_HTTP_CONTRACTS) as any[]) {
      expect(contract.path.startsWith("/helpdesk")).toBe(true)
      if (contract.path.endsWith("/health")) expect(contract.scopes).toEqual([])
      else expect(contract.scopes.every((scope: string) => scope.startsWith("helpdesk:"))).toBe(true)
    }
    expect(requestContext({headers: {"x-tenant-id": "t"}}, {id: "u"} as any)).toMatchObject({tenantId: "t", actorId: "u"})
    expect(new KitHelpdeskController()).toBeTruthy()
    const {kernel} = makeKernel({capabilities: ["foundation"]})
    await expect(run(() => kernel.tickets.list({}, adminContext()))).resolves.toMatchObject({code: HELPDESK_ERRORS.CAPABILITY_DISABLED.code})
    await expect(run(() => { throw new Error("boom") })).rejects.toThrow("boom")
  })

  it("registers handlers and runs ticket -> SLA -> KB flow via CQRS", async () => {
    const names = Object.values(HELPDESK_CQRS_CONTRACTS).map(contract => contract.name)
    const exported = Object.entries(Handlers).filter(([name]) => name.endsWith("Handler"))
    expect(exported).toHaveLength(names.length)
    makeKernel()
    const ctx = adminContext()
    const ticket: any = await CommandBus.current.execute(Contracts.TicketsCreateCommand, {
      subject: "CQRS ticket", description: "Need help", priority: "high", requesterEmail: "cqrs@example.test", ...ctx,
    })
    expect(ticket.status).toBe("new")
    const reply: any = await CommandBus.current.execute(Contracts.TicketsReplyCommand, {ticketId: ticket.id, body: "On it", ...ctx})
    expect(reply.direction).toBe("outbound")
    const policy: any = await CommandBus.current.execute(Contracts.SlaCreatePolicyCommand, {
      name: "CQRS", priorities: ["high"], firstResponseMinutes: 30, resolutionMinutes: 120, ...ctx,
    })
    const applied: any = await CommandBus.current.execute(Contracts.SlaApplyCommand, {ticketId: ticket.id, policyId: policy.id, ...ctx})
    expect(applied.policyId).toBe(policy.id)
    const article: any = await CommandBus.current.execute(Contracts.KnowledgeBaseCreateArticleCommand, {
      title: "CQRS article", slug: "cqrs-article", body: "Body text", ...ctx,
    })
    expect(article.slug).toBe("cqrs-article")
  })

  it("delegates MCP and agent tools and guards GraphQL", async () => {
    makeKernel()
    const server = new KitHelpdeskMcpServer()
    const ticket: any = await server.tickets("create", {subject: "MCP ticket", description: "Body", requesterEmail: "mcp@example.test"}, "agent-1")
    expect((await server.tickets("get", {ticketId: ticket.id}, "agent-1") as any).id).toBe(ticket.id)
    await expect(server.tickets("bogus", {}, "agent-1")).rejects.toMatchObject({code: HELPDESK_ERRORS.VALIDATION_FAILED.code})
    expect(HELPDESK_MCP_TOOLS).toHaveLength(6)
    expect(HELPDESK_AGENT_TOOLS).toHaveLength(6)
    const tool = HELPDESK_AGENT_TOOLS.find(entry => entry.name === "helpdesk.tickets")!
    const view: any = await (tool as any).execute({action: "get", data: {ticketId: ticket.id}})
    expect(view.id).toBe(ticket.id)
    const resolver = new KitHelpdeskGraphQLResolver()
    expect(() => resolver.queryTickets(null, undefined, {})).toThrow(HELPDESK_ERRORS.PERMISSION_DENIED.message)
    expect(HELPDESK_GRAPHQL_FIELDS.some(field => (field as any).mutation)).toBe(true)
    expect(HELPDESK_STUDIO_RESOURCES.every(resource => resource.contract.startsWith("helpdesk."))).toBe(true)
    expect(planKitHelpdeskJobs(resolveHelpdeskConfig({})).jobs).toHaveLength(HELPDESK_JOBS.length)
  })

  it("generates persistence, registers plugin and supports CLI", async () => {
    const dir = tmp()
    const options = {workdir: dir, orm: "drizzle" as const, dialect: "postgres" as const, capabilities: ["tickets", "sla"], directory: "source/helpdesk", mode: "create" as const}
    const plan = buildPlan(options)
    expect(plan.files.length).toBeGreaterThan(0)
    expect(applyPlan(options, plan).conflicts).toHaveLength(0)
    expect(() => checkAgainstManifest(dir, "drizzle")).not.toThrow()
    const sqlite = planPersistence({orm: "generic", dialect: "sqlite", capabilities: ["tickets"], directory: "source/helpdesk"})
    expect(sqlite.sql).toContain("CREATE TABLE")
    expect(writePersistence(sqlite, dir).length).toBeGreaterThan(0)

    ;(RaitonConfig.current as any).set("kitHelpdesk", {enabled: true, module: {capabilities: [...ALL_CAPABILITIES]}})
    const adapter = new MemoryKitHelpdeskAdapter()
    setKitHelpdeskAdapter(adapter)
    await new KitHelpdeskPlugin().setup(new PluginScope())
    expect(KitHelpdeskRuntime.current!.adapter).toBe(adapter)
    expect((await kitHelpdeskHealth()).adapter).toBe("memory")

    fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({name: "helpdesk-app", dependencies: {}}))
    const {KitHelpdeskCliService} = await import("../source/cli/service.ts")
    const cli = new KitHelpdeskCliService(dir)
    expect((await cli.init({yes: true, capabilities: "tickets,sla,knowledge-base", orm: "generic"})).code).toBe(0)
    const seeded = await cli.seed({})
    expect(seeded.code).toBe(0)
    expect((seeded.data as any).seeded).toBe(true)
    expect((await cli.capabilities({})).code).toBe(0)
    expect((await cli.generate({orm: "generic", dryRun: true})).code).toBe(0)
    expect((await cli.init({yes: true})).code).toBe(1)
  })
})
