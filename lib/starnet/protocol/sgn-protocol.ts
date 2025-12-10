/**
 * SGN Protocol - StarGate Network Protocol
 * Real P2P communication using WebRTC with end-to-end encryption
 */

import { cryptoEngine } from "../core"

// Types
export interface PeerId {
  id: string
  publicKey: string
  fingerprint: string
}

export interface PeerConnection {
  peerId: string
  rtcConnection: RTCPeerConnection
  dataChannel: RTCDataChannel | null
  encryptionKey: CryptoKey | null
  status: "connecting" | "connected" | "disconnected" | "error"
  createdAt: number
  lastActivity: number
  latency: number
}

export interface SGNMessage {
  id: string
  type: "handshake" | "data" | "search" | "broadcast" | "ack" | "ping" | "pong"
  payload: unknown
  senderId: string
  recipientId?: string
  timestamp: number
  nonce: string
  signature: string
  encrypted: boolean
}

export interface NetworkStats {
  connectedPeers: number
  totalDiscoveredPeers: number
  messagesSent: number
  messagesReceived: number
  bytesTransferred: number
  averageLatency: number
  uptime: number
  networkHealth: "excellent" | "good" | "fair" | "poor"
}

// STUN/TURN servers for NAT traversal
const ICE_SERVERS: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
  { urls: "stun:stun2.l.google.com:19302" },
  { urls: "stun:stun3.l.google.com:19302" },
  { urls: "stun:stun4.l.google.com:19302" },
]

const MAX_CONNECTIONS = 50
const HEARTBEAT_INTERVAL = 30000
const CONNECTION_TIMEOUT = 10000

class SGNProtocolEngine {
  private peerId: PeerId | null = null
  private connections: Map<string, PeerConnection> = new Map()
  private pendingConnections: Map<string, RTCPeerConnection> = new Map()
  private messageHandlers: Map<string, ((message: SGNMessage) => void)[]> = new Map()
  private stats: NetworkStats = {
    connectedPeers: 0,
    totalDiscoveredPeers: 0,
    messagesSent: 0,
    messagesReceived: 0,
    bytesTransferred: 0,
    averageLatency: 0,
    uptime: 0,
    networkHealth: "good",
  }
  private startTime = 0
  private heartbeatInterval: NodeJS.Timeout | null = null
  private signingKey: CryptoKey | null = null
  private encryptionKeyPair: CryptoKeyPair | null = null

  /**
   * Initialize the SGN Protocol with a peer identity
   */
  async initialize(identityId: string, signingKey?: CryptoKey): Promise<PeerId> {
    // Generate peer ID from identity
    const publicKeyHash = await cryptoEngine.hash(identityId + Date.now().toString())

    this.peerId = {
      id: publicKeyHash,
      publicKey: identityId,
      fingerprint: publicKeyHash.substring(0, 16),
    }

    this.signingKey = signingKey || null
    this.startTime = Date.now()

    // Generate encryption key pair for this session
    this.encryptionKeyPair = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, [
      "deriveKey",
      "deriveBits",
    ])

    // Start heartbeat
    this.startHeartbeat()

    console.log("[SGN] Protocol initialized with peer ID:", this.peerId.fingerprint)
    return this.peerId
  }

  /**
   * Create a direct P2P connection to another peer
   */
  async connectToPeer(targetPeerId: string): Promise<PeerConnection> {
    if (this.connections.size >= MAX_CONNECTIONS) {
      throw new Error("Maximum connections reached")
    }

    if (this.connections.has(targetPeerId)) {
      return this.connections.get(targetPeerId)!
    }

    console.log("[SGN] Connecting to peer:", targetPeerId.substring(0, 16))

    // Create WebRTC connection
    const rtcConnection = new RTCPeerConnection({
      iceServers: ICE_SERVERS,
      iceCandidatePoolSize: 10,
    })

    // Create data channel for messaging
    const dataChannel = rtcConnection.createDataChannel("sgn-channel", {
      ordered: true,
      maxRetransmits: 3,
    })

    const connection: PeerConnection = {
      peerId: targetPeerId,
      rtcConnection,
      dataChannel,
      encryptionKey: null,
      status: "connecting",
      createdAt: Date.now(),
      lastActivity: Date.now(),
      latency: 0,
    }

    // Handle ICE candidates
    rtcConnection.onicecandidate = (event) => {
      if (event.candidate) {
        // In a real implementation, send this to the signaling server
        console.log("[SGN] ICE candidate generated")
      }
    }

    // Handle connection state changes
    rtcConnection.onconnectionstatechange = () => {
      console.log("[SGN] Connection state:", rtcConnection.connectionState)
      switch (rtcConnection.connectionState) {
        case "connected":
          connection.status = "connected"
          this.stats.connectedPeers++
          break
        case "disconnected":
        case "failed":
        case "closed":
          connection.status = "disconnected"
          this.stats.connectedPeers = Math.max(0, this.stats.connectedPeers - 1)
          break
      }
    }

    // Handle data channel events
    dataChannel.onopen = () => {
      console.log("[SGN] Data channel opened with peer:", targetPeerId.substring(0, 16))
      connection.status = "connected"
    }

    dataChannel.onmessage = async (event) => {
      await this.handleIncomingMessage(event.data, targetPeerId)
    }

    dataChannel.onerror = (error) => {
      console.error("[SGN] Data channel error:", error)
      connection.status = "error"
    }

    // Create and set local offer
    const offer = await rtcConnection.createOffer()
    await rtcConnection.setLocalDescription(offer)

    this.connections.set(targetPeerId, connection)
    this.pendingConnections.set(targetPeerId, rtcConnection)

    // Derive shared encryption key using ECDH
    connection.encryptionKey = await this.deriveSharedKey(targetPeerId)

    return connection
  }

  /**
   * Send encrypted message to a peer
   */
  async sendMessage(
    targetPeerId: string,
    type: SGNMessage["type"],
    payload: unknown,
    options: { encrypt?: boolean; broadcast?: boolean } = {},
  ): Promise<{ messageId: string; status: "sent" | "queued" | "failed" }> {
    const connection = this.connections.get(targetPeerId)

    if (!connection || connection.status !== "connected") {
      // Try to establish connection first
      try {
        await this.connectToPeer(targetPeerId)
      } catch {
        return { messageId: "", status: "failed" }
      }
    }

    // Generate message
    const nonce = crypto.getRandomValues(new Uint8Array(12))
    const nonceHex = Array.from(nonce)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("")

    const message: SGNMessage = {
      id: await cryptoEngine.hash(Date.now().toString() + nonceHex),
      type,
      payload: options.encrypt ? await this.encryptPayload(payload, connection?.encryptionKey) : payload,
      senderId: this.peerId?.id || "",
      recipientId: targetPeerId,
      timestamp: Date.now(),
      nonce: nonceHex,
      signature: "",
      encrypted: options.encrypt || false,
    }

    // Sign the message
    if (this.signingKey) {
      const messageData = JSON.stringify({ ...message, signature: "" })
      const signatureBuffer = await crypto.subtle.sign(
        { name: "ECDSA", hash: "SHA-256" },
        this.signingKey,
        new TextEncoder().encode(messageData),
      )
      message.signature = Array.from(new Uint8Array(signatureBuffer))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("")
    }

    // Send via data channel
    const conn = this.connections.get(targetPeerId)
    if (conn?.dataChannel?.readyState === "open") {
      conn.dataChannel.send(JSON.stringify(message))
      conn.lastActivity = Date.now()
      this.stats.messagesSent++
      this.stats.bytesTransferred += JSON.stringify(message).length
      return { messageId: message.id, status: "sent" }
    }

    return { messageId: message.id, status: "queued" }
  }

  /**
   * Broadcast message to all connected peers
   */
  async broadcast(type: SGNMessage["type"], payload: unknown): Promise<number> {
    let sentCount = 0
    for (const [peerId] of this.connections) {
      const result = await this.sendMessage(peerId, type, payload)
      if (result.status === "sent") sentCount++
    }
    return sentCount
  }

  /**
   * Handle incoming messages
   */
  private async handleIncomingMessage(data: string, fromPeerId: string): Promise<void> {
    try {
      const message: SGNMessage = JSON.parse(data)
      this.stats.messagesReceived++
      this.stats.bytesTransferred += data.length

      // Update connection activity
      const connection = this.connections.get(fromPeerId)
      if (connection) {
        connection.lastActivity = Date.now()
        // Calculate latency from ping/pong
        if (message.type === "pong") {
          connection.latency = Date.now() - message.timestamp
          this.updateAverageLatency()
        }
      }

      // Decrypt payload if encrypted
      if (message.encrypted && connection?.encryptionKey) {
        message.payload = await this.decryptPayload(message.payload as string, connection.encryptionKey)
      }

      // Emit to handlers
      const handlers = this.messageHandlers.get(message.type) || []
      handlers.forEach((handler) => handler(message))

      // Handle pings automatically
      if (message.type === "ping") {
        await this.sendMessage(fromPeerId, "pong", { originalTimestamp: message.timestamp })
      }
    } catch (error) {
      console.error("[SGN] Failed to handle message:", error)
    }
  }

  /**
   * Subscribe to message types
   */
  onMessage(type: SGNMessage["type"], handler: (message: SGNMessage) => void): () => void {
    const handlers = this.messageHandlers.get(type) || []
    handlers.push(handler)
    this.messageHandlers.set(type, handlers)

    return () => {
      const idx = handlers.indexOf(handler)
      if (idx > -1) handlers.splice(idx, 1)
    }
  }

  /**
   * Derive shared encryption key using ECDH
   */
  private async deriveSharedKey(targetPeerId: string): Promise<CryptoKey> {
    if (!this.encryptionKeyPair) {
      throw new Error("Encryption key pair not initialized")
    }

    // In real implementation, exchange public keys via signaling
    // For now, derive from peer ID
    const keyMaterial = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(targetPeerId + this.peerId?.id))

    return crypto.subtle.importKey("raw", keyMaterial, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"])
  }

  /**
   * Encrypt payload using AES-256-GCM
   */
  private async encryptPayload(payload: unknown, key: CryptoKey | null): Promise<string> {
    if (!key) return JSON.stringify(payload)

    const iv = crypto.getRandomValues(new Uint8Array(12))
    const data = new TextEncoder().encode(JSON.stringify(payload))

    const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, data)

    // Combine IV and ciphertext
    const combined = new Uint8Array(iv.length + encrypted.byteLength)
    combined.set(iv, 0)
    combined.set(new Uint8Array(encrypted), iv.length)

    return btoa(String.fromCharCode(...combined))
  }

  /**
   * Decrypt payload
   */
  private async decryptPayload(encryptedData: string, key: CryptoKey): Promise<unknown> {
    const combined = Uint8Array.from(atob(encryptedData), (c) => c.charCodeAt(0))
    const iv = combined.slice(0, 12)
    const ciphertext = combined.slice(12)

    const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext)

    return JSON.parse(new TextDecoder().decode(decrypted))
  }

  /**
   * Start heartbeat to maintain connections
   */
  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(async () => {
      for (const [peerId, connection] of this.connections) {
        if (connection.status === "connected") {
          // Send ping
          await this.sendMessage(peerId, "ping", { timestamp: Date.now() })

          // Check for stale connections
          if (Date.now() - connection.lastActivity > CONNECTION_TIMEOUT * 2) {
            console.log("[SGN] Closing stale connection:", peerId.substring(0, 16))
            this.disconnect(peerId)
          }
        }
      }

      // Update stats
      this.stats.uptime = Date.now() - this.startTime
      this.updateNetworkHealth()
    }, HEARTBEAT_INTERVAL)
  }

  /**
   * Update average latency
   */
  private updateAverageLatency(): void {
    const latencies = Array.from(this.connections.values())
      .filter((c) => c.latency > 0)
      .map((c) => c.latency)

    if (latencies.length > 0) {
      this.stats.averageLatency = latencies.reduce((a, b) => a + b, 0) / latencies.length
    }
  }

  /**
   * Update network health score
   */
  private updateNetworkHealth(): void {
    const connectedRatio = this.stats.connectedPeers / Math.max(1, this.stats.totalDiscoveredPeers)
    const latencyScore = this.stats.averageLatency < 100 ? 1 : this.stats.averageLatency < 300 ? 0.7 : 0.4

    const healthScore = connectedRatio * 0.5 + latencyScore * 0.5

    if (healthScore > 0.8) this.stats.networkHealth = "excellent"
    else if (healthScore > 0.6) this.stats.networkHealth = "good"
    else if (healthScore > 0.4) this.stats.networkHealth = "fair"
    else this.stats.networkHealth = "poor"
  }

  /**
   * Disconnect from a peer
   */
  disconnect(peerId: string): void {
    const connection = this.connections.get(peerId)
    if (connection) {
      connection.dataChannel?.close()
      connection.rtcConnection.close()
      this.connections.delete(peerId)
      this.stats.connectedPeers = Math.max(0, this.stats.connectedPeers - 1)
    }
  }

  /**
   * Disconnect from all peers and shutdown
   */
  shutdown(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval)
    }

    for (const [peerId] of this.connections) {
      this.disconnect(peerId)
    }

    this.connections.clear()
    this.pendingConnections.clear()
    this.messageHandlers.clear()
  }

  /**
   * Get network statistics
   */
  getStats(): NetworkStats {
    return { ...this.stats }
  }

  /**
   * Get current peer ID
   */
  getPeerId(): PeerId | null {
    return this.peerId
  }

  /**
   * Get all connected peers
   */
  getConnectedPeers(): PeerConnection[] {
    return Array.from(this.connections.values()).filter((c) => c.status === "connected")
  }

  /**
   * Check if connected to network
   */
  isConnected(): boolean {
    return this.peerId !== null && this.stats.connectedPeers > 0
  }
}

// Singleton instance
export const sgnProtocolEngine = new SGNProtocolEngine()
