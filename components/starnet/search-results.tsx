"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Search, Shield, Star, Zap, Globe, AlertTriangle, ExternalLink, Users } from "lucide-react"
import type { LiquidIdentityData } from "@/lib/starnet/core"
import { smartSearch, type SearchResult, type SearchResponse } from "@/lib/starnet/search/smart-search"

interface SearchResultsProps {
  query: string
  identity: LiquidIdentityData
  onNavigate?: (url: string) => void
}

export default function SearchResults({ query, identity, onNavigate }: SearchResultsProps) {
  const [response, setResponse] = useState<SearchResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const performSearch = async () => {
      setIsLoading(true)
      try {
        const searchResponse = await smartSearch.search(query, {
          searchLocal: true,
          searchNetwork: true,
          includeWeb2: false,
          maxResults: 20,
        })
        setResponse(searchResponse)
      } catch (error) {
        console.error("Search error:", error)
        setResponse(null)
      } finally {
        setIsLoading(false)
      }
    }

    if (query) {
      performSearch()
    }
  }, [query])

  const handleResultClick = (result: SearchResult) => {
    if (onNavigate) {
      onNavigate(result.url)
    }
  }

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
            className="w-16 h-16 mx-auto mb-4 rounded-full border-2 border-teal-500 border-t-transparent"
          />
          <p className="text-slate-400">جاري البحث في الشبكة...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-full p-4 md:p-6 bg-[#080c14]">
      <div className="max-w-4xl mx-auto">
        {/* Search Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-4">
            <Search className="w-5 md:w-6 h-5 md:h-6 text-slate-500" />
            <h2 className="text-lg md:text-xl font-semibold text-white">نتائج البحث</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2 md:gap-4 text-sm">
            <p className="text-slate-400">
              عُثر على {response?.results.length || 0} نتيجة لـ{" "}
              <span className="text-teal-400 font-medium">"{query}"</span>
            </p>
            {response && (
              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span>محلي: {response.sources.local}</span>
                <span>الشبكة: {response.sources.network}</span>
                <span>{Math.round(response.processingTime)}ms</span>
              </div>
            )}
          </div>

          {/* Query Analysis */}
          {response?.query && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="px-2 py-1 rounded text-xs bg-teal-500/10 text-teal-400 border border-teal-500/20">
                {response.query.intent === "informational"
                  ? "معلوماتي"
                  : response.query.intent === "navigational"
                    ? "تنقلي"
                    : response.query.intent === "social"
                      ? "اجتماعي"
                      : response.query.intent === "commercial"
                        ? "تجاري"
                        : "عام"}
              </span>
              <span className="px-2 py-1 rounded text-xs bg-slate-500/10 text-slate-400 border border-slate-500/20">
                {response.query.category}
              </span>
            </div>
          )}
        </div>

        {/* Privacy Note */}
        {response?.privacyNote && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20 mb-4">
            <Shield className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <p className="text-xs text-emerald-400">{response.privacyNote}</p>
          </div>
        )}

        {/* Results */}
        <div className="space-y-3">
          {response?.results.map((result, index) => (
            <motion.div
              key={result.id || index}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              onClick={() => handleResultClick(result)}
              className="p-4 md:p-5 rounded-xl bg-[#0d1117] border border-[#1e293b] hover:border-teal-500/50 transition-all cursor-pointer group"
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-base md:text-lg font-medium text-white group-hover:text-teal-400 transition-colors truncate">
                      {result.title}
                    </h3>
                    {result.source === "web2-gateway" && (
                      <ExternalLink className="w-4 h-4 text-slate-500 flex-shrink-0" />
                    )}
                  </div>
                  <p className="text-sm text-slate-400 line-clamp-2">{result.description}</p>
                  <p className="text-xs text-slate-600 mt-1 truncate">{result.url}</p>
                </div>
                <div className="flex-shrink-0">
                  {result.source === "local" || result.source === "network" ? (
                    <Shield className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-amber-400" />
                  )}
                </div>
              </div>

              {/* Warnings */}
              {result.warnings && result.warnings.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-3">
                  {result.warnings.map((warning, i) => (
                    <span key={i} className="px-2 py-1 rounded text-xs bg-amber-500/10 text-amber-400">
                      {warning}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 md:gap-4 text-xs text-slate-500">
                {result.author && (
                  <>
                    <div className="flex items-center gap-1.5">
                      <Star className="w-3.5 h-3.5 text-amber-400" />
                      <span>{result.author.reputation}/100</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-teal-400" />
                      <span>{result.author.flow} تدفق</span>
                    </div>
                  </>
                )}
                {result.metadata?.users && (
                  <div className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-blue-400" />
                    <span>{result.metadata.users as number} مستخدم</span>
                  </div>
                )}
                <span className="text-slate-600">
                  {result.source === "local" ? "محلي" : result.source === "network" ? "الشبكة" : "ويب"}
                </span>
              </div>
            </motion.div>
          ))}

          {(!response || response.results.length === 0) && (
            <div className="text-center py-12">
              <Globe className="w-16 h-16 text-[#1e293b] mx-auto mb-4" />
              <p className="text-slate-400">لا توجد نتائج لهذا البحث</p>
              <p className="text-xs text-slate-600 mt-2">جرب كلمات بحث مختلفة أو تحقق من الإملاء</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
