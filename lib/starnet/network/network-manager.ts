/**
 * Network Manager
 * High-level network management for StarNet
 */

import { sgnProtocolEngine, type NetworkStats } from "../protocol/sgn-protocol"
import { peerDiscovery, type DiscoveredPeer } from "../protocol/peer-discovery"
import { distributedRouting, type RouteMetrics } from "../protocol/distributed-routing"
import { consensusEngine } from "../protocol/consensus"
import { distributedDAG } from "../storage/distributed-dag"

// Types
export interface NetworkStatus {
  connected: boolean
  peerId: string
  connectedPeers: number
  discoveredPeers: number
  networkHealth: "excellent" | "good" | "fair" | "poor" | "offline"
  uptime: number
  protocolVersion: string
  features: string[]
}

export interface NetworkEvent {
  type: "peer_connected" | "peer_disconnected" | "message_received" | "consensus_update" | "error"
  data: unknown
  timestamp: number
}

// Constants
const PROTOCOL_VERSION = "1.0.0-alpha"
const FEATURES = ["p2p-messaging", "encrypted-storage", "distributed-search", "consensus", "web2-bridge"]

class NetworkManager {
  private peerId = ""
  private initialized = false
  private eventHandlers: Map<NetworkEvent["type"], ((event: NetworkEvent) => void)[]> = new Map()
  private startTime = 0

  /**
   * Initialize the entire network stack
   */
  async initialize(identityId: string): Promise<NetworkStatus> {
    if (this.initialized) {
      return this.getStatus()
    }

    console.log("[NetworkManager] Initializing StarNet network...")
    this.startTime = Date.now()

    try {
      // Initialize SGN Protocol
      const peerId = await sgnProtocolEngine.initialize(identityId)
      this.peerId = peerId.id

      // Initialize Peer Discovery
      await peerDiscovery.initialize(this.peerId)

      // Initialize Routing
      await distributedRouting.initialize(this.peerId)

      // Initialize Consensus
      await consensusEngine.initialize(this.peerId)

      // Initialize DAG Storage
      await distributedDAG.initialize()

      // Start peer discovery
      await peerDiscovery.start()

      // Set up event listeners
      this.setupEventListeners()

      this.initialized = true
      console.log("[NetworkManager] StarNet network initialized successfully")

      return this.getStatus()
    } catch (error) {
      console.error("[NetworkManager] Failed to initialize:", error)
      throw error
    }
  }

  /**
   * Setup event listeners
   */
  private setupEventListeners(): void {
    // Peer discovery events
    peerDiscovery.onDiscover((peer) => {
      this.emit("peer_connected", peer)
    })

    peerDiscovery.onLost((peerId) => {
      this.emit("peer_disconnected", { peerId })
    })

    // SGN message events
    sgnProtocolEngine.onMessage("data", (message) => {
      this.emit("message_received", message)
    })
  }

  /**
   * Get current network status
   */
  getStatus(): NetworkStatus {
    const sgnStats = sgnProtocolEngine.getStats()
    const discoveryStats = peerDiscovery.getStats()

    let health: NetworkStatus["networkHealth"] = "offline"
    if (this.initialized) {
      if (discoveryStats.activePeers >= 10) health = "excellent"
      else if (discoveryStats.activePeers >= 5) health = "good"
      else if (discoveryStats.activePeers >= 2) health = "fair"
      else if (discoveryStats.activePeers >= 1) health = "poor"
    }

    return {
      connected: this.initialized,
      peerId: this.peerId,
      connectedPeers: sgnStats.connectedPeers,
      discoveredPeers: discoveryStats.totalPeers,
      networkHealth: health,
      uptime: this.initialized ? Date.now() - this.startTime : 0,
      protocolVersion: PROTOCOL_VERSION,
      features: FEATURES,
    }
  }

  /**
   * Get detailed network statistics
   */
  getDetailedStats(): {
    protocol: NetworkStats
    routing: RouteMetrics
    discovery: ReturnType<typeof peerDiscovery.getStats>
    storage: ReturnType<typeof distributedDAG.getStats>
  } {
    return {
      protocol: sgnProtocolEngine.getStats(),
      routing: distributedRouting.getMetrics(),
      discovery: peerDiscovery.getStats(),
      storage: distributedDAG.getStats(),
    }
  }

  /**
   * Send message to peer
   */
  async sendMessage(targetPeerId: string, data: unknown): Promise<boolean> {
    if (!this.initialized) {
      throw new Error("Network not initialized")
    }

    // First, route to find path
    const route = await distributedRouting.route(targetPeerId, data)

    if (!route.success) {
      console.warn("[NetworkManager] Failed to route message to:", targetPeerId.substring(0, 16))
      return false
    }

    // Send via SGN protocol
    const result = await sgnProtocolEngine.sendMessage(targetPeerId, "data", data, { encrypt: true })
    return result.status === "sent"
  }

  /**
   * Broadcast message to network
   */
  async broadcast(data: unknown): Promise<number> {
    if (!this.initialized) {
      throw new Error("Network not initialized")
    }

    return sgnProtocolEngine.broadcast("broadcast", data)
  }

  /**
   * Find peers by capability
   */
  findPeers(capability?: string): DiscoveredPeer[] {
    if (capability) {
      return peerDiscovery.findPeersWithCapability(capability as any)
    }
    return peerDiscovery.getPeers()
  }

  /**
   * Subscribe to network events
   */
  on(event: NetworkEvent["type"], handler: (event: NetworkEvent) => void): () => void {
    const handlers = this.eventHandlers.get(event) || []
    handlers.push(handler)
    this.eventHandlers.set(event, handlers)

    return () => {
      const idx = handlers.indexOf(handler)
      if (idx > -1) handlers.splice(idx, 1)
    }
  }

  /**
   * Emit network event
   */
  private emit(type: NetworkEvent["type"], data: unknown): void {
    const event: NetworkEvent = { type, data, timestamp: Date.now() }
    const handlers = this.eventHandlers.get(type) || []
    handlers.forEach((h) => h(event))
  }

  /**
   * Shutdown network
   */
  async shutdown(): Promise<void> {
    console.log("[NetworkManager] Shutting down...")

    peerDiscovery.stop()
    sgnProtocolEngine.shutdown()

    this.initialized = false
    this.eventHandlers.clear()

    console.log("[NetworkManager] Shutdown complete")
  }

  /**
   * Check if network is ready
   */
  isReady(): boolean {
    return this.initialized
  }
}

// Singleton instance
export const networkManager = new NetworkManager()
