"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import Dashboard from "./dashboard"
import SearchResults from "./search-results"
import MessagingApp from "./messaging/messaging-app"
import { Web2Viewer } from "./web2-viewer"
import type { LiquidIdentityData, FlowTransaction } from "@/lib/starnet/core"

interface BrowserContentProps {
  url: string
  identity: LiquidIdentityData
  transactions: FlowTransaction[]
  onNavigate: (url: string) => void
}

export default function BrowserContent({ url, identity, transactions, onNavigate }: BrowserContentProps) {
  const [contentType, setContentType] = useState<"home" | "search" | "web" | "app" | "messages" | "browser">("home")
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    setIsLoading(true)
    setTimeout(() => {
      if (url.startsWith("sgn://home") || url === "sgn://home") {
        setContentType("home")
      } else if (url.startsWith("sgn://search")) {
        setContentType("search")
      } else if (url.startsWith("sgn://messages")) {
        setContentType("messages")
      } else if (url.startsWith("sgn://browser")) {
        setContentType("browser")
      } else if (url.startsWith("sgn://app/")) {
        setContentType("app")
      } else if (url.startsWith("http://") || url.startsWith("https://")) {
        setContentType("web")
      } else {
        setContentType("home")
      }
      setIsLoading(false)
    }, 300)
  }, [url])

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
          className="w-12 h-12 rounded-full border-2 border-teal-500 border-t-transparent"
        />
      </div>
    )
  }

  return (
    <AnimatePresence mode="wait">
      {contentType === "home" && (
        <motion.div key="home" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <Dashboard identity={identity} transactions={transactions} onNavigate={onNavigate} />
        </motion.div>
      )}

      {contentType === "search" && (
        <motion.div key="search" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <SearchResults
            query={new URLSearchParams(url.split("?")[1]).get("q") || ""}
            identity={identity}
            onNavigate={onNavigate}
          />
        </motion.div>
      )}

      {contentType === "messages" && (
        <motion.div
          key="messages"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="h-[calc(100vh-8rem)]"
        >
          <MessagingApp identity={identity} />
        </motion.div>
      )}

      {contentType === "browser" && (
        <motion.div
          key="browser"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="h-[calc(100vh-8rem)]"
        >
          <Web2Viewer initialUrl="" identity={identity} onNavigate={onNavigate} />
        </motion.div>
      )}

      {contentType === "web" && (
        <motion.div
          key="web"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="h-[calc(100vh-8rem)]"
        >
          <Web2Viewer initialUrl={url} identity={identity} onNavigate={onNavigate} />
        </motion.div>
      )}
    </AnimatePresence>
  )
}
