import "reflect-metadata"
import {MemoryKitHelpdeskAdapter} from "../source/adapters/memory.ts"
import {createKitHelpdeskKernel, KitHelpdeskKernel, KitHelpdeskRuntime, setKitHelpdeskAdapter} from "../source/kernel.ts"
import {CAPABILITIES, type CapabilityId, type HelpdeskConfigInput, type HelpdeskContext, type HelpdeskHooks} from "../source/types.ts"

process.env.HELPDESK_SIGNING_KEY = "test-helpdesk-signing-key"
process.env.HELPDESK_ENCRYPTION_KEY = "test-helpdesk-encryption-key"
export const ALL_CAPABILITIES: CapabilityId[] = [...CAPABILITIES]

export class TestClock {
  current: number
  constructor(start = Date.parse("2026-01-01T00:00:00.000Z")) { this.current = start }
  now = (): number => this.current
  advance(ms: number): number { this.current += ms; return this.current }
  advanceMinutes(minutes: number): number { return this.advance(minutes * 60_000) }
  advanceDays(days: number): number { return this.advance(days * 86_400_000) }
}

export function makeKernel(
  input: HelpdeskConfigInput = {},
  options: {adapter?: MemoryKitHelpdeskAdapter; clock?: TestClock; hooks?: HelpdeskHooks} = {},
) {
  const adapter = options.adapter ?? new MemoryKitHelpdeskAdapter()
  const clock = options.clock ?? new TestClock()
  KitHelpdeskRuntime.reset()
  const kernel = createKitHelpdeskKernel({capabilities: [...ALL_CAPABILITIES], ...input}, {
    adapter, now: clock.now, hooks: options.hooks, validateSecrets: false,
  })
  KitHelpdeskRuntime.use(kernel)
  return {kernel, adapter, clock}
}

export function adminContext(overrides: HelpdeskContext = {}): HelpdeskContext {
  return {actorId: "agent-1", correlationId: "corr-1", ...overrides}
}

export async function seedTicket(kernel: KitHelpdeskKernel, ctx: HelpdeskContext = adminContext(), overrides: Record<string, unknown> = {}) {
  return kernel.tickets.create({
    subject: "Cannot reset password",
    description: "The reset link does not arrive.",
    priority: "high",
    requesterName: "Ada Lovelace",
    requesterEmail: "Ada@Example.test",
    queue: "support",
    tags: ["account", "urgent"],
    ...overrides,
  }, ctx)
}

export function clean(): void {
  KitHelpdeskRuntime.reset()
  setKitHelpdeskAdapter(null)
}
