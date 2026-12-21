import "reflect-metadata"
import {CommandHandler, QueryHandler} from "raiton/cqrs"
import {KitHelpdeskRuntime, type KitHelpdeskKernel} from "../kernel.ts"
import type {HelpdeskContext} from "../types.ts"
import * as C from "./contracts.ts"

function kernel(): KitHelpdeskKernel {
  return KitHelpdeskRuntime.require()
}

function ctxOf(payload: Record<string, any>): HelpdeskContext {
  return {
    actorId: payload.actorId ?? null,
    tenantId: payload.tenantId ?? null,
    correlationId: payload.correlationId ?? payload.requestId ?? null,
    requestId: payload.requestId ?? null,
  }
}

@CommandHandler(C.TicketsCreateCommand)
export class TicketsCreateCommandHandler {
  async handle(message: any) {
    return kernel().track("tickets.create", () =>
      kernel().serviceFor("tickets").execute("create", message.payload, ctxOf(message.payload)))
  }
}
@QueryHandler(C.TicketsGetQuery)
export class TicketsGetQueryHandler {
  async handle(message: any) {
    return kernel().track("tickets.get", () =>
      kernel().serviceFor("tickets").execute("get", message.payload, ctxOf(message.payload)))
  }
}
@QueryHandler(C.TicketsListQuery)
export class TicketsListQueryHandler {
  async handle(message: any) {
    return kernel().track("tickets.list", () =>
      kernel().serviceFor("tickets").execute("list", message.payload, ctxOf(message.payload)))
  }
}
@CommandHandler(C.TicketsUpdateCommand)
export class TicketsUpdateCommandHandler {
  async handle(message: any) {
    return kernel().track("tickets.update", () =>
      kernel().serviceFor("tickets").execute("update", message.payload, ctxOf(message.payload)))
  }
}
@CommandHandler(C.TicketsReplyCommand)
export class TicketsReplyCommandHandler {
  async handle(message: any) {
    return kernel().track("tickets.reply", () =>
      kernel().serviceFor("tickets").execute("reply", message.payload, ctxOf(message.payload)))
  }
}
@CommandHandler(C.TicketsTransitionCommand)
export class TicketsTransitionCommandHandler {
  async handle(message: any) {
    return kernel().track("tickets.transition", () =>
      kernel().serviceFor("tickets").execute("transition", message.payload, ctxOf(message.payload)))
  }
}
@CommandHandler(C.TicketsAssignCommand)
export class TicketsAssignCommandHandler {
  async handle(message: any) {
    return kernel().track("tickets.assign", () =>
      kernel().serviceFor("tickets").execute("assign", message.payload, ctxOf(message.payload)))
  }
}
@QueryHandler(C.TicketsMessagesQuery)
export class TicketsMessagesQueryHandler {
  async handle(message: any) {
    return kernel().track("tickets.messages", () =>
      kernel().serviceFor("tickets").execute("messages", message.payload, ctxOf(message.payload)))
  }
}
@CommandHandler(C.TicketsRedactCommand)
export class TicketsRedactCommandHandler {
  async handle(message: any) {
    return kernel().track("tickets.redact", () =>
      kernel().serviceFor("tickets").execute("redact", message.payload, ctxOf(message.payload)))
  }
}
@CommandHandler(C.SlaCreatePolicyCommand)
export class SlaCreatePolicyCommandHandler {
  async handle(message: any) {
    return kernel().track("sla.create-policy", () =>
      kernel().serviceFor("sla").execute("create-policy", message.payload, ctxOf(message.payload)))
  }
}
@CommandHandler(C.SlaUpdatePolicyCommand)
export class SlaUpdatePolicyCommandHandler {
  async handle(message: any) {
    return kernel().track("sla.update-policy", () =>
      kernel().serviceFor("sla").execute("update-policy", message.payload, ctxOf(message.payload)))
  }
}
@QueryHandler(C.SlaListPoliciesQuery)
export class SlaListPoliciesQueryHandler {
  async handle(message: any) {
    return kernel().track("sla.list-policies", () =>
      kernel().serviceFor("sla").execute("list-policies", message.payload, ctxOf(message.payload)))
  }
}
@CommandHandler(C.SlaApplyCommand)
export class SlaApplyCommandHandler {
  async handle(message: any) {
    return kernel().track("sla.apply", () =>
      kernel().serviceFor("sla").execute("apply", message.payload, ctxOf(message.payload)))
  }
}
@QueryHandler(C.SlaStatusQuery)
export class SlaStatusQueryHandler {
  async handle(message: any) {
    return kernel().track("sla.status", () =>
      kernel().serviceFor("sla").execute("status", message.payload, ctxOf(message.payload)))
  }
}
@CommandHandler(C.SlaPauseCommand)
export class SlaPauseCommandHandler {
  async handle(message: any) {
    return kernel().track("sla.pause", () =>
      kernel().serviceFor("sla").execute("pause", message.payload, ctxOf(message.payload)))
  }
}
@CommandHandler(C.SlaResumeCommand)
export class SlaResumeCommandHandler {
  async handle(message: any) {
    return kernel().track("sla.resume", () =>
      kernel().serviceFor("sla").execute("resume", message.payload, ctxOf(message.payload)))
  }
}
@QueryHandler(C.SlaScanQuery)
export class SlaScanQueryHandler {
  async handle(message: any) {
    return kernel().track("sla.scan", () =>
      kernel().serviceFor("sla").execute("scan", message.payload, ctxOf(message.payload)))
  }
}
@CommandHandler(C.KnowledgeBaseCreateArticleCommand)
export class KnowledgeBaseCreateArticleCommandHandler {
  async handle(message: any) {
    return kernel().track("knowledge-base.create-article", () =>
      kernel().serviceFor("knowledge-base").execute("create-article", message.payload, ctxOf(message.payload)))
  }
}
@CommandHandler(C.KnowledgeBaseUpdateArticleCommand)
export class KnowledgeBaseUpdateArticleCommandHandler {
  async handle(message: any) {
    return kernel().track("knowledge-base.update-article", () =>
      kernel().serviceFor("knowledge-base").execute("update-article", message.payload, ctxOf(message.payload)))
  }
}
@CommandHandler(C.KnowledgeBasePublishCommand)
export class KnowledgeBasePublishCommandHandler {
  async handle(message: any) {
    return kernel().track("knowledge-base.publish", () =>
      kernel().serviceFor("knowledge-base").execute("publish", message.payload, ctxOf(message.payload)))
  }
}
@QueryHandler(C.KnowledgeBaseGetQuery)
export class KnowledgeBaseGetQueryHandler {
  async handle(message: any) {
    return kernel().track("knowledge-base.get", () =>
      kernel().serviceFor("knowledge-base").execute("get", message.payload, ctxOf(message.payload)))
  }
}
@QueryHandler(C.KnowledgeBaseSearchQuery)
export class KnowledgeBaseSearchQueryHandler {
  async handle(message: any) {
    return kernel().track("knowledge-base.search", () =>
      kernel().serviceFor("knowledge-base").execute("search", message.payload, ctxOf(message.payload)))
  }
}
@CommandHandler(C.KnowledgeBaseFeedbackCommand)
export class KnowledgeBaseFeedbackCommandHandler {
  async handle(message: any) {
    return kernel().track("knowledge-base.feedback", () =>
      kernel().serviceFor("knowledge-base").execute("feedback", message.payload, ctxOf(message.payload)))
  }
}
@CommandHandler(C.CannedResponsesCreateCommand)
export class CannedResponsesCreateCommandHandler {
  async handle(message: any) {
    return kernel().track("canned-responses.create", () =>
      kernel().serviceFor("canned-responses").execute("create", message.payload, ctxOf(message.payload)))
  }
}
@CommandHandler(C.CannedResponsesUpdateCommand)
export class CannedResponsesUpdateCommandHandler {
  async handle(message: any) {
    return kernel().track("canned-responses.update", () =>
      kernel().serviceFor("canned-responses").execute("update", message.payload, ctxOf(message.payload)))
  }
}
@QueryHandler(C.CannedResponsesGetQuery)
export class CannedResponsesGetQueryHandler {
  async handle(message: any) {
    return kernel().track("canned-responses.get", () =>
      kernel().serviceFor("canned-responses").execute("get", message.payload, ctxOf(message.payload)))
  }
}
@QueryHandler(C.CannedResponsesListQuery)
export class CannedResponsesListQueryHandler {
  async handle(message: any) {
    return kernel().track("canned-responses.list", () =>
      kernel().serviceFor("canned-responses").execute("list", message.payload, ctxOf(message.payload)))
  }
}
@CommandHandler(C.CannedResponsesRenderCommand)
export class CannedResponsesRenderCommandHandler {
  async handle(message: any) {
    return kernel().track("canned-responses.render", () =>
      kernel().serviceFor("canned-responses").execute("render", message.payload, ctxOf(message.payload)))
  }
}
@CommandHandler(C.CannedResponsesDeleteCommand)
export class CannedResponsesDeleteCommandHandler {
  async handle(message: any) {
    return kernel().track("canned-responses.delete", () =>
      kernel().serviceFor("canned-responses").execute("delete", message.payload, ctxOf(message.payload)))
  }
}
@CommandHandler(C.CsatCreateSurveyCommand)
export class CsatCreateSurveyCommandHandler {
  async handle(message: any) {
    return kernel().track("csat.create-survey", () =>
      kernel().serviceFor("csat").execute("create-survey", message.payload, ctxOf(message.payload)))
  }
}
@CommandHandler(C.CsatSendCommand)
export class CsatSendCommandHandler {
  async handle(message: any) {
    return kernel().track("csat.send", () =>
      kernel().serviceFor("csat").execute("send", message.payload, ctxOf(message.payload)))
  }
}
@CommandHandler(C.CsatSubmitCommand)
export class CsatSubmitCommandHandler {
  async handle(message: any) {
    return kernel().track("csat.submit", () =>
      kernel().serviceFor("csat").execute("submit", message.payload, ctxOf(message.payload)))
  }
}
@QueryHandler(C.CsatGetQuery)
export class CsatGetQueryHandler {
  async handle(message: any) {
    return kernel().track("csat.get", () =>
      kernel().serviceFor("csat").execute("get", message.payload, ctxOf(message.payload)))
  }
}
@QueryHandler(C.CsatAggregateQuery)
export class CsatAggregateQueryHandler {
  async handle(message: any) {
    return kernel().track("csat.aggregate", () =>
      kernel().serviceFor("csat").execute("aggregate", message.payload, ctxOf(message.payload)))
  }
}
@CommandHandler(C.OmnichannelCreateChannelCommand)
export class OmnichannelCreateChannelCommandHandler {
  async handle(message: any) {
    return kernel().track("omnichannel.create-channel", () =>
      kernel().serviceFor("omnichannel").execute("create-channel", message.payload, ctxOf(message.payload)))
  }
}
@CommandHandler(C.OmnichannelUpdateChannelCommand)
export class OmnichannelUpdateChannelCommandHandler {
  async handle(message: any) {
    return kernel().track("omnichannel.update-channel", () =>
      kernel().serviceFor("omnichannel").execute("update-channel", message.payload, ctxOf(message.payload)))
  }
}
@QueryHandler(C.OmnichannelListChannelsQuery)
export class OmnichannelListChannelsQueryHandler {
  async handle(message: any) {
    return kernel().track("omnichannel.list-channels", () =>
      kernel().serviceFor("omnichannel").execute("list-channels", message.payload, ctxOf(message.payload)))
  }
}
@CommandHandler(C.OmnichannelIngestCommand)
export class OmnichannelIngestCommandHandler {
  async handle(message: any) {
    return kernel().track("omnichannel.ingest", () =>
      kernel().serviceFor("omnichannel").execute("ingest", message.payload, ctxOf(message.payload)))
  }
}
@CommandHandler(C.OmnichannelReplyCommand)
export class OmnichannelReplyCommandHandler {
  async handle(message: any) {
    return kernel().track("omnichannel.reply", () =>
      kernel().serviceFor("omnichannel").execute("reply", message.payload, ctxOf(message.payload)))
  }
}
@QueryHandler(C.OmnichannelMessagesQuery)
export class OmnichannelMessagesQueryHandler {
  async handle(message: any) {
    return kernel().track("omnichannel.messages", () =>
      kernel().serviceFor("omnichannel").execute("messages", message.payload, ctxOf(message.payload)))
  }
}
@CommandHandler(C.OmnichannelRedactConversationCommand)
export class OmnichannelRedactConversationCommandHandler {
  async handle(message: any) {
    return kernel().track("omnichannel.redact-conversation", () =>
      kernel().serviceFor("omnichannel").execute("redact-conversation", message.payload, ctxOf(message.payload)))
  }
}
