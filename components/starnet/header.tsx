"use client"

import { useState } from "react"
import { Shield, Zap, Bell, Settings, Menu } from "lucide-react"
import type { LiquidIdentityData } from "@/lib/starnet/core"
import SettingsPanel from "./settings-panel"

interface HeaderProps {
  identity: LiquidIdentityData
  balance: number
}

export default function Header({ identity, balance }: HeaderProps) {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  return (
    <>
      <header className="sticky top-0 z-50 bg-[#0d0d1a]/95 backdrop-blur-md border-b border-[#2d2d5a]">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-violet-600/20 to-purple-600/20 border border-[#2d2d5a] flex items-center justify-center">
              <Shield className="w-6 h-6 text-violet-400" />
            </div>
            <div className="hidden sm:block">
              <h1 className="font-bold text-white">StarNet</h1>
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <p className="text-[10px] text-[#55557a] font-mono tracking-wider">SECURE</p>
              </div>
            </div>
          </div>

          {/* Center - Connection Status */}
          <div className="hidden md:flex items-center gap-2 px-4 py-2 rounded-full bg-[#16162a] border border-[#2d2d5a]">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs text-[#8888aa] font-mono">Connected to Network</span>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {/* Flow Balance */}
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600/20 to-purple-600/20 border border-violet-500/20">
              <Zap className="w-4 h-4 text-violet-400" />
              <span className="font-mono text-sm font-bold text-white">{balance}</span>
              <span className="text-[10px] text-violet-400 font-mono">FLOW</span>
            </div>

            {/* Notifications */}
            <button className="relative w-11 h-11 rounded-xl bg-[#16162a] border border-[#2d2d5a] flex items-center justify-center hover:bg-[#1f1f3a] transition-colors">
              <Bell className="w-5 h-5 text-[#8888aa]" />
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-violet-600 text-[10px] font-bold flex items-center justify-center text-white">
                3
              </span>
            </button>

            {/* Settings */}
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="w-11 h-11 rounded-xl bg-[#16162a] border border-[#2d2d5a] flex items-center justify-center hover:bg-[#1f1f3a] transition-colors"
            >
              <Settings className="w-5 h-5 text-[#8888aa]" />
            </button>

            {/* Mobile Menu */}
            <button className="md:hidden w-11 h-11 rounded-xl bg-[#16162a] border border-[#2d2d5a] flex items-center justify-center hover:bg-[#1f1f3a] transition-colors">
              <Menu className="w-5 h-5 text-[#8888aa]" />
            </button>
          </div>
        </div>
      </header>

      <SettingsPanel isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} identity={identity} />
    </>
  )
}
