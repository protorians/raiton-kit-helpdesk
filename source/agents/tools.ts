import {defineTool} from "raiton/framework"
import {KitHelpdeskRuntime} from "../kernel.ts"
import {HelpdeskContext} from "../types.ts"

function kit() {
  return KitHelpdeskRuntime.require()
}

function ctxOf(input: any): HelpdeskContext {
  return {
    actorId: input?.actorId ?? "agent",
    tenantId: input?.tenantId ?? null,
    correlationId: input?.correlationId ?? null,
  }
}

/** Agent tools exposed when @raiton/agents or @raiton/ai is active. */
export const ticketsTool = defineTool({
  name: "helpdesk.tickets",
  description: "Tickets, statuts, priorit\u00e9s, files, assignation, messages et historique.",
  scopes: ["helpdesk:tickets"],
  destructive: false,
  inputSchema: {
    type: "object",
    properties: {
      action: {type: "string"},
      data: {type: "object"},
      tenantId: {type: "string"},
      actorId: {type: "string"},
    },
  },
  async execute(input: any) {
    const ctx = ctxOf(input)
    return kit().serviceFor("tickets").execute(input?.action ?? "list", input?.data ?? input ?? {}, ctx)
  },
})
export const slaTool = defineTool({
  name: "helpdesk.sla",
  description: "Politiques SLA, \u00e9ch\u00e9ances, pauses, escalades et preuves.",
  scopes: ["helpdesk:sla"],
  destructive: false,
  inputSchema: {
    type: "object",
    properties: {
      action: {type: "string"},
      data: {type: "object"},
      tenantId: {type: "string"},
      actorId: {type: "string"},
    },
  },
  async execute(input: any) {
    const ctx = ctxOf(input)
    return kit().serviceFor("sla").execute(input?.action ?? "list", input?.data ?? input ?? {}, ctx)
  },
})
export const knowledgeBaseTool = defineTool({
  name: "helpdesk.knowledge-base",
  description: "Articles, cat\u00e9gories, publication, recherche et feedback.",
  scopes: ["helpdesk:knowledge-base"],
  destructive: false,
  inputSchema: {
    type: "object",
    properties: {
      action: {type: "string"},
      data: {type: "object"},
      tenantId: {type: "string"},
      actorId: {type: "string"},
    },
  },
  async execute(input: any) {
    const ctx = ctxOf(input)
    return kit().serviceFor("knowledge-base").execute(input?.action ?? "list", input?.data ?? input ?? {}, ctx)
  },
})
export const cannedResponsesTool = defineTool({
  name: "helpdesk.canned-responses",
  description: "R\u00e9ponses types, variables, langues et permissions.",
  scopes: ["helpdesk:canned-responses"],
  destructive: false,
  inputSchema: {
    type: "object",
    properties: {
      action: {type: "string"},
      data: {type: "object"},
      tenantId: {type: "string"},
      actorId: {type: "string"},
    },
  },
  async execute(input: any) {
    const ctx = ctxOf(input)
    return kit().serviceFor("canned-responses").execute(input?.action ?? "list", input?.data ?? input ?? {}, ctx)
  },
})
export const csatTool = defineTool({
  name: "helpdesk.csat",
  description: "Enqu\u00eates CSAT, envoi, collecte, score et commentaires.",
  scopes: ["helpdesk:csat"],
  destructive: false,
  inputSchema: {
    type: "object",
    properties: {
      action: {type: "string"},
      data: {type: "object"},
      tenantId: {type: "string"},
      actorId: {type: "string"},
    },
  },
  async execute(input: any) {
    const ctx = ctxOf(input)
    return kit().serviceFor("csat").execute(input?.action ?? "list", input?.data ?? input ?? {}, ctx)
  },
})
export const omnichannelTool = defineTool({
  name: "helpdesk.omnichannel",
  description: "Email, chat, formulaire, r\u00e9seaux et normalisation des messages.",
  scopes: ["helpdesk:omnichannel"],
  destructive: false,
  inputSchema: {
    type: "object",
    properties: {
      action: {type: "string"},
      data: {type: "object"},
      tenantId: {type: "string"},
      actorId: {type: "string"},
    },
  },
  async execute(input: any) {
    const ctx = ctxOf(input)
    return kit().serviceFor("omnichannel").execute(input?.action ?? "list", input?.data ?? input ?? {}, ctx)
  },
})

export const HELPDESK_AGENT_TOOLS = [
  ticketsTool,
  slaTool,
  knowledgeBaseTool,
  cannedResponsesTool,
  csatTool,
  omnichannelTool,
] as const
