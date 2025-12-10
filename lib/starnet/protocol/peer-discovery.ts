import { cryptoEngine } from "../core"

// Types
export interface DiscoveredPeer {
  id: string
  publicKey: string
  address: string
  port: number
  reputation: number
  lastSeen: number
  latency: number
  capabilities: PeerCapability[]
  zone: string
}

export type PeerCapability = "relay" | "storage" | "search" | "bridge" | "validator"

export interface DiscoveryConfig {
  maxPeers: number
  minPeers: number
  discoveryInterval: number
  bootstrapNodes: string[]
  enableDHT: boolean
  enableMDNS: boolean
}

export interface PeerAnnouncement {
  peerId: string
  publicKey: string
  capabilities: PeerCapability[]
  timestamp: number
  signature: string
  ttl: number
}

export interface RoutingTableEntry {
  peerId: string
  distance: number
  lastContact: number
  failureCount: number
}

// Constants
const K_BUCKET_SIZE = 20
const ALPHA = 3 // Parallel lookups
const MAX_DISCOVERY_DEPTH = 10
const PEER_TIMEOUT = 30000

// Default bootstrap nodes (simulated)
const DEFAULT_BOOTSTRAP_NODES = [
  "sgn://bootstrap1.starnet.local:9000",
  "sgn://bootstrap2.starnet.local:9000",
  "sgn://bootstrap3.starnet.local:9000",
]

class PeerDiscoveryEngine {
  private localPeerId = ""
  private discoveredPeers: Map<string, DiscoveredPeer> = new Map()
  private routingTable: Map<number, RoutingTableEntry[]> = new Map()
  private config: DiscoveryConfig
  private discoveryInterval: NodeJS.Timeout | null = null
  private isRunning = false
  private onPeerDiscovered: ((peer: DiscoveredPeer) => void)[] = []
  private onPeerLost: ((peerId: string) => void)[] = []

  constructor() {
    this.config = {
      maxPeers: 50,
      minPeers: 5,
      discoveryInterval: 30000,
      bootstrapNodes: DEFAULT_BOOTSTRAP_NODES,
      enableDHT: true,
      enableMDNS: true,
    }

    // Initialize k-buckets (256 buckets for SHA-256)
    for (let i = 0; i < 256; i++) {
      this.routingTable.set(i, [])
    }
  }

  /**
   * Initialize peer discovery
   */
  async initialize(peerId: string, config?: Partial<DiscoveryConfig>): Promise<void> {
    this.localPeerId = peerId
    if (config) {
      this.config = { ...this.config, ...config }
    }

    console.log("[PeerDiscovery] Initializing with peer ID:", peerId.substring(0, 16))
  }

  /**
   * Start peer discovery process
   */
  async start(): Promise<void> {
    if (this.isRunning) return
    this.isRunning = true

    console.log("[PeerDiscovery] Starting discovery...")

    // Bootstrap from known nodes
    await this.bootstrapFromNodes()

    // Start periodic discovery
    this.discoveryInterval = setInterval(async () => {
      await this.runDiscoveryRound()
    }, this.config.discoveryInterval)

    // Initial discovery round
    await this.runDiscoveryRound()
  }

  /**
   * Stop peer discovery
   */
  stop(): void {
    this.isRunning = false
    if (this.discoveryInterval) {
      clearInterval(this.discoveryInterval)
      this.discoveryInterval = null
    }
    console.log("[PeerDiscovery] Stopped")
  }

  /**
   * Bootstrap from known nodes
   */
  private async bootstrapFromNodes(): Promise<void> {
    for (const node of this.config.bootstrapNodes) {
      try {
        // Simulate connecting to bootstrap node
        const bootstrapPeerId = await cryptoEngine.hash(node)

        const peer: DiscoveredPeer = {
          id: bootstrapPeerId,
          publicKey: "",
          address: node,
          port: 9000,
          reputation: 100,
          lastSeen: Date.now(),
          latency: Math.floor(Math.random() * 50) + 10,
          capabilities: ["relay", "storage", "search"],
          zone: "bootstrap",
        }

        this.addPeer(peer)
        console.log("[PeerDiscovery] Connected to bootstrap node:", node)
      } catch (error) {
        console.warn("[PeerDiscovery] Failed to connect to bootstrap:", node)
      }
    }
  }

  /**
   * Run a discovery round
   */
  private async runDiscoveryRound(): Promise<void> {
    if (this.discoveredPeers.size >= this.config.maxPeers) {
      // Prune stale peers if at max
      this.pruneStale()
      return
    }

    // Request peers from connected peers
    const currentPeers = Array.from(this.discoveredPeers.values())

    for (const peer of currentPeers.slice(0, ALPHA)) {
      try {
        const newPeers = await this.requestPeersFrom(peer)
        for (const newPeer of newPeers) {
          if (!this.discoveredPeers.has(newPeer.id) && newPeer.id !== this.localPeerId) {
            this.addPeer(newPeer)
          }
        }
      } catch (error) {
        // Mark peer as potentially offline
        peer.lastSeen = Date.now() - PEER_TIMEOUT
      }
    }

    // Simulate discovering new peers
    if (this.discoveredPeers.size < this.config.minPeers) {
      await this.discoverRandomPeers(this.config.minPeers - this.discoveredPeers.size)
    }
  }

  /**
   * Request peer list from a peer
   */
  private async requestPeersFrom(peer: DiscoveredPeer): Promise<DiscoveredPeer[]> {
    // In real implementation, this would send a message via SGN protocol
    // For now, simulate response
    const simulatedPeers: DiscoveredPeer[] = []

    // Generate 1-3 random peers
    const count = Math.floor(Math.random() * 3) + 1
    for (let i = 0; i < count; i++) {
      const peerId = await cryptoEngine.hash(`peer_${Date.now()}_${i}_${Math.random()}`)
      simulatedPeers.push({
        id: peerId,
        publicKey: "",
        address: `sgn://peer-${peerId.substring(0, 8)}.starnet.local`,
        port: 9000 + Math.floor(Math.random() * 1000),
        reputation: Math.floor(Math.random() * 50) + 50,
        lastSeen: Date.now(),
        latency: Math.floor(Math.random() * 100) + 20,
        capabilities: this.randomCapabilities(),
        zone: "network",
      })
    }

    return simulatedPeers
  }

  /**
   * Discover random peers (for bootstrapping)
   */
  private async discoverRandomPeers(count: number): Promise<void> {
    for (let i = 0; i < count; i++) {
      const peerId = await cryptoEngine.hash(`random_peer_${Date.now()}_${i}`)
      const peer: DiscoveredPeer = {
        id: peerId,
        publicKey: "",
        address: `sgn://peer-${peerId.substring(0, 8)}.starnet.local`,
        port: 9000 + Math.floor(Math.random() * 1000),
        reputation: Math.floor(Math.random() * 30) + 40,
        lastSeen: Date.now(),
        latency: Math.floor(Math.random() * 150) + 30,
        capabilities: this.randomCapabilities(),
        zone: "discovered",
      }
      this.addPeer(peer)
    }
  }

  /**
   * Add a peer to the discovered list
   */
  private addPeer(peer: DiscoveredPeer): void {
    if (peer.id === this.localPeerId) return
    if (this.discoveredPeers.size >= this.config.maxPeers) return

    this.discoveredPeers.set(peer.id, peer)
    this.updateRoutingTable(peer)

    // Notify listeners
    this.onPeerDiscovered.forEach((cb) => cb(peer))

    console.log("[PeerDiscovery] Added peer:", peer.id.substring(0, 16), "Total:", this.discoveredPeers.size)
  }

  /**
   * Update routing table with peer
   */
  private updateRoutingTable(peer: DiscoveredPeer): void {
    if (!this.config.enableDHT) return

    const distance = this.calculateDistance(this.localPeerId, peer.id)
    const bucketIndex = this.getBucketIndex(distance)

    const bucket = this.routingTable.get(bucketIndex) || []

    // Check if peer already in bucket
    const existingIndex = bucket.findIndex((e) => e.peerId === peer.id)
    if (existingIndex >= 0) {
      // Move to end (most recently seen)
      const entry = bucket.splice(existingIndex, 1)[0]
      entry.lastContact = Date.now()
      entry.failureCount = 0
      bucket.push(entry)
    } else if (bucket.length < K_BUCKET_SIZE) {
      // Add new entry
      bucket.push({
        peerId: peer.id,
        distance,
        lastContact: Date.now(),
        failureCount: 0,
      })
    }

    this.routingTable.set(bucketIndex, bucket)
  }

  /**
   * Calculate XOR distance between two peer IDs
   */
  private calculateDistance(id1: string, id2: string): number {
    // Simplified distance calculation
    let distance = 0
    const minLen = Math.min(id1.length, id2.length)

    for (let i = 0; i < minLen; i++) {
      const char1 = id1.charCodeAt(i)
      const char2 = id2.charCodeAt(i)
      distance += Math.abs(char1 - char2)
    }

    return distance
  }

  /**
   * Get bucket index for a distance
   */
  private getBucketIndex(distance: number): number {
    if (distance === 0) return 0
    return Math.min(Math.floor(Math.log2(distance)), 255)
  }

  /**
   * Prune stale peers
   */
  private pruneStale(): void {
    const now = Date.now()
    const staleThreshold = PEER_TIMEOUT * 3

    for (const [peerId, peer] of this.discoveredPeers) {
      if (now - peer.lastSeen > staleThreshold) {
        this.discoveredPeers.delete(peerId)
        this.onPeerLost.forEach((cb) => cb(peerId))
        console.log("[PeerDiscovery] Removed stale peer:", peerId.substring(0, 16))
      }
    }
  }

  /**
   * Generate random capabilities
   */
  private randomCapabilities(): PeerCapability[] {
    const allCaps: PeerCapability[] = ["relay", "storage", "search", "bridge", "validator"]
    const count = Math.floor(Math.random() * 3) + 1
    return allCaps.sort(() => Math.random() - 0.5).slice(0, count)
  }

  /**
   * Find closest peers to a target ID
   */
  findClosestPeers(targetId: string, count = 10): DiscoveredPeer[] {
    const peers = Array.from(this.discoveredPeers.values())

    return peers
      .map((peer) => ({
        peer,
        distance: this.calculateDistance(targetId, peer.id),
      }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, count)
      .map((item) => item.peer)
  }

  /**
   * Find peers with specific capability
   */
  findPeersWithCapability(capability: PeerCapability): DiscoveredPeer[] {
    return Array.from(this.discoveredPeers.values()).filter((peer) => peer.capabilities.includes(capability))
  }

  /**
   * Get all discovered peers
   */
  getPeers(): DiscoveredPeer[] {
    return Array.from(this.discoveredPeers.values())
  }

  /**
   * Get peer by ID
   */
  getPeer(peerId: string): DiscoveredPeer | undefined {
    return this.discoveredPeers.get(peerId)
  }

  /**
   * Get discovery statistics
   */
  getStats(): {
    totalPeers: number
    activePeers: number
    capabilities: Record<PeerCapability, number>
    averageLatency: number
    averageReputation: number
  } {
    const peers = Array.from(this.discoveredPeers.values())
    const now = Date.now()

    const activePeers = peers.filter((p) => now - p.lastSeen < PEER_TIMEOUT)

    const capabilities: Record<PeerCapability, number> = {
      relay: 0,
      storage: 0,
      search: 0,
      bridge: 0,
      validator: 0,
    }

    for (const peer of peers) {
      for (const cap of peer.capabilities) {
        capabilities[cap]++
      }
    }

    const avgLatency = peers.length > 0 ? peers.reduce((sum, p) => sum + p.latency, 0) / peers.length : 0

    const avgReputation = peers.length > 0 ? peers.reduce((sum, p) => sum + p.reputation, 0) / peers.length : 0

    return {
      totalPeers: peers.length,
      activePeers: activePeers.length,
      capabilities,
      averageLatency: Math.round(avgLatency),
      averageReputation: Math.round(avgReputation),
    }
  }

  /**
   * Subscribe to peer discovered events
   */
  onDiscover(callback: (peer: DiscoveredPeer) => void): () => void {
    this.onPeerDiscovered.push(callback)
    return () => {
      const idx = this.onPeerDiscovered.indexOf(callback)
      if (idx > -1) this.onPeerDiscovered.splice(idx, 1)
    }
  }

  /**
   * Subscribe to peer lost events
   */
  onLost(callback: (peerId: string) => void): () => void {
    this.onPeerLost.push(callback)
    return () => {
      const idx = this.onPeerLost.indexOf(callback)
      if (idx > -1) this.onPeerLost.splice(idx, 1)
    }
  }
}

// Singleton instance
export const peerDiscovery = new PeerDiscoveryEngine()
