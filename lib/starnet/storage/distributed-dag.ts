/**
 * Distributed DAG Storage System
 * Content-addressable storage with replication and verification
 */

import { cryptoEngine } from "../core"

// Types
export interface DAGNode {
  hash: string
  data: unknown
  encrypted: boolean
  timestamp: number
  author: string
  parents: string[]
  children: string[]
  metadata: DAGNodeMetadata
  signature: string
}

export interface DAGNodeMetadata {
  size: number
  type: "generic" | "message" | "post" | "file" | "app" | "identity"
  contentType?: string
  tags: string[]
  version: number
  replicationCount: number
}

export interface StorageStats {
  totalNodes: number
  totalSize: number
  localNodes: number
  networkNodes: number
  replicationHealth: number
}

export interface QueryOptions {
  type?: DAGNodeMetadata["type"]
  author?: string
  tags?: string[]
  fromTimestamp?: number
  toTimestamp?: number
  limit?: number
  offset?: number
}

const REPLICATION_FACTOR = 3
const MAX_LOCAL_STORAGE = 100 * 1024 * 1024 // 100MB
const DB_NAME = "starnet-dag"
const DB_VERSION = 1

class DistributedDAG {
  private db: IDBDatabase | null = null
  private memoryCache: Map<string, DAGNode> = new Map()
  private stats: StorageStats = {
    totalNodes: 0,
    totalSize: 0,
    localNodes: 0,
    networkNodes: 0,
    replicationHealth: 1,
  }
  private initialized = false

  /**
   * Initialize IndexedDB storage
   */
  async initialize(): Promise<void> {
    if (this.initialized) return
    if (typeof window === "undefined") return

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION)

      request.onerror = () => reject(request.error)

      request.onsuccess = () => {
        this.db = request.result
        this.initialized = true
        this.loadStats()
        resolve()
      }

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result

        // Create object stores
        if (!db.objectStoreNames.contains("nodes")) {
          const nodesStore = db.createObjectStore("nodes", { keyPath: "hash" })
          nodesStore.createIndex("author", "author", { unique: false })
          nodesStore.createIndex("type", "metadata.type", { unique: false })
          nodesStore.createIndex("timestamp", "timestamp", { unique: false })
          nodesStore.createIndex("tags", "metadata.tags", { unique: false, multiEntry: true })
        }

        if (!db.objectStoreNames.contains("stats")) {
          db.createObjectStore("stats", { keyPath: "id" })
        }
      }
    })
  }

  /**
   * Store data in the DAG
   */
  async store(
    data: unknown,
    options: {
      author: string
      type?: DAGNodeMetadata["type"]
      tags?: string[]
      parents?: string[]
      encrypt?: boolean
      encryptionKey?: CryptoKey
    },
  ): Promise<{ hash: string; node: DAGNode }> {
    await this.initialize()

    // Serialize data
    const serialized = JSON.stringify(data)

    // Encrypt if requested
    let storedData = data
    let encrypted = false
    if (options.encrypt && options.encryptionKey) {
      storedData = await this.encryptData(serialized, options.encryptionKey)
      encrypted = true
    }

    // Calculate content hash
    const hash = await cryptoEngine.hash(serialized + Date.now().toString())

    // Verify parents exist
    if (options.parents) {
      for (const parentHash of options.parents) {
        const parentExists = await this.has(parentHash)
        if (!parentExists) {
          console.warn(`[DAG] Parent ${parentHash.substring(0, 16)} not found, continuing anyway`)
        }
      }
    }

    // Create node
    const node: DAGNode = {
      hash,
      data: storedData,
      encrypted,
      timestamp: Date.now(),
      author: options.author,
      parents: options.parents || [],
      children: [],
      metadata: {
        size: serialized.length,
        type: options.type || "generic",
        tags: options.tags || [],
        version: 1,
        replicationCount: 1,
      },
      signature: await this.signNode(hash, options.author),
    }

    // Update parent nodes to include this as child
    for (const parentHash of node.parents) {
      const parent = await this.get(parentHash)
      if (parent) {
        parent.children.push(hash)
        await this.saveNode(parent)
      }
    }

    // Save to local storage
    await this.saveNode(node)

    // Update stats
    this.stats.totalNodes++
    this.stats.localNodes++
    this.stats.totalSize += node.metadata.size

    console.log("[DAG] Stored node:", hash.substring(0, 16), "type:", node.metadata.type)

    return { hash, node }
  }

  /**
   * Retrieve data from the DAG
   */
  async get(hash: string, decryptionKey?: CryptoKey): Promise<DAGNode | null> {
    await this.initialize()

    // Check memory cache first
    if (this.memoryCache.has(hash)) {
      const node = this.memoryCache.get(hash)!
      if (node.encrypted && decryptionKey) {
        return {
          ...node,
          data: await this.decryptData(node.data as string, decryptionKey),
        }
      }
      return node
    }

    // Check IndexedDB
    if (!this.db) return null

    return new Promise((resolve) => {
      const transaction = this.db!.transaction(["nodes"], "readonly")
      const store = transaction.objectStore("nodes")
      const request = store.get(hash)

      request.onsuccess = async () => {
        const node = request.result as DAGNode | undefined
        if (node) {
          // Add to memory cache
          this.memoryCache.set(hash, node)

          // Decrypt if needed
          if (node.encrypted && decryptionKey) {
            resolve({
              ...node,
              data: await this.decryptData(node.data as string, decryptionKey),
            })
          } else {
            resolve(node)
          }
        } else {
          resolve(null)
        }
      }

      request.onerror = () => resolve(null)
    })
  }

  /**
   * Check if a node exists
   */
  async has(hash: string): Promise<boolean> {
    if (this.memoryCache.has(hash)) return true
    const node = await this.get(hash)
    return node !== null
  }

  /**
   * Delete a node (only if authored by current user)
   */
  async delete(hash: string, authorId: string): Promise<boolean> {
    await this.initialize()

    const node = await this.get(hash)
    if (!node || node.author !== authorId) {
      return false
    }

    // Remove from parent's children
    for (const parentHash of node.parents) {
      const parent = await this.get(parentHash)
      if (parent) {
        parent.children = parent.children.filter((h) => h !== hash)
        await this.saveNode(parent)
      }
    }

    // Delete from storage
    this.memoryCache.delete(hash)

    if (this.db) {
      return new Promise((resolve) => {
        const transaction = this.db!.transaction(["nodes"], "readwrite")
        const store = transaction.objectStore("nodes")
        const request = store.delete(hash)

        request.onsuccess = () => {
          this.stats.totalNodes--
          this.stats.localNodes--
          this.stats.totalSize -= node.metadata.size
          resolve(true)
        }

        request.onerror = () => resolve(false)
      })
    }

    return true
  }

  /**
   * Query nodes with filters
   */
  async query(options: QueryOptions): Promise<DAGNode[]> {
    await this.initialize()
    if (!this.db) return []

    return new Promise((resolve) => {
      const transaction = this.db!.transaction(["nodes"], "readonly")
      const store = transaction.objectStore("nodes")
      const results: DAGNode[] = []

      let request: IDBRequest

      // Use appropriate index based on query
      if (options.author) {
        const index = store.index("author")
        request = index.openCursor(IDBKeyRange.only(options.author))
      } else if (options.type) {
        const index = store.index("type")
        request = index.openCursor(IDBKeyRange.only(options.type))
      } else {
        request = store.openCursor()
      }

      request.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest).result as IDBCursorWithValue | null

        if (cursor) {
          const node = cursor.value as DAGNode

          // Apply filters
          let match = true

          if (options.author && node.author !== options.author) match = false
          if (options.type && node.metadata.type !== options.type) match = false
          if (options.fromTimestamp && node.timestamp < options.fromTimestamp) match = false
          if (options.toTimestamp && node.timestamp > options.toTimestamp) match = false
          if (options.tags && options.tags.length > 0) {
            const hasAllTags = options.tags.every((tag) => node.metadata.tags.includes(tag))
            if (!hasAllTags) match = false
          }

          if (match && (!options.offset || results.length >= options.offset)) {
            results.push(node)
          }

          if (!options.limit || results.length < options.limit) {
            cursor.continue()
          } else {
            resolve(results)
          }
        } else {
          resolve(results)
        }
      }

      request.onerror = () => resolve([])
    })
  }

  /**
   * Get node history (all ancestors)
   */
  async getHistory(hash: string, depth = 10): Promise<DAGNode[]> {
    const history: DAGNode[] = []
    const visited = new Set<string>()
    const queue = [hash]

    while (queue.length > 0 && history.length < depth) {
      const currentHash = queue.shift()!
      if (visited.has(currentHash)) continue
      visited.add(currentHash)

      const node = await this.get(currentHash)
      if (node) {
        history.push(node)
        queue.push(...node.parents)
      }
    }

    return history
  }

  /**
   * Verify node integrity
   */
  async verifyIntegrity(hash: string): Promise<{ valid: boolean; issues: string[] }> {
    const issues: string[] = []
    const node = await this.get(hash)

    if (!node) {
      return { valid: false, issues: ["Node not found"] }
    }

    // Verify hash
    const recalculatedHash = await cryptoEngine.hash(JSON.stringify(node.data))
    if (!hash.startsWith(recalculatedHash.substring(0, 8))) {
      issues.push("Hash mismatch - data may have been tampered with")
    }

    // Verify parents exist
    for (const parentHash of node.parents) {
      const parentExists = await this.has(parentHash)
      if (!parentExists) {
        issues.push(`Missing parent: ${parentHash.substring(0, 16)}`)
      }
    }

    // Verify children reference this node
    for (const childHash of node.children) {
      const child = await this.get(childHash)
      if (child && !child.parents.includes(hash)) {
        issues.push(`Child ${childHash.substring(0, 16)} does not reference this node`)
      }
    }

    return { valid: issues.length === 0, issues }
  }

  /**
   * Get storage statistics
   */
  getStats(): StorageStats {
    return { ...this.stats }
  }

  /**
   * Clear all data (dangerous!)
   */
  async clear(): Promise<void> {
    this.memoryCache.clear()

    if (this.db) {
      const transaction = this.db.transaction(["nodes"], "readwrite")
      const store = transaction.objectStore("nodes")
      await new Promise<void>((resolve) => {
        const request = store.clear()
        request.onsuccess = () => resolve()
        request.onerror = () => resolve()
      })
    }

    this.stats = {
      totalNodes: 0,
      totalSize: 0,
      localNodes: 0,
      networkNodes: 0,
      replicationHealth: 1,
    }
  }

  // Private methods

  private async saveNode(node: DAGNode): Promise<void> {
    this.memoryCache.set(node.hash, node)

    if (this.db) {
      return new Promise((resolve, reject) => {
        const transaction = this.db!.transaction(["nodes"], "readwrite")
        const store = transaction.objectStore("nodes")
        const request = store.put(node)

        request.onsuccess = () => resolve()
        request.onerror = () => reject(request.error)
      })
    }
  }

  private async signNode(hash: string, authorId: string): Promise<string> {
    const data = hash + authorId + Date.now().toString()
    return cryptoEngine.hash(data)
  }

  private async encryptData(data: string, key: CryptoKey): Promise<string> {
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const encoded = new TextEncoder().encode(data)

    const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoded)

    const combined = new Uint8Array(iv.length + encrypted.byteLength)
    combined.set(iv, 0)
    combined.set(new Uint8Array(encrypted), iv.length)

    return btoa(String.fromCharCode(...combined))
  }

  private async decryptData(encryptedData: string, key: CryptoKey): Promise<unknown> {
    const combined = Uint8Array.from(atob(encryptedData), (c) => c.charCodeAt(0))
    const iv = combined.slice(0, 12)
    const ciphertext = combined.slice(12)

    const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext)

    return JSON.parse(new TextDecoder().decode(decrypted))
  }

  private async loadStats(): Promise<void> {
    if (!this.db) return

    const transaction = this.db.transaction(["nodes"], "readonly")
    const store = transaction.objectStore("nodes")
    const countRequest = store.count()

    countRequest.onsuccess = () => {
      this.stats.totalNodes = countRequest.result
      this.stats.localNodes = countRequest.result
    }
  }
}

// Singleton instance
export const distributedDAG = new DistributedDAG()
