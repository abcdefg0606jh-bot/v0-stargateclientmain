"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Shield, AlertTriangle, Globe, Lock, Unlock, Eye, EyeOff, RefreshCw, Zap, X, Check } from "lucide-react"
import { web2Bridge, type SiteAnalysis, type BridgeResult } from "@/lib/starnet/bridge/web2-bridge"
import type { LiquidIdentityData } from "@/lib/starnet/core"

interface Web2ViewerProps {
  initialUrl: string
  identity: LiquidIdentityData
  onNavigate?: (url: string) => void
}

export function Web2Viewer({ initialUrl, identity, onNavigate }: Web2ViewerProps) {
  const [url, setUrl] = useState(initialUrl)
  const [urlInput, setUrlInput] = useState(initialUrl)
  const [analysis, setAnalysis] = useState<SiteAnalysis | null>(null)
  const [bridgeResult, setBridgeResult] = useState<BridgeResult | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [showAnalysis, setShowAnalysis] = useState(true)
  const [options, setOptions] = useState({
    removeTrackers: true,
    blockAds: true,
    blockCookies: true,
    anonymize: true,
  })

  useEffect(() => {
    if (initialUrl) {
      handleVisit(initialUrl)
    }
  }, [initialUrl])

  const handleVisit = async (targetUrl: string) => {
    if (!targetUrl || !targetUrl.startsWith("http")) {
      return
    }

    setIsLoading(true)
    setUrl(targetUrl)

    try {
      // First analyze the site
      const siteAnalysis = await web2Bridge.analyzeSite(targetUrl)
      setAnalysis(siteAnalysis)

      // If threat level is acceptable, visit through bridge
      if (siteAnalysis.threatLevel < 9) {
        const result = await web2Bridge.visit(targetUrl, options)
        setBridgeResult(result)
      }
    } catch (error) {
      console.error("[Web2Viewer] Error:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    let processedUrl = urlInput
    if (!processedUrl.startsWith("http")) {
      processedUrl = `https://${processedUrl}`
    }
    handleVisit(processedUrl)
  }

  const getThreatColor = (level: number) => {
    if (level <= 3) return "text-emerald-400"
    if (level <= 6) return "text-amber-400"
    return "text-red-400"
  }

  const getThreatBg = (level: number) => {
    if (level <= 3) return "bg-emerald-500/10 border-emerald-500/20"
    if (level <= 6) return "bg-amber-500/10 border-amber-500/20"
    return "bg-red-500/10 border-red-500/20"
  }

  return (
    <div className="min-h-full bg-[#080c14] flex flex-col">
      {/* URL Bar */}
      <div className="p-3 bg-[#0a0f18] border-b border-[#1e293b]">
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-lg bg-[#0d1117] border border-[#1e293b]">
            <Globe className="w-4 h-4 text-slate-500" />
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="أدخل عنوان الموقع..."
              className="flex-1 bg-transparent text-sm text-slate-200 placeholder-slate-600 outline-none"
              dir="ltr"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="px-4 py-2 rounded-lg bg-gradient-to-r from-teal-600 to-cyan-600 text-white text-sm font-medium hover:from-teal-500 hover:to-cyan-500 transition-all disabled:opacity-50"
          >
            {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : "زيارة"}
          </button>
        </form>

        {/* Protection Options */}
        <div className="flex flex-wrap items-center gap-2 mt-2">
          {[
            { key: "removeTrackers", label: "حظر المتتبعين", icon: Eye },
            { key: "blockAds", label: "حظر الإعلانات", icon: X },
            { key: "blockCookies", label: "حظر الكوكيز", icon: Lock },
            { key: "anonymize", label: "إخفاء الهوية", icon: EyeOff },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setOptions((prev) => ({ ...prev, [key]: !prev[key as keyof typeof prev] }))}
              className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-all ${
                options[key as keyof typeof options]
                  ? "bg-teal-500/10 text-teal-400 border border-teal-500/30"
                  : "bg-[#0d1117] text-slate-500 border border-[#1e293b]"
              }`}
            >
              <Icon className="w-3 h-3" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-auto">
        {!url && !analysis && (
          <div className="flex flex-col items-center justify-center h-full p-8">
            <div className="w-20 h-20 rounded-2xl bg-[#0d1117] border border-[#1e293b] flex items-center justify-center mb-6">
              <Globe className="w-10 h-10 text-teal-400" />
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">متصفح الويب الآمن</h2>
            <p className="text-slate-400 text-center max-w-md mb-6">
              تصفح الويب التقليدي بأمان مع حماية كاملة من التتبع والإعلانات
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { icon: Shield, label: "حماية كاملة", color: "#10b981" },
                { icon: Eye, label: "لا تتبع", color: "#14b8a6" },
                { icon: Lock, label: "تشفير", color: "#3b82f6" },
                { icon: Zap, label: "سرعة", color: "#f59e0b" },
              ].map(({ icon: Icon, label, color }) => (
                <div key={label} className="p-3 rounded-xl bg-[#0d1117] border border-[#1e293b] text-center">
                  <Icon className="w-6 h-6 mx-auto mb-2" style={{ color }} />
                  <span className="text-xs text-slate-400">{label}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {isLoading && (
          <div className="flex flex-col items-center justify-center h-64">
            <div className="w-12 h-12 rounded-full border-2 border-teal-500 border-t-transparent animate-spin mb-4" />
            <p className="text-slate-400">جارِ تحليل الموقع...</p>
          </div>
        )}

        {!isLoading && analysis && (
          <div className="p-4">
            {/* Threat Analysis */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-4 rounded-xl border mb-4 ${getThreatBg(analysis.threatLevel)}`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  {analysis.threatLevel <= 3 ? (
                    <Shield className="w-5 h-5 text-emerald-400" />
                  ) : analysis.threatLevel <= 6 ? (
                    <AlertTriangle className="w-5 h-5 text-amber-400" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-red-400" />
                  )}
                  <span className={`font-semibold ${getThreatColor(analysis.threatLevel)}`}>
                    مستوى التهديد: {analysis.threatLevel}/10
                  </span>
                </div>
                <button
                  onClick={() => setShowAnalysis(!showAnalysis)}
                  className="text-xs text-slate-400 hover:text-white transition-colors"
                >
                  {showAnalysis ? "إخفاء" : "عرض"} التفاصيل
                </button>
              </div>

              {showAnalysis && (
                <div className="space-y-3">
                  {/* HTTPS Status */}
                  <div className="flex items-center gap-2 text-sm">
                    {analysis.https ? (
                      <>
                        <Lock className="w-4 h-4 text-emerald-400" />
                        <span className="text-emerald-400">اتصال مشفر (HTTPS)</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="w-4 h-4 text-red-400" />
                        <span className="text-red-400">اتصال غير مشفر (HTTP)</span>
                      </>
                    )}
                  </div>

                  {/* Trackers */}
                  {analysis.trackers.length > 0 && (
                    <div>
                      <p className="text-sm text-slate-400 mb-2">المتتبعون ({analysis.trackers.length}):</p>
                      <div className="flex flex-wrap gap-2">
                        {analysis.trackers.map((tracker, i) => (
                          <span
                            key={i}
                            className={`px-2 py-1 rounded text-xs ${
                              tracker.severity === "high"
                                ? "bg-red-500/10 text-red-400"
                                : tracker.severity === "medium"
                                  ? "bg-amber-500/10 text-amber-400"
                                  : "bg-slate-500/10 text-slate-400"
                            }`}
                          >
                            {tracker.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Risks */}
                  {analysis.knownRisks.length > 0 && (
                    <div>
                      <p className="text-sm text-slate-400 mb-2">المخاطر:</p>
                      <ul className="space-y-1">
                        {analysis.knownRisks.map((risk, i) => (
                          <li key={i} className="flex items-center gap-2 text-sm text-amber-400">
                            <AlertTriangle className="w-3 h-3" />
                            {risk}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Recommendations */}
                  {analysis.recommendations.length > 0 && (
                    <div>
                      <p className="text-sm text-slate-400 mb-2">التوصيات:</p>
                      <ul className="space-y-1">
                        {analysis.recommendations.map((rec, i) => (
                          <li key={i} className="flex items-center gap-2 text-sm text-teal-400">
                            <Check className="w-3 h-3" />
                            {rec}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </motion.div>

            {/* StarNet Alternatives */}
            {analysis.alternatives.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="p-4 rounded-xl bg-teal-500/5 border border-teal-500/20 mb-4"
              >
                <h3 className="font-semibold text-teal-400 mb-3 flex items-center gap-2">
                  <Shield className="w-4 h-4" />
                  بدائل آمنة في StarNet
                </h3>
                <div className="space-y-2">
                  {analysis.alternatives.map((alt, i) => (
                    <button
                      key={i}
                      onClick={() => onNavigate?.(alt.url)}
                      className="w-full p-3 rounded-lg bg-[#0d1117] border border-[#1e293b] hover:border-teal-500/50 transition-all text-right"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-medium text-white">{alt.name}</h4>
                          <p className="text-xs text-slate-400">{alt.description}</p>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-teal-400">{alt.flow} Flow</span>
                          <span className="text-amber-400">★ {alt.rating}</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Bridge Result */}
            {bridgeResult && bridgeResult.success && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="rounded-xl bg-[#0d1117] border border-[#1e293b] overflow-hidden"
              >
                <div className="p-3 bg-[#0a0f18] border-b border-[#1e293b] flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm text-slate-400">
                    <Shield className="w-4 h-4 text-teal-400" />
                    <span>محتوى محمي</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="text-teal-400">{bridgeResult.blockedTrackers} متتبع محظور</span>
                    <span className="text-slate-500">{Math.round(bridgeResult.loadTime)}ms</span>
                  </div>
                </div>
                <div className="p-4">
                  <div
                    className="prose prose-invert prose-sm max-w-none"
                    dangerouslySetInnerHTML={{ __html: bridgeResult.content || "" }}
                  />
                </div>
              </motion.div>
            )}

            {/* Danger Warning */}
            {analysis.threatLevel >= 9 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-6 rounded-xl bg-red-500/10 border border-red-500/30 text-center"
              >
                <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-red-400 mb-2">موقع خطير جداً</h3>
                <p className="text-slate-400 mb-4">
                  هذا الموقع يحتوي على تهديدات أمنية خطيرة ولا يمكن زيارته عبر StarNet
                </p>
                <button
                  onClick={() => onNavigate?.("sgn://home")}
                  className="px-4 py-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors"
                >
                  العودة للأمان
                </button>
              </motion.div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
