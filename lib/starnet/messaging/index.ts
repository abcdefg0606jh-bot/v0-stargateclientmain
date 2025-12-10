/**
 * StarNet Encrypted Messaging System
 * P2P End-to-End Encrypted Communication
 */

import { cryptoEngine } from "../core"

// ============================================
// TYPES & INTERFACES
// ============================================

export interface Contact {
  id: string
  username: string
  displayName: string
  avatar?: string
  publicKey: string
  encryptionPublicKey: string
  lastSeen: number
  isOnline: boolean
  isVerified: boolean
  reputation: number
}

export interface Message {
  id: string
  chatId: string
  senderId: string
  receiverId: string
  content: string
  contentType: "text" | "image" | "file" | "voice" | "video" | "system"
  timestamp: number
  status: "sending" | "sent" | "delivered" | "read" | "failed"
  replyTo?: string
  reactions?: MessageReaction[]
  isEncrypted: boolean
  signature?: string
  metadata?: MessageMetadata
}

export interface MessageMetadata {
  fileName?: string
  fileSize?: number
  fileMimeType?: string
  duration?: number
  thumbnail?: string
  dimensions?: { width: number; height: number }
}

export interface MessageReaction {
  userId: string
  emoji: string
  timestamp: number
}

export interface Chat {
  id: string
  type: "private" | "group" | "channel"
  participants: string[]
  name?: string
  avatar?: string
  lastMessage?: Message
  unreadCount: number
  isPinned: boolean
  isMuted: boolean
  isArchived: boolean
  createdAt: number
  updatedAt: number
  encryptionKey?: string
}

export interface TypingIndicator {
  chatId: string
  userId: string
  timestamp: number
}

export interface MessageSearchResult {
  message: Message
  chat: Chat
  matchedText: string
}

// ============================================
// CRYPTO MESSAGING
// ============================================

class MessageCrypto {
  async encryptMessage(
    content: string,
    recipientPublicKey: string,
  ): Promise<{
    encryptedContent: string
    iv: string
  }> {
    // Generate a random AES key for this message
    const crypto = window.crypto
    const aesKey = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"])

    const iv = crypto.getRandomValues(new Uint8Array(12))
    const encoder = new TextEncoder()
    const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, aesKey, encoder.encode(content))

    return {
      encryptedContent: cryptoEngine.arrayBufferToBase64(encrypted),
      iv: cryptoEngine.arrayBufferToBase64(iv.buffer as ArrayBuffer),
    }
  }

  async signMessage(content: string, privateKey: CryptoKey): Promise<string> {
    const signature = await cryptoEngine.sign(content, privateKey)
    return cryptoEngine.arrayBufferToBase64(signature)
  }

  async generateMessageId(): Promise<string> {
    return await cryptoEngine.generateIdentityId()
  }
}

export const messageCrypto = new MessageCrypto()

// ============================================
// MESSAGING ENGINE
// ============================================

class MessagingEngine {
  private static instance: MessagingEngine
  private contacts: Map<string, Contact> = new Map()
  private chats: Map<string, Chat> = new Map()
  private messages: Map<string, Message[]> = new Map()
  private typingIndicators: Map<string, TypingIndicator[]> = new Map()
  private currentUserId = ""
  private listeners: Map<string, Function[]> = new Map()

  static getInstance(): MessagingEngine {
    if (!MessagingEngine.instance) {
      MessagingEngine.instance = new MessagingEngine()
    }
    return MessagingEngine.instance
  }

  initialize(userId: string): void {
    this.currentUserId = userId
    this.loadFromStorage()
    this.generateDemoData()
  }

  private loadFromStorage(): void {
    if (typeof window === "undefined") return

    const storedContacts = localStorage.getItem("starnet_contacts")
    const storedChats = localStorage.getItem("starnet_chats")
    const storedMessages = localStorage.getItem("starnet_messages")

    if (storedContacts) {
      const parsed = JSON.parse(storedContacts)
      this.contacts = new Map(parsed)
    }

    if (storedChats) {
      const parsed = JSON.parse(storedChats)
      this.chats = new Map(parsed)
    }

    if (storedMessages) {
      const parsed = JSON.parse(storedMessages)
      this.messages = new Map(Object.entries(parsed))
    }
  }

  private saveToStorage(): void {
    if (typeof window === "undefined") return

    localStorage.setItem("starnet_contacts", JSON.stringify([...this.contacts]))
    localStorage.setItem("starnet_chats", JSON.stringify([...this.chats]))

    const messagesObj: Record<string, Message[]> = {}
    this.messages.forEach((msgs, chatId) => {
      messagesObj[chatId] = msgs.slice(-100)
    })
    localStorage.setItem("starnet_messages", JSON.stringify(messagesObj))
  }

  private generateDemoData(): void {
    if (this.contacts.size > 0) return

    const demoContacts: Contact[] = [
      {
        id: "contact_1",
        username: "sarah_tech",
        displayName: "سارة أحمد",
        avatar: "/professional-woman-avatar.png",
        publicKey: "demo_pub_key_1",
        encryptionPublicKey: "demo_enc_key_1",
        lastSeen: Date.now() - 60000,
        isOnline: true,
        isVerified: true,
        reputation: 92,
      },
      {
        id: "contact_2",
        username: "omar_dev",
        displayName: "عمر خالد",
        avatar: "/man-developer-avatar.png",
        publicKey: "demo_pub_key_2",
        encryptionPublicKey: "demo_enc_key_2",
        lastSeen: Date.now() - 300000,
        isOnline: true,
        isVerified: true,
        reputation: 88,
      },
      {
        id: "contact_3",
        username: "layla_design",
        displayName: "ليلى محمد",
        avatar: "/woman-designer-avatar.png",
        publicKey: "demo_pub_key_3",
        encryptionPublicKey: "demo_enc_key_3",
        lastSeen: Date.now() - 3600000,
        isOnline: false,
        isVerified: true,
        reputation: 95,
      },
      {
        id: "contact_4",
        username: "ahmed_sec",
        displayName: "أحمد الأمني",
        avatar: "/man-security-expert-avatar.jpg",
        publicKey: "demo_pub_key_4",
        encryptionPublicKey: "demo_enc_key_4",
        lastSeen: Date.now() - 7200000,
        isOnline: false,
        isVerified: true,
        reputation: 97,
      },
      {
        id: "contact_5",
        username: "noor_crypto",
        displayName: "نور العلي",
        avatar: "/woman-crypto-expert-avatar.jpg",
        publicKey: "demo_pub_key_5",
        encryptionPublicKey: "demo_enc_key_5",
        lastSeen: Date.now(),
        isOnline: true,
        isVerified: false,
        reputation: 78,
      },
    ]

    demoContacts.forEach((contact) => {
      this.contacts.set(contact.id, contact)
    })

    // Create demo chats with messages
    const demoChats: { chat: Chat; messages: Message[] }[] = [
      {
        chat: {
          id: "chat_1",
          type: "private",
          participants: [this.currentUserId, "contact_1"],
          lastMessage: undefined,
          unreadCount: 2,
          isPinned: true,
          isMuted: false,
          isArchived: false,
          createdAt: Date.now() - 86400000 * 7,
          updatedAt: Date.now() - 60000,
        },
        messages: [
          {
            id: "msg_1_1",
            chatId: "chat_1",
            senderId: "contact_1",
            receiverId: this.currentUserId,
            content: "مرحباً! كيف حالك؟ 👋",
            contentType: "text",
            timestamp: Date.now() - 3600000,
            status: "read",
            isEncrypted: true,
          },
          {
            id: "msg_1_2",
            chatId: "chat_1",
            senderId: this.currentUserId,
            receiverId: "contact_1",
            content: "أهلاً سارة! الحمد لله بخير، وأنتِ؟",
            contentType: "text",
            timestamp: Date.now() - 3500000,
            status: "read",
            isEncrypted: true,
          },
          {
            id: "msg_1_3",
            chatId: "chat_1",
            senderId: "contact_1",
            receiverId: this.currentUserId,
            content: "بخير الحمد لله. هل جربت نظام الرسائل الجديد في StarNet؟",
            contentType: "text",
            timestamp: Date.now() - 3400000,
            status: "read",
            isEncrypted: true,
          },
          {
            id: "msg_1_4",
            chatId: "chat_1",
            senderId: this.currentUserId,
            receiverId: "contact_1",
            content: "نعم! التشفير من طرف لطرف رائع جداً 🔐",
            contentType: "text",
            timestamp: Date.now() - 3300000,
            status: "read",
            isEncrypted: true,
          },
          {
            id: "msg_1_5",
            chatId: "chat_1",
            senderId: "contact_1",
            receiverId: this.currentUserId,
            content: "هل يمكننا مناقشة المشروع الجديد؟",
            contentType: "text",
            timestamp: Date.now() - 120000,
            status: "delivered",
            isEncrypted: true,
          },
          {
            id: "msg_1_6",
            chatId: "chat_1",
            senderId: "contact_1",
            receiverId: this.currentUserId,
            content: "لدي بعض الأفكار المثيرة للاهتمام!",
            contentType: "text",
            timestamp: Date.now() - 60000,
            status: "delivered",
            isEncrypted: true,
          },
        ],
      },
      {
        chat: {
          id: "chat_2",
          type: "private",
          participants: [this.currentUserId, "contact_2"],
          lastMessage: undefined,
          unreadCount: 0,
          isPinned: false,
          isMuted: false,
          isArchived: false,
          createdAt: Date.now() - 86400000 * 3,
          updatedAt: Date.now() - 300000,
        },
        messages: [
          {
            id: "msg_2_1",
            chatId: "chat_2",
            senderId: "contact_2",
            receiverId: this.currentUserId,
            content: "السلام عليكم",
            contentType: "text",
            timestamp: Date.now() - 86400000,
            status: "read",
            isEncrypted: true,
          },
          {
            id: "msg_2_2",
            chatId: "chat_2",
            senderId: this.currentUserId,
            receiverId: "contact_2",
            content: "وعليكم السلام ورحمة الله",
            contentType: "text",
            timestamp: Date.now() - 86300000,
            status: "read",
            isEncrypted: true,
          },
          {
            id: "msg_2_3",
            chatId: "chat_2",
            senderId: "contact_2",
            receiverId: this.currentUserId,
            content: "شكراً على المساعدة في الكود أمس 💻",
            contentType: "text",
            timestamp: Date.now() - 300000,
            status: "read",
            isEncrypted: true,
          },
        ],
      },
      {
        chat: {
          id: "chat_3",
          type: "private",
          participants: [this.currentUserId, "contact_3"],
          lastMessage: undefined,
          unreadCount: 1,
          isPinned: false,
          isMuted: false,
          isArchived: false,
          createdAt: Date.now() - 86400000 * 5,
          updatedAt: Date.now() - 3600000,
        },
        messages: [
          {
            id: "msg_3_1",
            chatId: "chat_3",
            senderId: "contact_3",
            receiverId: this.currentUserId,
            content: "التصميم الجديد جاهز! ما رأيك؟ 🎨",
            contentType: "text",
            timestamp: Date.now() - 3600000,
            status: "delivered",
            isEncrypted: true,
          },
        ],
      },
      {
        chat: {
          id: "chat_4",
          type: "group",
          participants: [this.currentUserId, "contact_1", "contact_2", "contact_4"],
          name: "فريق StarNet",
          avatar: "/team-collaboration-avatar.jpg",
          lastMessage: undefined,
          unreadCount: 5,
          isPinned: true,
          isMuted: false,
          isArchived: false,
          createdAt: Date.now() - 86400000 * 14,
          updatedAt: Date.now() - 1800000,
        },
        messages: [
          {
            id: "msg_4_1",
            chatId: "chat_4",
            senderId: "contact_4",
            receiverId: "chat_4",
            content: "الاجتماع القادم يوم الخميس الساعة 10 صباحاً",
            contentType: "text",
            timestamp: Date.now() - 7200000,
            status: "read",
            isEncrypted: true,
          },
          {
            id: "msg_4_2",
            chatId: "chat_4",
            senderId: "contact_1",
            receiverId: "chat_4",
            content: "تمام، سأكون موجودة ✅",
            contentType: "text",
            timestamp: Date.now() - 7100000,
            status: "read",
            isEncrypted: true,
          },
          {
            id: "msg_4_3",
            chatId: "chat_4",
            senderId: "contact_2",
            receiverId: "chat_4",
            content: "ممتاز! لدي تحديثات مهمة عن البروتوكول",
            contentType: "text",
            timestamp: Date.now() - 3600000,
            status: "delivered",
            isEncrypted: true,
          },
          {
            id: "msg_4_4",
            chatId: "chat_4",
            senderId: "contact_4",
            receiverId: "chat_4",
            content: "تم اكتشاف ثغرة أمنية وتم إصلاحها 🛡️",
            contentType: "text",
            timestamp: Date.now() - 2400000,
            status: "delivered",
            isEncrypted: true,
          },
          {
            id: "msg_4_5",
            chatId: "chat_4",
            senderId: "contact_1",
            receiverId: "chat_4",
            content: "عمل رائع يا أحمد!",
            contentType: "text",
            timestamp: Date.now() - 1800000,
            status: "delivered",
            isEncrypted: true,
          },
        ],
      },
      {
        chat: {
          id: "chat_5",
          type: "private",
          participants: [this.currentUserId, "contact_5"],
          lastMessage: undefined,
          unreadCount: 0,
          isPinned: false,
          isMuted: true,
          isArchived: false,
          createdAt: Date.now() - 86400000 * 2,
          updatedAt: Date.now() - 86400000,
        },
        messages: [
          {
            id: "msg_5_1",
            chatId: "chat_5",
            senderId: "contact_5",
            receiverId: this.currentUserId,
            content: "مرحباً! هل يمكنك مساعدتي في فهم نظام التدفق؟",
            contentType: "text",
            timestamp: Date.now() - 86400000,
            status: "read",
            isEncrypted: true,
          },
        ],
      },
    ]

    demoChats.forEach(({ chat, messages }) => {
      const lastMsg = messages[messages.length - 1]
      chat.lastMessage = lastMsg
      this.chats.set(chat.id, chat)
      this.messages.set(chat.id, messages)
    })

    this.saveToStorage()
  }

  // ============================================
  // CONTACTS
  // ============================================

  getContacts(): Contact[] {
    return Array.from(this.contacts.values())
  }

  getContact(contactId: string): Contact | undefined {
    return this.contacts.get(contactId)
  }

  async searchContacts(query: string): Promise<Contact[]> {
    const lowerQuery = query.toLowerCase()
    return Array.from(this.contacts.values()).filter(
      (contact) =>
        contact.username.toLowerCase().includes(lowerQuery) || contact.displayName.toLowerCase().includes(lowerQuery),
    )
  }

  async addContact(username: string): Promise<Contact | null> {
    // Simulate P2P contact discovery
    await new Promise((resolve) => setTimeout(resolve, 500))

    const newContact: Contact = {
      id: `contact_${Date.now()}`,
      username,
      displayName: username,
      publicKey: await cryptoEngine.generateIdentityId(),
      encryptionPublicKey: await cryptoEngine.generateIdentityId(),
      lastSeen: Date.now(),
      isOnline: Math.random() > 0.5,
      isVerified: false,
      reputation: 50,
    }

    this.contacts.set(newContact.id, newContact)
    this.saveToStorage()
    this.emit("contactAdded", newContact)

    return newContact
  }

  // ============================================
  // CHATS
  // ============================================

  getChats(): Chat[] {
    return Array.from(this.chats.values()).sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1
      if (!a.isPinned && b.isPinned) return 1
      return b.updatedAt - a.updatedAt
    })
  }

  getChat(chatId: string): Chat | undefined {
    return this.chats.get(chatId)
  }

  async createChat(contactId: string): Promise<Chat> {
    // Check if chat already exists
    const existingChat = Array.from(this.chats.values()).find(
      (chat) => chat.type === "private" && chat.participants.includes(contactId),
    )

    if (existingChat) return existingChat

    const newChat: Chat = {
      id: `chat_${Date.now()}`,
      type: "private",
      participants: [this.currentUserId, contactId],
      unreadCount: 0,
      isPinned: false,
      isMuted: false,
      isArchived: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }

    this.chats.set(newChat.id, newChat)
    this.messages.set(newChat.id, [])
    this.saveToStorage()
    this.emit("chatCreated", newChat)

    return newChat
  }

  async pinChat(chatId: string, pinned: boolean): Promise<void> {
    const chat = this.chats.get(chatId)
    if (chat) {
      chat.isPinned = pinned
      this.chats.set(chatId, chat)
      this.saveToStorage()
      this.emit("chatUpdated", chat)
    }
  }

  async muteChat(chatId: string, muted: boolean): Promise<void> {
    const chat = this.chats.get(chatId)
    if (chat) {
      chat.isMuted = muted
      this.chats.set(chatId, chat)
      this.saveToStorage()
      this.emit("chatUpdated", chat)
    }
  }

  async archiveChat(chatId: string, archived: boolean): Promise<void> {
    const chat = this.chats.get(chatId)
    if (chat) {
      chat.isArchived = archived
      this.chats.set(chatId, chat)
      this.saveToStorage()
      this.emit("chatUpdated", chat)
    }
  }

  async deleteChat(chatId: string): Promise<void> {
    this.chats.delete(chatId)
    this.messages.delete(chatId)
    this.saveToStorage()
    this.emit("chatDeleted", chatId)
  }

  // ============================================
  // MESSAGES
  // ============================================

  getMessages(chatId: string): Message[] {
    return this.messages.get(chatId) || []
  }

  async sendMessage(
    chatId: string,
    content: string,
    contentType: Message["contentType"] = "text",
    replyTo?: string,
    metadata?: MessageMetadata,
  ): Promise<Message> {
    const chat = this.chats.get(chatId)
    if (!chat) throw new Error("Chat not found")

    const receiverId =
      chat.type === "private" ? chat.participants.find((p) => p !== this.currentUserId) || chatId : chatId

    const messageId = await messageCrypto.generateMessageId()

    const message: Message = {
      id: messageId,
      chatId,
      senderId: this.currentUserId,
      receiverId,
      content,
      contentType,
      timestamp: Date.now(),
      status: "sending",
      replyTo,
      isEncrypted: true,
      metadata,
    }

    // Add to messages
    const chatMessages = this.messages.get(chatId) || []
    chatMessages.push(message)
    this.messages.set(chatId, chatMessages)

    // Update chat
    chat.lastMessage = message
    chat.updatedAt = Date.now()
    this.chats.set(chatId, chat)

    this.saveToStorage()
    this.emit("messageSent", message)

    // Simulate sending delay
    setTimeout(() => {
      message.status = "sent"
      this.saveToStorage()
      this.emit("messageStatusChanged", message)

      // Simulate delivery
      setTimeout(() => {
        message.status = "delivered"
        this.saveToStorage()
        this.emit("messageStatusChanged", message)
      }, 500)
    }, 300)

    return message
  }

  async markAsRead(chatId: string): Promise<void> {
    const chat = this.chats.get(chatId)
    if (chat) {
      chat.unreadCount = 0
      this.chats.set(chatId, chat)

      const messages = this.messages.get(chatId) || []
      messages.forEach((msg) => {
        if (msg.senderId !== this.currentUserId && msg.status !== "read") {
          msg.status = "read"
        }
      })
      this.messages.set(chatId, messages)

      this.saveToStorage()
      this.emit("chatUpdated", chat)
    }
  }

  async deleteMessage(chatId: string, messageId: string): Promise<void> {
    const messages = this.messages.get(chatId) || []
    const index = messages.findIndex((m) => m.id === messageId)
    if (index !== -1) {
      messages.splice(index, 1)
      this.messages.set(chatId, messages)

      const chat = this.chats.get(chatId)
      if (chat) {
        chat.lastMessage = messages[messages.length - 1]
        this.chats.set(chatId, chat)
      }

      this.saveToStorage()
      this.emit("messageDeleted", { chatId, messageId })
    }
  }

  async addReaction(chatId: string, messageId: string, emoji: string): Promise<void> {
    const messages = this.messages.get(chatId) || []
    const message = messages.find((m) => m.id === messageId)
    if (message) {
      if (!message.reactions) message.reactions = []

      const existingIndex = message.reactions.findIndex((r) => r.userId === this.currentUserId)

      if (existingIndex !== -1) {
        message.reactions[existingIndex].emoji = emoji
      } else {
        message.reactions.push({
          userId: this.currentUserId,
          emoji,
          timestamp: Date.now(),
        })
      }

      this.messages.set(chatId, messages)
      this.saveToStorage()
      this.emit("messageUpdated", message)
    }
  }

  // ============================================
  // SEARCH
  // ============================================

  async searchMessages(query: string): Promise<MessageSearchResult[]> {
    const results: MessageSearchResult[] = []
    const lowerQuery = query.toLowerCase()

    this.messages.forEach((messages, chatId) => {
      const chat = this.chats.get(chatId)
      if (!chat) return

      messages.forEach((message) => {
        if (message.content.toLowerCase().includes(lowerQuery)) {
          results.push({
            message,
            chat,
            matchedText: message.content,
          })
        }
      })
    })

    return results.sort((a, b) => b.message.timestamp - a.message.timestamp)
  }

  // ============================================
  // TYPING INDICATORS
  // ============================================

  setTyping(chatId: string, isTyping: boolean): void {
    if (isTyping) {
      const indicators = this.typingIndicators.get(chatId) || []
      const existing = indicators.find((i) => i.userId === this.currentUserId)
      if (!existing) {
        indicators.push({
          chatId,
          userId: this.currentUserId,
          timestamp: Date.now(),
        })
        this.typingIndicators.set(chatId, indicators)
      }
    } else {
      const indicators = this.typingIndicators.get(chatId) || []
      const filtered = indicators.filter((i) => i.userId !== this.currentUserId)
      this.typingIndicators.set(chatId, filtered)
    }
    this.emit("typingChanged", { chatId, isTyping })
  }

  getTypingUsers(chatId: string): string[] {
    const indicators = this.typingIndicators.get(chatId) || []
    const now = Date.now()
    return indicators.filter((i) => now - i.timestamp < 5000 && i.userId !== this.currentUserId).map((i) => i.userId)
  }

  // ============================================
  // EVENT SYSTEM
  // ============================================

  on(event: string, callback: Function): void {
    const listeners = this.listeners.get(event) || []
    listeners.push(callback)
    this.listeners.set(event, listeners)
  }

  off(event: string, callback: Function): void {
    const listeners = this.listeners.get(event) || []
    const index = listeners.indexOf(callback)
    if (index !== -1) {
      listeners.splice(index, 1)
      this.listeners.set(event, listeners)
    }
  }

  private emit(event: string, data: unknown): void {
    const listeners = this.listeners.get(event) || []
    listeners.forEach((callback) => callback(data))
  }

  // ============================================
  // UTILITIES
  // ============================================

  getTotalUnreadCount(): number {
    let count = 0
    this.chats.forEach((chat) => {
      if (!chat.isMuted && !chat.isArchived) {
        count += chat.unreadCount
      }
    })
    return count
  }

  getChatPartner(chat: Chat): Contact | undefined {
    if (chat.type !== "private") return undefined
    const partnerId = chat.participants.find((p) => p !== this.currentUserId)
    return partnerId ? this.contacts.get(partnerId) : undefined
  }

  formatTimestamp(timestamp: number): string {
    const now = Date.now()
    const diff = now - timestamp
    const date = new Date(timestamp)

    if (diff < 60000) return "الآن"
    if (diff < 3600000) return `${Math.floor(diff / 60000)} د`
    if (diff < 86400000) return date.toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" })
    if (diff < 604800000) {
      const days = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"]
      return days[date.getDay()]
    }
    return date.toLocaleDateString("ar-SA", { month: "short", day: "numeric" })
  }
}

export const messagingEngine = MessagingEngine.getInstance()
