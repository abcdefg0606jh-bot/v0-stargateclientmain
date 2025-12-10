/**
 * Distributed Routing System
 * Routes messages and data across the StarNet network
 */

import { peerDiscovery, type DiscoveredPeer } from "./peer-discovery"
import { cryptoEngine } from "../core"

// Types
export interface RouteRequest {
  id: string
  targetId: string
  type: "direct" | "broadcast" | "multicast"
  payload: unknown
  ttl: number
  timestamp: number
  hops: string[]
  priority: "low" | "normal" | "high" | "critical"
}

export interface RouteResponse {
  requestId: string
  success: boolean
  path: string[]
  latency: number
  error?: string
}

export interface RouteMetrics {
  totalRouted: number
  successfulRoutes: number
  failedRoutes: number
  averageHops: number
  averageLatency: number
}

export interface RoutingPolicy {
  maxHops: number
  preferredCapabilities: string[]
  minReputation: number
  timeout: number
  retries: number
}

// Constants
const DEFAULT_TTL = 10
const MAX_HOPS = 15
const ROUTING_TIMEOUT = 5000
const MAX_RETRIES = 3

class DistributedRoutingEngine {
  private localPeerId = ""
  private routeCache: Map<string, { path: string[]; timestamp: number }> = new Map()
  private pendingRoutes: Map<string, { resolve: (r: RouteResponse) => void; timeout: NodeJS.Timeout }> = new Map()
  private metrics: RouteMetrics = {
    totalRouted: 0,
    successfulRoutes: 0,
    failedRoutes: 0,
    averageHops: 0,
    averageLatency: 0,
  }
  private defaultPolicy: RoutingPolicy = {
    maxHops: MAX_HOPS,
    preferredCapabilities: ["relay"],
    minReputation: 30,
    timeout: ROUTING_TIMEOUT,
    retries: MAX_RETRIES,
  }

  /**
   * Initialize routing engine
   */
  async initialize(peerId: string): Promise<void> {
    this.localPeerId = peerId
    console.log("[Routing] Initialized for peer:", peerId.substring(0, 16))
  }

  /**
   * Route a message to a target peer
   */
  async route(targetId: string, payload: unknown, options: Partial<RoutingPolicy> = {}): Promise<RouteResponse> {
    const policy = { ...this.defaultPolicy, ...options }
    const startTime = performance.now()

    const request: RouteRequest = {
      id: await cryptoEngine.hash(`route_${Date.now()}_${Math.random()}`),
      targetId,
      type: "direct",
      payload,
      ttl: policy.maxHops,
      timestamp: Date.now(),
      hops: [this.localPeerId],
      priority: "normal",
    }

    this.metrics.totalRouted++

    // Check route cache
    const cachedRoute = this.routeCache.get(targetId)
    if (cachedRoute && Date.now() - cachedRoute.timestamp < 60000) {
      // Use cached route
      const latency = performance.now() - startTime
      this.updateMetrics(true, cachedRoute.path.length, latency)

      return {
        requestId: request.id,
        success: true,
        path: cachedRoute.path,
        latency,
      }
    }

    // Find route
    try {
      const route = await this.findRoute(targetId, policy)

      if (route.length === 0) {
        this.updateMetrics(false, 0, 0)
        return {
          requestId: request.id,
          success: false,
          path: [],
          latency: performance.now() - startTime,
          error: "No route found to target",
        }
      }

      // Cache the route
      this.routeCache.set(targetId, { path: route, timestamp: Date.now() })

      const latency = performance.now() - startTime
      this.updateMetrics(true, route.length, latency)

      return {
        requestId: request.id,
        success: true,
        path: route,
        latency,
      }
    } catch (error) {
      this.updateMetrics(false, 0, 0)
      return {
        requestId: request.id,
        success: false,
        path: [],
        latency: performance.now() - startTime,
        error: String(error),
      }
    }
  }

  /**
   * Find route to target using Kademlia-like algorithm
   */
  private async findRoute(targetId: string, policy: RoutingPolicy): Promise<string[]> {
    const visited = new Set<string>([this.localPeerId])
    const path: string[] = [this.localPeerId]

    // Check if target is directly connected
    const targetPeer = peerDiscovery.getPeer(targetId)
    if (targetPeer) {
      return [this.localPeerId, targetId]
    }

    // Find closest peers to target
    let currentClosest = peerDiscovery
      .findClosestPeers(targetId, 10)
      .filter((p) => p.reputation >= policy.minReputation)

    let hops = 0
    while (hops < policy.maxHops && currentClosest.length > 0) {
      // Find best next hop
      const nextHop = this.selectBestHop(currentClosest, targetId, visited, policy)

      if (!nextHop) break

      visited.add(nextHop.id)
      path.push(nextHop.id)
      hops++

      // Check if we reached target
      if (nextHop.id === targetId) {
        return path
      }

      // Simulate asking next hop for closer peers
      // In real implementation, this would be a network request
      currentClosest = peerDiscovery
        .findClosestPeers(targetId, 10)
        .filter((p) => !visited.has(p.id) && p.reputation >= policy.minReputation)
    }

    // Return best partial route if no direct route found
    return path
  }

  /**
   * Select best next hop from candidates
   */
  private selectBestHop(
    candidates: DiscoveredPeer[],
    targetId: string,
    visited: Set<string>,
    policy: RoutingPolicy,
  ): DiscoveredPeer | null {
    const validCandidates = candidates
      .filter((p) => !visited.has(p.id))
      .filter((p) => p.reputation >= policy.minReputation)

    if (validCandidates.length === 0) return null

    // Score each candidate
    const scored = validCandidates.map((peer) => {
      let score = 0

      // Prefer lower latency
      score += (1000 - peer.latency) / 10

      // Prefer higher reputation
      score += peer.reputation

      // Prefer peers with relay capability
      if (peer.capabilities.includes("relay")) {
        score += 20
      }

      // Prefer recently seen peers
      const age = Date.now() - peer.lastSeen
      if (age < 30000) score += 10

      return { peer, score }
    })

    // Sort by score and return best
    scored.sort((a, b) => b.score - a.score)
    return scored[0]?.peer || null
  }

  /**
   * Broadcast message to all connected peers
   */
  async broadcast(
    payload: unknown,
    options: { ttl?: number; filter?: (peer: DiscoveredPeer) => boolean } = {},
  ): Promise<{ reached: number; failed: number }> {
    const peers = peerDiscovery.getPeers()
    const filteredPeers = options.filter ? peers.filter(options.filter) : peers

    let reached = 0
    let failed = 0

    for (const peer of filteredPeers) {
      try {
        await this.route(peer.id, payload)
        reached++
      } catch {
        failed++
      }
    }

    return { reached, failed }
  }

  /**
   * Multicast message to specific peers
   */
  async multicast(targetIds: string[], payload: unknown): Promise<Map<string, RouteResponse>> {
    const results = new Map<string, RouteResponse>()

    await Promise.all(
      targetIds.map(async (targetId) => {
        const response = await this.route(targetId, payload)
        results.set(targetId, response)
      }),
    )

    return results
  }

  /**
   * Update routing metrics
   */
  private updateMetrics(success: boolean, hops: number, latency: number): void {
    if (success) {
      this.metrics.successfulRoutes++

      // Update average hops (running average)
      const totalSuccess = this.metrics.successfulRoutes
      this.metrics.averageHops = (this.metrics.averageHops * (totalSuccess - 1) + hops) / totalSuccess

      // Update average latency
      this.metrics.averageLatency = (this.metrics.averageLatency * (totalSuccess - 1) + latency) / totalSuccess
    } else {
      this.metrics.failedRoutes++
    }
  }

  /**
   * Invalidate cached route
   */
  invalidateRoute(targetId: string): void {
    this.routeCache.delete(targetId)
  }

  /**
   * Clear all cached routes
   */
  clearRouteCache(): void {
    this.routeCache.clear()
  }

  /**
   * Get routing metrics
   */
  getMetrics(): RouteMetrics {
    return { ...this.metrics }
  }

  /**
   * Get cached routes count
   */
  getCachedRoutesCount(): number {
    return this.routeCache.size
  }
}

// Singleton instance
export const distributedRouting = new DistributedRoutingEngine()
