/**
 * App Engine - Secure Application Runtime
 * Sandboxed execution environment for StarNet applications
 */

import { distributedDAG } from "../storage/distributed-dag"
import { valueEngine } from "../values/value-engine"

// Types
export interface AppManifest {
  id: string
  name: string
  version: string
  author: string
  description: string
  icon?: string
  permissions: AppPermission[]
  entryPoint: string
  dependencies: string[]
  flowCost: number
  minFlowBalance: number
  valueTags: string[]
}

export type AppPermission =
  | "storage"
  | "network"
  | "identity"
  | "crypto"
  | "ui"
  | "notifications"
  | "camera"
  | "microphone"
  | "location"

export interface InstalledApp {
  manifest: AppManifest
  hash: string
  installedAt: number
  lastUsed: number
  usageCount: number
  status: "active" | "suspended" | "uninstalled"
  permissions: AppPermission[]
  dataUsage: number
}

export interface AppRuntime {
  appId: string
  startedAt: number
  cpuUsage: number
  memoryUsage: number
  networkUsage: number
  status: "running" | "paused" | "stopped" | "error"
  errors: string[]
}

export interface SandboxConfig {
  maxCpu: number
  maxMemory: number
  maxNetwork: number
  maxStorage: number
  timeout: number
  allowedApis: AppPermission[]
}

const DEFAULT_SANDBOX_CONFIG: SandboxConfig = {
  maxCpu: 0.1, // 10% CPU
  maxMemory: 100 * 1024 * 1024, // 100MB
  maxNetwork: 50 * 1024 * 1024, // 50MB per session
  maxStorage: 50 * 1024 * 1024, // 50MB
  timeout: 30000, // 30 seconds
  allowedApis: ["storage", "ui", "crypto"],
}

class AppEngineClass {
  private installedApps: Map<string, InstalledApp> = new Map()
  private runningApps: Map<string, AppRuntime> = new Map()
  private appSandboxes: Map<string, Worker> = new Map()

  constructor() {
    this.loadInstalledApps()
  }

  /**
   * Install an app from DAG hash
   */
  async installApp(
    appHash: string,
    options: { grantPermissions?: AppPermission[] } = {},
  ): Promise<{ success: boolean; appId: string; message: string }> {
    // Fetch app from DAG
    const appNode = await distributedDAG.get(appHash)
    if (!appNode) {
      return { success: false, appId: "", message: "التطبيق غير موجود في الشبكة" }
    }

    const manifest = appNode.data as AppManifest

    // Validate manifest
    if (!manifest.id || !manifest.name || !manifest.entryPoint) {
      return { success: false, appId: "", message: "بيانات التطبيق غير صالحة" }
    }

    // Check if already installed
    if (this.installedApps.has(manifest.id)) {
      return { success: false, appId: manifest.id, message: "التطبيق مثبت بالفعل" }
    }

    // Verify app signature
    const verified = await this.verifyAppSignature(appNode)
    if (!verified) {
      return { success: false, appId: "", message: "توقيع التطبيق غير صالح - قد يكون مزيفاً" }
    }

    // Check content against SVP
    const valueCheck = await valueEngine.analyzeContent(JSON.stringify(manifest))
    if (!valueCheck.isValid) {
      return {
        success: false,
        appId: "",
        message: `التطبيق ينتهك بروتوكول القيم: ${valueCheck.violations.map((v) => v.message).join(", ")}`,
      }
    }

    // Create installed app record
    const installedApp: InstalledApp = {
      manifest,
      hash: appHash,
      installedAt: Date.now(),
      lastUsed: 0,
      usageCount: 0,
      status: "active",
      permissions:
        options.grantPermissions || manifest.permissions.filter((p) => ["storage", "ui", "crypto"].includes(p)),
      dataUsage: 0,
    }

    // Save to installed apps
    this.installedApps.set(manifest.id, installedApp)
    this.saveInstalledApps()

    console.log("[AppEngine] Installed app:", manifest.name)

    return {
      success: true,
      appId: manifest.id,
      message: `تم تثبيت ${manifest.name} بنجاح`,
    }
  }

  /**
   * Run an installed app
   */
  async runApp(
    appId: string,
    input?: unknown,
    config?: Partial<SandboxConfig>,
  ): Promise<{ success: boolean; output?: unknown; error?: string }> {
    const app = this.installedApps.get(appId)
    if (!app) {
      return { success: false, error: "التطبيق غير مثبت" }
    }

    if (app.status !== "active") {
      return { success: false, error: "التطبيق معلق أو غير متاح" }
    }

    // Check if already running
    if (this.runningApps.has(appId)) {
      return { success: false, error: "التطبيق قيد التشغيل بالفعل" }
    }

    // Merge sandbox config
    const sandboxConfig: SandboxConfig = {
      ...DEFAULT_SANDBOX_CONFIG,
      ...config,
      allowedApis: app.permissions,
    }

    // Create runtime record
    const runtime: AppRuntime = {
      appId,
      startedAt: Date.now(),
      cpuUsage: 0,
      memoryUsage: 0,
      networkUsage: 0,
      status: "running",
      errors: [],
    }

    this.runningApps.set(appId, runtime)

    try {
      // In real implementation, create WebWorker with sandboxed environment
      // For now, simulate execution
      const output = await this.simulateAppExecution(app, input, sandboxConfig)

      // Update usage stats
      app.lastUsed = Date.now()
      app.usageCount++
      this.saveInstalledApps()

      // Charge flow cost
      if (app.manifest.flowCost > 0) {
        // This would charge the user
      }

      return { success: true, output }
    } catch (error) {
      runtime.status = "error"
      runtime.errors.push(String(error))
      return { success: false, error: String(error) }
    } finally {
      this.runningApps.delete(appId)
    }
  }

  /**
   * Stop a running app
   */
  stopApp(appId: string): boolean {
    const runtime = this.runningApps.get(appId)
    if (!runtime) {
      return false
    }

    // Stop the sandbox worker
    const worker = this.appSandboxes.get(appId)
    if (worker) {
      worker.terminate()
      this.appSandboxes.delete(appId)
    }

    runtime.status = "stopped"
    this.runningApps.delete(appId)

    return true
  }

  /**
   * Uninstall an app
   */
  async uninstallApp(appId: string): Promise<boolean> {
    // Stop if running
    this.stopApp(appId)

    // Remove from installed apps
    const removed = this.installedApps.delete(appId)
    if (removed) {
      this.saveInstalledApps()
      console.log("[AppEngine] Uninstalled app:", appId)
    }

    return removed
  }

  /**
   * Get installed apps
   */
  getInstalledApps(): InstalledApp[] {
    return Array.from(this.installedApps.values())
  }

  /**
   * Get running apps
   */
  getRunningApps(): AppRuntime[] {
    return Array.from(this.runningApps.values())
  }

  /**
   * Check if app is installed
   */
  isInstalled(appId: string): boolean {
    return this.installedApps.has(appId)
  }

  /**
   * Check if app is running
   */
  isRunning(appId: string): boolean {
    return this.runningApps.has(appId)
  }

  /**
   * Update app permissions
   */
  updatePermissions(appId: string, permissions: AppPermission[]): boolean {
    const app = this.installedApps.get(appId)
    if (!app) return false

    // Only allow safe permissions
    const safePermissions: AppPermission[] = ["storage", "ui", "crypto", "network", "notifications"]
    app.permissions = permissions.filter((p) => safePermissions.includes(p))

    this.saveInstalledApps()
    return true
  }

  /**
   * Suspend an app
   */
  suspendApp(appId: string, reason: string): boolean {
    const app = this.installedApps.get(appId)
    if (!app) return false

    this.stopApp(appId)
    app.status = "suspended"
    this.saveInstalledApps()

    console.log("[AppEngine] Suspended app:", appId, "Reason:", reason)
    return true
  }

  /**
   * Reactivate a suspended app
   */
  reactivateApp(appId: string): boolean {
    const app = this.installedApps.get(appId)
    if (!app || app.status !== "suspended") return false

    app.status = "active"
    this.saveInstalledApps()
    return true
  }

  // Private methods

  private async verifyAppSignature(appNode: { signature: string }): Promise<boolean> {
    // In real implementation, verify cryptographic signature
    return appNode.signature && appNode.signature.length > 0
  }

  private async simulateAppExecution(app: InstalledApp, input: unknown, config: SandboxConfig): Promise<unknown> {
    // Simulate execution with timeout
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error("تجاوز التطبيق الوقت المسموح"))
      }, config.timeout)

      // Simulate processing
      setTimeout(() => {
        clearTimeout(timeout)
        resolve({
          status: "success",
          appId: app.manifest.id,
          input,
          output: `تم تنفيذ ${app.manifest.name} بنجاح`,
        })
      }, 100)
    })
  }

  private loadInstalledApps(): void {
    if (typeof window === "undefined") return

    try {
      const stored = localStorage.getItem("starnet_installed_apps")
      if (stored) {
        const apps = JSON.parse(stored) as InstalledApp[]
        apps.forEach((app) => {
          this.installedApps.set(app.manifest.id, app)
        })
      }
    } catch (error) {
      console.error("[AppEngine] Failed to load installed apps:", error)
    }
  }

  private saveInstalledApps(): void {
    if (typeof window === "undefined") return

    try {
      const apps = Array.from(this.installedApps.values())
      localStorage.setItem("starnet_installed_apps", JSON.stringify(apps))
    } catch (error) {
      console.error("[AppEngine] Failed to save installed apps:", error)
    }
  }
}

// Singleton instance
export const appEngine = new AppEngineClass()
