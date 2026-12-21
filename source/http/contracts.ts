import {t} from "raiton/contracts"

export const TicketsCreateCommandBody = t.object({subject: t.string().min(1), description: t.string().min(1), priority: t.optional(t.string().min(1)), channel: t.optional(t.string().min(1)), requesterName: t.optional(t.string().min(1)), requesterEmail: t.string().min(1), queue: t.optional(t.string().min(1)), assigneeId: t.optional(t.string().min(1)), tags: t.optional(t.array(t.string())), metadata: t.optional(t.any())})
export const TicketsGetQueryBody = t.object({ticketId: t.string().min(1)})
export const TicketsGetQueryQuery = t.object({ticketId: t.optional(t.string().min(1))})
export const TicketsListQueryBody = t.object({status: t.optional(t.string().min(1)), priority: t.optional(t.string().min(1)), queue: t.optional(t.string().min(1)), assigneeId: t.optional(t.string().min(1)), search: t.optional(t.string().min(1))})
export const TicketsListQueryQuery = t.object({status: t.optional(t.string().min(1)), priority: t.optional(t.string().min(1)), queue: t.optional(t.string().min(1)), assigneeId: t.optional(t.string().min(1)), search: t.optional(t.string().min(1))})
export const TicketsUpdateCommandBody = t.object({ticketId: t.string().min(1), patch: t.any()})
export const TicketsReplyCommandBody = t.object({ticketId: t.string().min(1), body: t.string().min(1), authorType: t.optional(t.string().min(1)), authorId: t.optional(t.string().min(1)), visibility: t.optional(t.string().min(1)), channel: t.optional(t.string().min(1))})
export const TicketsTransitionCommandBody = t.object({ticketId: t.string().min(1), status: t.string().min(1), reason: t.optional(t.string().min(1))})
export const TicketsAssignCommandBody = t.object({ticketId: t.string().min(1), assigneeId: t.string().min(1), queue: t.optional(t.string().min(1))})
export const TicketsMessagesQueryBody = t.object({ticketId: t.string().min(1)})
export const TicketsMessagesQueryQuery = t.object({ticketId: t.optional(t.string().min(1))})
export const TicketsRedactCommandBody = t.object({ticketId: t.string().min(1), reason: t.string().min(1)})
export const SlaCreatePolicyCommandBody = t.object({name: t.string().min(1), priorities: t.optional(t.array(t.string())), firstResponseMinutes: t.number(), resolutionMinutes: t.number(), pauseStatuses: t.optional(t.array(t.string())), escalateAfterMinutes: t.optional(t.number()), escalateTo: t.optional(t.string().min(1))})
export const SlaUpdatePolicyCommandBody = t.object({policyId: t.string().min(1), patch: t.any()})
export const SlaListPoliciesQueryBody = t.object({})
export const SlaListPoliciesQueryQuery = t.object({})
export const SlaApplyCommandBody = t.object({ticketId: t.string().min(1), policyId: t.optional(t.string().min(1))})
export const SlaStatusQueryBody = t.object({ticketId: t.string().min(1)})
export const SlaStatusQueryQuery = t.object({ticketId: t.optional(t.string().min(1))})
export const SlaPauseCommandBody = t.object({ticketId: t.string().min(1), reason: t.string().min(1)})
export const SlaResumeCommandBody = t.object({ticketId: t.string().min(1)})
export const SlaScanQueryBody = t.object({})
export const SlaScanQueryQuery = t.object({})
export const KnowledgeBaseCreateArticleCommandBody = t.object({title: t.string().min(1), slug: t.string().min(1), body: t.string().min(1), category: t.optional(t.string().min(1)), tags: t.optional(t.array(t.string())), locale: t.optional(t.string().min(1)), status: t.optional(t.string().min(1))})
export const KnowledgeBaseUpdateArticleCommandBody = t.object({articleId: t.string().min(1), patch: t.any()})
export const KnowledgeBasePublishCommandBody = t.object({articleId: t.string().min(1)})
export const KnowledgeBaseGetQueryBody = t.object({articleId: t.string().min(1)})
export const KnowledgeBaseGetQueryQuery = t.object({articleId: t.optional(t.string().min(1))})
export const KnowledgeBaseSearchQueryBody = t.object({query: t.string().min(1), limit: t.optional(t.number())})
export const KnowledgeBaseSearchQueryQuery = t.object({query: t.optional(t.string().min(1)), limit: t.optional(t.number())})
export const KnowledgeBaseFeedbackCommandBody = t.object({articleId: t.string().min(1), helpful: t.boolean(), comment: t.optional(t.string().min(1))})
export const CannedResponsesCreateCommandBody = t.object({name: t.string().min(1), body: t.string().min(1), language: t.optional(t.string().min(1)), category: t.optional(t.string().min(1)), allowedRoles: t.optional(t.array(t.string()))})
export const CannedResponsesUpdateCommandBody = t.object({responseId: t.string().min(1), patch: t.any()})
export const CannedResponsesGetQueryBody = t.object({responseId: t.string().min(1)})
export const CannedResponsesGetQueryQuery = t.object({responseId: t.optional(t.string().min(1))})
export const CannedResponsesListQueryBody = t.object({language: t.optional(t.string().min(1)), category: t.optional(t.string().min(1))})
export const CannedResponsesListQueryQuery = t.object({language: t.optional(t.string().min(1)), category: t.optional(t.string().min(1))})
export const CannedResponsesRenderCommandBody = t.object({responseId: t.string().min(1), variables: t.optional(t.any())})
export const CannedResponsesDeleteCommandBody = t.object({responseId: t.string().min(1)})
export const CsatCreateSurveyCommandBody = t.object({ticketId: t.string().min(1), expiresInDays: t.optional(t.number())})
export const CsatSendCommandBody = t.object({surveyId: t.string().min(1)})
export const CsatSubmitCommandBody = t.object({surveyId: t.string().min(1), score: t.number(), comment: t.optional(t.string().min(1))})
export const CsatGetQueryBody = t.object({surveyId: t.string().min(1)})
export const CsatGetQueryQuery = t.object({surveyId: t.optional(t.string().min(1))})
export const CsatAggregateQueryBody = t.object({from: t.optional(t.string().min(1)), to: t.optional(t.string().min(1))})
export const CsatAggregateQueryQuery = t.object({from: t.optional(t.string().min(1)), to: t.optional(t.string().min(1))})
export const OmnichannelCreateChannelCommandBody = t.object({key: t.string().min(1), type: t.string().min(1), name: t.string().min(1), config: t.optional(t.any()), active: t.optional(t.boolean())})
export const OmnichannelUpdateChannelCommandBody = t.object({channelId: t.string().min(1), patch: t.any()})
export const OmnichannelListChannelsQueryBody = t.object({})
export const OmnichannelListChannelsQueryQuery = t.object({})
export const OmnichannelIngestCommandBody = t.object({channelId: t.string().min(1), externalId: t.string().min(1), from: t.any(), body: t.string().min(1), subject: t.optional(t.string().min(1)), metadata: t.optional(t.any())})
export const OmnichannelReplyCommandBody = t.object({ticketId: t.string().min(1), channelId: t.optional(t.string().min(1)), body: t.string().min(1), authorId: t.optional(t.string().min(1))})
export const OmnichannelMessagesQueryBody = t.object({ticketId: t.string().min(1)})
export const OmnichannelMessagesQueryQuery = t.object({ticketId: t.optional(t.string().min(1))})
export const OmnichannelRedactConversationCommandBody = t.object({ticketId: t.string().min(1), reason: t.string().min(1)})

export const HealthOutput = t.object({
  status: t.string(),
  adapter: t.string(),
  adapterVersion: t.string(),
  capabilities: t.array(t.string()),
  pendingMigrations: t.array(t.string()),
  checks: t.any(),
})

export const View = t.any()

export interface HelpdeskHttpContract {
  method: "GET" | "POST" | "PATCH" | "DELETE"
  path: string
  scopes: readonly string[]
  body?: any
  output?: any
}

export const HELPDESK_HTTP_CONTRACTS = {
  health: {method: "GET", path: "/helpdesk/health", scopes: [], output: HealthOutput},
  tickets_create: {method: "POST", path: "/helpdesk/tickets/create", scopes: ["helpdesk:tickets"], body: TicketsCreateCommandBody, output: View},
  tickets_get: {method: "GET", path: "/helpdesk/tickets/get", scopes: ["helpdesk:tickets"], output: View},
  tickets_list: {method: "GET", path: "/helpdesk/tickets/list", scopes: ["helpdesk:tickets"], output: View},
  tickets_update: {method: "POST", path: "/helpdesk/tickets/update", scopes: ["helpdesk:tickets"], body: TicketsUpdateCommandBody, output: View},
  tickets_reply: {method: "POST", path: "/helpdesk/tickets/reply", scopes: ["helpdesk:tickets"], body: TicketsReplyCommandBody, output: View},
  tickets_transition: {method: "POST", path: "/helpdesk/tickets/transition", scopes: ["helpdesk:tickets"], body: TicketsTransitionCommandBody, output: View},
  tickets_assign: {method: "POST", path: "/helpdesk/tickets/assign", scopes: ["helpdesk:tickets"], body: TicketsAssignCommandBody, output: View},
  tickets_messages: {method: "GET", path: "/helpdesk/tickets/messages", scopes: ["helpdesk:tickets"], output: View},
  tickets_redact: {method: "POST", path: "/helpdesk/tickets/redact", scopes: ["helpdesk:tickets"], body: TicketsRedactCommandBody, output: View},
  sla_create_policy: {method: "POST", path: "/helpdesk/sla/create-policy", scopes: ["helpdesk:sla"], body: SlaCreatePolicyCommandBody, output: View},
  sla_update_policy: {method: "POST", path: "/helpdesk/sla/update-policy", scopes: ["helpdesk:sla"], body: SlaUpdatePolicyCommandBody, output: View},
  sla_list_policies: {method: "GET", path: "/helpdesk/sla/list-policies", scopes: ["helpdesk:sla"], output: View},
  sla_apply: {method: "POST", path: "/helpdesk/sla/apply", scopes: ["helpdesk:sla"], body: SlaApplyCommandBody, output: View},
  sla_status: {method: "GET", path: "/helpdesk/sla/status", scopes: ["helpdesk:sla"], output: View},
  sla_pause: {method: "POST", path: "/helpdesk/sla/pause", scopes: ["helpdesk:sla"], body: SlaPauseCommandBody, output: View},
  sla_resume: {method: "POST", path: "/helpdesk/sla/resume", scopes: ["helpdesk:sla"], body: SlaResumeCommandBody, output: View},
  sla_scan: {method: "GET", path: "/helpdesk/sla/scan", scopes: ["helpdesk:sla"], output: View},
  knowledge_base_create_article: {method: "POST", path: "/helpdesk/knowledge-base/create-article", scopes: ["helpdesk:knowledge-base"], body: KnowledgeBaseCreateArticleCommandBody, output: View},
  knowledge_base_update_article: {method: "POST", path: "/helpdesk/knowledge-base/update-article", scopes: ["helpdesk:knowledge-base"], body: KnowledgeBaseUpdateArticleCommandBody, output: View},
  knowledge_base_publish: {method: "POST", path: "/helpdesk/knowledge-base/publish", scopes: ["helpdesk:knowledge-base"], body: KnowledgeBasePublishCommandBody, output: View},
  knowledge_base_get: {method: "GET", path: "/helpdesk/knowledge-base/get", scopes: ["helpdesk:knowledge-base"], output: View},
  knowledge_base_search: {method: "GET", path: "/helpdesk/knowledge-base/search", scopes: ["helpdesk:knowledge-base"], output: View},
  knowledge_base_feedback: {method: "POST", path: "/helpdesk/knowledge-base/feedback", scopes: ["helpdesk:knowledge-base"], body: KnowledgeBaseFeedbackCommandBody, output: View},
  canned_responses_create: {method: "POST", path: "/helpdesk/canned-responses/create", scopes: ["helpdesk:canned-responses"], body: CannedResponsesCreateCommandBody, output: View},
  canned_responses_update: {method: "POST", path: "/helpdesk/canned-responses/update", scopes: ["helpdesk:canned-responses"], body: CannedResponsesUpdateCommandBody, output: View},
  canned_responses_get: {method: "GET", path: "/helpdesk/canned-responses/get", scopes: ["helpdesk:canned-responses"], output: View},
  canned_responses_list: {method: "GET", path: "/helpdesk/canned-responses/list", scopes: ["helpdesk:canned-responses"], output: View},
  canned_responses_render: {method: "POST", path: "/helpdesk/canned-responses/render", scopes: ["helpdesk:canned-responses"], body: CannedResponsesRenderCommandBody, output: View},
  canned_responses_delete: {method: "POST", path: "/helpdesk/canned-responses/delete", scopes: ["helpdesk:canned-responses"], body: CannedResponsesDeleteCommandBody, output: View},
  csat_create_survey: {method: "POST", path: "/helpdesk/csat/create-survey", scopes: ["helpdesk:csat"], body: CsatCreateSurveyCommandBody, output: View},
  csat_send: {method: "POST", path: "/helpdesk/csat/send", scopes: ["helpdesk:csat"], body: CsatSendCommandBody, output: View},
  csat_submit: {method: "POST", path: "/helpdesk/csat/submit", scopes: ["helpdesk:csat"], body: CsatSubmitCommandBody, output: View},
  csat_get: {method: "GET", path: "/helpdesk/csat/get", scopes: ["helpdesk:csat"], output: View},
  csat_aggregate: {method: "GET", path: "/helpdesk/csat/aggregate", scopes: ["helpdesk:csat"], output: View},
  omnichannel_create_channel: {method: "POST", path: "/helpdesk/omnichannel/create-channel", scopes: ["helpdesk:omnichannel"], body: OmnichannelCreateChannelCommandBody, output: View},
  omnichannel_update_channel: {method: "POST", path: "/helpdesk/omnichannel/update-channel", scopes: ["helpdesk:omnichannel"], body: OmnichannelUpdateChannelCommandBody, output: View},
  omnichannel_list_channels: {method: "GET", path: "/helpdesk/omnichannel/list-channels", scopes: ["helpdesk:omnichannel"], output: View},
  omnichannel_ingest: {method: "POST", path: "/helpdesk/omnichannel/ingest", scopes: ["helpdesk:omnichannel"], body: OmnichannelIngestCommandBody, output: View},
  omnichannel_reply: {method: "POST", path: "/helpdesk/omnichannel/reply", scopes: ["helpdesk:omnichannel"], body: OmnichannelReplyCommandBody, output: View},
  omnichannel_messages: {method: "GET", path: "/helpdesk/omnichannel/messages", scopes: ["helpdesk:omnichannel"], output: View},
  omnichannel_redact_conversation: {method: "POST", path: "/helpdesk/omnichannel/redact-conversation", scopes: ["helpdesk:omnichannel"], body: OmnichannelRedactConversationCommandBody, output: View},
} as const satisfies Record<string, HelpdeskHttpContract>
