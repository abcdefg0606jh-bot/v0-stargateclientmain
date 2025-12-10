/**
 * StarNet Smart Search Engine
 * Intelligent search with intent understanding and value filtering
 */

// ============================================
// INTENT ANALYZER
// ============================================

export type IntentType = "informational" | "navigational" | "social" | "commercial" | "transactional" | "generic"

export interface Intent {
  query: string
  type: IntentType
  confidence: number
  entities: ExtractedEntities
  category: string
  keywords: string[]
}

export interface ExtractedEntities {
  people: string[]
  places: string[]
  organizations: string[]
  topics: string[]
  actions: string[]
}

interface IntentPattern {
  keywords: string[]
  priority: number
}

class IntentAnalyzer {
  private intentPatterns: Record<IntentType, IntentPattern> = {
    informational: {
      keywords: ["ما", "كيف", "لماذا", "شرح", "تعريف", "معنى", "what", "how", "why", "explain", "define"],
      priority: 0.7,
    },
    navigational: {
      keywords: ["تطبيق", "برنامج", "أداة", "خدمة", "موقع", "app", "tool", "service", "site", "website"],
      priority: 0.8,
    },
    social: {
      keywords: ["شخص", "مستخدم", "مطور", "كاتب", "فريق", "person", "user", "developer", "team"],
      priority: 0.6,
    },
    commercial: {
      keywords: ["سعر", "شراء", "بيع", "عرض", "تكلفة", "price", "buy", "sell", "cost", "offer"],
      priority: 0.5,
    },
    transactional: {
      keywords: ["إرسال", "تحويل", "دفع", "استلام", "send", "transfer", "pay", "receive"],
      priority: 0.9,
    },
    generic: {
      keywords: [],
      priority: 0.1,
    },
  }

  private categories: Record<string, string[]> = {
    technology: ["برمجة", "كود", "تطبيق", "ويب", "تشفير", "programming", "code", "app", "web", "crypto"],
    health: ["صحة", "طب", "مرض", "علاج", "دواء", "health", "medicine", "disease", "treatment"],
    education: ["تعليم", "دراسة", "كورس", "تدريب", "تعلم", "education", "study", "course", "learn"],
    entertainment: ["فيلم", "موسيقى", "لعبة", "ترفيه", "movie", "music", "game", "entertainment"],
    finance: ["مال", "استثمار", "بنك", "تداول", "money", "investment", "bank", "trading"],
    security: ["أمان", "حماية", "خصوصية", "تشفير", "security", "protection", "privacy", "encryption"],
  }

  analyzeQuery(query: string): Intent {
    const cleaned = query.toLowerCase().trim()
    const words = cleaned.split(/\s+/)

    // Determine intent type
    let intentType: IntentType = "generic"
    let confidence = 0

    for (const [type, pattern] of Object.entries(this.intentPatterns) as [IntentType, IntentPattern][]) {
      let matches = 0
      for (const keyword of pattern.keywords) {
        if (cleaned.includes(keyword)) {
          matches++
        }
      }

      if (pattern.keywords.length > 0) {
        const score = (matches / pattern.keywords.length) * pattern.priority
        if (score > confidence) {
          confidence = score
          intentType = type
        }
      }
    }

    // Extract entities
    const entities = this.extractEntities(cleaned)

    // Categorize query
    const category = this.categorizeQuery(cleaned)

    // Extract keywords
    const keywords = this.extractKeywords(words)

    return {
      query: cleaned,
      type: intentType,
      confidence: Math.min(confidence + 0.3, 1), // Boost confidence slightly
      entities,
      category,
      keywords,
    }
  }

  private extractEntities(query: string): ExtractedEntities {
    // Simple entity extraction (can be enhanced with NLP)
    const entities: ExtractedEntities = {
      people: [],
      places: [],
      organizations: [],
      topics: [],
      actions: [],
    }

    // Extract topics based on category keywords
    for (const [category, keywords] of Object.entries(this.categories)) {
      for (const keyword of keywords) {
        if (query.includes(keyword)) {
          entities.topics.push(category)
          break
        }
      }
    }

    return entities
  }

  private categorizeQuery(query: string): string {
    for (const [category, keywords] of Object.entries(this.categories)) {
      for (const keyword of keywords) {
        if (query.includes(keyword)) {
          return category
        }
      }
    }
    return "general"
  }

  private extractKeywords(words: string[]): string[] {
    // Filter out common stop words
    const stopWords = ["و", "في", "من", "على", "إلى", "عن", "the", "a", "an", "is", "are", "of", "to", "in"]
    return words.filter((word) => word.length > 2 && !stopWords.includes(word))
  }
}

export const intentAnalyzer = new IntentAnalyzer()

// ============================================
// SEARCH RESULT TYPES
// ============================================

export interface SearchResult {
  id: string
  title: string
  description: string
  url: string
  source: "local" | "network" | "web2-gateway" | "app-store"
  type: "app" | "content" | "user" | "service"
  author?: {
    id: string
    name: string
    reputation: number
    flow: number
  }
  metadata: {
    category: string
    tags: string[]
    createdAt: number
    updatedAt: number
  }
  relevanceScore: number
  reputationScore: number
  flowScore: number
  finalScore: number
  trustScore: number
  warnings?: string[]
}

export interface SearchOptions {
  searchNetwork?: boolean
  includeWeb2?: boolean
  maxResults?: number
  minReputation?: number
  minFlow?: number
  category?: string
  userValues?: Record<string, boolean>
}

export interface SearchResponse {
  results: SearchResult[]
  intent: Intent
  sources: {
    local: number
    network: number
    web2: number
    apps: number
  }
  totalResults: number
  searchTime: number
  privacyNote: string
  timestamp: number
}

// ============================================
// VALUE ENGINE (SVP)
// ============================================

export type ViolationSeverity = "warning" | "moderate" | "critical"

export interface ContentViolation {
  type: string
  severity: ViolationSeverity
  message: string
  details?: string
}

export interface ContentAnalysisResult {
  isValid: boolean
  violations: ContentViolation[]
  score: number
  recommendations: string[]
  processedAt: number
}

class ValueEngine {
  private hateSpeechPatterns: string[] = [
    "كراهية",
    "عنصرية",
    "تمييز",
    "إرهاب",
    "تطرف",
    "hate",
    "racism",
    "discrimination",
    "terrorism",
    "extremism",
  ]

  private explicitPatterns: string[] = [
    "إباحية",
    "جنسي",
    "عنف",
    "قتل",
    "تعذيب",
    "porn",
    "explicit",
    "violence",
    "gore",
    "torture",
  ]

  private spamPatterns: string[] = [
    "اشترك الآن",
    "فرصة ذهبية",
    "ربح مضمون",
    "مجاني 100%",
    "click here",
    "free money",
    "guaranteed profit",
    "act now",
  ]

  private phishingPatterns: string[] = [
    "تحقق من حسابك",
    "كلمة المرور",
    "بيانات البنك",
    "verify account",
    "password reset",
    "bank details",
    "urgent action",
  ]

  async analyzeContent(content: string): Promise<ContentAnalysisResult> {
    const violations: ContentViolation[] = []
    let score = 100
    const recommendations: string[] = []
    const lowerContent = content.toLowerCase()

    // Check for hate speech
    for (const pattern of this.hateSpeechPatterns) {
      if (lowerContent.includes(pattern)) {
        violations.push({
          type: "hate-speech",
          severity: "critical",
          message: "محتوى يحتوي على خطاب كراهية",
          details: `تم اكتشاف: ${pattern}`,
        })
        score -= 40
        break
      }
    }

    // Check for explicit content
    for (const pattern of this.explicitPatterns) {
      if (lowerContent.includes(pattern)) {
        violations.push({
          type: "explicit-content",
          severity: "critical",
          message: "محتوى غير لائق",
          details: `تم اكتشاف محتوى صريح`,
        })
        score -= 35
        break
      }
    }

    // Check for spam
    for (const pattern of this.spamPatterns) {
      if (lowerContent.includes(pattern)) {
        violations.push({
          type: "spam",
          severity: "moderate",
          message: "يبدو أن المحتوى سبام",
          details: `أنماط سبام مكتشفة`,
        })
        score -= 20
        break
      }
    }

    // Check for phishing
    for (const pattern of this.phishingPatterns) {
      if (lowerContent.includes(pattern)) {
        violations.push({
          type: "phishing",
          severity: "critical",
          message: "احتمال محاولة احتيال",
          details: `تحذير: قد يكون هذا المحتوى محاولة تصيد`,
        })
        score -= 45
        break
      }
    }

    // Check content length (potential spam indicator)
    if (content.length > 10000) {
      violations.push({
        type: "excessive-length",
        severity: "warning",
        message: "محتوى طويل جداً",
      })
      score -= 5
    }

    // Add recommendations based on violations
    if (violations.some((v) => v.type === "spam")) {
      recommendations.push("تجنب استخدام عبارات ترويجية مبالغ فيها")
    }
    if (violations.some((v) => v.severity === "critical")) {
      recommendations.push("يرجى مراجعة سياسة المحتوى في StarNet")
    }

    return {
      isValid: violations.filter((v) => v.severity === "critical").length === 0,
      violations,
      score: Math.max(0, score),
      recommendations,
      processedAt: Date.now(),
    }
  }

  async filterResults(results: SearchResult[]): Promise<SearchResult[]> {
    const filtered: SearchResult[] = []

    for (const result of results) {
      const analysis = await this.analyzeContent(result.title + " " + result.description)

      if (analysis.isValid) {
        if (analysis.violations.length > 0) {
          result.warnings = analysis.violations.map((v) => v.message)
        }
        filtered.push(result)
      }
    }

    return filtered
  }

  getContentScore(content: string): number {
    // Quick scoring without full analysis
    let score = 100
    const lower = content.toLowerCase()

    for (const pattern of [...this.hateSpeechPatterns, ...this.explicitPatterns]) {
      if (lower.includes(pattern)) {
        score -= 25
      }
    }

    return Math.max(0, score)
  }
}

export const valueEngine = new ValueEngine()

// ============================================
// WEB2 BRIDGE (SECURE GATEWAY)
// ============================================

export interface SiteAnalysis {
  url: string
  threatLevel: number
  trackers: number
  ads: number
  malware: boolean
  phishing: boolean
  details: string[]
  safeToVisit: boolean
}

export interface Web2VisitResult {
  url: string
  blocked: {
    trackers: number
    ads: number
    scripts: number
  }
  warnings: string[]
  safeMode: boolean
  timestamp: number
}

class Web2Bridge {
  private knownTrackers: string[] = [
    "google-analytics",
    "facebook.com/tr",
    "doubleclick.net",
    "analytics",
    "tracking",
    "pixel",
    "beacon",
  ]

  private knownMalware: string[] = ["malware-domain.com", "phishing-site.net"]

  private adPatterns: string[] = ["googlesyndication", "adservice", "advertising", "banner", "popup", "interstitial"]

  async analyzeSite(url: string): Promise<SiteAnalysis> {
    const analysis: SiteAnalysis = {
      url,
      threatLevel: 0,
      trackers: 0,
      ads: 0,
      malware: false,
      phishing: false,
      details: [],
      safeToVisit: true,
    }

    const lowerUrl = url.toLowerCase()

    // Check for known trackers
    for (const tracker of this.knownTrackers) {
      if (lowerUrl.includes(tracker)) {
        analysis.trackers++
        analysis.threatLevel += 1
        analysis.details.push(`متتبع معروف: ${tracker}`)
      }
    }

    // Check for malware domains
    for (const malware of this.knownMalware) {
      if (lowerUrl.includes(malware)) {
        analysis.malware = true
        analysis.threatLevel += 5
        analysis.details.push("موقع خطير معروف")
      }
    }

    // Check for phishing indicators
    if (this.detectPhishing(url)) {
      analysis.phishing = true
      analysis.threatLevel += 4
      analysis.details.push("احتمال موقع احتيال")
    }

    // Determine if safe to visit
    analysis.safeToVisit = analysis.threatLevel < 5 && !analysis.malware && !analysis.phishing

    return analysis
  }

  private detectPhishing(url: string): boolean {
    const suspiciousPatterns = [/login.*verify/i, /secure.*update/i, /account.*confirm/i, /bank.*password/i]

    return suspiciousPatterns.some((pattern) => pattern.test(url))
  }

  async visitSafely(url: string): Promise<Web2VisitResult> {
    const analysis = await this.analyzeSite(url)
    const warnings: string[] = []

    if (!analysis.safeToVisit) {
      throw new Error(`الموقع ${url} غير آمن للزيارة: ${analysis.details.join(", ")}`)
    }

    if (analysis.trackers > 0) {
      warnings.push(`تم حظر ${analysis.trackers} متتبع`)
    }

    if (analysis.threatLevel > 0) {
      warnings.push("يرجى الحذر - تم اكتشاف بعض المخاطر")
    }

    return {
      url,
      blocked: {
        trackers: analysis.trackers,
        ads: analysis.ads,
        scripts: 0,
      },
      warnings,
      safeMode: true,
      timestamp: Date.now(),
    }
  }

  async findAlternatives(web2Url: string): Promise<SearchResult[]> {
    // Search for StarNet alternatives to Web2 services
    const domain = new URL(web2Url).hostname
    const serviceName = domain.replace("www.", "").split(".")[0]

    // Return mock alternatives (in real implementation, would search network)
    return [
      {
        id: `alt-${Date.now()}`,
        title: `بديل StarNet لـ ${serviceName}`,
        description: `خدمة مشابهة آمنة ولامركزية`,
        url: `sgn://apps/${serviceName}-alternative`,
        source: "app-store",
        type: "app",
        author: {
          id: "starnet-team",
          name: "فريق StarNet",
          reputation: 100,
          flow: 10000,
        },
        metadata: {
          category: "alternatives",
          tags: ["بديل", "آمن", "لامركزي"],
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
        relevanceScore: 0.9,
        reputationScore: 1,
        flowScore: 1,
        finalScore: 0.95,
        trustScore: 1,
      },
    ]
  }
}

export const web2Bridge = new Web2Bridge()

// ============================================
// SMART SEARCH ENGINE
// ============================================

class SmartSearch {
  private localApps: SearchResult[] = [
    {
      id: "app-messaging",
      title: "مراسلة آمنة",
      description: "تطبيق مراسلة مشفر من طرف إلى طرف",
      url: "sgn://apps/secure-messaging",
      source: "local",
      type: "app",
      author: { id: "starnet", name: "StarNet Core", reputation: 100, flow: 50000 },
      metadata: {
        category: "communication",
        tags: ["مراسلة", "تشفير", "خصوصية"],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      relevanceScore: 0,
      reputationScore: 1,
      flowScore: 1,
      finalScore: 0,
      trustScore: 1,
    },
    {
      id: "app-storage",
      title: "تخزين مشفر",
      description: "تخزين ملفات موزع ومشفر",
      url: "sgn://apps/encrypted-storage",
      source: "local",
      type: "app",
      author: { id: "starnet", name: "StarNet Core", reputation: 100, flow: 50000 },
      metadata: {
        category: "storage",
        tags: ["تخزين", "ملفات", "تشفير"],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      relevanceScore: 0,
      reputationScore: 1,
      flowScore: 1,
      finalScore: 0,
      trustScore: 1,
    },
    {
      id: "app-blog",
      title: "مدونة لامركزية",
      description: "منصة تدوين بدون رقابة مركزية",
      url: "sgn://apps/decentralized-blog",
      source: "local",
      type: "app",
      author: { id: "community", name: "مجتمع StarNet", reputation: 85, flow: 15000 },
      metadata: {
        category: "content",
        tags: ["مدونة", "كتابة", "محتوى"],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      relevanceScore: 0,
      reputationScore: 0.85,
      flowScore: 0.3,
      finalScore: 0,
      trustScore: 0.9,
    },
    {
      id: "app-wallet",
      title: "محفظة التدفق",
      description: "إدارة رصيد التدفق والتحويلات",
      url: "sgn://apps/flow-wallet",
      source: "local",
      type: "app",
      author: { id: "starnet", name: "StarNet Core", reputation: 100, flow: 50000 },
      metadata: { category: "finance", tags: ["محفظة", "تدفق", "تحويل"], createdAt: Date.now(), updatedAt: Date.now() },
      relevanceScore: 0,
      reputationScore: 1,
      flowScore: 1,
      finalScore: 0,
      trustScore: 1,
    },
    {
      id: "app-governance",
      title: "حوكمة الشبكة",
      description: "المشاركة في قرارات الشبكة والتصويت",
      url: "sgn://apps/governance",
      source: "local",
      type: "app",
      author: { id: "starnet", name: "StarNet Core", reputation: 100, flow: 50000 },
      metadata: {
        category: "governance",
        tags: ["حوكمة", "تصويت", "قرارات"],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      relevanceScore: 0,
      reputationScore: 1,
      flowScore: 1,
      finalScore: 0,
      trustScore: 1,
    },
  ]

  async search(query: string, options: SearchOptions = {}): Promise<SearchResponse> {
    const startTime = Date.now()
    const intent = intentAnalyzer.analyzeQuery(query)

    // Search in parallel from different sources
    const [localResults, networkResults, web2Results] = await Promise.all([
      this.searchLocalApps(intent),
      options.searchNetwork !== false ? this.searchNetwork(intent) : [],
      options.includeWeb2 ? this.searchWeb2Gateway(intent) : [],
    ])

    // Merge all results
    let allResults = [...localResults, ...networkResults, ...web2Results]

    // Calculate scores and rank
    allResults = this.rankResults(allResults, intent, {
      relevanceWeight: 0.4,
      reputationWeight: 0.3,
      flowWeight: 0.3,
    })

    // Filter by values (SVP)
    allResults = await valueEngine.filterResults(allResults)

    // Apply additional filters
    if (options.minReputation) {
      allResults = allResults.filter((r) => (r.author?.reputation || 0) >= options.minReputation!)
    }
    if (options.minFlow) {
      allResults = allResults.filter((r) => (r.author?.flow || 0) >= options.minFlow!)
    }
    if (options.category) {
      allResults = allResults.filter((r) => r.metadata.category === options.category)
    }

    // Limit results
    const maxResults = options.maxResults || 20
    const finalResults = allResults.slice(0, maxResults)

    return {
      results: finalResults,
      intent,
      sources: {
        local: localResults.length,
        network: networkResults.length,
        web2: web2Results.length,
        apps: localResults.filter((r) => r.type === "app").length,
      },
      totalResults: allResults.length,
      searchTime: Date.now() - startTime,
      privacyNote: "بحثك لم يُسجّل ولم يُتتبع - StarNet يحمي خصوصيتك",
      timestamp: Date.now(),
    }
  }

  private async searchLocalApps(intent: Intent): Promise<SearchResult[]> {
    const results: SearchResult[] = []

    for (const app of this.localApps) {
      const relevance = this.calculateRelevance(intent, app)
      if (relevance > 0.1) {
        results.push({
          ...app,
          relevanceScore: relevance,
        })
      }
    }

    return results
  }

  private async searchNetwork(intent: Intent): Promise<SearchResult[]> {
    // Simulate network search (in real implementation, would query P2P network)
    await new Promise((resolve) => setTimeout(resolve, 100))

    // Return mock network results based on intent
    const networkResults: SearchResult[] = []

    if (intent.category === "security" || intent.keywords.some((k) => ["أمان", "حماية", "security"].includes(k))) {
      networkResults.push({
        id: `net-${Date.now()}-1`,
        title: "دليل الأمان الشامل",
        description: "كيف تحمي نفسك في الفضاء الرقمي",
        url: "sgn://content/security-guide",
        source: "network",
        type: "content",
        author: { id: "security-expert", name: "خبير أمني", reputation: 92, flow: 8500 },
        metadata: {
          category: "security",
          tags: ["أمان", "دليل", "حماية"],
          createdAt: Date.now() - 86400000,
          updatedAt: Date.now(),
        },
        relevanceScore: 0.85,
        reputationScore: 0.92,
        flowScore: 0.17,
        finalScore: 0,
        trustScore: 0.95,
      })
    }

    return networkResults
  }

  private async searchWeb2Gateway(intent: Intent): Promise<SearchResult[]> {
    // Simulate Web2 gateway search with safety warnings
    await new Promise((resolve) => setTimeout(resolve, 150))

    return [
      {
        id: `web2-${Date.now()}`,
        title: `نتائج الويب التقليدي: ${intent.query}`,
        description: "نتائج من الويب التقليدي - تم تصفيتها وحمايتك",
        url: `https://search.starnet.local/?q=${encodeURIComponent(intent.query)}`,
        source: "web2-gateway",
        type: "content",
        metadata: { category: "web2", tags: ["ويب تقليدي"], createdAt: Date.now(), updatedAt: Date.now() },
        relevanceScore: 0.5,
        reputationScore: 0.5,
        flowScore: 0,
        finalScore: 0.3,
        trustScore: 0.5,
        warnings: ["هذا محتوى من الويب التقليدي - كن حذراً"],
      },
    ]
  }

  private calculateRelevance(intent: Intent, result: SearchResult): number {
    let score = 0
    const searchTerms = intent.keywords.join(" ").toLowerCase()
    const resultText = (result.title + " " + result.description + " " + result.metadata.tags.join(" ")).toLowerCase()

    // Keyword matching
    for (const keyword of intent.keywords) {
      if (resultText.includes(keyword.toLowerCase())) {
        score += 0.2
      }
    }

    // Category matching
    if (result.metadata.category === intent.category) {
      score += 0.3
    }

    // Intent type matching
    if (intent.type === "navigational" && result.type === "app") {
      score += 0.2
    }
    if (intent.type === "informational" && result.type === "content") {
      score += 0.2
    }

    return Math.min(score, 1)
  }

  private rankResults(
    results: SearchResult[],
    intent: Intent,
    weights: { relevanceWeight: number; reputationWeight: number; flowWeight: number },
  ): SearchResult[] {
    return results
      .map((result) => {
        const normalizedFlow = Math.min((result.author?.flow || 0) / 50000, 1)
        const normalizedReputation = (result.author?.reputation || 50) / 100

        result.finalScore =
          result.relevanceScore * weights.relevanceWeight +
          normalizedReputation * weights.reputationWeight +
          normalizedFlow * weights.flowWeight

        return result
      })
      .sort((a, b) => b.finalScore - a.finalScore)
  }
}

export const smartSearch = new SmartSearch()

export const search = {
  performSearch: (query: string, options?: SearchOptions) => smartSearch.search(query, options),
}
