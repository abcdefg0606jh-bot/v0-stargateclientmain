"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Search, Plus, Pin, VolumeX, Check, CheckCheck, Users, Shield, MessageSquare } from "lucide-react"
import { messagingEngine, type Chat, type Contact } from "@/lib/starnet/messaging"
import { cn } from "@/lib/utils"

interface ChatListProps {
  onSelectChat: (chatId: string) => void
  selectedChatId?: string
  identity: { id: string }
}

export default function ChatList({ onSelectChat, selectedChatId, identity }: ChatListProps) {
  const [chats, setChats] = useState<Chat[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [showNewChat, setShowNewChat] = useState(false)
  const [contacts, setContacts] = useState<Contact[]>([])

  useEffect(() => {
    messagingEngine.initialize(identity.id)
    setChats(messagingEngine.getChats())
    setContacts(messagingEngine.getContacts())

    const handleChatUpdated = () => setChats(messagingEngine.getChats())
    const handleMessageSent = () => setChats(messagingEngine.getChats())

    messagingEngine.on("chatUpdated", handleChatUpdated)
    messagingEngine.on("messageSent", handleMessageSent)
    messagingEngine.on("chatCreated", handleChatUpdated)

    return () => {
      messagingEngine.off("chatUpdated", handleChatUpdated)
      messagingEngine.off("messageSent", handleMessageSent)
      messagingEngine.off("chatCreated", handleChatUpdated)
    }
  }, [identity.id])

  const filteredChats = chats.filter((chat) => {
    if (!searchQuery) return !chat.isArchived
    const partner = messagingEngine.getChatPartner(chat)
    const name = chat.name || partner?.displayName || ""
    return name.toLowerCase().includes(searchQuery.toLowerCase())
  })

  const handleCreateChat = async (contactId: string) => {
    const chat = await messagingEngine.createChat(contactId)
    setShowNewChat(false)
    onSelectChat(chat.id)
  }

  const getStatusIcon = (status?: string) => {
    switch (status) {
      case "read":
        return <CheckCheck className="w-3.5 md:w-4 h-3.5 md:h-4 text-teal-400" />
      case "delivered":
        return <CheckCheck className="w-3.5 md:w-4 h-3.5 md:h-4 text-slate-500" />
      case "sent":
        return <Check className="w-3.5 md:w-4 h-3.5 md:h-4 text-slate-500" />
      default:
        return null
    }
  }

  return (
    <div className="h-full flex flex-col bg-[#0a0f18] border-l border-[#1e293b]/50">
      {/* Header */}
      <div className="p-3 md:p-4 border-b border-[#1e293b]/50">
        <div className="flex items-center justify-between mb-3 md:mb-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-teal-400" />
            <h2 className="text-base md:text-lg font-semibold text-white">الرسائل</h2>
          </div>
          <button
            onClick={() => setShowNewChat(true)}
            className="p-2 rounded-lg bg-teal-500 hover:bg-teal-400 transition-colors"
          >
            <Plus className="w-4 h-4 text-[#080c14]" />
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="البحث في المحادثات..."
            className="w-full pr-10 pl-4 py-2 md:py-2.5 rounded-xl bg-[#0d1117] border border-[#1e293b]/50 text-white placeholder-slate-500 text-sm outline-none focus:border-teal-500/50 transition-colors"
            dir="rtl"
          />
        </div>
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto scrollbar-hide">
        <AnimatePresence>
          {filteredChats.map((chat) => {
            const partner = messagingEngine.getChatPartner(chat)
            const isGroup = chat.type === "group"
            const name = chat.name || partner?.displayName || "محادثة"
            const avatar = chat.avatar || partner?.avatar
            const isOnline = partner?.isOnline
            const lastMessage = chat.lastMessage
            const isMine = lastMessage?.senderId === identity.id

            return (
              <motion.div
                key={chat.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                onClick={() => onSelectChat(chat.id)}
                className={cn(
                  "flex items-center gap-3 p-3 mx-2 my-1 rounded-xl cursor-pointer transition-all",
                  selectedChatId === chat.id
                    ? "bg-teal-500/10 border border-teal-500/30"
                    : "hover:bg-[#0d1117] border border-transparent",
                )}
              >
                {/* Avatar */}
                <div className="relative flex-shrink-0">
                  <div className="w-11 md:w-12 h-11 md:h-12 rounded-full bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center overflow-hidden">
                    {avatar ? (
                      <img src={avatar || "/placeholder.svg"} alt={name} className="w-full h-full object-cover" />
                    ) : isGroup ? (
                      <Users className="w-5 h-5 text-white" />
                    ) : (
                      <span className="text-base md:text-lg font-semibold text-white">{name.charAt(0)}</span>
                    )}
                  </div>
                  {isOnline && !isGroup && (
                    <div className="absolute bottom-0 left-0 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#0a0f18]" />
                  )}
                  {chat.isPinned && (
                    <div className="absolute -top-1 -right-1 w-4 md:w-5 h-4 md:h-5 rounded-full bg-[#0a0f18] flex items-center justify-center">
                      <Pin className="w-2.5 md:w-3 h-2.5 md:h-3 text-teal-400" />
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-medium text-white truncate text-sm md:text-base">{name}</span>
                      {partner?.isVerified && <Shield className="w-3 md:w-3.5 h-3 md:h-3.5 text-teal-400" />}
                      {chat.isMuted && <VolumeX className="w-3 md:w-3.5 h-3 md:h-3.5 text-slate-500" />}
                    </div>
                    <span className="text-[10px] md:text-xs text-slate-500 flex-shrink-0">
                      {lastMessage && messagingEngine.formatTimestamp(lastMessage.timestamp)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {isMine && getStatusIcon(lastMessage?.status)}
                      <p className="text-xs md:text-sm text-slate-400 truncate">
                        {isGroup && lastMessage && !isMine && (
                          <span className="text-teal-400">
                            {messagingEngine.getContact(lastMessage.senderId)?.displayName?.split(" ")[0]}:{" "}
                          </span>
                        )}
                        {lastMessage?.content || "ابدأ المحادثة"}
                      </p>
                    </div>
                    {chat.unreadCount > 0 && (
                      <div className="flex-shrink-0 min-w-[18px] md:min-w-[20px] h-[18px] md:h-5 px-1.5 rounded-full bg-teal-500 flex items-center justify-center">
                        <span className="text-[10px] md:text-xs font-semibold text-[#080c14]">
                          {chat.unreadCount > 99 ? "99+" : chat.unreadCount}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )
          })}
        </AnimatePresence>

        {filteredChats.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 px-4">
            <div className="w-14 md:w-16 h-14 md:h-16 rounded-full bg-[#0d1117] flex items-center justify-center mb-4">
              <MessageSquare className="w-7 md:w-8 h-7 md:h-8 text-slate-600" />
            </div>
            <p className="text-slate-500 text-center text-sm">{searchQuery ? "لا توجد نتائج" : "لا توجد محادثات"}</p>
          </div>
        )}
      </div>

      {/* New Chat Modal */}
      <AnimatePresence>
        {showNewChat && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/70 z-50"
              onClick={() => setShowNewChat(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-32px)] max-w-md z-50"
            >
              <div className="bg-[#0d1117] border border-[#1e293b] rounded-2xl p-4 md:p-6 shadow-2xl">
                <h3 className="text-base md:text-lg font-semibold text-white mb-4">محادثة جديدة</h3>

                <div className="space-y-2 max-h-[300px] overflow-y-auto">
                  {contacts.map((contact) => (
                    <button
                      key={contact.id}
                      onClick={() => handleCreateChat(contact.id)}
                      className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-[#161b22] transition-colors"
                    >
                      <div className="relative">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center overflow-hidden">
                          {contact.avatar ? (
                            <img
                              src={contact.avatar || "/placeholder.svg"}
                              alt={contact.displayName}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-sm font-semibold text-white">{contact.displayName.charAt(0)}</span>
                          )}
                        </div>
                        {contact.isOnline && (
                          <div className="absolute bottom-0 left-0 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#0d1117]" />
                        )}
                      </div>
                      <div className="flex-1 text-right">
                        <div className="flex items-center gap-1.5 justify-end">
                          <span className="font-medium text-white text-sm">{contact.displayName}</span>
                          {contact.isVerified && <Shield className="w-3.5 h-3.5 text-teal-400" />}
                        </div>
                        <p className="text-xs text-slate-500">@{contact.username}</p>
                      </div>
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => setShowNewChat(false)}
                  className="mt-4 w-full py-2.5 rounded-xl bg-[#161b22] text-slate-400 hover:bg-[#1e293b] transition-colors text-sm"
                >
                  إلغاء
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
