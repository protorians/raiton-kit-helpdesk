**English** | [Français](./errors.fr.md)

# Error catalogue — @raiton/kit-helpdesk

Every public error exposes a stable `HELPDESK_*` code, a French default message, an HTTP status and a documentation anchor. Codes never reveal whether a record or tenant exists.

| Code | Status | Meaning | Remediation |
|---|---|---|---|
| `HELPDESK_CONFIG_INVALID` | 500 | Configuration is invalid. | Fix the reported fields; run `raiton kit-helpdesk doctor`. |
| `HELPDESK_CONTRACT_INCOMPATIBLE` | 500 | Configuration or contract version is incompatible with this runtime. | Follow the migration guide and align `configVersion`. |
| `HELPDESK_CAPABILITY_UNKNOWN` | 500 | Unknown capability. | Use an id, 3-digit code or alias from `CAPABILITIES`. |
| `HELPDESK_CAPABILITY_DEPENDENCY` | 500 | A capability dependency is missing. | Enable the required capability; dependencies are fail-closed. |
| `HELPDESK_CAPABILITY_DISABLED` | 403 | Capability is disabled. | Enable it in configuration or via `raiton kit-helpdesk init`. |
| `HELPDESK_SECRET_MISSING` | 500 | A required secret is absent. | Define `HELPDESK_SIGNING_KEY` and `HELPDESK_ENCRYPTION_KEY`, or inject secrets. |
| `HELPDESK_ADAPTER_MISSING` | 500 | No persistence adapter or kernel is configured. | Provide the memory adapter, a generated adapter, or mount the plugin. |
| `HELPDESK_ADAPTER_INCOMPLETE` | 500 | Adapter is incomplete or lacks a capability. | Implement the missing operations named in details; regenerate the adapter. |
| `HELPDESK_TENANT_REQUIRED` | 403 | A tenant is required for this operation. | Resolve the tenant server-side in multi-tenant mode. |
| `HELPDESK_TENANT_FORBIDDEN` | 403 | Tenant is missing or access is refused. | Resolve the tenant server-side in multi-tenant mode. |
| `HELPDESK_PERMISSION_DENIED` | 403 | Actor lacks permission for this action or resource. | Authenticate and use an authorized role or scope. |
| `HELPDESK_VALIDATION_FAILED` | 422 | Request is invalid. | Fix the reported field. |
| `HELPDESK_IDEMPOTENCY_CONFLICT` | 409 | Operation was already processed with different content. | Reuse the original key or result. |
| `HELPDESK_NOT_IMPLEMENTED` | 501 | Operation is not implemented. | Use a supported action or upgrade the package. |
| `HELPDESK_TICKET_NOT_FOUND` | 404 | Ticket not found (or outside the effective scope). | Check the identifier and effective tenant scope. |
| `HELPDESK_TICKET_INVALID` | 422 | Ticket is invalid. | Fix the reported fields. |
| `HELPDESK_TICKET_INVALID_STATE` | 409 | Operation is not allowed in the current state of ticket. | Check the current status before retrying. |
| `HELPDESK_TICKET_REPLY_FORBIDDEN` | 403 | Ticket is closed and cannot receive replies. | Reopen the ticket or create a new one. |
| `HELPDESK_MESSAGE_NOT_FOUND` | 404 | Message not found (or outside the effective scope). | Check the identifier and effective tenant scope. |
| `HELPDESK_SLA_POLICY_NOT_FOUND` | 404 | SLA policy not found (or outside the effective scope). | Check the identifier and effective tenant scope. |
| `HELPDESK_SLA_POLICY_CONFLICT` | 409 | SLA policy already exists or conflicts with an existing record. | Use a distinct identifier or update the existing record. |
| `HELPDESK_SLA_POLICY_INVALID` | 422 | SLA policy is invalid. | Fix the reported fields. |
| `HELPDESK_SLA_NOT_APPLIED` | 409 | SLA is not applied. | Apply it first. |
| `HELPDESK_SLA_NOT_FOUND` | 404 | SLA not found (or outside the effective scope). | Check the identifier and effective tenant scope. |
| `HELPDESK_SLA_INVALID_STATE` | 409 | Operation is not allowed in the current state of SLA. | Check the current status before retrying. |
| `HELPDESK_KB_ARTICLE_NOT_FOUND` | 404 | KB article not found (or outside the effective scope). | Check the identifier and effective tenant scope. |
| `HELPDESK_KB_ARTICLE_CONFLICT` | 409 | KB article already exists or conflicts with an existing record. | Use a distinct identifier or update the existing record. |
| `HELPDESK_KB_ARTICLE_INVALID` | 422 | KB article is invalid. | Fix the reported fields. |
| `HELPDESK_CANNED_RESPONSE_NOT_FOUND` | 404 | Canned response not found (or outside the effective scope). | Check the identifier and effective tenant scope. |
| `HELPDESK_CANNED_RESPONSE_CONFLICT` | 409 | Canned response already exists or conflicts with an existing record. | Use a distinct identifier or update the existing record. |
| `HELPDESK_CANNED_RESPONSE_INVALID` | 422 | Canned response is invalid. | Fix the reported fields. |
| `HELPDESK_CANNED_VARIABLE_MISSING` | 422 | A required variable is missing for rendering. | Provide every placeholder variable in `variables`. |
| `HELPDESK_CSAT_SURVEY_NOT_FOUND` | 404 | CSAT survey not found (or outside the effective scope). | Check the identifier and effective tenant scope. |
| `HELPDESK_CSAT_SURVEY_EXPIRED` | 410 | CSAT survey has expired. | Create a new record or renew it. |
| `HELPDESK_CSAT_ALREADY_RESPONDED` | 409 | A response was already recorded for this survey. | Reuse the existing response. |
| `HELPDESK_CSAT_INVALID` | 422 | CSAT is invalid. | Fix the reported fields. |
| `HELPDESK_CHANNEL_NOT_FOUND` | 404 | Channel not found (or outside the effective scope). | Check the identifier and effective tenant scope. |
| `HELPDESK_CHANNEL_CONFLICT` | 409 | Channel already exists or conflicts with an existing record. | Use a distinct identifier or update the existing record. |
| `HELPDESK_CHANNEL_INACTIVE` | 409 | Channel is inactive. | Activate it or use an active record. |
| `HELPDESK_OMNICHANNEL_INVALID` | 422 | Omnichannel is invalid. | Fix the reported fields. |
| `HELPDESK_OMNICHANNEL_DUPLICATE` | 409 | This omnichannel message was already ingested. | Use the existing ticket/message instead of re-ingesting. |
| `HELPDESK_CONVERSATION_NOT_FOUND` | 404 | Conversation not found (or outside the effective scope). | Check the identifier and effective tenant scope. |
