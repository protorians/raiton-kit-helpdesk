import {defineCommand, defineQuery, t} from "raiton/contracts"

const ctx = {
  actorId: t.optional(t.string()),
  tenantId: t.optional(t.string()),
  correlationId: t.optional(t.string()),
  requestId: t.optional(t.string()),
}

export const TicketsCreateCommand = defineCommand({
  name: "helpdesk.tickets.create",
  version: 1,
  description: "Cr\u00e9er un ticket.",
  payload: t.object({
    subject: t.string().min(1),
    description: t.string().min(1),
    priority: t.optional(t.string().min(1)),
    channel: t.optional(t.string().min(1)),
    requesterName: t.optional(t.string().min(1)),
    requesterEmail: t.string().min(1),
    queue: t.optional(t.string().min(1)),
    assigneeId: t.optional(t.string().min(1)),
    tags: t.optional(t.array(t.string())),
    metadata: t.optional(t.any()),
    ...ctx,
  }),
})
export const TicketsGetQuery = defineQuery({
  name: "helpdesk.tickets.get",
  version: 1,
  description: "Lire un ticket.",
  payload: t.object({
    ticketId: t.string().min(1),
    ...ctx,
  }),
})
export const TicketsListQuery = defineQuery({
  name: "helpdesk.tickets.list",
  version: 1,
  description: "Lister les tickets.",
  payload: t.object({
    status: t.optional(t.string().min(1)),
    priority: t.optional(t.string().min(1)),
    queue: t.optional(t.string().min(1)),
    assigneeId: t.optional(t.string().min(1)),
    search: t.optional(t.string().min(1)),
    ...ctx,
  }),
})
export const TicketsUpdateCommand = defineCommand({
  name: "helpdesk.tickets.update",
  version: 1,
  description: "Mettre \u00e0 jour un ticket.",
  payload: t.object({
    ticketId: t.string().min(1),
    patch: t.any(),
    ...ctx,
  }),
})
export const TicketsReplyCommand = defineCommand({
  name: "helpdesk.tickets.reply",
  version: 1,
  description: "R\u00e9pondre \u00e0 un ticket.",
  payload: t.object({
    ticketId: t.string().min(1),
    body: t.string().min(1),
    authorType: t.optional(t.string().min(1)),
    authorId: t.optional(t.string().min(1)),
    visibility: t.optional(t.string().min(1)),
    channel: t.optional(t.string().min(1)),
    ...ctx,
  }),
})
export const TicketsTransitionCommand = defineCommand({
  name: "helpdesk.tickets.transition",
  version: 1,
  description: "Changer le statut d'un ticket.",
  payload: t.object({
    ticketId: t.string().min(1),
    status: t.string().min(1),
    reason: t.optional(t.string().min(1)),
    ...ctx,
  }),
})
export const TicketsAssignCommand = defineCommand({
  name: "helpdesk.tickets.assign",
  version: 1,
  description: "Assigner un ticket.",
  payload: t.object({
    ticketId: t.string().min(1),
    assigneeId: t.string().min(1),
    queue: t.optional(t.string().min(1)),
    ...ctx,
  }),
})
export const TicketsMessagesQuery = defineQuery({
  name: "helpdesk.tickets.messages",
  version: 1,
  description: "Lister les messages d'un ticket.",
  payload: t.object({
    ticketId: t.string().min(1),
    ...ctx,
  }),
})
export const TicketsRedactCommand = defineCommand({
  name: "helpdesk.tickets.redact",
  version: 1,
  description: "Anonymiser un ticket (GDPR).",
  payload: t.object({
    ticketId: t.string().min(1),
    reason: t.string().min(1),
    ...ctx,
  }),
})
export const SlaCreatePolicyCommand = defineCommand({
  name: "helpdesk.sla.create-policy",
  version: 1,
  description: "Cr\u00e9er une politique SLA.",
  payload: t.object({
    name: t.string().min(1),
    priorities: t.optional(t.array(t.string())),
    firstResponseMinutes: t.number(),
    resolutionMinutes: t.number(),
    pauseStatuses: t.optional(t.array(t.string())),
    escalateAfterMinutes: t.optional(t.number()),
    escalateTo: t.optional(t.string().min(1)),
    ...ctx,
  }),
})
export const SlaUpdatePolicyCommand = defineCommand({
  name: "helpdesk.sla.update-policy",
  version: 1,
  description: "Mettre \u00e0 jour une politique SLA.",
  payload: t.object({
    policyId: t.string().min(1),
    patch: t.any(),
    ...ctx,
  }),
})
export const SlaListPoliciesQuery = defineQuery({
  name: "helpdesk.sla.list-policies",
  version: 1,
  description: "Lister les politiques SLA.",
  payload: t.object({
    ...ctx,
  }),
})
export const SlaApplyCommand = defineCommand({
  name: "helpdesk.sla.apply",
  version: 1,
  description: "Appliquer une politique SLA.",
  payload: t.object({
    ticketId: t.string().min(1),
    policyId: t.optional(t.string().min(1)),
    ...ctx,
  }),
})
export const SlaStatusQuery = defineQuery({
  name: "helpdesk.sla.status",
  version: 1,
  description: "Lire l'\u00e9tat SLA d'un ticket.",
  payload: t.object({
    ticketId: t.string().min(1),
    ...ctx,
  }),
})
export const SlaPauseCommand = defineCommand({
  name: "helpdesk.sla.pause",
  version: 1,
  description: "Mettre le SLA en pause.",
  payload: t.object({
    ticketId: t.string().min(1),
    reason: t.string().min(1),
    ...ctx,
  }),
})
export const SlaResumeCommand = defineCommand({
  name: "helpdesk.sla.resume",
  version: 1,
  description: "Reprendre le SLA.",
  payload: t.object({
    ticketId: t.string().min(1),
    ...ctx,
  }),
})
export const SlaScanQuery = defineQuery({
  name: "helpdesk.sla.scan",
  version: 1,
  description: "D\u00e9tecter les \u00e9ch\u00e9ances et escalades.",
  payload: t.object({
    ...ctx,
  }),
})
export const KnowledgeBaseCreateArticleCommand = defineCommand({
  name: "helpdesk.knowledge-base.create-article",
  version: 1,
  description: "Cr\u00e9er un article.",
  payload: t.object({
    title: t.string().min(1),
    slug: t.string().min(1),
    body: t.string().min(1),
    category: t.optional(t.string().min(1)),
    tags: t.optional(t.array(t.string())),
    locale: t.optional(t.string().min(1)),
    status: t.optional(t.string().min(1)),
    ...ctx,
  }),
})
export const KnowledgeBaseUpdateArticleCommand = defineCommand({
  name: "helpdesk.knowledge-base.update-article",
  version: 1,
  description: "Mettre \u00e0 jour un article.",
  payload: t.object({
    articleId: t.string().min(1),
    patch: t.any(),
    ...ctx,
  }),
})
export const KnowledgeBasePublishCommand = defineCommand({
  name: "helpdesk.knowledge-base.publish",
  version: 1,
  description: "Publier un article.",
  payload: t.object({
    articleId: t.string().min(1),
    ...ctx,
  }),
})
export const KnowledgeBaseGetQuery = defineQuery({
  name: "helpdesk.knowledge-base.get",
  version: 1,
  description: "Lire un article.",
  payload: t.object({
    articleId: t.string().min(1),
    ...ctx,
  }),
})
export const KnowledgeBaseSearchQuery = defineQuery({
  name: "helpdesk.knowledge-base.search",
  version: 1,
  description: "Rechercher dans la base de connaissances.",
  payload: t.object({
    query: t.string().min(1),
    limit: t.optional(t.number()),
    ...ctx,
  }),
})
export const KnowledgeBaseFeedbackCommand = defineCommand({
  name: "helpdesk.knowledge-base.feedback",
  version: 1,
  description: "Donner un avis sur un article.",
  payload: t.object({
    articleId: t.string().min(1),
    helpful: t.boolean(),
    comment: t.optional(t.string().min(1)),
    ...ctx,
  }),
})
export const CannedResponsesCreateCommand = defineCommand({
  name: "helpdesk.canned-responses.create",
  version: 1,
  description: "Cr\u00e9er une r\u00e9ponse type.",
  payload: t.object({
    name: t.string().min(1),
    body: t.string().min(1),
    language: t.optional(t.string().min(1)),
    category: t.optional(t.string().min(1)),
    allowedRoles: t.optional(t.array(t.string())),
    ...ctx,
  }),
})
export const CannedResponsesUpdateCommand = defineCommand({
  name: "helpdesk.canned-responses.update",
  version: 1,
  description: "Mettre \u00e0 jour une r\u00e9ponse type.",
  payload: t.object({
    responseId: t.string().min(1),
    patch: t.any(),
    ...ctx,
  }),
})
export const CannedResponsesGetQuery = defineQuery({
  name: "helpdesk.canned-responses.get",
  version: 1,
  description: "Lire une r\u00e9ponse type.",
  payload: t.object({
    responseId: t.string().min(1),
    ...ctx,
  }),
})
export const CannedResponsesListQuery = defineQuery({
  name: "helpdesk.canned-responses.list",
  version: 1,
  description: "Lister les r\u00e9ponses types.",
  payload: t.object({
    language: t.optional(t.string().min(1)),
    category: t.optional(t.string().min(1)),
    ...ctx,
  }),
})
export const CannedResponsesRenderCommand = defineCommand({
  name: "helpdesk.canned-responses.render",
  version: 1,
  description: "Rendre une r\u00e9ponse type.",
  payload: t.object({
    responseId: t.string().min(1),
    variables: t.optional(t.any()),
    ...ctx,
  }),
})
export const CannedResponsesDeleteCommand = defineCommand({
  name: "helpdesk.canned-responses.delete",
  version: 1,
  description: "Archiver une r\u00e9ponse type.",
  payload: t.object({
    responseId: t.string().min(1),
    ...ctx,
  }),
})
export const CsatCreateSurveyCommand = defineCommand({
  name: "helpdesk.csat.create-survey",
  version: 1,
  description: "Cr\u00e9er une enqu\u00eate CSAT.",
  payload: t.object({
    ticketId: t.string().min(1),
    expiresInDays: t.optional(t.number()),
    ...ctx,
  }),
})
export const CsatSendCommand = defineCommand({
  name: "helpdesk.csat.send",
  version: 1,
  description: "Envoyer une enqu\u00eate CSAT.",
  payload: t.object({
    surveyId: t.string().min(1),
    ...ctx,
  }),
})
export const CsatSubmitCommand = defineCommand({
  name: "helpdesk.csat.submit",
  version: 1,
  description: "Soumettre une r\u00e9ponse CSAT.",
  payload: t.object({
    surveyId: t.string().min(1),
    score: t.number(),
    comment: t.optional(t.string().min(1)),
    ...ctx,
  }),
})
export const CsatGetQuery = defineQuery({
  name: "helpdesk.csat.get",
  version: 1,
  description: "Lire une enqu\u00eate CSAT.",
  payload: t.object({
    surveyId: t.string().min(1),
    ...ctx,
  }),
})
export const CsatAggregateQuery = defineQuery({
  name: "helpdesk.csat.aggregate",
  version: 1,
  description: "Agr\u00e9ger les scores CSAT.",
  payload: t.object({
    from: t.optional(t.string().min(1)),
    to: t.optional(t.string().min(1)),
    ...ctx,
  }),
})
export const OmnichannelCreateChannelCommand = defineCommand({
  name: "helpdesk.omnichannel.create-channel",
  version: 1,
  description: "Cr\u00e9er un canal.",
  payload: t.object({
    key: t.string().min(1),
    type: t.string().min(1),
    name: t.string().min(1),
    config: t.optional(t.any()),
    active: t.optional(t.boolean()),
    ...ctx,
  }),
})
export const OmnichannelUpdateChannelCommand = defineCommand({
  name: "helpdesk.omnichannel.update-channel",
  version: 1,
  description: "Mettre \u00e0 jour un canal.",
  payload: t.object({
    channelId: t.string().min(1),
    patch: t.any(),
    ...ctx,
  }),
})
export const OmnichannelListChannelsQuery = defineQuery({
  name: "helpdesk.omnichannel.list-channels",
  version: 1,
  description: "Lister les canaux.",
  payload: t.object({
    ...ctx,
  }),
})
export const OmnichannelIngestCommand = defineCommand({
  name: "helpdesk.omnichannel.ingest",
  version: 1,
  description: "Ing\u00e9rer un message omnicanal.",
  payload: t.object({
    channelId: t.string().min(1),
    externalId: t.string().min(1),
    from: t.any(),
    body: t.string().min(1),
    subject: t.optional(t.string().min(1)),
    metadata: t.optional(t.any()),
    ...ctx,
  }),
})
export const OmnichannelReplyCommand = defineCommand({
  name: "helpdesk.omnichannel.reply",
  version: 1,
  description: "R\u00e9pondre via le canal d'origine.",
  payload: t.object({
    ticketId: t.string().min(1),
    channelId: t.optional(t.string().min(1)),
    body: t.string().min(1),
    authorId: t.optional(t.string().min(1)),
    ...ctx,
  }),
})
export const OmnichannelMessagesQuery = defineQuery({
  name: "helpdesk.omnichannel.messages",
  version: 1,
  description: "Lister les messages omnicanaux.",
  payload: t.object({
    ticketId: t.string().min(1),
    ...ctx,
  }),
})
export const OmnichannelRedactConversationCommand = defineCommand({
  name: "helpdesk.omnichannel.redact-conversation",
  version: 1,
  description: "Anonymiser une conversation.",
  payload: t.object({
    ticketId: t.string().min(1),
    reason: t.string().min(1),
    ...ctx,
  }),
})

export const HELPDESK_CQRS_CONTRACTS = {
  TicketsCreateCommand,
  TicketsGetQuery,
  TicketsListQuery,
  TicketsUpdateCommand,
  TicketsReplyCommand,
  TicketsTransitionCommand,
  TicketsAssignCommand,
  TicketsMessagesQuery,
  TicketsRedactCommand,
  SlaCreatePolicyCommand,
  SlaUpdatePolicyCommand,
  SlaListPoliciesQuery,
  SlaApplyCommand,
  SlaStatusQuery,
  SlaPauseCommand,
  SlaResumeCommand,
  SlaScanQuery,
  KnowledgeBaseCreateArticleCommand,
  KnowledgeBaseUpdateArticleCommand,
  KnowledgeBasePublishCommand,
  KnowledgeBaseGetQuery,
  KnowledgeBaseSearchQuery,
  KnowledgeBaseFeedbackCommand,
  CannedResponsesCreateCommand,
  CannedResponsesUpdateCommand,
  CannedResponsesGetQuery,
  CannedResponsesListQuery,
  CannedResponsesRenderCommand,
  CannedResponsesDeleteCommand,
  CsatCreateSurveyCommand,
  CsatSendCommand,
  CsatSubmitCommand,
  CsatGetQuery,
  CsatAggregateQuery,
  OmnichannelCreateChannelCommand,
  OmnichannelUpdateChannelCommand,
  OmnichannelListChannelsQuery,
  OmnichannelIngestCommand,
  OmnichannelReplyCommand,
  OmnichannelMessagesQuery,
  OmnichannelRedactConversationCommand,
} as const
