"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Wifi, WifiOff, Users, Activity, Globe, Shield, ChevronDown, ChevronUp, RefreshCw, Signal } from "lucide-react"
import { networkManager, type NetworkStatus } from "@/lib/starnet"

interface NetworkStatusPanelProps {
  compact?: boolean
  onClose?: () => void
}

export default function NetworkStatusPanel({ compact = false, onClose }: NetworkStatusPanelProps) {
  const [status, setStatus] = useState<NetworkStatus | null>(null)
  const [expanded, setExpanded] = useState(!compact)
  const [isRefreshing, setIsRefreshing] = useState(false)

  useEffect(() => {
    const updateStatus = () => {
      if (networkManager.isReady()) {
        setStatus(networkManager.getStatus())
      }
    }

    updateStatus()
    const interval = setInterval(updateStatus, 5000)

    return () => clearInterval(interval)
  }, [])

  const refresh = async () => {
    setIsRefreshing(true)
    await new Promise((resolve) => setTimeout(resolve, 500))
    setStatus(networkManager.getStatus())
    setIsRefreshing(false)
  }

  const getHealthColor = (health: string) => {
    switch (health) {
      case "excellent":
        return "text-emerald-400"
      case "good":
        return "text-teal-400"
      case "fair":
        return "text-amber-400"
      case "poor":
        return "text-orange-400"
      default:
        return "text-red-400"
    }
  }

  const getHealthBg = (health: string) => {
    switch (health) {
      case "excellent":
        return "bg-emerald-500/20"
      case "good":
        return "bg-teal-500/20"
      case "fair":
        return "bg-amber-500/20"
      case "poor":
        return "bg-orange-500/20"
      default:
        return "bg-red-500/20"
    }
  }

  const formatUptime = (ms: number) => {
    const seconds = Math.floor(ms / 1000)
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)

    if (hours > 0) return `${hours}h ${minutes % 60}m`
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`
    return `${seconds}s`
  }

  if (!status) {
    return (
      <div className="p-4 rounded-xl bg-[#0d1117] border border-[#1e293b]">
        <div className="flex items-center gap-2 text-slate-500">
          <WifiOff className="w-4 h-4" />
          <span className="text-sm">غير متصل</span>
        </div>
      </div>
    )
  }

  if (compact && !expanded) {
    return (
      <motion.button
        onClick={() => setExpanded(true)}
        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#0d1117] border border-[#1e293b] hover:border-teal-500/30 transition-colors"
      >
        <div className={`w-2 h-2 rounded-full ${status.connected ? "bg-teal-400 animate-pulse" : "bg-red-400"}`} />
        <span className={`text-xs font-medium ${getHealthColor(status.networkHealth)}`}>
          {status.discoveredPeers} نظير
        </span>
        <ChevronDown className="w-3 h-3 text-slate-500" />
      </motion.button>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 rounded-xl bg-[#0d1117] border border-[#1e293b] space-y-4"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {status.connected ? <Wifi className="w-5 h-5 text-teal-400" /> : <WifiOff className="w-5 h-5 text-red-400" />}
          <span className="font-semibold text-white">حالة الشبكة</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={refresh}
            disabled={isRefreshing}
            className="p-1.5 rounded-lg hover:bg-[#1e293b] transition-colors"
          >
            <RefreshCw className={`w-4 h-4 text-slate-400 ${isRefreshing ? "animate-spin" : ""}`} />
          </button>
          {compact && (
            <button
              onClick={() => setExpanded(false)}
              className="p-1.5 rounded-lg hover:bg-[#1e293b] transition-colors"
            >
              <ChevronUp className="w-4 h-4 text-slate-400" />
            </button>
          )}
        </div>
      </div>

      {/* Health Status */}
      <div className={`flex items-center gap-3 p-3 rounded-lg ${getHealthBg(status.networkHealth)}`}>
        <Signal className={`w-5 h-5 ${getHealthColor(status.networkHealth)}`} />
        <div>
          <div className={`font-medium ${getHealthColor(status.networkHealth)}`}>
            {status.networkHealth === "excellent" && "ممتاز"}
            {status.networkHealth === "good" && "جيد"}
            {status.networkHealth === "fair" && "مقبول"}
            {status.networkHealth === "poor" && "ضعيف"}
            {status.networkHealth === "offline" && "غير متصل"}
          </div>
          <div className="text-xs text-slate-400">الإصدار {status.protocolVersion}</div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 rounded-lg bg-[#161b22] border border-[#1e293b]/50">
          <div className="flex items-center gap-2 mb-1">
            <Users className="w-4 h-4 text-teal-400" />
            <span className="text-xs text-slate-500">الأنداد المكتشفة</span>
          </div>
          <div className="text-xl font-bold text-white">{status.discoveredPeers}</div>
        </div>

        <div className="p-3 rounded-lg bg-[#161b22] border border-[#1e293b]/50">
          <div className="flex items-center gap-2 mb-1">
            <Globe className="w-4 h-4 text-teal-400" />
            <span className="text-xs text-slate-500">المتصلين</span>
          </div>
          <div className="text-xl font-bold text-white">{status.connectedPeers}</div>
        </div>

        <div className="p-3 rounded-lg bg-[#161b22] border border-[#1e293b]/50">
          <div className="flex items-center gap-2 mb-1">
            <Activity className="w-4 h-4 text-teal-400" />
            <span className="text-xs text-slate-500">وقت التشغيل</span>
          </div>
          <div className="text-xl font-bold text-white">{formatUptime(status.uptime)}</div>
        </div>

        <div className="p-3 rounded-lg bg-[#161b22] border border-[#1e293b]/50">
          <div className="flex items-center gap-2 mb-1">
            <Shield className="w-4 h-4 text-teal-400" />
            <span className="text-xs text-slate-500">الحالة</span>
          </div>
          <div className="text-sm font-bold text-teal-400">محمي</div>
        </div>
      </div>

      {/* Features */}
      <div className="space-y-2">
        <div className="text-xs text-slate-500 font-medium">الميزات النشطة</div>
        <div className="flex flex-wrap gap-1.5">
          {status.features.map((feature) => (
            <span
              key={feature}
              className="px-2 py-1 text-[10px] rounded-full bg-teal-500/10 text-teal-400 border border-teal-500/20"
            >
              {feature}
            </span>
          ))}
        </div>
      </div>

      {/* Peer ID */}
      <div className="pt-2 border-t border-[#1e293b]">
        <div className="text-xs text-slate-500 mb-1">معرّف الند</div>
        <code className="text-xs text-slate-400 font-mono break-all">{status.peerId.substring(0, 32)}...</code>
      </div>
    </motion.div>
  )
}
