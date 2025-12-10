"use client"

import type React from "react"

import { useState } from "react"
import { motion } from "framer-motion"
import IdentityCard from "./identity-card"
import FlowBalance from "./flow-balance"
import QuickActions from "./quick-actions"
import SecurityMonitor from "./security-monitor"
import NetworkStatus from "./network-status"
import type { LiquidIdentityData, FlowTransaction } from "@/lib/starnet/core"
import { flowEconomy, cyberPolice } from "@/lib/starnet/core"
import { toast } from "sonner"
import {
  Lock,
  Globe,
  Shield,
  Zap,
  Cpu,
  Database,
  Search,
  ArrowRight,
  Sparkles,
  Users,
  MessageSquare,
} from "lucide-react"

interface DashboardProps {
  identity: LiquidIdentityData
  transactions: FlowTransaction[]
  onNavigate?: (url: string) => void
}

export default function Dashboard({ identity, transactions, onNavigate }: DashboardProps) {
  const [currentBalance, setCurrentBalance] = useState(identity.flowBalance)
  const [searchQuery, setSearchQuery] = useState("")

  const handleAction = async (action: string) => {
    const verification = await cyberPolice.verifyContent(action, identity.id)

    if (!verification.allowed) {
      toast.error("تم رفض الإجراء", {
        description: "الإجراء ينتهك بروتوكول القيم (SVP)",
      })
      return
    }

    const flowCosts: Record<string, number> = {
      مجتمع: 1,
      تخزين: 5,
      حوكمة: 2,
    }

    const cost = flowCosts[action] || 0

    if (cost > 0) {
      const balance = flowEconomy.getBalance(identity.id)
      if (balance < cost) {
        toast.error("رصيد غير كافٍ", {
          description: `هذا الإجراء يتطلب ${cost} تدفق`,
        })
        return
      }

      try {
        if (action === "حوكمة") {
          await flowEconomy.consume(identity.id, "governance_vote")
        } else if (action === "تخزين") {
          await flowEconomy.consume(identity.id, "storage_increase")
        } else {
          await flowEconomy.consume(identity.id, "premium_features")
        }

        setCurrentBalance(flowEconomy.getBalance(identity.id))
        toast.success(`تم فتح ${action}`, {
          description: `تم خصم ${cost} تدفق`,
        })
      } catch (error) {
        toast.error("فشل في تنفيذ الإجراء")
      }
    } else {
      toast.success(`تم فتح ${action}`, {
        description: "هذه الميزة مجانية",
      })
    }
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      onNavigate?.(`sgn://search?q=${encodeURIComponent(searchQuery)}`)
    }
  }

  const featuredApps = [
    {
      icon: MessageSquare,
      name: "الرسائل المشفرة",
      desc: "تواصل آمن P2P",
      flow: 0,
      users: 5420,
      color: "#14b8a6",
      gradient: "from-teal-500/10 to-cyan-600/5",
      url: "sgn://messages",
    },
    {
      icon: Shield,
      name: "مدير الخصوصية",
      desc: "تحكم كامل في بياناتك",
      flow: 150,
      users: 2340,
      color: "#10b981",
      gradient: "from-emerald-500/10 to-emerald-600/5",
    },
    {
      icon: Globe,
      name: "متصفح آمن",
      desc: "تصفح مشفر للويب",
      flow: 220,
      users: 4120,
      color: "#3b82f6",
      gradient: "from-blue-500/10 to-blue-600/5",
    },
  ]

  return (
    <div className="min-h-full bg-[#080c14] relative z-10">
      <main className="max-w-6xl mx-auto px-3 md:px-4 py-4 md:py-8">
        {/* Hero Section */}
        <div className="relative mb-4 md:mb-8 p-4 md:p-8 rounded-2xl bg-gradient-to-br from-[#0d1117] to-[#080c14] border border-[#1e293b]/50 overflow-hidden">
          <div className="absolute top-0 right-0 w-32 md:w-64 h-32 md:h-64 bg-teal-600/5 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-24 md:w-48 h-24 md:h-48 bg-cyan-600/5 rounded-full blur-3xl" />

          <div className="relative">
            <div className="flex flex-wrap items-center gap-2 mb-4 md:mb-6">
              <div className="flex items-center gap-2 px-2 md:px-3 py-1 md:py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                <div className="w-1.5 md:w-2 h-1.5 md:h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[10px] md:text-xs text-emerald-400 font-mono">CONNECTED</span>
              </div>
              <span className="text-[10px] md:text-xs text-slate-600 font-mono">SGN v1.0</span>
            </div>

            <h1 className="text-2xl md:text-4xl font-bold text-white mb-2 md:mb-3">
              مرحباً في{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-400 via-cyan-400 to-teal-400">
                StarNet
              </span>
            </h1>
            <p className="text-slate-400 mb-4 md:mb-8 text-sm md:text-lg">بوابتك إلى الإنترنت اللامركزي والآمن</p>

            <form onSubmit={handleSearch} className="relative max-w-2xl">
              <div className="flex items-center gap-2 md:gap-3 p-1.5 md:p-2 rounded-xl bg-[#0d1117] border-2 border-[#1e293b] focus-within:border-teal-500 focus-within:ring-2 focus-within:ring-teal-500/20 transition-all">
                <Search className="w-4 md:w-5 h-4 md:h-5 text-slate-600 mr-1 md:mr-2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث عن تطبيقات أو خدمات..."
                  className="flex-1 bg-transparent text-white placeholder-slate-600 outline-none text-sm min-w-0"
                  dir="rtl"
                />
                <button
                  type="submit"
                  className="px-3 md:px-5 py-2 md:py-2.5 rounded-lg bg-gradient-to-r from-teal-600 to-cyan-600 text-white text-xs md:text-sm font-medium hover:from-teal-500 hover:to-cyan-500 transition-all flex items-center gap-1 md:gap-2 shadow-lg shadow-teal-900/30 whitespace-nowrap"
                >
                  <span>بحث</span>
                  <ArrowRight className="w-3 md:w-4 h-3 md:h-4" />
                </button>
              </div>
            </form>

            <div className="flex flex-wrap items-center gap-2 mt-4">
              {[
                { icon: MessageSquare, label: "الرسائل", color: "#14b8a6", url: "sgn://messages" },
                { icon: Shield, label: "الأمان", color: "#10b981" },
                { icon: Globe, label: "تصفح", color: "#3b82f6" },
                { icon: Zap, label: "تدفق", color: "#14b8a6" },
              ].map((item) => (
                <button
                  key={item.label}
                  onClick={() => item.url && onNavigate?.(item.url)}
                  className="flex items-center gap-1.5 md:gap-2 px-2.5 md:px-3 py-1.5 rounded-lg bg-[#0d1117]/80 border border-[#1e293b] hover:border-[#2d3b4d] hover:bg-[#0d1117] transition-all"
                >
                  <item.icon className="w-3.5 md:w-4 h-3.5 md:h-4" style={{ color: item.color }} />
                  <span className="text-[11px] md:text-xs text-slate-300">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3 mb-4 md:mb-8">
          {[
            {
              icon: Shield,
              label: "الأمان",
              value: "100%",
              color: "#10b981",
              bg: "from-emerald-500/10 to-emerald-600/5",
            },
            {
              icon: Zap,
              label: "التدفق",
              value: currentBalance.toString(),
              color: "#14b8a6",
              bg: "from-teal-500/10 to-cyan-600/5",
            },
            { icon: Globe, label: "الاتصالات", value: "12", color: "#3b82f6", bg: "from-blue-500/10 to-blue-600/5" },
            { icon: Lock, label: "التشفير", value: "E2E", color: "#f59e0b", bg: "from-amber-500/10 to-amber-600/5" },
          ].map((stat) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-3 md:p-5 rounded-xl bg-gradient-to-br ${stat.bg} border border-[#1e293b]/50 hover:border-[#2d3b4d] transition-all`}
            >
              <stat.icon className="w-5 md:w-6 h-5 md:h-6 mb-2 md:mb-3" style={{ color: stat.color }} />
              <p className="text-xl md:text-3xl font-bold text-white">{stat.value}</p>
              <p className="text-[10px] md:text-xs text-slate-500 mt-0.5 md:mt-1">{stat.label}</p>
            </motion.div>
          ))}
        </div>

        <section className="mb-4 md:mb-8">
          <div className="flex items-center justify-between mb-3 md:mb-4">
            <h3 className="text-[10px] md:text-xs font-medium text-slate-600 font-mono tracking-wider">
              FEATURED APPS
            </h3>
            <button className="text-[10px] md:text-xs text-teal-400 hover:text-teal-300 transition-colors flex items-center gap-1">
              <span>عرض الكل</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
            {featuredApps.map((app, index) => (
              <motion.div
                key={app.name}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                onClick={() => app.url && onNavigate?.(app.url)}
                className={`p-4 md:p-5 rounded-xl bg-gradient-to-br ${app.gradient} border border-[#1e293b]/50 hover:border-[#2d3b4d] transition-all cursor-pointer group`}
              >
                <div className="w-10 md:w-12 h-10 md:h-12 rounded-xl bg-[#080c14] border border-[#1e293b] flex items-center justify-center mb-3 md:mb-4 group-hover:scale-110 transition-transform">
                  <app.icon className="w-5 md:w-6 h-5 md:h-6" style={{ color: app.color }} />
                </div>
                <h4 className="font-semibold text-white mb-1 text-sm md:text-base">{app.name}</h4>
                <p className="text-[11px] md:text-xs text-slate-500 mb-3 md:mb-4">{app.desc}</p>
                <div className="flex items-center gap-3 text-[10px] md:text-xs text-slate-600">
                  <div className="flex items-center gap-1">
                    <Zap className="w-3 h-3 text-teal-400" />
                    <span>{app.flow === 0 ? "مجاني" : app.flow}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Users className="w-3 h-3 text-blue-400" />
                    <span>{app.users}</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Quick Actions */}
        <section className="mb-4 md:mb-8">
          <div className="flex items-center justify-between mb-3 md:mb-4">
            <h3 className="text-[10px] md:text-xs font-medium text-slate-600 font-mono tracking-wider">
              QUICK ACTIONS
            </h3>
          </div>
          <QuickActions onAction={handleAction} identityId={identity.id} />
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 md:gap-4 mb-4 md:mb-8">
          <IdentityCard identity={identity} />
          <FlowBalance identityId={identity.id} onBalanceUpdate={setCurrentBalance} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 md:gap-4">
          <SecurityMonitor />
          <NetworkStatus identityId={identity.id} />
        </div>

        {/* SVP Section */}
        <section className="mt-4 md:mt-8 p-4 md:p-6 rounded-xl bg-gradient-to-br from-teal-600/10 to-cyan-600/5 border border-[#1e293b]/50">
          <div className="flex items-center gap-3 mb-4 md:mb-6">
            <div className="w-8 md:w-10 h-8 md:h-10 rounded-xl bg-[#080c14] border border-[#1e293b] flex items-center justify-center">
              <Sparkles className="w-4 md:w-5 h-4 md:h-5 text-teal-400" />
            </div>
            <div>
              <h3 className="text-base md:text-lg font-semibold text-white">StarNet Value Protocol</h3>
              <p className="text-[10px] md:text-xs text-slate-500 font-mono">Core Network Principles</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 md:gap-3">
            {[
              { icon: Lock, title: "Security First", desc: "E2E encryption", color: "#10b981" },
              { icon: Database, title: "Transparency", desc: "Immutable DAG", color: "#3b82f6" },
              { icon: Cpu, title: "Decentralized", desc: "P2P network", color: "#14b8a6" },
            ].map((value) => (
              <div key={value.title} className="p-3 md:p-5 rounded-xl bg-[#080c14] border border-[#1e293b]/50">
                <value.icon className="w-5 md:w-6 h-5 md:h-6 mb-2 md:mb-3" style={{ color: value.color }} />
                <h4 className="font-semibold text-white mb-1 text-sm md:text-base">{value.title}</h4>
                <p className="text-[10px] md:text-xs text-slate-500 font-mono">{value.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}
