import "reflect-metadata"
import {Authenticate, CurrentUser, Public, Scopes} from "raiton/auth"
import {Body, Controllable, Get, HealthCheck, Hookable, Post, Req} from "raiton/framework"
import {Input, Output} from "raiton/contracts"
import type {AuthPrincipal} from "raiton/types"
import {KitHelpdeskRuntime} from "../kernel.ts"
import {kitHelpdeskHealth} from "../plugin.ts"
import {HELPDESK_ERRORS, HelpdeskError, isHelpdeskError} from "../errors.ts"
import type {HelpdeskContext} from "../types.ts"
import {
  HealthOutput,
  View,
  CannedResponsesCreateCommandBody,
  CannedResponsesDeleteCommandBody,
  CannedResponsesGetQueryBody,
  CannedResponsesGetQueryQuery,
  CannedResponsesListQueryBody,
  CannedResponsesListQueryQuery,
  CannedResponsesRenderCommandBody,
  CannedResponsesUpdateCommandBody,
  CsatAggregateQueryBody,
  CsatAggregateQueryQuery,
  CsatCreateSurveyCommandBody,
  CsatGetQueryBody,
  CsatGetQueryQuery,
  CsatSendCommandBody,
  CsatSubmitCommandBody,
  KnowledgeBaseCreateArticleCommandBody,
  KnowledgeBaseFeedbackCommandBody,
  KnowledgeBaseGetQueryBody,
  KnowledgeBaseGetQueryQuery,
  KnowledgeBasePublishCommandBody,
  KnowledgeBaseSearchQueryBody,
  KnowledgeBaseSearchQueryQuery,
  KnowledgeBaseUpdateArticleCommandBody,
  OmnichannelCreateChannelCommandBody,
  OmnichannelIngestCommandBody,
  OmnichannelListChannelsQueryBody,
  OmnichannelListChannelsQueryQuery,
  OmnichannelMessagesQueryBody,
  OmnichannelMessagesQueryQuery,
  OmnichannelRedactConversationCommandBody,
  OmnichannelReplyCommandBody,
  OmnichannelUpdateChannelCommandBody,
  SlaApplyCommandBody,
  SlaCreatePolicyCommandBody,
  SlaListPoliciesQueryBody,
  SlaListPoliciesQueryQuery,
  SlaPauseCommandBody,
  SlaResumeCommandBody,
  SlaScanQueryBody,
  SlaScanQueryQuery,
  SlaStatusQueryBody,
  SlaStatusQueryQuery,
  SlaUpdatePolicyCommandBody,
  TicketsAssignCommandBody,
  TicketsCreateCommandBody,
  TicketsGetQueryBody,
  TicketsGetQueryQuery,
  TicketsListQueryBody,
  TicketsListQueryQuery,
  TicketsMessagesQueryBody,
  TicketsMessagesQueryQuery,
  TicketsRedactCommandBody,
  TicketsReplyCommandBody,
  TicketsTransitionCommandBody,
  TicketsUpdateCommandBody,
} from "../http/contracts.ts"

function kit() {
  return KitHelpdeskRuntime.require()
}

export async function run<T>(work: () => Promise<T> | T): Promise<T | Record<string, unknown>> {
  try {
    return await work()
  } catch (error) {
    if (isHelpdeskError(error)) {
      return {
        error: true,
        code: error.code,
        status: error.status,
        statusCode: error.status,
        message: error.message,
        ...(error.details ? {details: error.details} : {}),
        docsUrl: error.docsUrl,
      }
    }
    throw error
  }
}

function header(req: any, name: string): string | undefined {
  const headers = req?.headers
  if (!headers) return undefined
  if (typeof headers.get === "function") return headers.get(name) ?? undefined
  return headers[name] ?? headers[name.toLowerCase()] ?? undefined
}

export function requestContext(req: any, principal: AuthPrincipal | null = null): HelpdeskContext {
  const tenantHeader = header(req, "x-tenant-id") ?? header(req, "x-organization-id")
  const principalTenant = (principal?.attributes as any)?.tenantId ?? (principal?.attributes as any)?.organizationId ?? null
  return {
    actorId: principal?.id ?? null,
    tenantId: tenantHeader ?? principalTenant ?? null,
    correlationId: req?.state?.requestId ?? header(req, "x-correlation-id") ?? null,
    requestId: req?.state?.requestId ?? null,
    ip: req?.ip ?? header(req, "x-forwarded-for") ?? null,
  }
}

function principalOrFail(principal: AuthPrincipal | null): AuthPrincipal {
  if (!principal) {
    throw Object.assign(new HelpdeskError(HELPDESK_ERRORS.PERMISSION_DENIED, {reason: "unauthenticated"}), {status: 401})
  }
  return principal
}

@Hookable()
@Controllable("/helpdesk")
export class KitHelpdeskController {
  @Get("/health")
  @Public()
  @HealthCheck({summary: "Santé de @raiton/kit-helpdesk"})
  @Output(HealthOutput)
  health() {
    return run(() => kitHelpdeskHealth())
  }

  @Post("/tickets/create")
  @Authenticate("jwt")
  @Scopes("helpdesk:tickets")
  @Input(TicketsCreateCommandBody)
  @Output(View)
  ticketsCreate(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("tickets").execute("create", body ?? {}, requestContext(req, principal)))
  }
  @Get("/tickets/get")
  @Authenticate("jwt")
  @Scopes("helpdesk:tickets")
  @Input({query: TicketsGetQueryQuery})
  @Output(View)
  ticketsGet(@CurrentUser() principal: AuthPrincipal | null, @Req() req: any) {
    principalOrFail(principal)
    const q = req?.query ?? {}
    return run(() => kit().serviceFor("tickets").execute("get", q, requestContext(req, principal)))
  }
  @Get("/tickets/list")
  @Authenticate("jwt")
  @Scopes("helpdesk:tickets")
  @Input({query: TicketsListQueryQuery})
  @Output(View)
  ticketsList(@CurrentUser() principal: AuthPrincipal | null, @Req() req: any) {
    principalOrFail(principal)
    const q = req?.query ?? {}
    return run(() => kit().serviceFor("tickets").execute("list", q, requestContext(req, principal)))
  }
  @Post("/tickets/update")
  @Authenticate("jwt")
  @Scopes("helpdesk:tickets")
  @Input(TicketsUpdateCommandBody)
  @Output(View)
  ticketsUpdate(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("tickets").execute("update", body ?? {}, requestContext(req, principal)))
  }
  @Post("/tickets/reply")
  @Authenticate("jwt")
  @Scopes("helpdesk:tickets")
  @Input(TicketsReplyCommandBody)
  @Output(View)
  ticketsReply(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("tickets").execute("reply", body ?? {}, requestContext(req, principal)))
  }
  @Post("/tickets/transition")
  @Authenticate("jwt")
  @Scopes("helpdesk:tickets")
  @Input(TicketsTransitionCommandBody)
  @Output(View)
  ticketsTransition(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("tickets").execute("transition", body ?? {}, requestContext(req, principal)))
  }
  @Post("/tickets/assign")
  @Authenticate("jwt")
  @Scopes("helpdesk:tickets")
  @Input(TicketsAssignCommandBody)
  @Output(View)
  ticketsAssign(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("tickets").execute("assign", body ?? {}, requestContext(req, principal)))
  }
  @Get("/tickets/messages")
  @Authenticate("jwt")
  @Scopes("helpdesk:tickets")
  @Input({query: TicketsMessagesQueryQuery})
  @Output(View)
  ticketsMessages(@CurrentUser() principal: AuthPrincipal | null, @Req() req: any) {
    principalOrFail(principal)
    const q = req?.query ?? {}
    return run(() => kit().serviceFor("tickets").execute("messages", q, requestContext(req, principal)))
  }
  @Post("/tickets/redact")
  @Authenticate("jwt")
  @Scopes("helpdesk:tickets")
  @Input(TicketsRedactCommandBody)
  @Output(View)
  ticketsRedact(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("tickets").execute("redact", body ?? {}, requestContext(req, principal)))
  }
  @Post("/sla/create-policy")
  @Authenticate("jwt")
  @Scopes("helpdesk:sla")
  @Input(SlaCreatePolicyCommandBody)
  @Output(View)
  slaCreatePolicy(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("sla").execute("create-policy", body ?? {}, requestContext(req, principal)))
  }
  @Post("/sla/update-policy")
  @Authenticate("jwt")
  @Scopes("helpdesk:sla")
  @Input(SlaUpdatePolicyCommandBody)
  @Output(View)
  slaUpdatePolicy(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("sla").execute("update-policy", body ?? {}, requestContext(req, principal)))
  }
  @Get("/sla/list-policies")
  @Authenticate("jwt")
  @Scopes("helpdesk:sla")
  @Input({query: SlaListPoliciesQueryQuery})
  @Output(View)
  slaListPolicies(@CurrentUser() principal: AuthPrincipal | null, @Req() req: any) {
    principalOrFail(principal)
    const q = req?.query ?? {}
    return run(() => kit().serviceFor("sla").execute("list-policies", q, requestContext(req, principal)))
  }
  @Post("/sla/apply")
  @Authenticate("jwt")
  @Scopes("helpdesk:sla")
  @Input(SlaApplyCommandBody)
  @Output(View)
  slaApply(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("sla").execute("apply", body ?? {}, requestContext(req, principal)))
  }
  @Get("/sla/status")
  @Authenticate("jwt")
  @Scopes("helpdesk:sla")
  @Input({query: SlaStatusQueryQuery})
  @Output(View)
  slaStatus(@CurrentUser() principal: AuthPrincipal | null, @Req() req: any) {
    principalOrFail(principal)
    const q = req?.query ?? {}
    return run(() => kit().serviceFor("sla").execute("status", q, requestContext(req, principal)))
  }
  @Post("/sla/pause")
  @Authenticate("jwt")
  @Scopes("helpdesk:sla")
  @Input(SlaPauseCommandBody)
  @Output(View)
  slaPause(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("sla").execute("pause", body ?? {}, requestContext(req, principal)))
  }
  @Post("/sla/resume")
  @Authenticate("jwt")
  @Scopes("helpdesk:sla")
  @Input(SlaResumeCommandBody)
  @Output(View)
  slaResume(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("sla").execute("resume", body ?? {}, requestContext(req, principal)))
  }
  @Get("/sla/scan")
  @Authenticate("jwt")
  @Scopes("helpdesk:sla")
  @Input({query: SlaScanQueryQuery})
  @Output(View)
  slaScan(@CurrentUser() principal: AuthPrincipal | null, @Req() req: any) {
    principalOrFail(principal)
    const q = req?.query ?? {}
    return run(() => kit().serviceFor("sla").execute("scan", q, requestContext(req, principal)))
  }
  @Post("/knowledge-base/create-article")
  @Authenticate("jwt")
  @Scopes("helpdesk:knowledge-base")
  @Input(KnowledgeBaseCreateArticleCommandBody)
  @Output(View)
  knowledgeBaseCreateArticle(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("knowledge-base").execute("create-article", body ?? {}, requestContext(req, principal)))
  }
  @Post("/knowledge-base/update-article")
  @Authenticate("jwt")
  @Scopes("helpdesk:knowledge-base")
  @Input(KnowledgeBaseUpdateArticleCommandBody)
  @Output(View)
  knowledgeBaseUpdateArticle(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("knowledge-base").execute("update-article", body ?? {}, requestContext(req, principal)))
  }
  @Post("/knowledge-base/publish")
  @Authenticate("jwt")
  @Scopes("helpdesk:knowledge-base")
  @Input(KnowledgeBasePublishCommandBody)
  @Output(View)
  knowledgeBasePublish(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("knowledge-base").execute("publish", body ?? {}, requestContext(req, principal)))
  }
  @Get("/knowledge-base/get")
  @Authenticate("jwt")
  @Scopes("helpdesk:knowledge-base")
  @Input({query: KnowledgeBaseGetQueryQuery})
  @Output(View)
  knowledgeBaseGet(@CurrentUser() principal: AuthPrincipal | null, @Req() req: any) {
    principalOrFail(principal)
    const q = req?.query ?? {}
    return run(() => kit().serviceFor("knowledge-base").execute("get", q, requestContext(req, principal)))
  }
  @Get("/knowledge-base/search")
  @Authenticate("jwt")
  @Scopes("helpdesk:knowledge-base")
  @Input({query: KnowledgeBaseSearchQueryQuery})
  @Output(View)
  knowledgeBaseSearch(@CurrentUser() principal: AuthPrincipal | null, @Req() req: any) {
    principalOrFail(principal)
    const q = req?.query ?? {}
    return run(() => kit().serviceFor("knowledge-base").execute("search", q, requestContext(req, principal)))
  }
  @Post("/knowledge-base/feedback")
  @Authenticate("jwt")
  @Scopes("helpdesk:knowledge-base")
  @Input(KnowledgeBaseFeedbackCommandBody)
  @Output(View)
  knowledgeBaseFeedback(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("knowledge-base").execute("feedback", body ?? {}, requestContext(req, principal)))
  }
  @Post("/canned-responses/create")
  @Authenticate("jwt")
  @Scopes("helpdesk:canned-responses")
  @Input(CannedResponsesCreateCommandBody)
  @Output(View)
  cannedResponsesCreate(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("canned-responses").execute("create", body ?? {}, requestContext(req, principal)))
  }
  @Post("/canned-responses/update")
  @Authenticate("jwt")
  @Scopes("helpdesk:canned-responses")
  @Input(CannedResponsesUpdateCommandBody)
  @Output(View)
  cannedResponsesUpdate(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("canned-responses").execute("update", body ?? {}, requestContext(req, principal)))
  }
  @Get("/canned-responses/get")
  @Authenticate("jwt")
  @Scopes("helpdesk:canned-responses")
  @Input({query: CannedResponsesGetQueryQuery})
  @Output(View)
  cannedResponsesGet(@CurrentUser() principal: AuthPrincipal | null, @Req() req: any) {
    principalOrFail(principal)
    const q = req?.query ?? {}
    return run(() => kit().serviceFor("canned-responses").execute("get", q, requestContext(req, principal)))
  }
  @Get("/canned-responses/list")
  @Authenticate("jwt")
  @Scopes("helpdesk:canned-responses")
  @Input({query: CannedResponsesListQueryQuery})
  @Output(View)
  cannedResponsesList(@CurrentUser() principal: AuthPrincipal | null, @Req() req: any) {
    principalOrFail(principal)
    const q = req?.query ?? {}
    return run(() => kit().serviceFor("canned-responses").execute("list", q, requestContext(req, principal)))
  }
  @Post("/canned-responses/render")
  @Authenticate("jwt")
  @Scopes("helpdesk:canned-responses")
  @Input(CannedResponsesRenderCommandBody)
  @Output(View)
  cannedResponsesRender(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("canned-responses").execute("render", body ?? {}, requestContext(req, principal)))
  }
  @Post("/canned-responses/delete")
  @Authenticate("jwt")
  @Scopes("helpdesk:canned-responses")
  @Input(CannedResponsesDeleteCommandBody)
  @Output(View)
  cannedResponsesDelete(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("canned-responses").execute("delete", body ?? {}, requestContext(req, principal)))
  }
  @Post("/csat/create-survey")
  @Authenticate("jwt")
  @Scopes("helpdesk:csat")
  @Input(CsatCreateSurveyCommandBody)
  @Output(View)
  csatCreateSurvey(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("csat").execute("create-survey", body ?? {}, requestContext(req, principal)))
  }
  @Post("/csat/send")
  @Authenticate("jwt")
  @Scopes("helpdesk:csat")
  @Input(CsatSendCommandBody)
  @Output(View)
  csatSend(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("csat").execute("send", body ?? {}, requestContext(req, principal)))
  }
  @Post("/csat/submit")
  @Authenticate("jwt")
  @Scopes("helpdesk:csat")
  @Input(CsatSubmitCommandBody)
  @Output(View)
  csatSubmit(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("csat").execute("submit", body ?? {}, requestContext(req, principal)))
  }
  @Get("/csat/get")
  @Authenticate("jwt")
  @Scopes("helpdesk:csat")
  @Input({query: CsatGetQueryQuery})
  @Output(View)
  csatGet(@CurrentUser() principal: AuthPrincipal | null, @Req() req: any) {
    principalOrFail(principal)
    const q = req?.query ?? {}
    return run(() => kit().serviceFor("csat").execute("get", q, requestContext(req, principal)))
  }
  @Get("/csat/aggregate")
  @Authenticate("jwt")
  @Scopes("helpdesk:csat")
  @Input({query: CsatAggregateQueryQuery})
  @Output(View)
  csatAggregate(@CurrentUser() principal: AuthPrincipal | null, @Req() req: any) {
    principalOrFail(principal)
    const q = req?.query ?? {}
    return run(() => kit().serviceFor("csat").execute("aggregate", q, requestContext(req, principal)))
  }
  @Post("/omnichannel/create-channel")
  @Authenticate("jwt")
  @Scopes("helpdesk:omnichannel")
  @Input(OmnichannelCreateChannelCommandBody)
  @Output(View)
  omnichannelCreateChannel(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("omnichannel").execute("create-channel", body ?? {}, requestContext(req, principal)))
  }
  @Post("/omnichannel/update-channel")
  @Authenticate("jwt")
  @Scopes("helpdesk:omnichannel")
  @Input(OmnichannelUpdateChannelCommandBody)
  @Output(View)
  omnichannelUpdateChannel(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("omnichannel").execute("update-channel", body ?? {}, requestContext(req, principal)))
  }
  @Get("/omnichannel/list-channels")
  @Authenticate("jwt")
  @Scopes("helpdesk:omnichannel")
  @Input({query: OmnichannelListChannelsQueryQuery})
  @Output(View)
  omnichannelListChannels(@CurrentUser() principal: AuthPrincipal | null, @Req() req: any) {
    principalOrFail(principal)
    const q = req?.query ?? {}
    return run(() => kit().serviceFor("omnichannel").execute("list-channels", q, requestContext(req, principal)))
  }
  @Post("/omnichannel/ingest")
  @Authenticate("jwt")
  @Scopes("helpdesk:omnichannel")
  @Input(OmnichannelIngestCommandBody)
  @Output(View)
  omnichannelIngest(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("omnichannel").execute("ingest", body ?? {}, requestContext(req, principal)))
  }
  @Post("/omnichannel/reply")
  @Authenticate("jwt")
  @Scopes("helpdesk:omnichannel")
  @Input(OmnichannelReplyCommandBody)
  @Output(View)
  omnichannelReply(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("omnichannel").execute("reply", body ?? {}, requestContext(req, principal)))
  }
  @Get("/omnichannel/messages")
  @Authenticate("jwt")
  @Scopes("helpdesk:omnichannel")
  @Input({query: OmnichannelMessagesQueryQuery})
  @Output(View)
  omnichannelMessages(@CurrentUser() principal: AuthPrincipal | null, @Req() req: any) {
    principalOrFail(principal)
    const q = req?.query ?? {}
    return run(() => kit().serviceFor("omnichannel").execute("messages", q, requestContext(req, principal)))
  }
  @Post("/omnichannel/redact-conversation")
  @Authenticate("jwt")
  @Scopes("helpdesk:omnichannel")
  @Input(OmnichannelRedactConversationCommandBody)
  @Output(View)
  omnichannelRedactConversation(@CurrentUser() principal: AuthPrincipal | null, @Body() body: any, @Req() req: any) {
    principalOrFail(principal)
    return run(() => kit().serviceFor("omnichannel").execute("redact-conversation", body ?? {}, requestContext(req, principal)))
  }
}
