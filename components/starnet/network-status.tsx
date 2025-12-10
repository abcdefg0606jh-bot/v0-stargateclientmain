"use client"

import { Globe, Wifi, Server, Users, Signal, Zap } from "lucide-react"
import { useEffect, useState } from "react"
import { sgnProtocol, type NetworkStats } from "@/lib/starnet/core"

interface NetworkStatusProps {
  identityId: string
}

export default function NetworkStatus({ identityId }: NetworkStatusProps) {
  const [stats, setStats] = useState<NetworkStats | null>(null)
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    const updateStats = () => {
      setStats(sgnProtocol.getNetworkStats())
      setIsConnected(sgnProtocol.isConnected())
    }
    updateStats()
    const interval = setInterval(updateStats, 3000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="p-6 rounded-xl bg-[#16162a] border border-[#2d2d5a]">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
            <Globe className="w-6 h-6 text-blue-400" />
          </div>
          <div>
            <h3 className="font-semibold text-white">حالة الشبكة</h3>
            <p className="text-xs text-[#55557a] font-mono">SGN Protocol</p>
          </div>
        </div>
        <div
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full ${
            isConnected ? "bg-emerald-500/10 border-emerald-500/20" : "bg-red-500/10 border-red-500/20"
          } border`}
        >
          <div className={`w-2 h-2 rounded-full animate-pulse ${isConnected ? "bg-emerald-400" : "bg-red-400"}`} />
          <span className={`text-xs font-mono ${isConnected ? "text-emerald-400" : "text-red-400"}`}>
            {isConnected ? "ONLINE" : "OFFLINE"}
          </span>
        </div>
      </div>

      {/* Network Stats */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="p-4 rounded-xl bg-[#0d0d1a] border border-[#2d2d5a]">
          <div className="flex items-center gap-2 mb-2">
            <Users className="w-4 h-4 text-blue-400" />
            <span className="text-xs text-[#8888aa]">الأقران</span>
          </div>
          <p className="text-2xl font-bold text-white">{stats?.connectedPeers || 0}</p>
        </div>
        <div className="p-4 rounded-xl bg-[#0d0d1a] border border-[#2d2d5a]">
          <div className="flex items-center gap-2 mb-2">
            <Signal className="w-4 h-4 text-emerald-400" />
            <span className="text-xs text-[#8888aa]">الكمون</span>
          </div>
          <p className="text-2xl font-bold text-white">{stats?.averageLatency || 0}ms</p>
        </div>
      </div>

      {/* Connection Info */}
      <div className="space-y-2">
        {[
          { icon: Server, label: "Bootstrap Nodes", value: "3 متصل" },
          { icon: Wifi, label: "Bandwidth", value: `${((stats?.messagesSent || 0) * 0.5).toFixed(1)} KB/s` },
          { icon: Zap, label: "Messages", value: `${stats?.messagesSent || 0} sent` },
        ].map((item) => (
          <div
            key={item.label}
            className="flex items-center justify-between p-3 rounded-lg bg-[#0d0d1a] border border-[#2d2d5a]"
          >
            <div className="flex items-center gap-3">
              <item.icon className="w-4 h-4 text-blue-400" />
              <span className="text-xs text-[#8888aa] font-mono">{item.label}</span>
            </div>
            <span className="text-xs text-white font-mono">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
