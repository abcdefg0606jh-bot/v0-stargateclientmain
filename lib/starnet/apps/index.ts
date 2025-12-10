/**
 * StarNet App Engine
 * Secure application execution in isolated sandbox environment
 */

import { valueEngine } from "../search"
import { flowEconomy, cryptoEngine } from "../core"

// ============================================
// APP TYPES & INTERFACES
// ============================================

export type AppPermission =
  | "storage"
  | "network"
  | "crypto"
  | "identity"
  | "flow"
  | "ui"
  | "notifications"
  | "camera"
  | "microphone"
  | "location"

export type AppStatus = "available" | "installed" | "running" | "suspended" | "error"

export interface AppManifest {
  id: string
  name: string
  version: string
  description: string
  author: {
    id: string
    name: string
    publicKey: string
  }
  permissions: AppPermission[]
  category: string
  tags: string[]
  icon?: string
  homepage?: string
  repository?: string
  signature: string
  createdAt: number
  updatedAt: number
}

export interface InstalledApp {
  manifest: AppManifest
  status: AppStatus
  installedAt: number
  lastUsed: number
  flowSpent: number
  dataUsage: number
  permissions: {
    granted: AppPermission[]
    denied: AppPermission[]
  }
}

export interface AppInstance {
  id: string
  appId: string
  startedAt: number
  state: Record<string, unknown>
  resources: {
    cpuUsage: number
    memoryUsage: number
    networkUsage: number
  }
}

export interface AppExecutionResult {
  success: boolean
  output?: unknown
  error?: string
  flowCost: number
  executionTime: number
}

// ============================================
// SANDBOX ENVIRONMENT
// ============================================

interface SandboxLimits {
  maxCpu: number // percentage (0-1)
  maxMemory: number // MB
  maxNetworkQuota: number // MB per day
  maxExecutionTime: number // ms
  maxStorageQuota: number // MB
}

class SandboxEnvironment {
  private limits: SandboxLimits = {
    maxCpu: 0.1, // 10% CPU
    maxMemory: 100, // 100MB
    maxNetworkQuota: 50, // 50MB/day
    maxExecutionTime: 30000, // 30 seconds
    maxStorageQuota: 50, // 50MB
  }

  private activeInstances: Map<string, AppInstance> = new Map()
  private resourceUsage: Map<string, { cpu: number; memory: number; network: number }> = new Map()

  async createInstance(app: InstalledApp, initialState: Record<string, unknown> = {}): Promise<AppInstance> {
    const instanceId = await cryptoEngine.generateIdentityId()

    const instance: AppInstance = {
      id: instanceId,
      appId: app.manifest.id,
      startedAt: Date.now(),
      state: initialState,
      resources: {
        cpuUsage: 0,
        memoryUsage: 0,
        networkUsage: 0,
      },
    }

    this.activeInstances.set(instanceId, instance)
    this.resourceUsage.set(instanceId, { cpu: 0, memory: 0, network: 0 })

    return instance
  }

  async executeInSandbox(
    instance: AppInstance,
    code: string,
    context: Record<string, unknown>,
  ): Promise<AppExecutionResult> {
    const startTime = Date.now()

    try {
      // Check resource limits before execution
      const usage = this.resourceUsage.get(instance.id)
      if (usage && usage.cpu > this.limits.maxCpu) {
        throw new Error("تم تجاوز حد استخدام المعالج")
      }

      // Create restricted execution context
      const sandboxContext = this.createRestrictedContext(context, instance)

      // Execute with timeout
      const result = await this.executeWithTimeout(code, sandboxContext, this.limits.maxExecutionTime)

      // Update resource usage
      const executionTime = Date.now() - startTime
      this.updateResourceUsage(instance.id, {
        cpu: executionTime / 1000 / 60, // Approximate CPU time
        memory: 0,
        network: 0,
      })

      // Calculate flow cost based on resources used
      const flowCost = this.calculateFlowCost(executionTime, 0)

      return {
        success: true,
        output: result,
        flowCost,
        executionTime,
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "خطأ غير معروف",
        flowCost: 0,
        executionTime: Date.now() - startTime,
      }
    }
  }

  private createRestrictedContext(
    context: Record<string, unknown>,
    instance: AppInstance,
  ): Record<string, unknown> {
    // Create a restricted API that the app can use
    return {
      ...context,
      // Safe APIs
      console: {
        log: (...args: unknown[]) => console.log(`[App:${instance.appId}]`, ...args),
        warn: (...args: unknown[]) => console.warn(`[App:${instance.appId}]`, ...args),
        error: (...args: unknown[]) => console.error(`[App:${instance.appId}]`, ...args),
      },
      // Storage API (sandboxed)
      storage: {
        get: (key: string) => this.getAppStorage(instance.appId, key),
        set: (key: string, value: unknown) => this.setAppStorage(instance.appId, key, value),
        delete: (key: string) => this.deleteAppStorage(instance.appId, key),
      },
      // Crypto API (safe subset)
      crypto: {
        hash: (data: string) => cryptoEngine.hash(data),
        randomId: () => cryptoEngine.generateIdentityId(),
      },
      // State management
      state: instance.state,
      setState: (newState: Record<string, unknown>) => {
        instance.state = { ...instance.state, ...newState }
      },
    }
  }

  private async executeWithTimeout(
    code: string,
    context: Record<string, unknown>,
    timeout: number,
  ): Promise<unknown> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error("تم تجاوز وقت التنفيذ المسموح"))
      }, timeout)

      try {
        // In a real implementation, this would use WebAssembly or Web Workers
        // For now, we simulate safe execution
        const safeFunction = new Function(
          ...Object.keys(context),
          `
          "use strict";
          ${code}
        `,
        )

        const result = safeFunction(...Object.values(context))
        clearTimeout(timer)
        resolve(result)
      } catch (error) {
        clearTimeout(timer)
        reject(error)
      }
    })
  }

  private getAppStorage(appId: string, key: string): unknown {
    const storageKey = `starnet_app_${appId}_${key}`
    const value = localStorage.getItem(storageKey)
    return value ? JSON.parse(value) : null
  }

  private setAppStorage(appId: string, key: string, value: unknown): void {
    const storageKey = `starnet_app_${appId}_${key}`
    localStorage.setItem(storageKey, JSON.stringify(value))
  }

  private deleteAppStorage(appId: string, key: string): void {
    const storageKey = `starnet_app_${appId}_${key}`
    localStorage.removeItem(storageKey)
  }

  private updateResourceUsage(
    instanceId: string,
    delta: { cpu: number; memory: number; network: number },
  ): void {
    const current = this.resourceUsage.get(instanceId) || { cpu: 0, memory: 0, network: 0 }
    this.resourceUsage.set(instanceId, {
      cpu: current.cpu + delta.cpu,
      memory: current.memory + delta.memory,
      network: current.network + delta.network,
    })
  }

  private calculateFlowCost(executionTime: number, networkUsage: number): number {
    // Base cost + time-based cost + network cost
    const baseCost = 0.1
    const timeCost = (executionTime / 1000) * 0.01 // 0.01 Flow per second
    const networkCost = networkUsage * 0.001 // 0.001 Flow per KB

    return Math.ceil((baseCost + timeCost + networkCost) * 100) / 100
  }

  async terminateInstance(instanceId: string): Promise<void> {
    this.activeInstances.delete(instanceId)
    this.resourceUsage.delete(instanceId)
  }

  getActiveInstances(): AppInstance[] {
    return Array.from(this.activeInstances.values())
  }

  getInstanceResources(instanceId: string): AppInstance["resources"] | null {
    return this.activeInstances.get(instanceId)?.resources || null
  }
}

export const sandbox = new SandboxEnvironment()

// ============================================
// APP REGISTRY (DISTRIBUTED)
// ============================================

class AppRegistry {
  private apps: Map<string, AppManifest> = new Map()

  constructor() {
    // Initialize with default StarNet apps
    this.registerDefaultApps()
  }

  private registerDefaultApps(): void {
    const defaultApps: AppManifest[] = [
      {
        id: "secure-messaging",
        name: "مراسلة آمنة",
        version: "1.0.0",
        description: "تطبيق مراسلة مشفر من طرف إلى طرف مع دعم المجموعات",
        author: { id: "starnet-core", name: "StarNet Core Team", publicKey: "" },
        permissions: ["crypto", "storage", "network", "notifications"],
        category: "communication",
        tags: ["مراسلة", "تشفير", "خصوصية", "مجموعات"],
        signature: "",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      {
        id: "encrypted-storage",
        name: "تخزين مشفر",
        version: "1.0.0",
        description: "تخزين ملفات موزع ومشفر على شبكة StarNet",
        author: { id: "starnet-core", name: "StarNet Core Team", publicKey: "" },
        permissions: ["crypto", "storage"],
        category: "storage",
        tags: ["تخزين", "ملفات", "تشفير", "سحابة"],
        signature: "",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      {
        id: "flow-wallet",
        name: "محفظة التدفق",
        version: "1.0.0",
        description: "إدارة رصيد التدفق والتحويلات بين المستخدمين",
        author: { id: "starnet-core", name: "StarNet Core Team", publicKey: "" },
        permissions: ["crypto", "flow", "storage"],
        category: "finance",
        tags: ["محفظة", "تدفق", "تحويل", "مال"],
        signature: "",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      {
        id: "governance-hub",
        name: "مركز الحوكمة",
        version: "1.0.0",
        description: "المشاركة في قرارات الشبكة والتصويت على المقترحات",
        author: { id: "starnet-core", name: "StarNet Core Team", publicKey: "" },
        permissions: ["identity", "flow", "network"],
        category: "governance",
        tags: ["حوكمة", "تصويت", "قرارات", "مجتمع"],
        signature: "",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      {
        id: "decentralized-blog",
        name: "مدونة لامركزية",
        version: "1.0.0",
        description: "منصة تدوين بدون رقابة مركزية مع دعم التشفير",
        author: { id: "community", name: "مجتمع StarNet", publicKey: "" },
        permissions: ["storage", "network", "identity"],
        category: "content",
        tags: ["مدونة", "كتابة", "محتوى", "نشر"],
        signature: "",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      {
        id: "identity-manager",
        name: "مدير الهويات",
        version: "1.0.0",
        description: "إدارة الهويات الفرعية والتحكم في الخصوصية",
        author: { id: "starnet-core", name: "StarNet Core Team", publicKey: "" },
        permissions: ["identity", "crypto", "storage"],
        category: "security",
        tags: ["هوية", "خصوصية", "أمان", "إدارة"],
        signature: "",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    ]

    for (const app of defaultApps) {
      this.apps.set(app.id, app)
    }
  }

  getApp(appId: string): AppManifest | null {
    return this.apps.get(appId) || null
  }

  getAllApps(): AppManifest[] {
    return Array.from(this.apps.values())
  }

  getAppsByCategory(category: string): AppManifest[] {
    return this.getAllApps().filter((app) => app.category === category)
  }

  searchApps(query: string): AppManifest[] {
    const lowerQuery = query.toLowerCase()
    return this.getAllApps().filter(
      (app) =>
        app.name.toLowerCase().includes(lowerQuery) ||
        app.description.toLowerCase().includes(lowerQuery) ||
        app.tags.some((tag) => tag.toLowerCase().includes(lowerQuery)),
    )
  }

  async registerApp(manifest: AppManifest): Promise<boolean> {
    // Verify app signature
    // In real implementation, would verify cryptographic signature

    // Check for SVP compliance
    const contentCheck = await valueEngine.analyzeContent(manifest.name + " " + manifest.description)
    if (!contentCheck.isValid) {
      throw new Error("التطبيق ينتهك بروتوكول القيم (SVP)")
    }

    this.apps.set(manifest.id, manifest)
    return true
  }
}

export const appRegistry = new AppRegistry()

// ============================================
// APP ENGINE
// ============================================

class AppEngine {
  private installedApps: Map<string, InstalledApp> = new Map()
  private runningInstances: Map<string, AppInstance> = new Map()

  constructor() {
    this.loadInstalledApps()
  }

  private loadInstalledApps(): void {
    if (typeof window === "undefined") return

    const stored = localStorage.getItem("starnet_installed_apps")
    if (stored) {
      const apps = JSON.parse(stored) as InstalledApp[]
      for (const app of apps) {
        this.installedApps.set(app.manifest.id, app)
      }
    }
  }

  private saveInstalledApps(): void {
    if (typeof window === "undefined") return

    const apps = Array.from(this.installedApps.values())
    localStorage.setItem("starnet_installed_apps", JSON.stringify(apps))
  }

  async installApp(
    appId: string,
    grantedPermissions: AppPermission[],
    identityId: string,
  ): Promise<InstalledApp> {
    // Get app manifest from registry
    const manifest = appRegistry.getApp(appId)
    if (!manifest) {
      throw new Error(`التطبيق ${appId} غير موجود في السجل`)
    }

    // Check if already installed
    if (this.installedApps.has(appId)) {
      throw new Error("التطبيق مثبت مسبقاً")
    }

    // Verify permissions
    const deniedPermissions = manifest.permissions.filter((p) => !grantedPermissions.includes(p))

    // Check for required permissions
    const requiredPermissions: AppPermission[] = ["storage", "crypto"]
    for (const required of requiredPermissions) {
      if (manifest.permissions.includes(required) && !grantedPermissions.includes(required)) {
        throw new Error(`صلاحية ${required} مطلوبة لتثبيت هذا التطبيق`)
      }
    }

    // Charge installation fee
    const installCost = 5 // 5 Flow for installation
    const balance = flowEconomy.getBalance(identityId)
    if (balance < installCost) {
      throw new Error(`رصيد غير كافٍ. المطلوب: ${installCost} تدفق`)
    }

    await flowEconomy.consume(identityId, "premium_features")

    // Create installed app record
    const installedApp: InstalledApp = {
      manifest,
      status: "installed",
      installedAt: Date.now(),
      lastUsed: Date.now(),
      flowSpent: installCost,
      dataUsage: 0,
      permissions: {
        granted: grantedPermissions,
        denied: deniedPermissions,
      },
    }

    this.installedApps.set(appId, installedApp)
    this.saveInstalledApps()

    return installedApp
  }

  async uninstallApp(appId: string): Promise<void> {
    // Stop if running
    if (this.runningInstances.has(appId)) {
      await this.stopApp(appId)
    }

    // Remove app data
    const keys = Object.keys(localStorage).filter((key) => key.startsWith(`starnet_app_${appId}_`))
    for (const key of keys) {
      localStorage.removeItem(key)
    }

    this.installedApps.delete(appId)
    this.saveInstalledApps()
  }

  async launchApp(appId: string): Promise<AppInstance> {
    const installedApp = this.installedApps.get(appId)
    if (!installedApp) {
      throw new Error("التطبيق غير مثبت")
    }

    // Check if already running
    if (this.runningInstances.has(appId)) {
      return this.runningInstances.get(appId)!
    }

    // Create sandbox instance
    const instance = await sandbox.createInstance(installedApp)

    // Update app status
    installedApp.status = "running"
    installedApp.lastUsed = Date.now()

    this.runningInstances.set(appId, instance)
    this.saveInstalledApps()

    return instance
  }

  async stopApp(appId: string): Promise<void> {
    const instance = this.runningInstances.get(appId)
    if (instance) {
      await sandbox.terminateInstance(instance.id)
      this.runningInstances.delete(appId)
    }

    const installedApp = this.installedApps.get(appId)
    if (installedApp) {
      installedApp.status = "installed"
      this.saveInstalledApps()
    }
  }

  async executeAppAction(
    appId: string,
    action: string,
    params: Record<string, unknown>,
  ): Promise<AppExecutionResult> {
    const instance = this.runningInstances.get(appId)
    if (!instance) {
      throw new Error("التطبيق غير قيد التشغيل")
    }

    const installedApp = this.installedApps.get(appId)
    if (!installedApp) {
      throw new Error("التطبيق غير مثبت")
    }

    // Execute in sandbox
    const code = `
      return { action: "${action}", params: ${JSON.stringify(params)}, executed: true };
    `

    const result = await sandbox.executeInSandbox(instance, code, params)

    // Update flow spent
    if (result.success && result.flowCost > 0) {
      installedApp.flowSpent += result.flowCost
      this.saveInstalledApps()
    }

    return result
  }

  getInstalledApps(): InstalledApp[] {
    return Array.from(this.installedApps.values())
  }

  getInstalledApp(appId: string): InstalledApp | null {
    return this.installedApps.get(appId) || null
  }

  isInstalled(appId: string): boolean {
    return this.installedApps.has(appId)
  }

  isRunning(appId: string): boolean {
    return this.runningInstances.has(appId)
  }

  getRunningApps(): AppInstance[] {
    return Array.from(this.runningInstances.values())
  }
}

export const appEngine = new AppEngine()
