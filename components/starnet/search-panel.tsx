"use client"

import type React from "react"

import { useState, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Search, X, Globe, Shield, Zap, ExternalLink, AlertTriangle, Clock, Star, Sparkles } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { smartSearch, type SearchResult, type SearchResponse, type Intent } from "@/lib/starnet/search"

interface SearchPanelProps {
  isOpen: boolean
  onClose: () => void
}

export default function SearchPanel({ isOpen, onClose }: SearchPanelProps) {
  const [query, setQuery] = useState("")
  const [isSearching, setIsSearching] = useState(false)
  const [searchResponse, setSearchResponse] = useState<SearchResponse | null>(null)
  const [includeWeb2, setIncludeWeb2] = useState(false)

  const handleSearch = useCallback(async () => {
    if (!query.trim()) return

    setIsSearching(true)
    try {
      const response = await smartSearch.search(query, {
        searchNetwork: true,
        includeWeb2,
        maxResults: 15,
      })
      setSearchResponse(response)
    } catch (error) {
      console.error("Search failed:", error)
    } finally {
      setIsSearching(false)
    }
  }, [query, includeWeb2])

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch()
    }
  }

  const getIntentIcon = (intent: Intent) => {
    switch (intent.type) {
      case "navigational":
        return <Globe className="w-4 h-4" />
      case "informational":
        return <Search className="w-4 h-4" />
      case "transactional":
        return <Zap className="w-4 h-4" />
      default:
        return <Sparkles className="w-4 h-4" />
    }
  }

  const getSourceColor = (source: SearchResult["source"]) => {
    switch (source) {
      case "local":
        return "text-emerald-400 bg-emerald-400/10 border-emerald-400/20"
      case "network":
        return "text-blue-400 bg-blue-400/10 border-blue-400/20"
      case "web2-gateway":
        return "text-amber-400 bg-amber-400/10 border-amber-400/20"
      case "app-store":
        return "text-violet-400 bg-violet-400/10 border-violet-400/20"
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-[#0d0d1a]/95 backdrop-blur-xl"
        >
          <div className="max-w-3xl mx-auto px-4 py-8">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600/20 to-purple-600/20 border border-violet-500/20 flex items-center justify-center">
                  <Search className="w-5 h-5 text-violet-400" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-white">البحث الذكي</h2>
                  <p className="text-xs text-[#55557a] font-mono">Smart Search Engine</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="w-10 h-10 rounded-xl bg-[#16162a] border border-[#2d2d5a] flex items-center justify-center hover:bg-[#1f1f3a] transition-colors"
              >
                <X className="w-5 h-5 text-[#8888aa]" />
              </button>
            </div>

            {/* Search Input */}
            <div className="relative mb-6">
              <Input
                type="text"
                placeholder="ابحث عن تطبيقات، محتوى، أو خدمات..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyPress={handleKeyPress}
                className="h-14 pr-4 pl-28 text-right bg-[#16162a] border-[#2d2d5a] text-white placeholder:text-[#55557a] rounded-xl focus:border-violet-500 focus:ring-violet-500/20 text-lg"
                dir="rtl"
              />
              <div className="absolute left-2 top-1/2 -translate-y-1/2 flex items-center gap-2">
                <Button
                  onClick={handleSearch}
                  disabled={isSearching || !query.trim()}
                  className="h-10 px-4 bg-violet-600 hover:bg-violet-500 text-white rounded-lg"
                >
                  {isSearching ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>

            {/* Options */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeWeb2}
                    onChange={(e) => setIncludeWeb2(e.target.checked)}
                    className="w-4 h-4 rounded bg-[#16162a] border-[#2d2d5a] text-violet-600 focus:ring-violet-500/20"
                  />
                  <span className="text-sm text-[#8888aa]">تضمين الويب التقليدي</span>
                  {includeWeb2 && <AlertTriangle className="w-4 h-4 text-amber-400" />}
                </label>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#55557a]">
                <Shield className="w-4 h-4 text-emerald-400" />
                <span>بحث خاص - لا تتبع</span>
              </div>
            </div>

            {/* Results */}
            {searchResponse && (
              <div className="space-y-4">
                {/* Intent Analysis */}
                <div className="p-4 rounded-xl bg-[#16162a] border border-[#2d2d5a]">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {getIntentIcon(searchResponse.intent)}
                      <div>
                        <p className="text-sm text-white">
                          نوع البحث: <span className="text-violet-400">{searchResponse.intent.type}</span>
                        </p>
                        <p className="text-xs text-[#55557a]">
                          التصنيف: {searchResponse.intent.category} | الثقة:{" "}
                          {Math.round(searchResponse.intent.confidence * 100)}%
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#55557a]">
                      <Clock className="w-3 h-3" />
                      <span>{searchResponse.searchTime}ms</span>
                    </div>
                  </div>
                </div>

                {/* Sources Summary */}
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { label: "محلي", count: searchResponse.sources.local, color: "emerald" },
                    { label: "شبكة", count: searchResponse.sources.network, color: "blue" },
                    { label: "ويب", count: searchResponse.sources.web2, color: "amber" },
                    { label: "تطبيقات", count: searchResponse.sources.apps, color: "violet" },
                  ].map((source) => (
                    <div
                      key={source.label}
                      className={`p-3 rounded-lg bg-${source.color}-400/10 border border-${source.color}-400/20 text-center`}
                    >
                      <p className={`text-lg font-bold text-${source.color}-400`}>{source.count}</p>
                      <p className="text-[10px] text-[#8888aa]">{source.label}</p>
                    </div>
                  ))}
                </div>

                {/* Results List */}
                <div className="space-y-2 max-h-[400px] overflow-y-auto">
                  {searchResponse.results.map((result) => (
                    <motion.div
                      key={result.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-4 rounded-xl bg-[#16162a] border border-[#2d2d5a] hover:border-[#3d3d7a] transition-colors cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold text-white">{result.title}</h3>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full border ${getSourceColor(result.source)}`}
                            >
                              {result.source === "local"
                                ? "محلي"
                                : result.source === "network"
                                  ? "شبكة"
                                  : result.source === "web2-gateway"
                                    ? "ويب"
                                    : "متجر"}
                            </span>
                          </div>
                          <p className="text-sm text-[#8888aa] mb-2">{result.description}</p>

                          {result.author && (
                            <div className="flex items-center gap-4 text-xs text-[#55557a]">
                              <span className="flex items-center gap-1">
                                <Star className="w-3 h-3 text-amber-400" />
                                {result.author.reputation}
                              </span>
                              <span className="flex items-center gap-1">
                                <Zap className="w-3 h-3 text-violet-400" />
                                {result.author.flow}
                              </span>
                            </div>
                          )}

                          {result.warnings && result.warnings.length > 0 && (
                            <div className="mt-2 flex items-center gap-2 text-xs text-amber-400">
                              <AlertTriangle className="w-3 h-3" />
                              <span>{result.warnings[0]}</span>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-col items-end gap-2">
                          <div className="text-xs text-[#55557a] font-mono">{Math.round(result.finalScore * 100)}%</div>
                          <ExternalLink className="w-4 h-4 text-[#55557a]" />
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* Privacy Note */}
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center">
                  <p className="text-xs text-emerald-400">{searchResponse.privacyNote}</p>
                </div>
              </div>
            )}

            {/* Empty State */}
            {!searchResponse && !isSearching && (
              <div className="text-center py-12">
                <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-[#16162a] border border-[#2d2d5a] flex items-center justify-center">
                  <Search className="w-10 h-10 text-[#3d3d6b]" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">ابحث في StarNet</h3>
                <p className="text-sm text-[#55557a]">ابحث عن تطبيقات، محتوى، أو خدمات بأمان وخصوصية تامة</p>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
