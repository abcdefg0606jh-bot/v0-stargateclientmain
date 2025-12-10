/**
 * Smart Search Engine
 * Intelligent search with intent analysis, value filtering, and reputation ranking
 */

import { distributedDAG, type DAGNode } from "../storage/distributed-dag"
import { valueEngine } from "../values/value-engine"

// Types
export type SearchIntent = "informational" | "navigational" | "social" | "commercial" | "transactional" | "generic"

export interface SearchQuery {
  raw: string
  cleaned: string
  intent: SearchIntent
  confidence: number
  entities: ExtractedEntity[]
  category: string
  keywords: string[]
}

export interface ExtractedEntity {
  type: "person" | "place" | "organization" | "topic" | "app" | "service"
  value: string
  confidence: number
}

export interface SearchResult {
  id: string
  title: string
  description: string
  url: string
  type: "app" | "content" | "person" | "service" | "web2"
  author?: {
    id: string
    name: string
    reputation: number
    flow: number
  }
  relevanceScore: number
  reputationScore: number
  flowScore: number
  finalScore: number
  source: "local" | "network" | "web2-gateway"
  metadata: Record<string, unknown>
  warnings?: string[]
  timestamp: number
}

export interface SearchOptions {
  searchLocal?: boolean
  searchNetwork?: boolean
  includeWeb2?: boolean
  maxResults?: number
  minReputationScore?: number
  minFlowScore?: number
  userValues?: Record<string, boolean>
  sortBy?: "relevance" | "reputation" | "flow" | "time"
}

export interface SearchResponse {
  results: SearchResult[]
  query: SearchQuery
  totalFound: number
  sources: {
    local: number
    network: number
    web2: number
  }
  processingTime: number
  privacyNote: string
}

// Intent patterns for analysis
const INTENT_PATTERNS: Record<SearchIntent, { keywords: string[]; priority: number }> = {
  informational: {
    keywords: ["ما", "كيف", "لماذا", "شرح", "تعريف", "what", "how", "why", "explain", "definition"],
    priority: 0.7,
  },
  navigational: {
    keywords: ["تطبيق", "برنامج", "أداة", "خدمة", "موقع", "app", "tool", "service", "site"],
    priority: 0.8,
  },
  social: {
    keywords: ["شخص", "مستخدم", "مطور", "كاتب", "فريق", "person", "user", "developer", "author", "team"],
    priority: 0.6,
  },
  commercial: {
    keywords: ["سعر", "شراء", "بيع", "عرض", "تكلفة", "price", "buy", "sell", "offer", "cost"],
    priority: 0.5,
  },
  transactional: {
    keywords: ["تحميل", "تنزيل", "تثبيت", "فتح", "download", "install", "open", "get"],
    priority: 0.75,
  },
  generic: {
    keywords: [],
    priority: 0.3,
  },
}

// Category patterns
const CATEGORY_PATTERNS: Record<string, string[]> = {
  technology: ["برمجة", "كود", "تطبيق", "ويب", "programming", "code", "app", "web", "software"],
  health: ["صحة", "طب", "مرض", "علاج", "health", "medicine", "disease", "treatment"],
  education: ["تعليم", "دراسة", "كورس", "تدريب", "education", "study", "course", "training"],
  entertainment: ["فيلم", "موسيقى", "لعبة", "ترفيه", "movie", "music", "game", "entertainment"],
  communication: ["رسائل", "دردشة", "تواصل", "messages", "chat", "communication"],
  security: ["أمان", "حماية", "تشفير", "خصوصية", "security", "protection", "encryption", "privacy"],
  finance: ["مال", "تحويل", "دفع", "money", "transfer", "payment", "wallet"],
}

class SmartSearchEngine {
  private searchHistory: SearchQuery[] = []
  private resultCache: Map<string, SearchResponse> = new Map()
  private cacheTimeout = 5 * 60 * 1000 // 5 minutes

  /**
   * Perform intelligent search
   */
  async search(rawQuery: string, options: SearchOptions = {}): Promise<SearchResponse> {
    const startTime = performance.now()

    // Default options
    const opts: SearchOptions = {
      searchLocal: true,
      searchNetwork: true,
      includeWeb2: false,
      maxResults: 20,
      minReputationScore: 0,
      minFlowScore: 0,
      sortBy: "relevance",
      ...options,
    }

    // Check cache
    const cacheKey = this.getCacheKey(rawQuery, opts)
    const cached = this.resultCache.get(cacheKey)
    if (cached && Date.now() - cached.processingTime < this.cacheTimeout) {
      return cached
    }

    // Analyze query
    const query = await this.analyzeQuery(rawQuery)
    this.searchHistory.push(query)

    // Search in parallel from all sources
    const [localResults, networkResults, web2Results] = await Promise.all([
      opts.searchLocal ? this.searchLocal(query) : [],
      opts.searchNetwork ? this.searchNetwork(query) : [],
      opts.includeWeb2 ? this.searchWeb2Gateway(query) : [],
    ])

    // Merge and rank results
    const merged = [...localResults, ...networkResults, ...web2Results]
    const ranked = this.rankResults(merged, query, opts)

    // Apply value filtering
    const filtered = await this.applyValueFilters(ranked, opts.userValues)

    // Limit results
    const limited = filtered.slice(0, opts.maxResults)

    const response: SearchResponse = {
      results: limited,
      query,
      totalFound: merged.length,
      sources: {
        local: localResults.length,
        network: networkResults.length,
        web2: web2Results.length,
      },
      processingTime: performance.now() - startTime,
      privacyNote: "بحثك لم يُسجّل ولم يُتتبع - StarNet يحمي خصوصيتك",
    }

    // Cache response
    this.resultCache.set(cacheKey, response)

    return response
  }

  /**
   * Analyze query to understand intent
   */
  async analyzeQuery(rawQuery: string): Promise<SearchQuery> {
    const cleaned = rawQuery.toLowerCase().trim()
    const words = cleaned.split(/\s+/)

    // Determine intent
    let bestIntent: SearchIntent = "generic"
    let bestConfidence = 0

    for (const [intent, pattern] of Object.entries(INTENT_PATTERNS)) {
      let matches = 0
      for (const keyword of pattern.keywords) {
        if (words.some((word) => word.includes(keyword) || keyword.includes(word))) {
          matches++
        }
      }

      const score = pattern.keywords.length > 0 ? (matches / pattern.keywords.length) * pattern.priority : 0

      if (score > bestConfidence) {
        bestConfidence = score
        bestIntent = intent as SearchIntent
      }
    }

    // Extract entities
    const entities = this.extractEntities(cleaned)

    // Determine category
    const category = this.categorizeQuery(cleaned)

    // Extract keywords (remove stop words)
    const stopWords = ["و", "في", "من", "على", "إلى", "the", "a", "an", "is", "are", "of", "to", "in"]
    const keywords = words.filter((w) => !stopWords.includes(w) && w.length > 1)

    return {
      raw: rawQuery,
      cleaned,
      intent: bestIntent,
      confidence: bestConfidence || 0.3,
      entities,
      category,
      keywords,
    }
  }

  /**
   * Extract named entities from query
   */
  private extractEntities(query: string): ExtractedEntity[] {
    const entities: ExtractedEntity[] = []

    // App detection
    const appPatterns = ["تطبيق", "برنامج", "app", "application"]
    for (const pattern of appPatterns) {
      if (query.includes(pattern)) {
        const words = query.split(/\s+/)
        const idx = words.findIndex((w) => w.includes(pattern))
        if (idx < words.length - 1) {
          entities.push({
            type: "app",
            value: words[idx + 1],
            confidence: 0.7,
          })
        }
      }
    }

    // Topic detection based on keywords
    for (const [category, keywords] of Object.entries(CATEGORY_PATTERNS)) {
      for (const keyword of keywords) {
        if (query.includes(keyword)) {
          entities.push({
            type: "topic",
            value: category,
            confidence: 0.6,
          })
          break
        }
      }
    }

    return entities
  }

  /**
   * Categorize query
   */
  private categorizeQuery(query: string): string {
    for (const [category, keywords] of Object.entries(CATEGORY_PATTERNS)) {
      for (const keyword of keywords) {
        if (query.includes(keyword)) {
          return category
        }
      }
    }
    return "general"
  }

  /**
   * Search local DAG storage
   */
  private async searchLocal(query: SearchQuery): Promise<SearchResult[]> {
    const results: SearchResult[] = []

    // Get all relevant nodes from DAG
    const nodes = await distributedDAG.query({
      limit: 50,
    })

    for (const node of nodes) {
      const score = this.calculateRelevance(node, query)
      if (score > 0.1) {
        results.push(this.nodeToSearchResult(node, score, "local"))
      }
    }

    // Add built-in apps
    const builtInApps = this.getBuiltInApps()
    for (const app of builtInApps) {
      const score = this.calculateAppRelevance(app, query)
      if (score > 0.1) {
        results.push({
          ...app,
          relevanceScore: score,
          finalScore: score * 0.8 + app.reputationScore * 0.2,
          source: "local" as const,
        })
      }
    }

    return results
  }

  /**
   * Search network peers
   */
  private async searchNetwork(query: SearchQuery): Promise<SearchResult[]> {
    // In a real implementation, this would query connected peers
    // For now, return simulated network results
    const networkResults: SearchResult[] = []

    // Simulate network search results based on query
    if (
      query.category === "communication" ||
      query.keywords.some((k) => ["رسائل", "دردشة", "messages", "chat"].includes(k))
    ) {
      networkResults.push({
        id: "net-msg-1",
        title: "محادثات مشفرة متقدمة",
        description: "تطبيق مراسلة P2P مع تشفير كامل وحذف تلقائي",
        url: "sgn://apps/secure-chat",
        type: "app",
        author: {
          id: "dev-1",
          name: "مطور موثوق",
          reputation: 85,
          flow: 1200,
        },
        relevanceScore: 0.9,
        reputationScore: 0.85,
        flowScore: 0.8,
        finalScore: 0.88,
        source: "network",
        metadata: { users: 3500, rating: 4.8 },
        timestamp: Date.now() - 86400000,
      })
    }

    return networkResults
  }

  /**
   * Search Web2 through secure gateway
   */
  private async searchWeb2Gateway(query: SearchQuery): Promise<SearchResult[]> {
    // Simulated Web2 results with privacy warnings
    const web2Results: SearchResult[] = []

    // Only return Web2 results for specific queries
    if (query.intent === "informational") {
      web2Results.push({
        id: "web2-1",
        title: `نتيجة ويب: ${query.raw}`,
        description: "محتوى من الويب التقليدي - يتم عرضه عبر بوابة آمنة",
        url: `https://example.com/search?q=${encodeURIComponent(query.raw)}`,
        type: "web2",
        relevanceScore: 0.6,
        reputationScore: 0.5,
        flowScore: 0,
        finalScore: 0.5,
        source: "web2-gateway",
        metadata: {},
        warnings: ["محتوى من الويب التقليدي", "قد يحتوي على تتبع", "يُعرض عبر بوابة آمنة"],
        timestamp: Date.now(),
      })
    }

    return web2Results
  }

  /**
   * Get built-in StarNet apps
   */
  private getBuiltInApps(): Omit<SearchResult, "relevanceScore" | "finalScore" | "source">[] {
    return [
      {
        id: "builtin-messages",
        title: "الرسائل المشفرة",
        description: "تواصل آمن P2P مع تشفير من طرف لطرف",
        url: "sgn://messages",
        type: "app",
        author: { id: "starnet", name: "StarNet", reputation: 100, flow: 10000 },
        reputationScore: 1,
        flowScore: 1,
        metadata: { users: 5420, rating: 4.9, tags: ["messages", "chat", "رسائل", "دردشة", "تواصل"] },
        timestamp: Date.now(),
      },
      {
        id: "builtin-privacy",
        title: "مدير الخصوصية",
        description: "تحكم كامل في بياناتك وهويتك",
        url: "sgn://privacy",
        type: "app",
        author: { id: "starnet", name: "StarNet", reputation: 100, flow: 10000 },
        reputationScore: 1,
        flowScore: 1,
        metadata: { users: 2340, rating: 4.7, tags: ["privacy", "خصوصية", "أمان", "بيانات"] },
        timestamp: Date.now(),
      },
      {
        id: "builtin-browser",
        title: "متصفح آمن",
        description: "تصفح الويب التقليدي بأمان وخصوصية",
        url: "sgn://browser",
        type: "app",
        author: { id: "starnet", name: "StarNet", reputation: 100, flow: 10000 },
        reputationScore: 1,
        flowScore: 1,
        metadata: { users: 4120, rating: 4.6, tags: ["browser", "متصفح", "ويب", "تصفح"] },
        timestamp: Date.now(),
      },
      {
        id: "builtin-wallet",
        title: "محفظة التدفق",
        description: "إدارة رصيد التدفق والمعاملات",
        url: "sgn://wallet",
        type: "app",
        author: { id: "starnet", name: "StarNet", reputation: 100, flow: 10000 },
        reputationScore: 1,
        flowScore: 1,
        metadata: { users: 8900, rating: 4.8, tags: ["wallet", "محفظة", "تدفق", "flow"] },
        timestamp: Date.now(),
      },
    ]
  }

  /**
   * Calculate relevance score for DAG node
   */
  private calculateRelevance(node: DAGNode, query: SearchQuery): number {
    let score = 0
    const content = JSON.stringify(node.data).toLowerCase()

    // Keyword matching
    for (const keyword of query.keywords) {
      if (content.includes(keyword)) {
        score += 0.2
      }
    }

    // Tag matching
    for (const keyword of query.keywords) {
      if (node.metadata.tags.some((tag) => tag.includes(keyword))) {
        score += 0.3
      }
    }

    // Type matching based on intent
    if (query.intent === "navigational" && node.metadata.type === "app") {
      score += 0.2
    }

    return Math.min(score, 1)
  }

  /**
   * Calculate relevance for built-in apps
   */
  private calculateAppRelevance(
    app: Omit<SearchResult, "relevanceScore" | "finalScore" | "source">,
    query: SearchQuery,
  ): number {
    let score = 0
    const searchText = `${app.title} ${app.description}`.toLowerCase()
    const tags = (app.metadata.tags as string[]) || []

    // Keyword matching
    for (const keyword of query.keywords) {
      if (searchText.includes(keyword)) {
        score += 0.3
      }
      if (tags.some((tag) => tag.includes(keyword))) {
        score += 0.4
      }
    }

    // Category bonus
    if (query.category === "communication" && app.id.includes("messages")) {
      score += 0.3
    }

    return Math.min(score, 1)
  }

  /**
   * Convert DAG node to search result
   */
  private nodeToSearchResult(node: DAGNode, relevanceScore: number, source: SearchResult["source"]): SearchResult {
    const data = node.data as Record<string, unknown>

    return {
      id: node.hash,
      title: (data.title as string) || `محتوى ${node.metadata.type}`,
      description: (data.description as string) || `${node.metadata.type} بواسطة ${node.author.substring(0, 8)}`,
      url: `sgn://dag/${node.hash}`,
      type: node.metadata.type === "app" ? "app" : "content",
      author: {
        id: node.author,
        name: `مستخدم ${node.author.substring(0, 8)}`,
        reputation: 50,
        flow: 100,
      },
      relevanceScore,
      reputationScore: 0.5,
      flowScore: 0.5,
      finalScore: relevanceScore,
      source,
      metadata: node.metadata,
      timestamp: node.timestamp,
    }
  }

  /**
   * Rank results using multiple factors
   */
  private rankResults(results: SearchResult[], query: SearchQuery, options: SearchOptions): SearchResult[] {
    // Calculate final scores
    const scored = results.map((result) => {
      const weights = {
        relevance: 0.4,
        reputation: 0.3,
        flow: 0.2,
        recency: 0.1,
      }

      const recencyScore = 1 - Math.min((Date.now() - result.timestamp) / (30 * 24 * 60 * 60 * 1000), 1)

      const finalScore =
        result.relevanceScore * weights.relevance +
        result.reputationScore * weights.reputation +
        result.flowScore * weights.flow +
        recencyScore * weights.recency

      return { ...result, finalScore }
    })

    // Apply minimum score filters
    const filtered = scored.filter(
      (r) => r.reputationScore >= (options.minReputationScore || 0) && r.flowScore >= (options.minFlowScore || 0),
    )

    // Sort based on preference
    return filtered.sort((a, b) => {
      switch (options.sortBy) {
        case "reputation":
          return b.reputationScore - a.reputationScore
        case "flow":
          return b.flowScore - a.flowScore
        case "time":
          return b.timestamp - a.timestamp
        default:
          return b.finalScore - a.finalScore
      }
    })
  }

  /**
   * Apply value-based filtering
   */
  private async applyValueFilters(
    results: SearchResult[],
    userValues?: Record<string, boolean>,
  ): Promise<SearchResult[]> {
    const filtered: SearchResult[] = []

    for (const result of results) {
      // Check content against value engine
      const analysis = await valueEngine.analyzeContent(`${result.title} ${result.description}`)

      if (analysis.isValid || analysis.score > 50) {
        filtered.push(result)
      }
    }

    return filtered
  }

  /**
   * Generate cache key
   */
  private getCacheKey(query: string, options: SearchOptions): string {
    return `${query}:${JSON.stringify(options)}`
  }

  /**
   * Get search history
   */
  getSearchHistory(): SearchQuery[] {
    return [...this.searchHistory].slice(-50) // Last 50 searches
  }

  /**
   * Clear search history
   */
  clearHistory(): void {
    this.searchHistory = []
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.resultCache.clear()
  }
}

// Singleton instance
export const smartSearch = new SmartSearchEngine()
