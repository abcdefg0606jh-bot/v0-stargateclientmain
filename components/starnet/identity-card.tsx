"use client"

import { Star, Copy, Check, Key, User, Fingerprint } from "lucide-react"
import { useState } from "react"
import type { LiquidIdentityData } from "@/lib/starnet/core"

interface IdentityCardProps {
  identity: LiquidIdentityData
}

function formatId(id: string): string {
  return `${id.substring(0, 8)}...${id.substring(id.length - 8)}`
}

function calculateLevel(reputation: number): number {
  return Math.floor(reputation / 10) + 1
}

function getReputationTitle(reputation: number): string {
  if (reputation >= 90) return "حارس النجوم"
  if (reputation >= 75) return "مستكشف المجرات"
  if (reputation >= 60) return "رائد الفضاء"
  if (reputation >= 45) return "مسافر النجوم"
  if (reputation >= 30) return "مبتدئ كوني"
  return "مواطن جديد"
}

export default function IdentityCard({ identity }: IdentityCardProps) {
  const [copied, setCopied] = useState(false)

  const copyId = () => {
    navigator.clipboard.writeText(identity.id)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const level = calculateLevel(identity.reputation)
  const title = getReputationTitle(identity.reputation)

  return (
    <div className="p-6 rounded-xl bg-[#16162a] border border-[#2d2d5a]">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-600/20 to-purple-600/20 border border-violet-500/20 flex items-center justify-center">
            <Fingerprint className="w-6 h-6 text-violet-400" />
          </div>
          <div>
            <h3 className="font-semibold text-white">الهوية المشفرة</h3>
            <p className="text-xs text-[#55557a] font-mono">Liquid Identity</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
          <div className="w-2 h-2 rounded-full bg-emerald-400" />
          <span className="text-xs text-emerald-400 font-mono">ACTIVE</span>
        </div>
      </div>

      {/* Identity ID */}
      <div className="p-4 rounded-xl bg-[#0d0d1a] border border-[#2d2d5a] mb-4">
        <p className="text-[10px] text-[#55557a] mb-2 font-mono tracking-wider">IDENTITY HASH</p>
        <div className="flex items-center justify-between">
          <button onClick={copyId} className="p-2 rounded-lg hover:bg-[#16162a] transition-colors">
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-[#55557a]" />}
          </button>
          <p className="font-mono text-sm text-white truncate flex-1 text-right" dir="ltr">
            {formatId(identity.id)}
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3">
        <div className="p-4 rounded-xl bg-[#0d0d1a] border border-[#2d2d5a]">
          <div className="flex items-center gap-2 mb-2">
            <Star className="w-4 h-4 text-amber-400" />
            <span className="text-xs text-[#8888aa]">السمعة</span>
          </div>
          <p className="text-2xl font-bold text-white">{identity.reputation.toFixed(1)}</p>
          <p className="text-[10px] text-violet-400 font-mono">LEVEL {level}</p>
        </div>

        <div className="p-4 rounded-xl bg-[#0d0d1a] border border-[#2d2d5a]">
          <div className="flex items-center gap-2 mb-2">
            <User className="w-4 h-4 text-blue-400" />
            <span className="text-xs text-[#8888aa]">الرتبة</span>
          </div>
          <p className="text-lg font-bold text-white">{title}</p>
          <p className="text-[10px] text-[#55557a] font-mono">{identity.subIdentities.length} SUB-ID</p>
        </div>
      </div>

      {/* Keys Info */}
      <div className="mt-4 p-4 rounded-xl bg-violet-500/5 border border-violet-500/10">
        <div className="flex items-center gap-2">
          <Key className="w-4 h-4 text-violet-400" />
          <span className="text-xs text-[#8888aa]">ECDSA + ECDH Keys Encrypted Locally</span>
        </div>
      </div>
    </div>
  )
}
