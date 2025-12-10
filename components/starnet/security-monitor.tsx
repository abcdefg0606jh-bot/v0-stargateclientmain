"use client"

import { Shield, AlertTriangle, CheckCircle, Activity, Lock, Eye } from "lucide-react"
import { useEffect, useState } from "react"
import { cyberPolice, type SecurityMetrics } from "@/lib/starnet/core"

export default function SecurityMonitor() {
  const [metrics, setMetrics] = useState<SecurityMetrics | null>(null)

  useEffect(() => {
    const updateMetrics = () => {
      setMetrics(cyberPolice.getMetrics())
    }
    updateMetrics()
    const interval = setInterval(updateMetrics, 5000)
    return () => clearInterval(interval)
  }, [])

  const threatLevel = cyberPolice.getCurrentThreatLevel()
  const threatColors = {
    low: "#10b981",
    medium: "#f59e0b",
    high: "#ef4444",
    critical: "#dc2626",
  }

  return (
    <div className="p-6 rounded-xl bg-[#16162a] border border-[#2d2d5a]">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
            <Shield className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <h3 className="font-semibold text-white">مراقب الأمان</h3>
            <p className="text-xs text-[#55557a] font-mono">Cyber Police</p>
          </div>
        </div>
        <div
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full"
          style={{
            backgroundColor: `${threatColors[threatLevel]}15`,
            border: `1px solid ${threatColors[threatLevel]}30`,
          }}
        >
          <div className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: threatColors[threatLevel] }} />
          <span className="text-xs font-mono" style={{ color: threatColors[threatLevel] }}>
            {threatLevel.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Security Stats */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="p-4 rounded-xl bg-[#0d0d1a] border border-[#2d2d5a]">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
            <span className="text-xs text-[#8888aa]">تم التحقق</span>
          </div>
          <p className="text-2xl font-bold text-white">{metrics?.totalChecks || 0}</p>
        </div>
        <div className="p-4 rounded-xl bg-[#0d0d1a] border border-[#2d2d5a]">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="w-4 h-4 text-red-400" />
            <span className="text-xs text-[#8888aa]">محظور</span>
          </div>
          <p className="text-2xl font-bold text-white">{metrics?.blocked || 0}</p>
        </div>
      </div>

      {/* Security Features */}
      <div className="space-y-2">
        {[
          { icon: Lock, label: "E2E Encryption", status: "active" },
          { icon: Eye, label: "Privacy Shield", status: "active" },
          { icon: Activity, label: "Threat Detection", status: "monitoring" },
        ].map((feature) => (
          <div
            key={feature.label}
            className="flex items-center justify-between p-3 rounded-lg bg-[#0d0d1a] border border-[#2d2d5a]"
          >
            <div className="flex items-center gap-3">
              <feature.icon className="w-4 h-4 text-violet-400" />
              <span className="text-xs text-[#8888aa] font-mono">{feature.label}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[10px] text-emerald-400 font-mono uppercase">{feature.status}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
