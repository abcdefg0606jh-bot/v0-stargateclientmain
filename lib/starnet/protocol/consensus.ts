/**
 * Consensus System
 * Achieves agreement across the StarNet network
 */

import { cryptoEngine } from "../core"
import { peerDiscovery } from "./peer-discovery"

// Types
export interface ConsensusProposal {
  id: string
  type: "value" | "identity" | "governance" | "content"
  data: unknown
  proposer: string
  timestamp: number
  signatures: ConsensusSignature[]
  status: "pending" | "accepted" | "rejected" | "expired"
  quorum: number
  deadline: number
}

export interface ConsensusSignature {
  peerId: string
  vote: "accept" | "reject" | "abstain"
  timestamp: number
  signature: string
}

export interface ConsensusConfig {
  quorumPercentage: number
  proposalTimeout: number
  minVoters: number
  requiredReputation: number
}

export interface ConsensusResult {
  proposalId: string
  accepted: boolean
  acceptVotes: number
  rejectVotes: number
  abstainVotes: number
  totalVoters: number
  timestamp: number
}

// Constants
const DEFAULT_QUORUM = 0.67 // 67%
const PROPOSAL_TIMEOUT = 300000 // 5 minutes
const MIN_VOTERS = 3

class ConsensusEngine {
  private proposals: Map<string, ConsensusProposal> = new Map()
  private localPeerId = ""
  private config: ConsensusConfig = {
    quorumPercentage: DEFAULT_QUORUM,
    proposalTimeout: PROPOSAL_TIMEOUT,
    minVoters: MIN_VOTERS,
    requiredReputation: 40,
  }
  private proposalHandlers: Map<string, (proposal: ConsensusProposal) => Promise<"accept" | "reject" | "abstain">> =
    new Map()

  /**
   * Initialize consensus engine
   */
  async initialize(peerId: string, config?: Partial<ConsensusConfig>): Promise<void> {
    this.localPeerId = peerId
    if (config) {
      this.config = { ...this.config, ...config }
    }
    console.log("[Consensus] Initialized for peer:", peerId.substring(0, 16))

    // Set up cleanup interval
    setInterval(() => this.cleanupExpiredProposals(), 60000)
  }

  /**
   * Create a new proposal
   */
  async createProposal(type: ConsensusProposal["type"], data: unknown): Promise<ConsensusProposal> {
    const id = await cryptoEngine.hash(`proposal_${Date.now()}_${Math.random()}`)

    const eligibleVoters = peerDiscovery.getPeers().filter((p) => p.reputation >= this.config.requiredReputation)

    const quorum = Math.max(this.config.minVoters, Math.ceil(eligibleVoters.length * this.config.quorumPercentage))

    const proposal: ConsensusProposal = {
      id,
      type,
      data,
      proposer: this.localPeerId,
      timestamp: Date.now(),
      signatures: [],
      status: "pending",
      quorum,
      deadline: Date.now() + this.config.proposalTimeout,
    }

    this.proposals.set(id, proposal)

    // Auto-vote as proposer (accept)
    await this.vote(id, "accept")

    console.log("[Consensus] Created proposal:", id.substring(0, 16), "type:", type)

    return proposal
  }

  /**
   * Vote on a proposal
   */
  async vote(proposalId: string, vote: "accept" | "reject" | "abstain"): Promise<boolean> {
    const proposal = this.proposals.get(proposalId)
    if (!proposal) {
      console.warn("[Consensus] Proposal not found:", proposalId.substring(0, 16))
      return false
    }

    if (proposal.status !== "pending") {
      console.warn("[Consensus] Proposal already finalized:", proposalId.substring(0, 16))
      return false
    }

    if (Date.now() > proposal.deadline) {
      proposal.status = "expired"
      return false
    }

    // Check if already voted
    if (proposal.signatures.some((s) => s.peerId === this.localPeerId)) {
      console.warn("[Consensus] Already voted on proposal:", proposalId.substring(0, 16))
      return false
    }

    // Create signature
    const signatureData = `${proposalId}:${vote}:${this.localPeerId}:${Date.now()}`
    const signatureHash = await cryptoEngine.hash(signatureData)

    const signature: ConsensusSignature = {
      peerId: this.localPeerId,
      vote,
      timestamp: Date.now(),
      signature: signatureHash,
    }

    proposal.signatures.push(signature)

    // Check if quorum reached
    this.checkQuorum(proposal)

    return true
  }

  /**
   * Check if quorum is reached
   */
  private checkQuorum(proposal: ConsensusProposal): void {
    const accepts = proposal.signatures.filter((s) => s.vote === "accept").length
    const rejects = proposal.signatures.filter((s) => s.vote === "reject").length
    const total = proposal.signatures.length

    if (total >= proposal.quorum) {
      if (accepts > rejects && accepts >= proposal.quorum * 0.5) {
        proposal.status = "accepted"
        console.log("[Consensus] Proposal ACCEPTED:", proposal.id.substring(0, 16))
      } else {
        proposal.status = "rejected"
        console.log("[Consensus] Proposal REJECTED:", proposal.id.substring(0, 16))
      }
    }
  }

  /**
   * Get proposal result
   */
  getResult(proposalId: string): ConsensusResult | null {
    const proposal = this.proposals.get(proposalId)
    if (!proposal) return null

    return {
      proposalId,
      accepted: proposal.status === "accepted",
      acceptVotes: proposal.signatures.filter((s) => s.vote === "accept").length,
      rejectVotes: proposal.signatures.filter((s) => s.vote === "reject").length,
      abstainVotes: proposal.signatures.filter((s) => s.vote === "abstain").length,
      totalVoters: proposal.signatures.length,
      timestamp: Date.now(),
    }
  }

  /**
   * Get pending proposals
   */
  getPendingProposals(): ConsensusProposal[] {
    return Array.from(this.proposals.values()).filter((p) => p.status === "pending" && Date.now() < p.deadline)
  }

  /**
   * Register handler for proposal type
   */
  onProposal(
    type: ConsensusProposal["type"],
    handler: (proposal: ConsensusProposal) => Promise<"accept" | "reject" | "abstain">,
  ): void {
    this.proposalHandlers.set(type, handler)
  }

  /**
   * Cleanup expired proposals
   */
  private cleanupExpiredProposals(): void {
    const now = Date.now()
    for (const [id, proposal] of this.proposals) {
      if (proposal.status === "pending" && now > proposal.deadline) {
        proposal.status = "expired"
        console.log("[Consensus] Proposal expired:", id.substring(0, 16))
      }
    }
  }

  /**
   * Simulate network votes for testing
   */
  async simulateNetworkVotes(proposalId: string): Promise<void> {
    const proposal = this.proposals.get(proposalId)
    if (!proposal || proposal.status !== "pending") return

    const peers = peerDiscovery
      .getPeers()
      .filter((p) => p.reputation >= this.config.requiredReputation)
      .slice(0, proposal.quorum + 2)

    for (const peer of peers) {
      // Simulate peer voting (70% accept, 20% reject, 10% abstain)
      const rand = Math.random()
      const vote: "accept" | "reject" | "abstain" = rand < 0.7 ? "accept" : rand < 0.9 ? "reject" : "abstain"

      const signatureData = `${proposalId}:${vote}:${peer.id}:${Date.now()}`
      const signatureHash = await cryptoEngine.hash(signatureData)

      proposal.signatures.push({
        peerId: peer.id,
        vote,
        timestamp: Date.now(),
        signature: signatureHash,
      })

      this.checkQuorum(proposal)

      if (proposal.status !== "pending") break
    }
  }
}

// Singleton instance
export const consensusEngine = new ConsensusEngine()
