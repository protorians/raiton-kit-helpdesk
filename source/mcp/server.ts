import "reflect-metadata"
import {Hookable, McpArg, McpServer, McpTool} from "raiton/framework"
import {KitHelpdeskRuntime} from "../kernel.ts"
import type {HelpdeskContext} from "../types.ts"

function kit() {
  return KitHelpdeskRuntime.require()
}

function ctxOf(actorId?: string, tenantId?: string, correlationId?: string): HelpdeskContext {
  return {actorId: actorId ?? null, tenantId: tenantId ?? null, correlationId: correlationId ?? null}
}

function dataOf(data: any): Record<string, any> {
  return data && typeof data === "object" ? data : {}
}

/** MCP tools of @raiton/kit-helpdesk. Tools delegate to the same kernel services as REST, GraphQL and CLI. */
@Hookable()
@McpServer({
  name: "helpdesk",
  version: "0.1.0-beta.2",
  description: "Tickets, SLA clocks, knowledge base, canned responses, CSAT and omnichannel ingestion.",
  path: "/__raiton/mcp/helpdesk",
  exposeDestructive: false,
  rateLimitPerMinute: 120,
})
export class KitHelpdeskMcpServer {
  @McpTool({
    name: "helpdesk.tickets",
    description: "Tickets, statuts, priorit\u00e9s, files, assignation, messages et historique.",
    scopes: ["helpdesk:tickets"],
    annotations: {readOnlyHint: false, destructiveHint: false, idempotentHint: false},
  })
  async tickets(
    @McpArg("action", "Action de la capacité tickets") action: string,
    @McpArg("data", "Données de l'action") data?: any,
    @McpArg("actorId", "Acteur") actorId?: string,
    @McpArg("tenantId", "Tenant") tenantId?: string,
    @McpArg("correlationId", "Corrélation") correlationId?: string,
  ) {
    return kit().serviceFor("tickets").execute(action, dataOf(data), ctxOf(actorId, tenantId, correlationId))
  }
  @McpTool({
    name: "helpdesk.sla",
    description: "Politiques SLA, \u00e9ch\u00e9ances, pauses, escalades et preuves.",
    scopes: ["helpdesk:sla"],
    annotations: {readOnlyHint: false, destructiveHint: false, idempotentHint: false},
  })
  async sla(
    @McpArg("action", "Action de la capacité sla") action: string,
    @McpArg("data", "Données de l'action") data?: any,
    @McpArg("actorId", "Acteur") actorId?: string,
    @McpArg("tenantId", "Tenant") tenantId?: string,
    @McpArg("correlationId", "Corrélation") correlationId?: string,
  ) {
    return kit().serviceFor("sla").execute(action, dataOf(data), ctxOf(actorId, tenantId, correlationId))
  }
  @McpTool({
    name: "helpdesk.knowledge-base",
    description: "Articles, cat\u00e9gories, publication, recherche et feedback.",
    scopes: ["helpdesk:knowledge-base"],
    annotations: {readOnlyHint: false, destructiveHint: false, idempotentHint: false},
  })
  async knowledgeBase(
    @McpArg("action", "Action de la capacité knowledge-base") action: string,
    @McpArg("data", "Données de l'action") data?: any,
    @McpArg("actorId", "Acteur") actorId?: string,
    @McpArg("tenantId", "Tenant") tenantId?: string,
    @McpArg("correlationId", "Corrélation") correlationId?: string,
  ) {
    return kit().serviceFor("knowledge-base").execute(action, dataOf(data), ctxOf(actorId, tenantId, correlationId))
  }
  @McpTool({
    name: "helpdesk.canned-responses",
    description: "R\u00e9ponses types, variables, langues et permissions.",
    scopes: ["helpdesk:canned-responses"],
    annotations: {readOnlyHint: false, destructiveHint: false, idempotentHint: false},
  })
  async cannedResponses(
    @McpArg("action", "Action de la capacité canned-responses") action: string,
    @McpArg("data", "Données de l'action") data?: any,
    @McpArg("actorId", "Acteur") actorId?: string,
    @McpArg("tenantId", "Tenant") tenantId?: string,
    @McpArg("correlationId", "Corrélation") correlationId?: string,
  ) {
    return kit().serviceFor("canned-responses").execute(action, dataOf(data), ctxOf(actorId, tenantId, correlationId))
  }
  @McpTool({
    name: "helpdesk.csat",
    description: "Enqu\u00eates CSAT, envoi, collecte, score et commentaires.",
    scopes: ["helpdesk:csat"],
    annotations: {readOnlyHint: false, destructiveHint: false, idempotentHint: false},
  })
  async csat(
    @McpArg("action", "Action de la capacité csat") action: string,
    @McpArg("data", "Données de l'action") data?: any,
    @McpArg("actorId", "Acteur") actorId?: string,
    @McpArg("tenantId", "Tenant") tenantId?: string,
    @McpArg("correlationId", "Corrélation") correlationId?: string,
  ) {
    return kit().serviceFor("csat").execute(action, dataOf(data), ctxOf(actorId, tenantId, correlationId))
  }
  @McpTool({
    name: "helpdesk.omnichannel",
    description: "Email, chat, formulaire, r\u00e9seaux et normalisation des messages.",
    scopes: ["helpdesk:omnichannel"],
    annotations: {readOnlyHint: false, destructiveHint: false, idempotentHint: false},
  })
  async omnichannel(
    @McpArg("action", "Action de la capacité omnichannel") action: string,
    @McpArg("data", "Données de l'action") data?: any,
    @McpArg("actorId", "Acteur") actorId?: string,
    @McpArg("tenantId", "Tenant") tenantId?: string,
    @McpArg("correlationId", "Corrélation") correlationId?: string,
  ) {
    return kit().serviceFor("omnichannel").execute(action, dataOf(data), ctxOf(actorId, tenantId, correlationId))
  }
}

export const HELPDESK_MCP_TOOLS = [
  {name: "helpdesk.tickets", scope: "helpdesk:tickets"},
  {name: "helpdesk.sla", scope: "helpdesk:sla"},
  {name: "helpdesk.knowledge-base", scope: "helpdesk:knowledge-base"},
  {name: "helpdesk.canned-responses", scope: "helpdesk:canned-responses"},
  {name: "helpdesk.csat", scope: "helpdesk:csat"},
  {name: "helpdesk.omnichannel", scope: "helpdesk:omnichannel"},
] as const
