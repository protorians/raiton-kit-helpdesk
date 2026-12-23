import "reflect-metadata"
import {Arg, GqlContext, GqlCurrentUser, Mutation, Query, Resolver} from "raiton/graphql"
import {Authenticate} from "raiton/auth"
import {t} from "raiton/contracts"
import type {AuthPrincipal} from "raiton/types"
import {Hookable} from "raiton/framework"
import {KitHelpdeskRuntime} from "../kernel.ts"
import {requestContext} from "../controllers/helpdesk.controller.ts"
import {HELPDESK_ERRORS, HelpdeskError} from "../errors.ts"

function kit() {
  return KitHelpdeskRuntime.require()
}

function requirePrincipal(principal: AuthPrincipal | null): AuthPrincipal {
  if (!principal) {
    throw Object.assign(new HelpdeskError(HELPDESK_ERRORS.PERMISSION_DENIED, {reason: "unauthenticated"}), {status: 401})
  }
  return principal
}

/** Optional GraphQL surface delegating to the same kernel services and guards as REST/MCP. */
@Hookable()
@Resolver("KitHelpdeskQuery")
@Authenticate("jwt")
export class KitHelpdeskGraphQLResolver {
  @Query("helpdeskTickets", {result: t.any(), scopes: ["helpdesk:tickets"]})
  async queryTickets(
    @GqlCurrentUser() principal: AuthPrincipal | null,
    @Arg("input", t.optional(t.any())) input: any,
    @GqlContext() context: any,
  ) {
    requirePrincipal(principal)
    return kit().serviceFor("tickets").execute("get", input ?? {}, requestContext(context, principal))
  }
  @Mutation("helpdeskTicketsAction", {result: t.any(), scopes: ["helpdesk:tickets"]})
  async mutateTickets(
    @GqlCurrentUser() principal: AuthPrincipal | null,
    @Arg("input", t.any()) input: any,
    @GqlContext() context: any,
  ) {
    requirePrincipal(principal)
    return kit().serviceFor("tickets").execute("create", input ?? {}, requestContext(context, principal))
  }
  @Query("helpdeskSla", {result: t.any(), scopes: ["helpdesk:sla"]})
  async querySla(
    @GqlCurrentUser() principal: AuthPrincipal | null,
    @Arg("input", t.optional(t.any())) input: any,
    @GqlContext() context: any,
  ) {
    requirePrincipal(principal)
    return kit().serviceFor("sla").execute("list-policies", input ?? {}, requestContext(context, principal))
  }
  @Mutation("helpdeskSlaAction", {result: t.any(), scopes: ["helpdesk:sla"]})
  async mutateSla(
    @GqlCurrentUser() principal: AuthPrincipal | null,
    @Arg("input", t.any()) input: any,
    @GqlContext() context: any,
  ) {
    requirePrincipal(principal)
    return kit().serviceFor("sla").execute("create-policy", input ?? {}, requestContext(context, principal))
  }
  @Query("helpdeskKnowledgeBase", {result: t.any(), scopes: ["helpdesk:knowledge-base"]})
  async queryKnowledgeBase(
    @GqlCurrentUser() principal: AuthPrincipal | null,
    @Arg("input", t.optional(t.any())) input: any,
    @GqlContext() context: any,
  ) {
    requirePrincipal(principal)
    return kit().serviceFor("knowledge-base").execute("get", input ?? {}, requestContext(context, principal))
  }
  @Mutation("helpdeskKnowledgeBaseAction", {result: t.any(), scopes: ["helpdesk:knowledge-base"]})
  async mutateKnowledgeBase(
    @GqlCurrentUser() principal: AuthPrincipal | null,
    @Arg("input", t.any()) input: any,
    @GqlContext() context: any,
  ) {
    requirePrincipal(principal)
    return kit().serviceFor("knowledge-base").execute("create-article", input ?? {}, requestContext(context, principal))
  }
  @Query("helpdeskCannedResponses", {result: t.any(), scopes: ["helpdesk:canned-responses"]})
  async queryCannedResponses(
    @GqlCurrentUser() principal: AuthPrincipal | null,
    @Arg("input", t.optional(t.any())) input: any,
    @GqlContext() context: any,
  ) {
    requirePrincipal(principal)
    return kit().serviceFor("canned-responses").execute("get", input ?? {}, requestContext(context, principal))
  }
  @Mutation("helpdeskCannedResponsesAction", {result: t.any(), scopes: ["helpdesk:canned-responses"]})
  async mutateCannedResponses(
    @GqlCurrentUser() principal: AuthPrincipal | null,
    @Arg("input", t.any()) input: any,
    @GqlContext() context: any,
  ) {
    requirePrincipal(principal)
    return kit().serviceFor("canned-responses").execute("create", input ?? {}, requestContext(context, principal))
  }
  @Query("helpdeskCsat", {result: t.any(), scopes: ["helpdesk:csat"]})
  async queryCsat(
    @GqlCurrentUser() principal: AuthPrincipal | null,
    @Arg("input", t.optional(t.any())) input: any,
    @GqlContext() context: any,
  ) {
    requirePrincipal(principal)
    return kit().serviceFor("csat").execute("get", input ?? {}, requestContext(context, principal))
  }
  @Mutation("helpdeskCsatAction", {result: t.any(), scopes: ["helpdesk:csat"]})
  async mutateCsat(
    @GqlCurrentUser() principal: AuthPrincipal | null,
    @Arg("input", t.any()) input: any,
    @GqlContext() context: any,
  ) {
    requirePrincipal(principal)
    return kit().serviceFor("csat").execute("create-survey", input ?? {}, requestContext(context, principal))
  }
  @Query("helpdeskOmnichannel", {result: t.any(), scopes: ["helpdesk:omnichannel"]})
  async queryOmnichannel(
    @GqlCurrentUser() principal: AuthPrincipal | null,
    @Arg("input", t.optional(t.any())) input: any,
    @GqlContext() context: any,
  ) {
    requirePrincipal(principal)
    return kit().serviceFor("omnichannel").execute("list-channels", input ?? {}, requestContext(context, principal))
  }
  @Mutation("helpdeskOmnichannelAction", {result: t.any(), scopes: ["helpdesk:omnichannel"]})
  async mutateOmnichannel(
    @GqlCurrentUser() principal: AuthPrincipal | null,
    @Arg("input", t.any()) input: any,
    @GqlContext() context: any,
  ) {
    requirePrincipal(principal)
    return kit().serviceFor("omnichannel").execute("create-channel", input ?? {}, requestContext(context, principal))
  }
}

export const HELPDESK_GRAPHQL_FIELDS = [
  {field: "helpdeskTickets", type: "JSON", contract: "helpdesk.tickets.get", args: ["input"]},
  {field: "helpdeskTicketsAction", type: "JSON", contract: "helpdesk.tickets.create", args: ["input"], mutation: true},
  {field: "helpdeskSla", type: "JSON", contract: "helpdesk.sla.list-policies", args: ["input"]},
  {field: "helpdeskSlaAction", type: "JSON", contract: "helpdesk.sla.create-policy", args: ["input"], mutation: true},
  {field: "helpdeskKnowledgeBase", type: "JSON", contract: "helpdesk.knowledge-base.get", args: ["input"]},
  {field: "helpdeskKnowledgeBaseAction", type: "JSON", contract: "helpdesk.knowledge-base.create-article", args: ["input"], mutation: true},
  {field: "helpdeskCannedResponses", type: "JSON", contract: "helpdesk.canned-responses.get", args: ["input"]},
  {field: "helpdeskCannedResponsesAction", type: "JSON", contract: "helpdesk.canned-responses.create", args: ["input"], mutation: true},
  {field: "helpdeskCsat", type: "JSON", contract: "helpdesk.csat.get", args: ["input"]},
  {field: "helpdeskCsatAction", type: "JSON", contract: "helpdesk.csat.create-survey", args: ["input"], mutation: true},
  {field: "helpdeskOmnichannel", type: "JSON", contract: "helpdesk.omnichannel.list-channels", args: ["input"]},
  {field: "helpdeskOmnichannelAction", type: "JSON", contract: "helpdesk.omnichannel.create-channel", args: ["input"], mutation: true},
] as const
