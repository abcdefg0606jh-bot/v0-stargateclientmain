"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import ChatList from "./chat-list"
import ChatView from "./chat-view"
import { MessageSquare, Shield, Lock, Zap } from "lucide-react"

interface MessagingAppProps {
  identity: { id: string; flowBalance: number }
}

export default function MessagingApp({ identity }: MessagingAppProps) {
  const [selectedChatId, setSelectedChatId] = useState<string | undefined>()
  const [showMobileChat, setShowMobileChat] = useState(false)

  const handleSelectChat = (chatId: string) => {
    setSelectedChatId(chatId)
    setShowMobileChat(true)
  }

  const handleBack = () => {
    setShowMobileChat(false)
    setSelectedChatId(undefined)
  }

  return (
    <div className="h-full flex bg-[#080c14]">
      {/* Chat List - Full width on mobile when no chat selected */}
      <div className={`w-full md:w-[320px] lg:w-[360px] flex-shrink-0 ${showMobileChat ? "hidden md:block" : "block"}`}>
        <ChatList onSelectChat={handleSelectChat} selectedChatId={selectedChatId} identity={identity} />
      </div>

      {/* Chat View or Empty State */}
      <div className={`flex-1 ${!showMobileChat && !selectedChatId ? "hidden md:flex" : "flex"}`}>
        {selectedChatId ? (
          <div className="w-full">
            <ChatView chatId={selectedChatId} identity={identity} onBack={handleBack} />
          </div>
        ) : (
          <div className="hidden md:flex flex-1 flex-col items-center justify-center p-4 md:p-8">
            <div className="max-w-md text-center">
              {/* Logo Animation */}
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="relative mb-6 md:mb-8"
              >
                <div className="w-24 md:w-32 h-24 md:h-32 mx-auto rounded-3xl bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center shadow-2xl shadow-teal-900/30">
                  <MessageSquare className="w-12 md:w-16 h-12 md:h-16 text-white" />
                </div>
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 20, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
                  className="absolute inset-0 rounded-3xl border border-teal-500/20"
                />
              </motion.div>

              <h2 className="text-xl md:text-2xl font-bold text-white mb-2 md:mb-3">رسائل StarNet المشفرة</h2>
              <p className="text-slate-400 mb-6 md:mb-8 leading-relaxed text-sm md:text-base">
                تواصل بأمان تام مع اتصال مباشر P2P وتشفير من طرف لطرف.
              </p>

              {/* Features */}
              <div className="grid grid-cols-3 gap-3 md:gap-4">
                {[
                  { icon: Lock, label: "تشفير E2E", color: "text-emerald-400" },
                  { icon: Shield, label: "P2P مباشر", color: "text-teal-400" },
                  { icon: Zap, label: "سريع", color: "text-cyan-400" },
                ].map((feature) => (
                  <div key={feature.label} className="p-3 md:p-4 rounded-xl bg-[#0d1117] border border-[#1e293b]/50">
                    <feature.icon className={`w-5 md:w-6 h-5 md:h-6 ${feature.color} mx-auto mb-2`} />
                    <p className="text-[10px] md:text-xs text-slate-300">{feature.label}</p>
                  </div>
                ))}
              </div>

              <p className="mt-6 md:mt-8 text-xs md:text-sm text-slate-500">اختر محادثة من القائمة للبدء</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
