"use client"

import type React from "react"

import { useState, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Shield,
  Lock,
  RefreshCw,
  ArrowLeft,
  ArrowRight,
  Home,
  Star,
  MoreVertical,
  X,
  Plus,
  Globe,
  AlertTriangle,
  CheckCircle,
  Loader2,
  Bookmark,
  Download,
  Settings,
  History,
  Eye,
  Zap,
  Menu,
} from "lucide-react"

interface Tab {
  id: string
  title: string
  url: string
  favicon?: string
  isLoading: boolean
  isSecure: boolean
  content?: "home" | "web" | "app" | "search"
}

interface BrowserChromeProps {
  children: React.ReactNode
  identity: { id: string; flowBalance: number }
  onNavigate?: (url: string) => void
}

export default function BrowserChrome({ children, identity, onNavigate }: BrowserChromeProps) {
  const [tabs, setTabs] = useState<Tab[]>([
    {
      id: "1",
      title: "StarNet",
      url: "sgn://home",
      isLoading: false,
      isSecure: true,
      content: "home",
    },
  ])
  const [activeTabId, setActiveTabId] = useState("1")
  const [urlInput, setUrlInput] = useState("sgn://home")
  const [isUrlFocused, setIsUrlFocused] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const [securityInfo, setSecurityInfo] = useState<{
    show: boolean
    type: "secure" | "warning" | "danger"
  }>({ show: false, type: "secure" })
  const [history, setHistory] = useState<string[]>(["sgn://home"])
  const [historyIndex, setHistoryIndex] = useState(0)
  const urlInputRef = useRef<HTMLInputElement>(null)

  const activeTab = tabs.find((t) => t.id === activeTabId)

  const handleNavigate = (url: string) => {
    if (!url) return

    let processedUrl = url
    if (!url.startsWith("sgn://") && !url.startsWith("http")) {
      if (url.includes(".") && !url.includes(" ")) {
        processedUrl = `https://${url}`
      } else {
        processedUrl = `sgn://search?q=${encodeURIComponent(url)}`
      }
    }

    setTabs((prev) =>
      prev.map((tab) =>
        tab.id === activeTabId
          ? {
              ...tab,
              url: processedUrl,
              isLoading: true,
              title: processedUrl.startsWith("sgn://") ? "StarNet" : new URL(processedUrl).hostname,
              isSecure: processedUrl.startsWith("sgn://"),
              content: processedUrl.startsWith("sgn://") ? "home" : "web",
            }
          : tab,
      ),
    )

    setUrlInput(processedUrl)
    setHistory((prev) => [...prev.slice(0, historyIndex + 1), processedUrl])
    setHistoryIndex((prev) => prev + 1)

    setTimeout(() => {
      setTabs((prev) => prev.map((tab) => (tab.id === activeTabId ? { ...tab, isLoading: false } : tab)))
    }, 800)

    onNavigate?.(processedUrl)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleNavigate(urlInput)
      urlInputRef.current?.blur()
    }
  }

  const goBack = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1
      setHistoryIndex(newIndex)
      const newUrl = history[newIndex]
      setUrlInput(newUrl)
      onNavigate?.(newUrl)
    }
  }

  const goForward = () => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1
      setHistoryIndex(newIndex)
      const newUrl = history[newIndex]
      setUrlInput(newUrl)
      onNavigate?.(newUrl)
    }
  }

  const refresh = () => {
    setTabs((prev) => prev.map((tab) => (tab.id === activeTabId ? { ...tab, isLoading: true } : tab)))
    setTimeout(() => {
      setTabs((prev) => prev.map((tab) => (tab.id === activeTabId ? { ...tab, isLoading: false } : tab)))
    }, 500)
  }

  const addTab = () => {
    const newTab: Tab = {
      id: Date.now().toString(),
      title: "New Tab",
      url: "sgn://home",
      isLoading: false,
      isSecure: true,
      content: "home",
    }
    setTabs((prev) => [...prev, newTab])
    setActiveTabId(newTab.id)
    setUrlInput("sgn://home")
  }

  const closeTab = (tabId: string) => {
    if (tabs.length === 1) return
    const newTabs = tabs.filter((t) => t.id !== tabId)
    setTabs(newTabs)
    if (activeTabId === tabId) {
      setActiveTabId(newTabs[newTabs.length - 1].id)
    }
  }

  const getSecurityIcon = () => {
    if (!activeTab) return null
    if (activeTab.url.startsWith("sgn://")) {
      return <Shield className="w-4 h-4 text-teal-400" />
    }
    if (activeTab.url.startsWith("https://")) {
      return <Lock className="w-4 h-4 text-teal-400" />
    }
    return <AlertTriangle className="w-4 h-4 text-amber-400" />
  }

  return (
    <div className="h-screen flex flex-col bg-[#080c14] text-white overflow-hidden">
      {/* Title Bar - Hidden on mobile */}
      <div className="hidden md:flex h-9 bg-[#0a0f18] items-center px-4 border-b border-[#1e293b]/50 select-none">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[#ff5f57] hover:brightness-110 cursor-pointer transition-all" />
          <div className="w-3 h-3 rounded-full bg-[#ffbd2e] hover:brightness-110 cursor-pointer transition-all" />
          <div className="w-3 h-3 rounded-full bg-[#28ca42] hover:brightness-110 cursor-pointer transition-all" />
        </div>
        <div className="flex-1 text-center">
          <span className="text-xs text-slate-500 font-medium tracking-wide">StarNet Portal</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0d1117] border border-[#1e293b]/50">
            <Zap className="w-3.5 h-3.5 text-teal-400" />
            <span className="text-xs font-mono text-teal-300">{identity.flowBalance}</span>
          </div>
        </div>
      </div>

      <div className="hidden md:flex h-10 bg-[#0a0f18] items-end px-2 border-b border-[#1e293b]/50">
        <div className="flex items-end gap-1 overflow-x-auto scrollbar-hide">
          {tabs.map((tab) => (
            <div
              key={tab.id}
              onClick={() => {
                setActiveTabId(tab.id)
                setUrlInput(tab.url)
              }}
              className={`group relative flex items-center gap-2 px-4 py-2 rounded-t-lg cursor-pointer transition-all min-w-[120px] max-w-[200px] ${
                tab.id === activeTabId
                  ? "bg-[#0d1117] border-t border-l border-r border-[#1e293b]/70"
                  : "bg-transparent hover:bg-[#0d1117]/50"
              }`}
            >
              {tab.isLoading ? (
                <Loader2 className="w-4 h-4 text-teal-400 animate-spin flex-shrink-0" />
              ) : tab.url.startsWith("sgn://") ? (
                <Shield className="w-4 h-4 text-teal-400 flex-shrink-0" />
              ) : (
                <Globe className="w-4 h-4 text-slate-500 flex-shrink-0" />
              )}
              <span className="text-xs truncate flex-1 text-slate-300">{tab.title}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  closeTab(tab.id)
                }}
                className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-[#1e293b] transition-all"
              >
                <X className="w-3 h-3 text-slate-500" />
              </button>
            </div>
          ))}
        </div>
        <button onClick={addTab} className="p-2 rounded-lg hover:bg-[#0d1117]/50 transition-colors mb-0.5 ml-1">
          <Plus className="w-4 h-4 text-slate-500" />
        </button>
      </div>

      <div className="h-14 md:h-14 bg-[#0a0f18] flex items-center gap-2 md:gap-3 px-2 md:px-4 border-b border-[#1e293b]/50">
        {/* Mobile Menu Button */}
        <button
          onClick={() => setShowMenu(!showMenu)}
          className="p-2 rounded-lg hover:bg-[#0d1117] transition-colors md:hidden"
        >
          <Menu className="w-5 h-5 text-slate-400" />
        </button>

        {/* Navigation Buttons - Hidden on mobile */}
        <div className="hidden md:flex items-center gap-1">
          <button
            onClick={goBack}
            disabled={historyIndex === 0}
            className="p-2 rounded-lg hover:bg-[#0d1117] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-slate-400" />
          </button>
          <button
            onClick={goForward}
            disabled={historyIndex >= history.length - 1}
            className="p-2 rounded-lg hover:bg-[#0d1117] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ArrowRight className="w-4 h-4 text-slate-400" />
          </button>
          <button onClick={refresh} className="p-2 rounded-lg hover:bg-[#0d1117] transition-colors">
            <RefreshCw className={`w-4 h-4 text-slate-400 ${activeTab?.isLoading ? "animate-spin" : ""}`} />
          </button>
          <button
            onClick={() => {
              handleNavigate("sgn://home")
            }}
            className="p-2 rounded-lg hover:bg-[#0d1117] transition-colors"
          >
            <Home className="w-4 h-4 text-slate-400" />
          </button>
        </div>

        <div
          className={`flex-1 flex items-center gap-2 px-3 md:px-4 py-2 md:py-2 rounded-xl transition-all ${
            isUrlFocused
              ? "bg-[#0d1117] ring-2 ring-teal-500/40 border border-teal-500/30"
              : "bg-[#0d1117] border border-[#1e293b]/50 hover:border-[#1e293b]"
          }`}
        >
          <button
            onClick={() => setSecurityInfo({ show: !securityInfo.show, type: "secure" })}
            className="flex-shrink-0"
          >
            {getSecurityIcon()}
          </button>
          <input
            ref={urlInputRef}
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onFocus={() => {
              setIsUrlFocused(true)
              urlInputRef.current?.select()
            }}
            onBlur={() => setIsUrlFocused(false)}
            onKeyDown={handleKeyDown}
            placeholder="ابحث أو أدخل عنوان"
            className="flex-1 bg-transparent text-sm text-slate-200 placeholder-slate-600 outline-none font-mono min-w-0"
            dir="rtl"
          />
          {activeTab?.url.startsWith("sgn://") && (
            <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-full bg-teal-500/10 border border-teal-500/20">
              <CheckCircle className="w-3 h-3 text-teal-400" />
              <span className="text-[10px] text-teal-400 font-semibold tracking-wide">آمن</span>
            </div>
          )}
        </div>

        {/* Mobile Flow Balance */}
        <div className="flex md:hidden items-center gap-1.5 px-2 py-1.5 rounded-lg bg-[#0d1117] border border-[#1e293b]/50">
          <Zap className="w-3.5 h-3.5 text-teal-400" />
          <span className="text-xs font-mono text-teal-300">{identity.flowBalance}</span>
        </div>

        {/* Right Actions - Hidden on mobile */}
        <div className="hidden md:flex items-center gap-1">
          <button className="p-2 rounded-lg hover:bg-[#0d1117] transition-colors">
            <Star className="w-4 h-4 text-slate-400" />
          </button>
          <button className="p-2 rounded-lg hover:bg-[#0d1117] transition-colors">
            <Download className="w-4 h-4 text-slate-400" />
          </button>
          <button className="p-2 rounded-lg hover:bg-[#0d1117] transition-colors relative">
            <Shield className="w-4 h-4 text-teal-400" />
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
          </button>
          <div className="w-px h-5 bg-[#1e293b] mx-1" />
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-2 rounded-lg hover:bg-[#0d1117] transition-colors"
          >
            <MoreVertical className="w-4 h-4 text-slate-400" />
          </button>
        </div>
      </div>

      {/* Security Info Popup */}
      <AnimatePresence>
        {securityInfo.show && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute top-24 md:top-32 left-4 right-4 md:left-1/2 md:-translate-x-1/2 md:right-auto z-50 md:w-80 p-4 rounded-xl bg-[#0d1117] border border-[#1e293b] shadow-2xl shadow-black/50"
          >
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-teal-500/10">
                <Shield className="w-5 h-5 text-teal-400" />
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-white mb-1">الاتصال آمن</h4>
                <p className="text-xs text-slate-400 mb-3 leading-relaxed">
                  هذا الاتصال يستخدم بروتوكول StarNet للتشفير من طرف لطرف.
                </p>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-slate-300">
                    <CheckCircle className="w-3.5 h-3.5 text-teal-400" />
                    <span>تشفير من طرف لطرف</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-300">
                    <CheckCircle className="w-3.5 h-3.5 text-teal-400" />
                    <span>لا تتبع أو مراقبة</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-300">
                    <CheckCircle className="w-3.5 h-3.5 text-teal-400" />
                    <span>شبكة لا مركزية</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showMenu && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="absolute top-20 md:top-32 right-2 md:right-4 z-50 w-64 py-2 rounded-xl bg-[#0d1117] border border-[#1e293b] shadow-2xl shadow-black/50"
            >
              {/* Mobile Navigation */}
              <div className="md:hidden px-3 pb-2 mb-2 border-b border-[#1e293b]">
                <div className="flex items-center justify-between gap-2">
                  <button
                    onClick={() => {
                      goBack()
                      setShowMenu(false)
                    }}
                    disabled={historyIndex === 0}
                    className="flex-1 p-2 rounded-lg bg-[#161b22] disabled:opacity-30"
                  >
                    <ArrowLeft className="w-4 h-4 text-slate-400 mx-auto" />
                  </button>
                  <button
                    onClick={() => {
                      goForward()
                      setShowMenu(false)
                    }}
                    disabled={historyIndex >= history.length - 1}
                    className="flex-1 p-2 rounded-lg bg-[#161b22] disabled:opacity-30"
                  >
                    <ArrowRight className="w-4 h-4 text-slate-400 mx-auto" />
                  </button>
                  <button
                    onClick={() => {
                      refresh()
                      setShowMenu(false)
                    }}
                    className="flex-1 p-2 rounded-lg bg-[#161b22]"
                  >
                    <RefreshCw className="w-4 h-4 text-slate-400 mx-auto" />
                  </button>
                  <button
                    onClick={() => {
                      handleNavigate("sgn://home")
                      setShowMenu(false)
                    }}
                    className="flex-1 p-2 rounded-lg bg-[#161b22]"
                  >
                    <Home className="w-4 h-4 text-slate-400 mx-auto" />
                  </button>
                </div>
              </div>
              {[
                { icon: Plus, label: "علامة تبويب جديدة", action: addTab },
                { icon: History, label: "السجل" },
                { icon: Bookmark, label: "المفضلة" },
                { icon: Download, label: "التنزيلات" },
                { divider: true },
                { icon: Eye, label: "وضع الخصوصية" },
                { icon: Shield, label: "إعدادات الأمان" },
                { divider: true },
                { icon: Settings, label: "الإعدادات" },
              ].map((item, i) =>
                item.divider ? (
                  <div key={i} className="my-1 border-t border-[#1e293b]" />
                ) : (
                  <button
                    key={i}
                    onClick={() => {
                      item.action?.()
                      setShowMenu(false)
                    }}
                    className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-[#161b22] transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      {item.icon && <item.icon className="w-4 h-4 text-slate-500" />}
                      <span className="text-sm text-slate-200">{item.label}</span>
                    </div>
                  </button>
                ),
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 overflow-auto bg-[#080c14]">{children}</div>

      <div className="h-6 md:h-7 bg-[#0a0f18] flex items-center justify-between px-3 md:px-4 border-t border-[#1e293b]/50 text-[10px] font-mono">
        <div className="flex items-center gap-2 md:gap-4">
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse" />
            <span className="text-slate-500 hidden sm:inline">متصل بشبكة StarNet</span>
            <span className="text-slate-500 sm:hidden">متصل</span>
          </div>
        </div>
        <div className="flex items-center gap-2 md:gap-4">
          <div className="flex items-center gap-1.5">
            <Shield className="w-3 h-3 text-teal-400" />
            <span className="text-teal-400">محمي</span>
          </div>
        </div>
      </div>
    </div>
  )
}
