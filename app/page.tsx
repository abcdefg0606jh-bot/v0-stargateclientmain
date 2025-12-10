"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import BrowserChrome from "@/components/starnet/browser-chrome"
import StarField from "@/components/starnet/star-field"
import WelcomeScreen from "@/components/starnet/welcome-screen"
import BrowserContent from "@/components/starnet/browser-content"
import { liquidIdentity, flowEconomy, initializeStarNet } from "@/lib/starnet/core"
import { networkManager } from "@/lib/starnet/network/network-manager"
import type { LiquidIdentityData, FlowTransaction } from "@/lib/starnet/core"
import { Toaster } from "@/components/ui/sonner"
import { toast } from "sonner"

export default function Home() {
  const [identity, setIdentity] = useState<LiquidIdentityData | null>(null)
  const [transactions, setTransactions] = useState<FlowTransaction[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isCreating, setIsCreating] = useState(false)
  const [currentUrl, setCurrentUrl] = useState("sgn://home")
  const [networkReady, setNetworkReady] = useState(false)

  useEffect(() => {
    const checkIdentity = async () => {
      try {
        if (liquidIdentity.exists()) {
          const existingIdentity = liquidIdentity.load()
          if (existingIdentity && existingIdentity.id) {
            await initializeStarNet(existingIdentity.id)
            await networkManager.initialize(existingIdentity.id)
            setNetworkReady(true)

            const txs = flowEconomy.getTransactions(existingIdentity.id, 10)
            setIdentity(existingIdentity)
            setTransactions(txs)
          }
        }
      } catch (error) {
        console.error("Failed to check identity:", error)
        if (typeof window !== "undefined") {
          localStorage.removeItem("starnet_liquid_identity")
        }
      } finally {
        setIsLoading(false)
      }
    }
    checkIdentity()

    // Cleanup on unmount
    return () => {
      if (networkReady) {
        networkManager.shutdown()
      }
    }
  }, [])

  const handleCreateIdentity = async (password: string) => {
    setIsCreating(true)
    try {
      const newIdentity = await liquidIdentity.generate()
      await liquidIdentity.save(password)

      await initializeStarNet(newIdentity.id)
      await networkManager.initialize(newIdentity.id)
      setNetworkReady(true)

      await flowEconomy.grant(newIdentity.id, "new_identity")
      const txs = flowEconomy.getTransactions(newIdentity.id, 10)
      setIdentity(newIdentity)
      setTransactions(txs)

      toast.success("تم إنشاء هويتك وتفعيل الشبكة بنجاح", {
        description: "أنت الآن متصل بشبكة StarNet اللامركزية",
      })
    } catch (error) {
      console.error("Failed to create identity:", error)
      toast.error("فشل في إنشاء الهوية")
    } finally {
      setIsCreating(false)
    }
  }

  const handleNavigate = (url: string) => {
    setCurrentUrl(url)
  }

  if (isLoading) {
    return (
      <div className="h-screen bg-[#080c14] flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
          className="w-12 h-12 rounded-full border-2 border-teal-500 border-t-transparent"
        />
      </div>
    )
  }

  if (!identity) {
    return (
      <main className="h-screen bg-[#080c14] text-[#e5e5e5]">
        <StarField />
        <Toaster
          theme="dark"
          position="top-center"
          toastOptions={{
            style: {
              background: "#0d1117",
              border: "1px solid #1e293b",
              color: "#e5e5e5",
            },
          }}
        />
        <WelcomeScreen onCreateIdentity={handleCreateIdentity} isCreating={isCreating} />
      </main>
    )
  }

  return (
    <main className="h-screen bg-[#080c14] text-[#e5e5e5] overflow-hidden">
      <Toaster
        theme="dark"
        position="top-center"
        toastOptions={{
          style: {
            background: "#0d1117",
            border: "1px solid #1e293b",
            color: "#e5e5e5",
          },
        }}
      />
      <BrowserChrome identity={identity} onNavigate={handleNavigate}>
        <div className="relative">
          <StarField />
          <BrowserContent
            url={currentUrl}
            identity={identity}
            transactions={transactions}
            onNavigate={handleNavigate}
          />
        </div>
      </BrowserChrome>
    </main>
  )
}
