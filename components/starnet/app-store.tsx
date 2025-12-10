"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  X,
  Download,
  Play,
  Square,
  Trash2,
  Shield,
  Lock,
  Globe,
  Zap,
  Database,
  MessageCircle,
  Wallet,
  Vote,
  Fingerprint,
  CheckCircle,
  AlertTriangle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { appRegistry, appEngine, type AppManifest, type InstalledApp, type AppPermission } from "@/lib/starnet/apps"
import { toast } from "sonner"

interface AppStoreProps {
  isOpen: boolean
  onClose: () => void
  identityId: string
}

const permissionIcons: Record<AppPermission, typeof Shield> = {
  storage: Database,
  network: Globe,
  crypto: Lock,
  identity: Fingerprint,
  flow: Zap,
  ui: Shield,
  notifications: MessageCircle,
  camera: Shield,
  microphone: Shield,
  location: Globe,
}

const permissionLabels: Record<AppPermission, string> = {
  storage: "تخزين البيانات",
  network: "الوصول للشبكة",
  crypto: "التشفير",
  identity: "الهوية",
  flow: "التدفق",
  ui: "واجهة المستخدم",
  notifications: "الإشعارات",
  camera: "الكاميرا",
  microphone: "الميكروفون",
  location: "الموقع",
}

const categoryIcons: Record<string, typeof Shield> = {
  communication: MessageCircle,
  storage: Database,
  finance: Wallet,
  governance: Vote,
  content: Globe,
  security: Shield,
}

export default function AppStore({ isOpen, onClose, identityId }: AppStoreProps) {
  const [apps, setApps] = useState<AppManifest[]>([])
  const [installedApps, setInstalledApps] = useState<InstalledApp[]>([])
  const [selectedApp, setSelectedApp] = useState<AppManifest | null>(null)
  const [selectedPermissions, setSelectedPermissions] = useState<AppPermission[]>([])
  const [isInstalling, setIsInstalling] = useState(false)
  const [activeTab, setActiveTab] = useState<"store" | "installed">("store")

  useEffect(() => {
    setApps(appRegistry.getAllApps())
    setInstalledApps(appEngine.getInstalledApps())
  }, [isOpen])

  const handleInstall = async () => {
    if (!selectedApp) return

    setIsInstalling(true)
    try {
      await appEngine.installApp(selectedApp.id, selectedPermissions, identityId)
      setInstalledApps(appEngine.getInstalledApps())
      toast.success(`تم تثبيت ${selectedApp.name}`, {
        description: "التطبيق جاهز للاستخدام",
      })
      setSelectedApp(null)
      setSelectedPermissions([])
    } catch (error) {
      toast.error("فشل التثبيت", {
        description: error instanceof Error ? error.message : "خطأ غير معروف",
      })
    } finally {
      setIsInstalling(false)
    }
  }

  const handleUninstall = async (appId: string) => {
    try {
      await appEngine.uninstallApp(appId)
      setInstalledApps(appEngine.getInstalledApps())
      toast.success("تم إلغاء التثبيت")
    } catch (error) {
      toast.error("فشل إلغاء التثبيت")
    }
  }

  const handleLaunch = async (appId: string) => {
    try {
      await appEngine.launchApp(appId)
      setInstalledApps(appEngine.getInstalledApps())
      toast.success("تم تشغيل التطبيق")
    } catch (error) {
      toast.error("فشل التشغيل")
    }
  }

  const handleStop = async (appId: string) => {
    try {
      await appEngine.stopApp(appId)
      setInstalledApps(appEngine.getInstalledApps())
      toast.success("تم إيقاف التطبيق")
    } catch (error) {
      toast.error("فشل الإيقاف")
    }
  }

  const togglePermission = (permission: AppPermission) => {
    setSelectedPermissions((prev) =>
      prev.includes(permission) ? prev.filter((p) => p !== permission) : [...prev, permission],
    )
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-[#0d0d1a]/95 backdrop-blur-xl overflow-y-auto"
        >
          <div className="max-w-4xl mx-auto px-4 py-8">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600/20 to-purple-600/20 border border-violet-500/20 flex items-center justify-center">
                  <Download className="w-5 h-5 text-violet-400" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-white">متجر التطبيقات</h2>
                  <p className="text-xs text-[#55557a] font-mono">StarNet App Store</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="w-10 h-10 rounded-xl bg-[#16162a] border border-[#2d2d5a] flex items-center justify-center hover:bg-[#1f1f3a] transition-colors"
              >
                <X className="w-5 h-5 text-[#8888aa]" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 mb-6">
              <button
                onClick={() => setActiveTab("store")}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                  activeTab === "store"
                    ? "bg-violet-600 text-white"
                    : "bg-[#16162a] text-[#8888aa] hover:text-white border border-[#2d2d5a]"
                }`}
              >
                المتجر ({apps.length})
              </button>
              <button
                onClick={() => setActiveTab("installed")}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                  activeTab === "installed"
                    ? "bg-violet-600 text-white"
                    : "bg-[#16162a] text-[#8888aa] hover:text-white border border-[#2d2d5a]"
                }`}
              >
                المثبتة ({installedApps.length})
              </button>
            </div>

            {/* App Selection Modal */}
            <AnimatePresence>
              {selectedApp && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="fixed inset-0 z-60 flex items-center justify-center p-4"
                >
                  <div className="absolute inset-0 bg-black/50" onClick={() => setSelectedApp(null)} />
                  <div className="relative w-full max-w-lg p-6 rounded-2xl bg-[#16162a] border border-[#2d2d5a]">
                    <h3 className="text-xl font-semibold text-white mb-2">{selectedApp.name}</h3>
                    <p className="text-sm text-[#8888aa] mb-4">{selectedApp.description}</p>

                    <div className="mb-4">
                      <p className="text-sm text-[#55557a] mb-2">الصلاحيات المطلوبة:</p>
                      <div className="space-y-2">
                        {selectedApp.permissions.map((permission) => {
                          const Icon = permissionIcons[permission]
                          const isSelected = selectedPermissions.includes(permission)
                          return (
                            <button
                              key={permission}
                              onClick={() => togglePermission(permission)}
                              className={`w-full flex items-center justify-between p-3 rounded-xl border transition-colors ${
                                isSelected
                                  ? "border-violet-500 bg-violet-500/10"
                                  : "border-[#2d2d5a] bg-[#0d0d1a] hover:border-[#3d3d7a]"
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <Icon className="w-4 h-4 text-violet-400" />
                                <span className="text-sm text-white">{permissionLabels[permission]}</span>
                              </div>
                              {isSelected && <CheckCircle className="w-4 h-4 text-emerald-400" />}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 mb-4">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5" />
                        <p className="text-xs text-[#8888aa]">
                          <span className="text-amber-400 font-medium">تكلفة التثبيت:</span> 5 FLOW
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <Button
                        variant="outline"
                        onClick={() => setSelectedApp(null)}
                        className="flex-1 h-11 border-[#2d2d5a] bg-transparent text-[#8888aa] hover:bg-[#0d0d1a] hover:text-white rounded-xl"
                      >
                        إلغاء
                      </Button>
                      <Button
                        onClick={handleInstall}
                        disabled={isInstalling || selectedPermissions.length === 0}
                        className="flex-1 h-11 bg-violet-600 hover:bg-violet-500 text-white rounded-xl disabled:opacity-40"
                      >
                        {isInstalling ? (
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <>
                            <Download className="w-4 h-4 ml-2" />
                            تثبيت
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Store Tab */}
            {activeTab === "store" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {apps.map((app) => {
                  const isInstalled = appEngine.isInstalled(app.id)
                  const CategoryIcon = categoryIcons[app.category] || Shield

                  return (
                    <motion.div
                      key={app.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-5 rounded-xl bg-[#16162a] border border-[#2d2d5a] hover:border-[#3d3d7a] transition-colors"
                    >
                      <div className="flex items-start gap-4">
                        <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-violet-600/20 to-purple-600/20 border border-violet-500/20 flex items-center justify-center flex-shrink-0">
                          <CategoryIcon className="w-7 h-7 text-violet-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-white mb-1">{app.name}</h3>
                          <p className="text-sm text-[#8888aa] mb-2 line-clamp-2">{app.description}</p>
                          <div className="flex items-center gap-2 flex-wrap">
                            {app.tags.slice(0, 3).map((tag) => (
                              <span
                                key={tag}
                                className="text-[10px] px-2 py-0.5 rounded-full bg-[#0d0d1a] border border-[#2d2d5a] text-[#8888aa]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 pt-4 border-t border-[#2d2d5a] flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs text-[#55557a]">
                          <span>{app.permissions.length} صلاحيات</span>
                          <span>•</span>
                          <span>v{app.version}</span>
                        </div>
                        {isInstalled ? (
                          <span className="text-xs text-emerald-400 flex items-center gap-1">
                            <CheckCircle className="w-3 h-3" />
                            مثبت
                          </span>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => {
                              setSelectedApp(app)
                              setSelectedPermissions([])
                            }}
                            className="h-8 px-3 bg-violet-600 hover:bg-violet-500 text-white text-xs rounded-lg"
                          >
                            <Download className="w-3 h-3 ml-1" />
                            تثبيت
                          </Button>
                        )}
                      </div>
                    </motion.div>
                  )
                })}
              </div>
            )}

            {/* Installed Tab */}
            {activeTab === "installed" && (
              <div className="space-y-4">
                {installedApps.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-[#16162a] border border-[#2d2d5a] flex items-center justify-center">
                      <Download className="w-10 h-10 text-[#3d3d6b]" />
                    </div>
                    <h3 className="text-lg font-semibold text-white mb-2">لا توجد تطبيقات مثبتة</h3>
                    <p className="text-sm text-[#55557a]">قم بتثبيت تطبيقات من المتجر</p>
                  </div>
                ) : (
                  installedApps.map((installed) => {
                    const CategoryIcon = categoryIcons[installed.manifest.category] || Shield
                    const isRunning = appEngine.isRunning(installed.manifest.id)

                    return (
                      <motion.div
                        key={installed.manifest.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-5 rounded-xl bg-[#16162a] border border-[#2d2d5a]"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-4">
                            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-violet-600/20 to-purple-600/20 border border-violet-500/20 flex items-center justify-center flex-shrink-0">
                              <CategoryIcon className="w-7 h-7 text-violet-400" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <h3 className="font-semibold text-white">{installed.manifest.name}</h3>
                                {isRunning && (
                                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-400/10 border border-emerald-400/20 text-emerald-400">
                                    قيد التشغيل
                                  </span>
                                )}
                              </div>
                              <p className="text-sm text-[#8888aa] mb-2">{installed.manifest.description}</p>
                              <div className="flex items-center gap-4 text-xs text-[#55557a]">
                                <span>التدفق المنفق: {installed.flowSpent}</span>
                                <span>آخر استخدام: {new Date(installed.lastUsed).toLocaleDateString("ar")}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {isRunning ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleStop(installed.manifest.id)}
                                className="h-9 px-3 border-red-500/30 text-red-400 hover:bg-red-500/10 rounded-lg"
                              >
                                <Square className="w-3 h-3 ml-1" />
                                إيقاف
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                onClick={() => handleLaunch(installed.manifest.id)}
                                className="h-9 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg"
                              >
                                <Play className="w-3 h-3 ml-1" />
                                تشغيل
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleUninstall(installed.manifest.id)}
                              className="h-9 px-3 border-[#2d2d5a] text-[#8888aa] hover:text-red-400 hover:border-red-500/30 rounded-lg"
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    )
                  })
                )}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
