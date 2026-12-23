# Changelog

All notable changes to @raiton/kit-helpdesk are documented here.

## 0.1.0-beta.2 — 2026-12-23

### Added

- Decorated mountable artifacts (controllers, CQRS handlers, GraphQL resolvers, MCP servers, schedulers and queue processors) with `@Hookable()` so host applications can observe them with `@HookFor` hooks, plus `tests/hookable.test.ts`.

### Changed

- Raised the Raiton target framework range to `6.23.2-beta.51` across the manifest, configuration and documentation.
- Aligned bilingual documentation with English as the default version.

## 0.1.0-beta.1

### Added

- Complete helpdesk kit foundation: fail-closed capabilities (foundation, tickets, sla, knowledge-base, canned-responses, csat, omnichannel), configuration validation, secrets, adapter contract, deterministic memory adapter, plugin, Artifact Bridge and health checks.
- Stable `HELPDESK_*` error catalogue with bilingual documentation.
- Domain services: Ticket statuses follow an explicit transition graph; closed tickets refuse updates and replies; resolution and closing timestamps are preserved.; SLA events track first-response and resolution deadlines, shift deadlines during pauses, detect warnings and breaches, and escalate with audit evidence.; Ticket transitions into configured pause statuses automatically pause the SLA and resume it with shifted deadlines when leaving them.; Published knowledge articles are searchable with minimum query length and scoring; feedback adjusts helpful counts.; Canned responses extract `{{variable}}` placeholders, enforce role permissions when provided, refuse missing variables and archive without deletion.; Omnichannel ingestion deduplicates external messages within a window, normalizes sender identity, replies through the channel hook and supports conversation redaction.
- Schema-first CQRS contracts/handlers, HTTP contracts, guarded controller, MCP server, agent tools, GraphQL resolver, Studio resources and capability-filtered jobs.
- Persistence model/generator (Postgres, MySQL, SQLite) and CLI (`init|seed|doctor|capabilities|generate`).
- Bilingual README/docs, `AGENTS.md`, `llms.txt` and deterministic test suite (14 tests).

## 0.0.1

### Added

- Initialisation of the @raiton/kit-helpdesk package and repository.
