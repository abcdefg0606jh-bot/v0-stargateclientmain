"use client"

import { useState } from "react"
import { MessageCircle, Database, Vote, Wallet, Users, Download } from "lucide-react"
import AppStore from "./app-store"

interface QuickActionsProps {
  onAction: (action: string) => void
  identityId?: string
}

export default function QuickActions({ onAction, identityId }: QuickActionsProps) {
  const [isAppStoreOpen, setIsAppStoreOpen] = useState(false)

  const actions = [
    { icon: MessageCircle, label: "مراسلة آمنة", id: "رسائل", cost: 0, color: "#3b82f6" },
    { icon: Database, label: "تخزين مشفر", id: "تخزين", cost: 5, color: "#10b981" },
    { icon: Vote, label: "حوكمة", id: "حوكمة", cost: 2, color: "#8b5cf6" },
    { icon: Wallet, label: "المحفظة", id: "محفظة", cost: 0, color: "#f59e0b" },
    { icon: Users, label: "المجتمع", id: "مجتمع", cost: 1, color: "#ec4899" },
    { icon: Download, label: "التطبيقات", id: "apps", cost: 0, color: "#14b8a6", isAppStore: true },
  ]

  const handleActionClick = (action: (typeof actions)[0]) => {
    if (action.isAppStore) {
      setIsAppStoreOpen(true)
    } else {
      onAction(action.id)
    }
  }

  return (
    <>
      <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
        {actions.map((action) => (
          <button
            key={action.id}
            onClick={() => handleActionClick(action)}
            className="group p-5 rounded-xl bg-[#16162a] border border-[#2d2d5a] hover:border-[#3d3d7a] transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <div
              className="w-14 h-14 mx-auto mb-3 rounded-xl flex items-center justify-center transition-colors"
              style={{ backgroundColor: `${action.color}15`, border: `1px solid ${action.color}30` }}
            >
              <action.icon className="w-7 h-7" style={{ color: action.color }} />
            </div>
            <p className="text-sm font-medium text-white text-center mb-1">{action.label}</p>
            {action.cost > 0 ? (
              <p className="text-[10px] text-violet-400 text-center font-mono">{action.cost} FLOW</p>
            ) : (
              <p className="text-[10px] text-emerald-400 text-center font-mono">FREE</p>
            )}
          </button>
        ))}
      </div>

      {identityId && (
        <AppStore isOpen={isAppStoreOpen} onClose={() => setIsAppStoreOpen(false)} identityId={identityId} />
      )}
    </>
  )
}
