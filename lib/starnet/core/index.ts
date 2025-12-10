/**
 * StarNet Core - All-in-one Module
 * Combined to avoid import resolution issues
 */

// ============================================
// CRYPTO ENGINE
// ============================================

export interface KeyPair {
  publicKey: CryptoKey
  privateKey: CryptoKey
  publicKeyRaw: ArrayBuffer
  privateKeyRaw: ArrayBuffer
}

export interface SealedData {
  iv: Uint8Array
  ciphertext: ArrayBuffer
}

export interface SignedMessage {
  message: string
  signature: ArrayBuffer
  publicKey: ArrayBuffer
}

const isBrowser = typeof window !== "undefined"

class CryptoEngine {
  private getCrypto() {
    if (!isBrowser || typeof window.crypto === "undefined") {
      throw new Error("Crypto operations are only available in browser")
    }
    return window.crypto
  }

  async generateSigningKeyPair(): Promise<KeyPair> {
    const crypto = this.getCrypto()
    const keyPair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"])

    const publicKeyRaw = await crypto.subtle.exportKey("spki", keyPair.publicKey)
    const privateKeyRaw = await crypto.subtle.exportKey("pkcs8", keyPair.privateKey)

    return {
      publicKey: keyPair.publicKey,
      privateKey: keyPair.privateKey,
      publicKeyRaw,
      privateKeyRaw,
    }
  }

  async generateEncryptionKeyPair(): Promise<KeyPair> {
    const crypto = this.getCrypto()
    const keyPair = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, [
      "deriveKey",
      "deriveBits",
    ])

    const publicKeyRaw = await crypto.subtle.exportKey("spki", keyPair.publicKey)
    const privateKeyRaw = await crypto.subtle.exportKey("pkcs8", keyPair.privateKey)

    return {
      publicKey: keyPair.publicKey,
      privateKey: keyPair.privateKey,
      publicKeyRaw,
      privateKeyRaw,
    }
  }

  async generateIdentityId(): Promise<string> {
    const crypto = this.getCrypto()
    const randomBytes = crypto.getRandomValues(new Uint8Array(32))
    const hashBuffer = await crypto.subtle.digest("SHA-256", randomBytes)
    return this.arrayBufferToHex(hashBuffer)
  }

  async hash(data: string): Promise<string> {
    const crypto = this.getCrypto()
    const encoder = new TextEncoder()
    const hashBuffer = await crypto.subtle.digest("SHA-256", encoder.encode(data))
    return this.arrayBufferToHex(hashBuffer)
  }

  async sign(message: string, privateKey: CryptoKey): Promise<ArrayBuffer> {
    const crypto = this.getCrypto()
    const encoder = new TextEncoder()
    return await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, privateKey, encoder.encode(message))
  }

  async sealPrivateKey(
    privateKeyRaw: ArrayBuffer,
    password: string,
  ): Promise<{ iv: Uint8Array; ciphertext: ArrayBuffer }> {
    const crypto = this.getCrypto()
    const encoder = new TextEncoder()
    const passwordKey = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveKey"])

    const salt = crypto.getRandomValues(new Uint8Array(16))
    const derivedKey = await crypto.subtle.deriveKey(
      { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
      passwordKey,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"],
    )

    const iv = crypto.getRandomValues(new Uint8Array(12))
    const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, derivedKey, privateKeyRaw)

    const combined = new Uint8Array(salt.length + iv.length)
    combined.set(salt, 0)
    combined.set(iv, salt.length)

    return { iv: combined, ciphertext }
  }

  arrayBufferToHex(buffer: ArrayBuffer): string {
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("")
  }

  arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer)
    let binary = ""
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i])
    }
    return btoa(binary)
  }
}

export const cryptoEngine = new CryptoEngine()

// ============================================
// LIQUID IDENTITY
// ============================================

export interface LiquidIdentityData {
  id: string
  publicKey: string
  encryptionPublicKey: string
  flowBalance: number
  reputation: number
  createdAt: number
  displayName?: string
  avatar?: string
  subIdentities: SubIdentity[]
  valueSignature: string
}

export interface SubIdentity {
  id: string
  alias: string
  context: string
  createdAt: number
  linkedToMain: boolean
}

export interface IdentityProof {
  identityId: string
  challenge: string
  signature: string
  timestamp: number
}

class LiquidIdentity {
  private data: LiquidIdentityData | null = null
  private signingKeyPair: KeyPair | null = null
  private encryptionKeyPair: KeyPair | null = null

  async generate(): Promise<LiquidIdentityData> {
    const id = await cryptoEngine.generateIdentityId()
    this.signingKeyPair = await cryptoEngine.generateSigningKeyPair()
    this.encryptionKeyPair = await cryptoEngine.generateEncryptionKeyPair()

    const valueStatement = `I accept the StarNet Value Protocol. ID: ${id}. Time: ${Date.now()}`
    const valueSignatureBuffer = await cryptoEngine.sign(valueStatement, this.signingKeyPair.privateKey)
    const valueSignature = cryptoEngine.arrayBufferToBase64(valueSignatureBuffer)

    this.data = {
      id,
      publicKey: cryptoEngine.arrayBufferToBase64(this.signingKeyPair.publicKeyRaw),
      encryptionPublicKey: cryptoEngine.arrayBufferToBase64(this.encryptionKeyPair.publicKeyRaw),
      flowBalance: 100,
      reputation: 50.0,
      createdAt: Date.now(),
      subIdentities: [],
      valueSignature,
    }

    return this.data
  }

  async save(password: string): Promise<void> {
    if (!this.data || !this.signingKeyPair || !this.encryptionKeyPair) {
      throw new Error("No identity to save")
    }

    const sealedSigningKey = await cryptoEngine.sealPrivateKey(this.signingKeyPair.privateKeyRaw, password)
    const sealedEncryptionKey = await cryptoEngine.sealPrivateKey(this.encryptionKeyPair.privateKeyRaw, password)

    const storageData = {
      data: this.data,
      sealedSigningKey: {
        iv: cryptoEngine.arrayBufferToBase64(sealedSigningKey.iv.buffer as ArrayBuffer),
        ciphertext: cryptoEngine.arrayBufferToBase64(sealedSigningKey.ciphertext),
      },
      sealedEncryptionKey: {
        iv: cryptoEngine.arrayBufferToBase64(sealedEncryptionKey.iv.buffer as ArrayBuffer),
        ciphertext: cryptoEngine.arrayBufferToBase64(sealedEncryptionKey.ciphertext),
      },
    }

    if (isBrowser) {
      localStorage.setItem("starnet_liquid_identity", JSON.stringify(storageData))
    }
  }

  load(): LiquidIdentityData {
    if (!isBrowser) {
      throw new Error("Cannot load identity outside browser")
    }

    const stored = localStorage.getItem("starnet_liquid_identity")
    if (!stored) {
      throw new Error("No identity found")
    }

    try {
      const storageData = JSON.parse(stored)
      if (!storageData || !storageData.data || !storageData.data.id) {
        throw new Error("Invalid identity data structure")
      }
      this.data = storageData.data
      return this.data
    } catch (error) {
      // Clear corrupted data
      localStorage.removeItem("starnet_liquid_identity")
      throw new Error("Failed to parse identity data")
    }
  }

  exists(): boolean {
    if (!isBrowser) return false
    try {
      const stored = localStorage.getItem("starnet_liquid_identity")
      if (!stored) return false
      const parsed = JSON.parse(stored)
      return !!(parsed && parsed.data && typeof parsed.data.id === "string" && parsed.data.id.length > 0)
    } catch {
      return false
    }
  }

  getData(): LiquidIdentityData | null {
    return this.data
  }

  static formatId(id: string): string {
    return `${id.substring(0, 8)}...${id.substring(id.length - 8)}`
  }

  static calculateLevel(reputation: number): number {
    return Math.floor(reputation / 10) + 1
  }

  static getReputationTitle(reputation: number): string {
    if (reputation >= 90) return "حارس النجوم"
    if (reputation >= 75) return "مستكشف المجرات"
    if (reputation >= 60) return "رائد الفضاء"
    if (reputation >= 45) return "مسافر النجوم"
    if (reputation >= 30) return "مبتدئ كوني"
    return "مواطن جديد"
  }
}

export const liquidIdentity = new LiquidIdentity()

// ============================================
// FLOW ECONOMY
// ============================================

export type GrantReason =
  | "new_identity"
  | "helpful_action"
  | "value_alignment"
  | "security_report"
  | "network_contribution"
  | "governance_participation"

export type ServiceType =
  | "message_priority"
  | "storage_increase"
  | "compute_resources"
  | "governance_vote"
  | "premium_features"

export interface FlowTransaction {
  id: string
  type: "grant" | "consume" | "transfer"
  amount: number
  reason: string
  fromId?: string
  toId: string
  timestamp: number
  hash: string
  previousHash: string
  signature?: string
}

export interface FlowBalance {
  identityId: string
  balance: number
  totalEarned: number
  totalSpent: number
  lastUpdated: number
}

export interface DAGNode {
  hash: string
  transaction: FlowTransaction
  parents: string[]
  timestamp: number
  verified: boolean
}

class FlowEconomy {
  private static instance: FlowEconomy
  private ledger: Map<string, FlowBalance> = new Map()
  private transactions: FlowTransaction[] = []
  private genesisHash: string = "0".repeat(64)

  private grantAmounts: Record<GrantReason, number> = {
    new_identity: 100,
    helpful_action: 10,
    value_alignment: 25,
    security_report: 50,
    network_contribution: 30,
    governance_participation: 5,
  }

  private serviceCosts: Record<ServiceType, number> = {
    message_priority: 5,
    storage_increase: 20,
    compute_resources: 50,
    governance_vote: 1,
    premium_features: 30,
  }

  static getInstance(): FlowEconomy {
    if (!FlowEconomy.instance) {
      FlowEconomy.instance = new FlowEconomy()
      if (isBrowser) {
        FlowEconomy.instance.loadFromStorage()
      }
    }
    return FlowEconomy.instance
  }

  private loadFromStorage(): void {
    if (!isBrowser) return
    try {
      const storedLedger = localStorage.getItem("starnet_flow_ledger")
      const storedTransactions = localStorage.getItem("starnet_transactions")

      if (storedLedger) {
        const parsed = JSON.parse(storedLedger)
        this.ledger = new Map(parsed)
      }

      if (storedTransactions) {
        this.transactions = JSON.parse(storedTransactions)
      }
    } catch (error) {
      console.error("Failed to load flow economy data:", error)
    }
  }

  private saveToStorage(): void {
    if (!isBrowser) return
    try {
      localStorage.setItem("starnet_flow_ledger", JSON.stringify([...this.ledger]))
      localStorage.setItem("starnet_transactions", JSON.stringify(this.transactions.slice(-100)))
    } catch (error) {
      console.error("Failed to save flow economy data:", error)
    }
  }

  async grant(identityId: string, reason: GrantReason): Promise<FlowTransaction> {
    const amount = this.grantAmounts[reason]
    const previousHash = this.getLastHash()

    const transaction: FlowTransaction = {
      id: await cryptoEngine.generateIdentityId(),
      type: "grant",
      amount,
      reason: this.getGrantReasonText(reason),
      toId: identityId,
      timestamp: Date.now(),
      hash: "",
      previousHash,
    }

    transaction.hash = await this.calculateTransactionHash(transaction)
    this.updateBalance(identityId, amount)
    this.transactions.unshift(transaction)
    this.saveToStorage()

    return transaction
  }

  async consume(identityId: string, service: ServiceType): Promise<FlowTransaction> {
    const cost = this.serviceCosts[service]
    const balance = this.getBalance(identityId)

    if (balance < cost) {
      throw new Error(`رصيد غير كافٍ. المطلوب: ${cost}، المتاح: ${balance}`)
    }

    const previousHash = this.getLastHash()

    const transaction: FlowTransaction = {
      id: await cryptoEngine.generateIdentityId(),
      type: "consume",
      amount: cost,
      reason: this.getServiceText(service),
      toId: identityId,
      timestamp: Date.now(),
      hash: "",
      previousHash,
    }

    transaction.hash = await this.calculateTransactionHash(transaction)
    this.updateBalance(identityId, -cost)
    this.transactions.unshift(transaction)
    this.saveToStorage()

    return transaction
  }

  private async calculateTransactionHash(tx: FlowTransaction): Promise<string> {
    const data = `${tx.id}|${tx.type}|${tx.amount}|${tx.toId}|${tx.timestamp}|${tx.previousHash}`
    return await cryptoEngine.hash(data)
  }

  private getLastHash(): string {
    return this.transactions.length > 0 ? this.transactions[0].hash : this.genesisHash
  }

  private updateBalance(identityId: string, amount: number): void {
    let balance = this.ledger.get(identityId)

    if (!balance) {
      balance = {
        identityId,
        balance: 0,
        totalEarned: 0,
        totalSpent: 0,
        lastUpdated: Date.now(),
      }
    }

    balance.balance += amount
    balance.lastUpdated = Date.now()

    if (amount > 0) {
      balance.totalEarned += amount
    } else {
      balance.totalSpent += Math.abs(amount)
    }

    this.ledger.set(identityId, balance)
  }

  getBalance(identityId: string): number {
    return this.ledger.get(identityId)?.balance || 0
  }

  getBalanceInfo(identityId: string): FlowBalance | null {
    return this.ledger.get(identityId) || null
  }

  getTransactions(identityId?: string, limit = 50): FlowTransaction[] {
    let txs = this.transactions

    if (identityId) {
      txs = txs.filter((tx) => tx.toId === identityId || tx.fromId === identityId)
    }

    return txs.slice(0, limit)
  }

  private getGrantReasonText(reason: GrantReason): string {
    const texts: Record<GrantReason, string> = {
      new_identity: "هوية جديدة - مكافأة ترحيبية",
      helpful_action: "مساعدة مستخدم آخر",
      value_alignment: "التزام بمبادئ القيم",
      security_report: "إبلاغ عن تهديد أمني",
      network_contribution: "مساهمة في تطوير الشبكة",
      governance_participation: "مشاركة في التصويت",
    }
    return texts[reason]
  }

  private getServiceText(service: ServiceType): string {
    const texts: Record<ServiceType, string> = {
      message_priority: "أولوية الرسائل",
      storage_increase: "زيادة مساحة التخزين",
      compute_resources: "موارد حوسبة",
      governance_vote: "تصويت في الحوكمة",
      premium_features: "ميزات مميزة",
    }
    return texts[service]
  }
}

export const flowEconomy = FlowEconomy.getInstance()

// ============================================
// VALUE PROTOCOL (SVP)
// ============================================

export type ValueCategory = "privacy" | "honesty" | "respect" | "security" | "transparency"

export type ViolationType = "spam" | "harassment" | "misinformation" | "privacy_breach" | "malicious_content"

export interface ContentAnalysis {
  isValid: boolean
  violations: ViolationType[]
  score: number
  recommendations: string[]
}

export interface ValueCheck {
  category: ValueCategory
  passed: boolean
  details: string
}

class ValueProtocol {
  private values: ValueCategory[] = ["privacy", "honesty", "respect", "security", "transparency"]

  async analyzeContent(content: string): Promise<ContentAnalysis> {
    const violations: ViolationType[] = []
    let score = 100

    if (content.length > 10000) {
      violations.push("spam")
      score -= 20
    }

    return {
      isValid: violations.length === 0,
      violations,
      score,
      recommendations: [],
    }
  }

  checkValues(acceptedValues: Record<string, boolean>): ValueCheck[] {
    return this.values.map((category) => ({
      category,
      passed: acceptedValues[category] === true,
      details: acceptedValues[category] ? "مقبول" : "مرفوض",
    }))
  }
}

export const valueProtocol = new ValueProtocol()

// ============================================
// CYBER POLICE - SECURITY
// ============================================

export type ThreatLevel = "low" | "medium" | "high" | "critical"

export interface SecurityEvent {
  id: string
  type: "scan" | "block" | "quarantine" | "alert"
  severity: ThreatLevel
  description: string
  timestamp: number
  sourceId?: string
  resolved: boolean
}

export interface SecurityMetrics {
  totalChecks: number
  blocked: number
  quarantined: number
  alerts: number
  lastScan: number
}

export interface QuarantinedEntity {
  id: string
  reason: string
  quarantinedAt: number
  expiresAt: number
}

class CyberPolice {
  private isMonitoring = false
  private metrics: SecurityMetrics = {
    totalChecks: 0,
    blocked: 0,
    quarantined: 0,
    alerts: 0,
    lastScan: Date.now(),
  }
  private threatLevel: ThreatLevel = "low"

  startMonitoring(): void {
    this.isMonitoring = true
    this.metrics.lastScan = Date.now()
  }

  stopMonitoring(): void {
    this.isMonitoring = false
  }

  async verifyContent(
    content: string,
    identityId: string,
  ): Promise<{
    allowed: boolean
    reason?: string
  }> {
    this.metrics.totalChecks++
    this.metrics.lastScan = Date.now()

    const blockedPatterns = ["hack", "attack", "exploit", "malware"]
    const lowercaseContent = content.toLowerCase()

    for (const pattern of blockedPatterns) {
      if (lowercaseContent.includes(pattern)) {
        this.metrics.blocked++
        return { allowed: false, reason: "محتوى مخالف للقيم" }
      }
    }

    return { allowed: true }
  }

  getMetrics(): SecurityMetrics {
    return { ...this.metrics }
  }

  getCurrentThreatLevel(): ThreatLevel {
    return this.threatLevel
  }
}

export const cyberPolice = new CyberPolice()

// ============================================
// SGN PROTOCOL - NETWORK
// ============================================

export type ConnectionState = "disconnected" | "connecting" | "connected" | "error"

export interface Peer {
  id: string
  publicKey: string
  lastSeen: number
  reputation: number
  latency: number
}

export interface SGNMessage {
  id: string
  type: "request" | "response" | "broadcast"
  payload: unknown
  timestamp: number
  signature?: string
}

export interface NetworkStats {
  connectedPeers: number
  totalPeers: number
  messagesSent: number
  messagesReceived: number
  averageLatency: number
  uptime: number
}

export interface ValueDrivenRequest {
  type: string
  data: unknown
  valueScore: number
}

class SGNProtocol {
  private connectionState: ConnectionState = "disconnected"
  private stats: NetworkStats = {
    connectedPeers: 0,
    totalPeers: 0,
    messagesSent: 0,
    messagesReceived: 0,
    averageLatency: 0,
    uptime: 0,
  }

  async connect(identityId: string): Promise<boolean> {
    this.connectionState = "connecting"

    await new Promise((resolve) => setTimeout(resolve, 500))

    this.connectionState = "connected"
    this.stats = {
      connectedPeers: Math.floor(Math.random() * 10) + 5,
      totalPeers: Math.floor(Math.random() * 100) + 50,
      messagesSent: 0,
      messagesReceived: 0,
      averageLatency: Math.floor(Math.random() * 50) + 20,
      uptime: Date.now(),
    }

    return true
  }

  disconnect(): void {
    this.connectionState = "disconnected"
    this.stats.connectedPeers = 0
  }

  isConnected(): boolean {
    return this.connectionState === "connected"
  }

  getNetworkStats(): NetworkStats {
    return { ...this.stats }
  }

  getConnectionState(): ConnectionState {
    return this.connectionState
  }
}

export const sgnProtocol = new SGNProtocol()

// ============================================
// INITIALIZATION
// ============================================

export async function initializeStarNet(identityId?: string): Promise<{
  success: boolean
  error?: string
}> {
  try {
    cyberPolice.startMonitoring()
    if (identityId) {
      const connected = await sgnProtocol.connect(identityId)
      if (!connected) {
        return { success: false, error: "Failed to connect to SGN network" }
      }
    }
    return { success: true }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}
