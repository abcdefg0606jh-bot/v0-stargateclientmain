"use client"

import type React from "react"
import { useState, useEffect, useRef, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Send,
  Smile,
  Paperclip,
  Mic,
  MoreVertical,
  Phone,
  Video,
  Search,
  ArrowRight,
  Lock,
  Check,
  CheckCheck,
  Clock,
  X,
  Reply,
  Trash2,
  Copy,
  Forward,
  Pin,
  Users,
  Shield,
} from "lucide-react"
import { messagingEngine, type Chat, type Message, type Contact } from "@/lib/starnet/messaging"
import { cn } from "@/lib/utils"

interface ChatViewProps {
  chatId: string
  identity: { id: string }
  onBack?: () => void
}

export default function ChatView({ chatId, identity, onBack }: ChatViewProps) {
  const [chat, setChat] = useState<Chat | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [partner, setPartner] = useState<Contact | undefined>()
  const [inputValue, setInputValue] = useState("")
  const [isTyping, setIsTyping] = useState(false)
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null)
  const [replyTo, setReplyTo] = useState<Message | null>(null)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [])

  useEffect(() => {
    const currentChat = messagingEngine.getChat(chatId)
    if (currentChat) {
      setChat(currentChat)
      setPartner(messagingEngine.getChatPartner(currentChat))
      setMessages(messagingEngine.getMessages(chatId))
      messagingEngine.markAsRead(chatId)
    }

    const handleMessageSent = (msg: Message) => {
      if (msg.chatId === chatId) {
        setMessages(messagingEngine.getMessages(chatId))
        setTimeout(scrollToBottom, 100)
      }
    }

    const handleMessageStatusChanged = (msg: Message) => {
      if (msg.chatId === chatId) {
        setMessages(messagingEngine.getMessages(chatId))
      }
    }

    messagingEngine.on("messageSent", handleMessageSent)
    messagingEngine.on("messageStatusChanged", handleMessageStatusChanged)

    return () => {
      messagingEngine.off("messageSent", handleMessageSent)
      messagingEngine.off("messageStatusChanged", handleMessageStatusChanged)
    }
  }, [chatId, scrollToBottom])

  useEffect(() => {
    scrollToBottom()
  }, [messages, scrollToBottom])

  const handleSend = async () => {
    if (!inputValue.trim()) return

    await messagingEngine.sendMessage(chatId, inputValue.trim(), "text", replyTo?.id)

    setInputValue("")
    setReplyTo(null)
    inputRef.current?.focus()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputValue(e.target.value)
    if (!isTyping) {
      setIsTyping(true)
      messagingEngine.setTyping(chatId, true)
    }
    setTimeout(() => {
      setIsTyping(false)
      messagingEngine.setTyping(chatId, false)
    }, 3000)
  }

  const handleDeleteMessage = async (messageId: string) => {
    await messagingEngine.deleteMessage(chatId, messageId)
    setMessages(messagingEngine.getMessages(chatId))
    setSelectedMessage(null)
  }

  const handleCopyMessage = (content: string) => {
    navigator.clipboard.writeText(content)
    setSelectedMessage(null)
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "read":
        return <CheckCheck className="w-3.5 md:w-4 h-3.5 md:h-4 text-teal-400" />
      case "delivered":
        return <CheckCheck className="w-3.5 md:w-4 h-3.5 md:h-4 text-slate-500" />
      case "sent":
        return <Check className="w-3.5 md:w-4 h-3.5 md:h-4 text-slate-500" />
      case "sending":
        return <Clock className="w-3 md:w-3.5 h-3 md:h-3.5 text-slate-600" />
      default:
        return null
    }
  }

  const groupMessagesByDate = (msgs: Message[]) => {
    const groups: { date: string; messages: Message[] }[] = []
    let currentDate = ""

    msgs.forEach((msg) => {
      const msgDate = new Date(msg.timestamp).toLocaleDateString("ar-SA", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })

      if (msgDate !== currentDate) {
        currentDate = msgDate
        groups.push({ date: msgDate, messages: [msg] })
      } else {
        groups[groups.length - 1].messages.push(msg)
      }
    })

    return groups
  }

  const emojis = ["😀", "😂", "❤️", "👍", "🔥", "🎉", "😍", "🤔", "👏", "💯", "✨", "🚀"]

  if (!chat) {
    return (
      <div className="h-full flex items-center justify-center bg-[#080c14]">
        <p className="text-slate-500">اختر محادثة للبدء</p>
      </div>
    )
  }

  const chatName = chat.name || partner?.displayName || "محادثة"
  const isGroup = chat.type === "group"

  return (
    <div className="h-full flex flex-col bg-[#080c14]">
      {/* Header */}
      <div className="flex items-center justify-between px-2 md:px-4 py-2 md:py-3 bg-[#0a0f18] border-b border-[#1e293b]/50">
        <div className="flex items-center gap-2 md:gap-3">
          {onBack && (
            <button onClick={onBack} className="p-2 rounded-lg hover:bg-[#0d1117] transition-colors">
              <ArrowRight className="w-5 h-5 text-slate-400" />
            </button>
          )}

          <div className="relative">
            <div className="w-9 md:w-10 h-9 md:h-10 rounded-full bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center overflow-hidden">
              {chat.avatar || partner?.avatar ? (
                <img src={chat.avatar || partner?.avatar} alt={chatName} className="w-full h-full object-cover" />
              ) : isGroup ? (
                <Users className="w-4 md:w-5 h-4 md:h-5 text-white" />
              ) : (
                <span className="text-base md:text-lg font-semibold text-white">{chatName.charAt(0)}</span>
              )}
            </div>
            {partner?.isOnline && !isGroup && (
              <div className="absolute bottom-0 left-0 w-2.5 md:w-3 h-2.5 md:h-3 rounded-full bg-emerald-400 border-2 border-[#0a0f18]" />
            )}
          </div>

          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="font-semibold text-white text-sm md:text-base">{chatName}</h3>
              {partner?.isVerified && <Shield className="w-3.5 md:w-4 h-3.5 md:h-4 text-teal-400" />}
            </div>
            <div className="flex items-center gap-1.5">
              {partner?.isOnline ? (
                <span className="text-[10px] md:text-xs text-emerald-400">متصل الآن</span>
              ) : partner?.lastSeen ? (
                <span className="text-[10px] md:text-xs text-slate-500">
                  آخر ظهور {messagingEngine.formatTimestamp(partner.lastSeen)}
                </span>
              ) : isGroup ? (
                <span className="text-[10px] md:text-xs text-slate-500">{chat.participants.length} أعضاء</span>
              ) : null}
              <Lock className="w-2.5 md:w-3 h-2.5 md:h-3 text-teal-400" />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-0.5 md:gap-1">
          <button className="p-1.5 md:p-2 rounded-lg hover:bg-[#0d1117] transition-colors">
            <Phone className="w-4 md:w-5 h-4 md:h-5 text-slate-400" />
          </button>
          <button className="p-1.5 md:p-2 rounded-lg hover:bg-[#0d1117] transition-colors hidden sm:block">
            <Video className="w-4 md:w-5 h-4 md:h-5 text-slate-400" />
          </button>
          <button className="p-1.5 md:p-2 rounded-lg hover:bg-[#0d1117] transition-colors hidden sm:block">
            <Search className="w-4 md:w-5 h-4 md:h-5 text-slate-400" />
          </button>
          <button className="p-1.5 md:p-2 rounded-lg hover:bg-[#0d1117] transition-colors">
            <MoreVertical className="w-4 md:w-5 h-4 md:h-5 text-slate-400" />
          </button>
        </div>
      </div>

      {/* E2E Encryption Banner */}
      <div className="flex items-center justify-center gap-2 py-1.5 md:py-2 bg-teal-500/5 border-b border-teal-500/10">
        <Lock className="w-3 md:w-3.5 h-3 md:h-3.5 text-teal-400" />
        <span className="text-[10px] md:text-xs text-teal-400">الرسائل مشفرة من طرف لطرف</span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 md:p-4 space-y-3 md:space-y-4 scrollbar-hide">
        {groupMessagesByDate(messages).map((group) => (
          <div key={group.date}>
            <div className="flex items-center justify-center my-3 md:my-4">
              <span className="px-2.5 md:px-3 py-1 rounded-full bg-[#0d1117] text-[10px] md:text-xs text-slate-500 border border-[#1e293b]/50">
                {group.date}
              </span>
            </div>

            <div className="space-y-1.5 md:space-y-2">
              {group.messages.map((message, index) => {
                const isMine = message.senderId === identity.id
                const showAvatar =
                  !isMine && isGroup && (index === 0 || group.messages[index - 1].senderId !== message.senderId)
                const sender = messagingEngine.getContact(message.senderId)
                const replyMessage = message.replyTo ? messages.find((m) => m.id === message.replyTo) : null

                return (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn("flex gap-2", isMine ? "justify-start" : "justify-end")}
                  >
                    {!isMine && showAvatar && isGroup && (
                      <div className="w-7 md:w-8 h-7 md:h-8 rounded-full bg-gradient-to-br from-teal-500 to-cyan-500 flex-shrink-0 flex items-center justify-center overflow-hidden">
                        {sender?.avatar ? (
                          <img
                            src={sender.avatar || "/placeholder.svg"}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-xs font-semibold text-white">
                            {sender?.displayName?.charAt(0) || "?"}
                          </span>
                        )}
                      </div>
                    )}
                    {!isMine && !showAvatar && isGroup && <div className="w-7 md:w-8 flex-shrink-0" />}

                    <div
                      onClick={() => setSelectedMessage(message)}
                      className={cn(
                        "max-w-[80%] md:max-w-[70%] rounded-2xl px-3 md:px-4 py-2 md:py-2.5 cursor-pointer transition-all hover:brightness-110",
                        isMine
                          ? "bg-gradient-to-br from-teal-600 to-cyan-600 rounded-br-md"
                          : "bg-[#0d1117] border border-[#1e293b]/50 rounded-bl-md",
                      )}
                    >
                      {isGroup && !isMine && showAvatar && (
                        <p className="text-[10px] md:text-xs text-teal-400 mb-1 font-medium">{sender?.displayName}</p>
                      )}

                      {replyMessage && (
                        <div
                          className={cn(
                            "mb-2 p-2 rounded-lg border-r-2",
                            isMine ? "bg-white/10 border-white/30" : "bg-[#080c14] border-teal-500",
                          )}
                        >
                          <p className="text-[10px] md:text-xs text-teal-400 mb-0.5">
                            {replyMessage.senderId === identity.id ? "أنت" : sender?.displayName}
                          </p>
                          <p className="text-[10px] md:text-xs text-slate-300 truncate">{replyMessage.content}</p>
                        </div>
                      )}

                      <p
                        className={cn(
                          "text-xs md:text-sm leading-relaxed whitespace-pre-wrap break-words",
                          isMine ? "text-white" : "text-slate-200",
                        )}
                      >
                        {message.content}
                      </p>

                      <div className={cn("flex items-center gap-1.5 mt-1", isMine ? "justify-start" : "justify-end")}>
                        <span className={cn("text-[9px] md:text-[10px]", isMine ? "text-white/60" : "text-slate-500")}>
                          {new Date(message.timestamp).toLocaleTimeString("ar-SA", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        {isMine && getStatusIcon(message.status)}
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Reply Preview */}
      <AnimatePresence>
        {replyTo && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="px-3 md:px-4 py-2 bg-[#0a0f18] border-t border-[#1e293b]/50"
          >
            <div className="flex items-center justify-between p-2 rounded-lg bg-[#0d1117] border-r-2 border-teal-500">
              <div>
                <p className="text-[10px] md:text-xs text-teal-400 mb-0.5">
                  الرد على {replyTo.senderId === identity.id ? "نفسك" : partner?.displayName}
                </p>
                <p className="text-xs md:text-sm text-slate-300 truncate max-w-[250px] md:max-w-[300px]">
                  {replyTo.content}
                </p>
              </div>
              <button onClick={() => setReplyTo(null)} className="p-1 rounded hover:bg-[#1e293b] transition-colors">
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input Area */}
      <div className="p-2 md:p-4 bg-[#0a0f18] border-t border-[#1e293b]/50">
        <div className="flex items-end gap-1.5 md:gap-2">
          <button className="p-2 md:p-2.5 rounded-xl hover:bg-[#0d1117] transition-colors">
            <Paperclip className="w-4 md:w-5 h-4 md:h-5 text-slate-400" />
          </button>

          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={inputValue}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="اكتب رسالة..."
              rows={1}
              className="w-full px-3 md:px-4 py-2.5 md:py-3 pr-10 md:pr-12 rounded-2xl bg-[#0d1117] border border-[#1e293b]/50 text-white placeholder-slate-500 text-sm outline-none focus:border-teal-500/50 transition-colors resize-none"
              dir="rtl"
              style={{ maxHeight: "120px" }}
            />
            <button
              onClick={() => setShowEmojiPicker(!showEmojiPicker)}
              className="absolute left-2 md:left-3 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-[#1e293b] transition-colors"
            >
              <Smile className="w-4 md:w-5 h-4 md:h-5 text-slate-400" />
            </button>

            {/* Emoji Picker */}
            <AnimatePresence>
              {showEmojiPicker && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute bottom-full left-0 mb-2 p-2 rounded-xl bg-[#0d1117] border border-[#1e293b] shadow-xl"
                >
                  <div className="grid grid-cols-6 gap-1">
                    {emojis.map((emoji) => (
                      <button
                        key={emoji}
                        onClick={() => {
                          setInputValue((prev) => prev + emoji)
                          setShowEmojiPicker(false)
                        }}
                        className="p-1.5 md:p-2 rounded-lg hover:bg-[#1e293b] transition-colors text-lg md:text-xl"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {inputValue.trim() ? (
            <button
              onClick={handleSend}
              className="p-2.5 md:p-3 rounded-xl bg-teal-500 hover:bg-teal-400 transition-colors"
            >
              <Send className="w-4 md:w-5 h-4 md:h-5 text-[#080c14]" />
            </button>
          ) : (
            <button className="p-2.5 md:p-3 rounded-xl hover:bg-[#0d1117] transition-colors">
              <Mic className="w-4 md:w-5 h-4 md:h-5 text-slate-400" />
            </button>
          )}
        </div>
      </div>

      {/* Message Options Modal */}
      <AnimatePresence>
        {selectedMessage && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/70 z-50"
              onClick={() => setSelectedMessage(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-32px)] max-w-xs z-50"
            >
              <div className="bg-[#0d1117] border border-[#1e293b] rounded-2xl overflow-hidden shadow-2xl">
                {[
                  {
                    icon: Reply,
                    label: "رد",
                    action: () => {
                      setReplyTo(selectedMessage)
                      setSelectedMessage(null)
                    },
                  },
                  { icon: Copy, label: "نسخ", action: () => handleCopyMessage(selectedMessage.content) },
                  { icon: Forward, label: "تحويل", action: () => setSelectedMessage(null) },
                  { icon: Pin, label: "تثبيت", action: () => setSelectedMessage(null) },
                  { icon: Trash2, label: "حذف", action: () => handleDeleteMessage(selectedMessage.id), danger: true },
                ].map((item) => (
                  <button
                    key={item.label}
                    onClick={item.action}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3 hover:bg-[#161b22] transition-colors",
                      item.danger && "text-red-400",
                    )}
                  >
                    <item.icon
                      className={cn("w-4 md:w-5 h-4 md:h-5", item.danger ? "text-red-400" : "text-slate-400")}
                    />
                    <span className={cn("text-sm", item.danger ? "text-red-400" : "text-white")}>{item.label}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
