/**
 * StarNet Core - Main Export Module
 * Exports all StarNet infrastructure components
 */

// Core systems
export * from "./core"

// Protocol layer
export { sgnProtocolEngine } from "./protocol/sgn-protocol"
export type { PeerId, PeerConnection, SGNMessage, NetworkStats } from "./protocol/sgn-protocol"

export { peerDiscovery } from "./protocol/peer-discovery"
export type { DiscoveredPeer, PeerCapability } from "./protocol/peer-discovery"

export { distributedRouting } from "./protocol/distributed-routing"
export type { RouteRequest, RouteResponse, RouteMetrics } from "./protocol/distributed-routing"

export { consensusEngine } from "./protocol/consensus"
export type { ConsensusProposal, ConsensusResult } from "./protocol/consensus"

// Network layer
export { networkManager } from "./network/network-manager"
export type { NetworkStatus, NetworkEvent } from "./network/network-manager"

// Storage layer
export { distributedDAG } from "./storage/distributed-dag"
export type { DAGNode, DAGNodeMetadata, StorageStats, QueryOptions } from "./storage/distributed-dag"

// Search engine
export { smartSearch } from "./search/smart-search"
export type { SearchQuery, SearchResult, SearchResponse, SearchOptions, SearchIntent } from "./search/smart-search"

// Value engine
export { valueEngine } from "./values/value-engine"
export type { ContentAnalysis, ViolationDetail, ValueCheck, ValueCategory, ViolationType } from "./values/value-engine"

// Web2 Bridge
export { web2Bridge } from "./bridge/web2-bridge"
export type { SiteAnalysis, BridgeResult, BridgeOptions, AlternativeApp } from "./bridge/web2-bridge"

// App Engine
export { appEngine } from "./apps/app-engine"
export type { AppManifest, InstalledApp, AppRuntime, AppPermission, SandboxConfig } from "./apps/app-engine"
