/**
 * Value Engine - StarNet Value Protocol (SVP)
 * Content analysis, filtering, and value enforcement
 */

// Types
export type ValueCategory = "privacy" | "honesty" | "respect" | "security" | "transparency" | "authenticity"

export type ViolationType =
  | "hate_speech"
  | "harassment"
  | "misinformation"
  | "privacy_breach"
  | "malicious_content"
  | "spam"
  | "explicit_content"
  | "hidden_advertising"
  | "manipulation"

export interface ContentAnalysis {
  isValid: boolean
  violations: ViolationDetail[]
  score: number // 0-100
  recommendations: string[]
  categories: ValueCategory[]
  confidence: number
}

export interface ViolationDetail {
  type: ViolationType
  severity: "low" | "medium" | "high" | "critical"
  message: string
  evidence?: string
  suggestion?: string
}

export interface ValueCheck {
  category: ValueCategory
  passed: boolean
  details: string
  score: number
}

// Patterns for detection
const HATE_SPEECH_PATTERNS = [/كراهية|عنصرية|تمييز|اضطهاد/gi, /hate|racist|discrimination|persecution/gi]

const HARASSMENT_PATTERNS = [/تهديد|إهانة|سب|شتم|تنمر/gi, /threat|insult|bully|harass/gi]

const SPAM_PATTERNS = [
  /اربح.*مجان|فرصة.*العمر|اضغط.*هنا.*الآن/gi,
  /win.*free|once.*lifetime|click.*here.*now/gi,
  /(.)\1{5,}/g, // Repeated characters
]

const MALICIOUS_PATTERNS = [
  /hack|exploit|attack|malware|virus|trojan/gi,
  /اختراق|هجوم|فيروس/gi,
  /<script.*>|javascript:|data:text\/html/gi,
]

const EXPLICIT_PATTERNS = [
  // Intentionally minimal - real implementation would use ML
]

const MISINFORMATION_INDICATORS = [
  "مؤكد 100%",
  "العلماء يخفون",
  "الحقيقة التي لا يريدونك",
  "proven 100%",
  "scientists hide",
  "truth they don't want",
]

class ValueEngineClass {
  private values: ValueCategory[] = ["privacy", "honesty", "respect", "security", "transparency", "authenticity"]
  private userPreferences: Map<string, Record<string, boolean>> = new Map()

  /**
   * Analyze content for value violations
   */
  async analyzeContent(content: string): Promise<ContentAnalysis> {
    const violations: ViolationDetail[] = []
    let score = 100

    // Check for hate speech
    for (const pattern of HATE_SPEECH_PATTERNS) {
      if (pattern.test(content)) {
        violations.push({
          type: "hate_speech",
          severity: "critical",
          message: "محتوى يحتوي على خطاب كراهية",
          suggestion: "يرجى إعادة صياغة المحتوى بشكل محترم",
        })
        score -= 50
        break
      }
    }

    // Check for harassment
    for (const pattern of HARASSMENT_PATTERNS) {
      if (pattern.test(content)) {
        violations.push({
          type: "harassment",
          severity: "high",
          message: "محتوى يحتوي على تنمر أو إهانة",
          suggestion: "تواصل بطريقة بناءة ومحترمة",
        })
        score -= 30
        break
      }
    }

    // Check for spam
    for (const pattern of SPAM_PATTERNS) {
      if (pattern.test(content)) {
        violations.push({
          type: "spam",
          severity: "medium",
          message: "محتوى يبدو كرسالة غير مرغوب فيها",
          suggestion: "قدم محتوى ذو قيمة حقيقية",
        })
        score -= 20
        break
      }
    }

    // Check for malicious content
    for (const pattern of MALICIOUS_PATTERNS) {
      if (pattern.test(content)) {
        violations.push({
          type: "malicious_content",
          severity: "critical",
          message: "محتوى قد يكون ضار أو خطير",
          suggestion: "المحتوى الضار ممنوع في شبكة StarNet",
        })
        score -= 50
        break
      }
    }

    // Check for misinformation indicators
    for (const indicator of MISINFORMATION_INDICATORS) {
      if (content.toLowerCase().includes(indicator.toLowerCase())) {
        violations.push({
          type: "misinformation",
          severity: "medium",
          message: "محتوى قد يحتوي على معلومات مضللة",
          suggestion: "تحقق من المصادر قبل نشر المعلومات",
        })
        score -= 15
        break
      }
    }

    // Content length check
    if (content.length > 50000) {
      violations.push({
        type: "spam",
        severity: "low",
        message: "المحتوى طويل جداً",
        suggestion: "حاول تقصير المحتوى للتركيز على النقاط الأساسية",
      })
      score -= 10
    }

    // Generate recommendations
    const recommendations: string[] = []
    if (violations.length > 0) {
      recommendations.push("راجع المحتوى قبل النشر")
      if (violations.some((v) => v.severity === "critical")) {
        recommendations.push("هذا المحتوى غير مسموح به في شبكة StarNet")
      }
    }

    // Determine affected categories
    const categories: ValueCategory[] = []
    if (violations.some((v) => v.type === "hate_speech" || v.type === "harassment")) {
      categories.push("respect")
    }
    if (violations.some((v) => v.type === "misinformation")) {
      categories.push("honesty", "authenticity")
    }
    if (violations.some((v) => v.type === "malicious_content")) {
      categories.push("security")
    }
    if (violations.some((v) => v.type === "privacy_breach")) {
      categories.push("privacy")
    }

    return {
      isValid: violations.filter((v) => v.severity === "critical" || v.severity === "high").length === 0,
      violations,
      score: Math.max(0, score),
      recommendations,
      categories,
      confidence: 0.8, // In real implementation, this would come from ML model
    }
  }

  /**
   * Check if content passes specific value categories
   */
  async checkValues(content: string, acceptedValues: Record<string, boolean>): Promise<ValueCheck[]> {
    const analysis = await this.analyzeContent(content)

    return this.values.map((category) => {
      const isAccepted = acceptedValues[category] !== false
      const categoryViolations = analysis.violations.filter((v) => {
        switch (category) {
          case "respect":
            return v.type === "hate_speech" || v.type === "harassment"
          case "honesty":
            return v.type === "misinformation"
          case "security":
            return v.type === "malicious_content"
          case "privacy":
            return v.type === "privacy_breach"
          default:
            return false
        }
      })

      const passed = isAccepted && categoryViolations.length === 0
      const score = categoryViolations.length === 0 ? 100 : 100 - categoryViolations.length * 25

      return {
        category,
        passed,
        details: passed ? "متوافق مع القيم" : `${categoryViolations.length} انتهاك`,
        score: Math.max(0, score),
      }
    })
  }

  /**
   * Quick check if content is safe
   */
  async isSafe(content: string): Promise<boolean> {
    const analysis = await this.analyzeContent(content)
    return analysis.isValid && analysis.score >= 50
  }

  /**
   * Filter array of contents
   */
  async filterContents<T extends { content: string }>(items: T[]): Promise<T[]> {
    const results: T[] = []

    for (const item of items) {
      if (await this.isSafe(item.content)) {
        results.push(item)
      }
    }

    return results
  }

  /**
   * Get value score for a user based on their content history
   */
  calculateValueScore(analyses: ContentAnalysis[]): number {
    if (analyses.length === 0) return 100

    const totalScore = analyses.reduce((sum, a) => sum + a.score, 0)
    return Math.round(totalScore / analyses.length)
  }

  /**
   * Set user value preferences
   */
  setUserPreferences(userId: string, preferences: Record<string, boolean>): void {
    this.userPreferences.set(userId, preferences)
  }

  /**
   * Get user value preferences
   */
  getUserPreferences(userId: string): Record<string, boolean> | undefined {
    return this.userPreferences.get(userId)
  }

  /**
   * Get all value categories
   */
  getValueCategories(): ValueCategory[] {
    return [...this.values]
  }

  /**
   * Get severity weight for scoring
   */
  getSeverityWeight(severity: ViolationDetail["severity"]): number {
    switch (severity) {
      case "critical":
        return 50
      case "high":
        return 30
      case "medium":
        return 15
      case "low":
        return 5
      default:
        return 0
    }
  }
}

// Singleton instance
export const valueEngine = new ValueEngineClass()
