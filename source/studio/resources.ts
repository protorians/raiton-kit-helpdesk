/** Studio resources generated from the public contracts of @raiton/kit-helpdesk. */
export interface HelpdeskStudioResource {
  name: string
  label: string
  capability: string
  contract: string
  list?: string
  detail?: string
  actions: string[]
  sensitive?: boolean
}

export const HELPDESK_STUDIO_RESOURCES: readonly HelpdeskStudioResource[] = [
  {
    name: "tickets",
    label: "Tickets",
    capability: "tickets",
    contract: "helpdesk.tickets.get",
    list: "GET /helpdesk/tickets/get",
    actions: ["helpdesk.tickets.create", "helpdesk.tickets.update", "helpdesk.tickets.reply", "helpdesk.tickets.transition"],
    sensitive: true,
  },
  {
    name: "sla",
    label: "SLA",
    capability: "sla",
    contract: "helpdesk.sla.list-policies",
    list: "GET /helpdesk/sla/list-policies",
    actions: ["helpdesk.sla.create-policy", "helpdesk.sla.update-policy", "helpdesk.sla.apply", "helpdesk.sla.pause"],
    sensitive: false,
  },
  {
    name: "knowledge-base",
    label: "Knowledge base",
    capability: "knowledge-base",
    contract: "helpdesk.knowledge-base.get",
    list: "GET /helpdesk/knowledge-base/get",
    actions: ["helpdesk.knowledge-base.create-article", "helpdesk.knowledge-base.update-article", "helpdesk.knowledge-base.publish", "helpdesk.knowledge-base.feedback"],
    sensitive: false,
  },
  {
    name: "canned-responses",
    label: "Canned responses",
    capability: "canned-responses",
    contract: "helpdesk.canned-responses.get",
    list: "GET /helpdesk/canned-responses/get",
    actions: ["helpdesk.canned-responses.create", "helpdesk.canned-responses.update", "helpdesk.canned-responses.render", "helpdesk.canned-responses.delete"],
    sensitive: false,
  },
  {
    name: "csat",
    label: "CSAT",
    capability: "csat",
    contract: "helpdesk.csat.get",
    list: "GET /helpdesk/csat/get",
    actions: ["helpdesk.csat.create-survey", "helpdesk.csat.send", "helpdesk.csat.submit"],
    sensitive: false,
  },
  {
    name: "omnichannel",
    label: "Omnichannel",
    capability: "omnichannel",
    contract: "helpdesk.omnichannel.list-channels",
    list: "GET /helpdesk/omnichannel/list-channels",
    actions: ["helpdesk.omnichannel.create-channel", "helpdesk.omnichannel.update-channel", "helpdesk.omnichannel.ingest", "helpdesk.omnichannel.reply"],
    sensitive: true,
  },
  {
    name: "health",
    label: "Diagnostic",
    capability: "foundation",
    contract: "helpdesk.health",
    actions: [],
  },
]
