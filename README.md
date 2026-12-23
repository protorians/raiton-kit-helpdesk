**English** | [Français](./README.fr.md)

# @raiton/kit-helpdesk — Helpdesk kit

> Tickets, SLA clocks, knowledge base, canned responses, CSAT and omnichannel ingestion.

**Family**: Domain Kits  
**Target framework**: Raiton `6.23.2-beta.51`  
**Package version**: `0.1.0-beta.2`

## Quick start

```bash
bun add @raiton/kit-helpdesk
bunx raiton kit-helpdesk init --capabilities tickets,sla,knowledge-base,canned-responses,csat,omnichannel --orm drizzle
export HELPDESK_SIGNING_KEY="change-me"
export HELPDESK_ENCRYPTION_KEY="change-me"
bunx raiton kit-helpdesk doctor --json
```

```ts
import {
  KitHelpdeskRuntime,
  MemoryKitHelpdeskAdapter,
  createKitHelpdeskKernel,
} from "@raiton/kit-helpdesk"

const kernel = createKitHelpdeskKernel(
  {capabilities: ["tickets", "sla", "knowledge-base", "canned-responses", "csat", "omnichannel"]},
  {adapter: new MemoryKitHelpdeskAdapter()},
)
KitHelpdeskRuntime.use(kernel)

const agent = {actorId: "agent-1"}
const ticket = await kernel.tickets.create({
  subject: "Cannot reset password",
  description: "The reset link does not arrive.",
  priority: "high",
  requesterName: "Ada Lovelace",
  requesterEmail: "ada@example.test",
  queue: "support",
}, agent)
await kernel.tickets.assign({ticketId: ticket.id, assigneeId: "agent-42"}, agent)
const policy = await kernel.sla.createPolicy({
  name: "High priority", priorities: ["high", "urgent"],
  firstResponseMinutes: 60, resolutionMinutes: 240,
  escalateAfterMinutes: 15, escalateTo: "support-lead",
}, agent)
await kernel.sla.apply({ticketId: ticket.id, policyId: policy.id}, agent)
await kernel.tickets.reply({ticketId: ticket.id, body: "We are on it."}, agent)
```

## Artifact Bridge

The Kit is consumed through the Raiton **Artifact Bridge**, the default integration path. Its `package.json` declares:

```json
"raiton": { "artifacts": "./source/artifacts.ts" }
```

The bridge discovers and mounts `KitHelpdeskPlugin`, the controller, CQRS handlers, MCP server, GraphQL resolver, jobs, HTTP contracts, agent tools, Studio resources and lifecycle events. Application code does not call `app.register(new KitHelpdeskPlugin())` or wire surfaces manually. The programmatic plugin remains available through `@raiton/kit-helpdesk/plugin`.

## Objective

`@raiton/kit-helpdesk` assembles a support vertical: tickets with queue, priority, assignment, messages, transitions and GDPR redaction, SLA policies with pause/resume deadlines, breach detection and escalation evidence, knowledge base articles with publication, search and feedback, canned responses with variables and role permissions, CSAT surveys with expiry and aggregation, and omnichannel channels with normalized ingestion, deduplication and replies.

It is **not** a complete vertical replacement for the downstream ecosystem modules; it orchestrates them. It does not reimplement auth, queues, events, scheduler, schema-first contracts, storage, search, notifications, payments or compliance.

## Capabilities

| Capability | What it provides | Requires | Surfaces |
|---|---|---|---|
| `foundation` | Kernel, configuration, adapter, plugin, diagnostic, CLI, audit and events. | — (foundation implicit) | REST, MCP, Studio |
| `tickets` | Tickets, statuses, priorities, queues, assignment, messages, history and redaction. | — (foundation implicit) | REST, MCP, Studio |
| `sla` | Policies, deadlines, pause/resume, breach scanning, warnings and escalations. | tickets | REST, MCP, Studio |
| `knowledge-base` | Articles, categories, publication, search and feedback. | tickets | REST, MCP, Studio |
| `canned-responses` | Templates, variables, languages, role permissions and archival. | tickets | REST, MCP, Studio |
| `csat` | Surveys, sending, collection, expiry, score validation and aggregation. | tickets | REST, MCP, Studio |
| `omnichannel` | Channels, normalized ingestion, deduplication, replies and conversation redaction. | tickets | REST, MCP, Studio |

Dependencies are fail-closed: enabling a capability without its prerequisites raises `HELPDESK_CAPABILITY_DEPENDENCY`. Codes (`001`, `002`, …) and aliases normalize to canonical ids. `foundation` is always enabled implicitly. A disabled capability mounts no route, table, command, MCP tool or Studio resource and rejects service calls with `HELPDESK_CAPABILITY_DISABLED`.

## Configuration

The module reads `raiton-kit-helpdesk.config.json` (or the `kitHelpdesk` / `helpdesk` key of `raiton.config.*`). Defaults are validated at startup:

```json
{
  "configVersion": 1,
  "capabilities": [
    "foundation",
    "tickets",
    "sla",
    "knowledge-base",
    "canned-responses",
    "csat",
    "omnichannel"
  ],
  "multiTenant": false,
  "currency": "EUR",
  "tickets": {
    "maxSubjectLength": 200,
    "maxMessageLength": 50000,
    "defaultPriority": "normal"
  },
  "sla": {
    "defaultFirstResponseMinutes": 60,
    "defaultResolutionMinutes": 480,
    "pauseStatuses": [
      "pending"
    ],
    "warnBeforeBreachMinutes": 15
  },
  "csat": {
    "surveyExpiryDays": 7,
    "scaleMin": 1,
    "scaleMax": 5
  },
  "omnichannel": {
    "dedupeWindowMinutes": 60
  },
  "persistence": {
    "dialect": "postgres",
    "directory": "source/helpdesk",
    "tablePrefix": "helpdesk_",
    "strategy": "row",
    "manifest": "raiton-kit-helpdesk.persistence.json"
  },
  "secrets": {
    "signingKeyEnv": "HELPDESK_SIGNING_KEY",
    "encryptionKeyEnv": "HELPDESK_ENCRYPTION_KEY"
  },
  "observability": {
    "logLevel": "info",
    "metrics": false,
    "traces": false
  }
}
```

- Secrets come from `HELPDESK_SIGNING_KEY` and `HELPDESK_ENCRYPTION_KEY`; kernel creation validates them unless `validateSecrets: false` is passed explicitly, and the plugin validates them when enabled.
- Invalid values fail with `HELPDESK_CONFIG_INVALID`.

## Key behaviors

- Ticket statuses follow an explicit transition graph; closed tickets refuse updates and replies; resolution and closing timestamps are preserved.
- SLA events track first-response and resolution deadlines, shift deadlines during pauses, detect warnings and breaches, and escalate with audit evidence.
- Ticket transitions into configured pause statuses automatically pause the SLA and resume it with shifted deadlines when leaving them.
- Published knowledge articles are searchable with minimum query length and scoring; feedback adjusts helpful counts.
- Canned responses extract `{{variable}}` placeholders, enforce role permissions when provided, refuse missing variables and archive without deletion.
- Omnichannel ingestion deduplicates external messages within a window, normalizes sender identity, replies through the channel hook and supports conversation redaction.

## Contracts and surfaces

- **CQRS** — one command/query and one handler per action in `source/cqrs/contracts.ts` and `source/cqrs/handlers.ts`; REST, GraphQL, MCP, agents, Studio and CLI delegate to the same service methods.
- **REST** — schema-first TypeBox contracts in `source/http/contracts.ts`, `*_HTTP_CONTRACTS` and a guarded controller with public `GET /helpdesk/health` and scoped JWT routes.
- **GraphQL** — optional guarded resolver delegating to the same services and context resolver.
- **MCP & agents** — one MCP tool and one agent tool per capability with explicit scopes; the server is also exposed through the Artifact Bridge.
- **Studio** — resources generated from the public contracts.
- **Jobs** — capability-filtered descriptors with deduplication keys, retry policy, DLQ and timeout.
- **Persistence** — ORM-agnostic adapter contract, deterministic memory adapter with snapshot transactions, and multi-dialect SQL/ORM skeleton generator.
- **CLI** — `raiton kit-helpdesk init|seed|doctor|capabilities|generate` with readable and JSON output, stable exit codes, `--dry-run` and `--force`.

## Security and compliance

- Configuration, capabilities, dependencies, secrets and adapter completeness fail closed at startup.
- Every record is tenant-scoped in multi-tenant mode; foreign and absent records return the same not-found error.
- Every sensitive action writes an audit record with actor, tenant, resource, decision and correlation id; secrets and PII are redacted from events and audit metadata.
- Vault signing, compliance evidence, notifications, storage and provider hooks are optional and injected; metrics are opt-in and cost nothing when disabled.
- Deterministic tests inject a clock, fake secrets and in-memory adapters; no real secret is committed.

## Dependencies

Optional peers composed through injected hooks: `@raiton/notify`, `@raiton/search`, `@raiton/workflow`, `@raiton/analytics`, `@raiton/agents`, `@raiton/compliance`. Static imports of optional peers are forbidden.

## Testing

```bash
bun install
bun run typecheck
bun test tests
```

The deterministic suite covers foundation, capabilities, multi-tenant isolation, domain flows, error codes, contracts, plugin, CLI and persistence (14 tests, memory adapter, injected clock and fake secrets).

## Deployment

- Mount the package through the Raiton Artifact Bridge; enable only required capabilities.
- Generate and apply persistence migrations with `raiton kit-helpdesk generate`; use the memory adapter for tests and local demos.
- Set signing and encryption secrets from your secret manager; never commit them.

## Documentation

- [Error catalogue](./docs/errors.md) / [Catalogue d'erreurs](./docs/errors.fr.md)
- [AGENTS.md](./AGENTS.md) and [llms.txt](./llms.txt) for agents
- [Changelog](./CHANGELOG.md)

## License

MIT
