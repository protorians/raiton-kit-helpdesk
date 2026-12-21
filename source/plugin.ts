import "reflect-metadata"
import {Plugin} from "raiton/framework"
import {EventBus, RaitonConfig, type PluginScope} from "raiton/core"
import {
  loadHelpdeskConfig,
  resolveHelpdeskConfig,
  validateCapabilityComposition,
  validateHelpdeskSecrets,
} from "./config.ts"
import {HELPDESK_ERRORS, HelpdeskError} from "./errors.ts"
import {
  getKitHelpdeskAdapter,
  getKitHelpdeskKernel,
  KitHelpdeskKernel,
  KitHelpdeskRuntime,
  setKitHelpdeskAdapter,
} from "./kernel.ts"
import {MemoryKitHelpdeskAdapter} from "./adapters/memory.ts"
import {InstallationCompleted, Started} from "./events.ts"
import type {HelpdeskHealthReport, HelpdeskHooks, KitHelpdeskAdapter} from "./types.ts"

let lastKernel: KitHelpdeskKernel | null = getKitHelpdeskKernel()

async function moduleConfig(project: Record<string, any>): Promise<{
  input: any
  hooks: HelpdeskHooks
  enabled: boolean
}> {
  const key = "kitHelpdesk"
  const raw = project[key] ?? project["helpdesk"] ?? {}
  const nested = raw.module ?? project["kitHelpdeskModule"] ?? raw
  const adapter = raw.adapter
  if (adapter && typeof adapter === "object" && Array.isArray(adapter.capabilities) && typeof adapter.transaction === "function") {
    setKitHelpdeskAdapter(adapter as KitHelpdeskAdapter)
  }
  let fileConfig: any = null
  try { fileConfig = await loadHelpdeskConfig(process.cwd()) } catch { fileConfig = null }
  const hooks: HelpdeskHooks = {
    ...((fileConfig as any)?.hooks ?? {}),
    ...(nested?.hooks ?? {}),
    ...(raw.hooks ?? {}),
  }
  const input = {...(fileConfig ?? {}), ...nested} as any
  delete input.hooks
  const enabled = Boolean(raw.enabled ?? false)
  return {input, hooks, enabled}
}

/** Idempotent module plugin. It configures the kernel, exposes health and publishes lifecycle events. */
@Plugin({name: "@raiton/kit-helpdesk"})
export class KitHelpdeskPlugin {
  async setup(scope: PluginScope): Promise<void> {
    const project = RaitonConfig.toObject() as Record<string, any>
    const {input, hooks, enabled} = await moduleConfig(project)
    const config = resolveHelpdeskConfig(input)
    validateCapabilityComposition(config)
    if (enabled) validateHelpdeskSecrets(config)
    if (config.persistence.orm && process.env.NODE_ENV === "production" && !getKitHelpdeskAdapter().name) {
      throw new HelpdeskError(HELPDESK_ERRORS.ADAPTER_MISSING, {orm: config.persistence.orm})
    }
    const adapter = input.adapter && typeof input.adapter === "object"
      ? input.adapter as KitHelpdeskAdapter
      : getKitHelpdeskAdapter() ?? new MemoryKitHelpdeskAdapter()
    const kernel = new KitHelpdeskKernel(config, adapter, undefined, hooks)
    try {
      kernel.events.setHost((definition, payload, metadata) =>
        EventBus.current.publish(definition as any, payload as any, metadata as any) as any)
    } catch { /* host event bus optional outside full app */ }
    lastKernel = kernel
    KitHelpdeskRuntime.use(kernel)
    if (typeof (scope as any).use === "function") {
      ;(scope as any).use(async ({context, next}: any) => {
        context.state.helpdeskModule = {
          name: "@raiton/kit-helpdesk",
          capabilities: config.capabilities,
          adapter: kernel.adapter.name,
        }
        return next()
      })
    }
    await kernel.emit(InstallationCompleted, {capabilities: config.capabilities, adapter: kernel.adapter.name}, {})
    scope.addHook("onStart", async () => {
      await kernel.emit(Started, {capabilities: config.capabilities, adapter: kernel.adapter.name}, {})
    })
  }
}

export async function kitHelpdeskHealth(
  kernel: KitHelpdeskKernel | null = KitHelpdeskRuntime.current ?? lastKernel,
): Promise<HelpdeskHealthReport> {
  if (!kernel) {
    return {
      status: "unhealthy",
      adapter: "none",
      adapterVersion: "none",
      capabilities: [],
      pendingMigrations: [],
      checks: [{name: "kernel", status: "fail", message: "Kernel non configuré", remediation: "Montez KitHelpdeskPlugin ou configurez le runtime."}],
    }
  }
  return kernel.health()
}

export {MemoryKitHelpdeskAdapter, setKitHelpdeskAdapter}
