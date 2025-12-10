"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  X,
  Settings,
  Shield,
  Globe,
  Zap,
  Lock,
  Eye,
  Trash2,
  Download,
  Upload,
  Key,
  Bell,
  HardDrive,
  Wifi,
  AlertTriangle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import type { LiquidIdentityData } from "@/lib/starnet/core"

interface SettingsPanelProps {
  isOpen: boolean
  onClose: () => void
  identity: LiquidIdentityData
}

interface SettingSection {
  id: string
  label: string
  icon: typeof Settings
}

export default function SettingsPanel({ isOpen, onClose, identity }: SettingsPanelProps) {
  const [activeSection, setActiveSection] = useState("security")
  const [settings, setSettings] = useState({
    // Security
    autoLock: true,
    lockTimeout: 5,
    biometricAuth: false,
    // Privacy
    hideIdentity: false,
    anonymousMode: false,
    blockTrackers: true,
    // Network
    p2pEnabled: true,
    web2Bridge: true,
    maxConnections: 50,
    // Notifications
    pushNotifications: true,
    soundEnabled: true,
    // Storage
    cacheEnabled: true,
    maxCacheSize: 100,
  })

  const sections: SettingSection[] = [
    { id: "security", label: "الأمان", icon: Shield },
    { id: "privacy", label: "الخصوصية", icon: Eye },
    { id: "network", label: "الشبكة", icon: Globe },
    { id: "notifications", label: "الإشعارات", icon: Bell },
    { id: "storage", label: "التخزين", icon: HardDrive },
    { id: "identity", label: "الهوية", icon: Key },
    { id: "danger", label: "منطقة الخطر", icon: AlertTriangle },
  ]

  const updateSetting = (key: keyof typeof settings, value: boolean | number) => {
    setSettings((prev) => ({ ...prev, [key]: value }))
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
                  <Settings className="w-5 h-5 text-violet-400" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-white">الإعدادات</h2>
                  <p className="text-xs text-[#55557a] font-mono">System Configuration</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="w-10 h-10 rounded-xl bg-[#16162a] border border-[#2d2d5a] flex items-center justify-center hover:bg-[#1f1f3a] transition-colors"
              >
                <X className="w-5 h-5 text-[#8888aa]" />
              </button>
            </div>

            <div className="flex gap-6">
              {/* Sidebar */}
              <div className="w-48 flex-shrink-0">
                <nav className="space-y-1">
                  {sections.map((section) => (
                    <button
                      key={section.id}
                      onClick={() => setActiveSection(section.id)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-colors ${
                        activeSection === section.id
                          ? "bg-violet-600/20 text-violet-400 border border-violet-500/20"
                          : "text-[#8888aa] hover:text-white hover:bg-[#16162a]"
                      }`}
                    >
                      <section.icon className="w-4 h-4" />
                      <span>{section.label}</span>
                    </button>
                  ))}
                </nav>
              </div>

              {/* Content */}
              <div className="flex-1">
                {/* Security Section */}
                {activeSection === "security" && (
                  <div className="space-y-6">
                    <div className="p-6 rounded-xl bg-[#16162a] border border-[#2d2d5a]">
                      <h3 className="text-lg font-semibold text-white mb-4">إعدادات الأمان</h3>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-white">القفل التلقائي</p>
                            <p className="text-xs text-[#55557a]">قفل التطبيق بعد فترة عدم نشاط</p>
                          </div>
                          <Switch
                            checked={settings.autoLock}
                            onCheckedChange={(checked) => updateSetting("autoLock", checked)}
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-white">المصادقة البيومترية</p>
                            <p className="text-xs text-[#55557a]">استخدام بصمة الإصبع أو الوجه</p>
                          </div>
                          <Switch
                            checked={settings.biometricAuth}
                            onCheckedChange={(checked) => updateSetting("biometricAuth", checked)}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="p-6 rounded-xl bg-[#16162a] border border-[#2d2d5a]">
                      <h3 className="text-lg font-semibold text-white mb-4">معلومات التشفير</h3>
                      <div className="space-y-3">
                        {[
                          { label: "خوارزمية التوقيع", value: "ECDSA P-256" },
                          { label: "خوارزمية التشفير", value: "ECDH + AES-256-GCM" },
                          { label: "خوارزمية الهاش", value: "SHA-256" },
                          { label: "اشتقاق المفتاح", value: "PBKDF2 (100K iterations)" },
                        ].map((item) => (
                          <div
                            key={item.label}
                            className="flex items-center justify-between p-3 rounded-lg bg-[#0d0d1a] border border-[#2d2d5a]"
                          >
                            <span className="text-sm text-[#8888aa]">{item.label}</span>
                            <span className="text-sm text-white font-mono">{item.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Privacy Section */}
                {activeSection === "privacy" && (
                  <div className="space-y-6">
                    <div className="p-6 rounded-xl bg-[#16162a] border border-[#2d2d5a]">
                      <h3 className="text-lg font-semibold text-white mb-4">إعدادات الخصوصية</h3>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-white">إخفاء الهوية</p>
                            <p className="text-xs text-[#55557a]">إخفاء معرّف الهوية في التفاعلات</p>
                          </div>
                          <Switch
                            checked={settings.hideIdentity}
                            onCheckedChange={(checked) => updateSetting("hideIdentity", checked)}
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-white">الوضع المجهول</p>
                            <p className="text-xs text-[#55557a]">عدم ربط الأنشطة بالهوية الرئيسية</p>
                          </div>
                          <Switch
                            checked={settings.anonymousMode}
                            onCheckedChange={(checked) => updateSetting("anonymousMode", checked)}
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-white">حظر المتتبعين</p>
                            <p className="text-xs text-[#55557a]">حظر جميع محاولات التتبع تلقائياً</p>
                          </div>
                          <Switch
                            checked={settings.blockTrackers}
                            onCheckedChange={(checked) => updateSetting("blockTrackers", checked)}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Network Section */}
                {activeSection === "network" && (
                  <div className="space-y-6">
                    <div className="p-6 rounded-xl bg-[#16162a] border border-[#2d2d5a]">
                      <h3 className="text-lg font-semibold text-white mb-4">إعدادات الشبكة</h3>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-white">اتصال P2P</p>
                            <p className="text-xs text-[#55557a]">الاتصال المباشر مع الأقران</p>
                          </div>
                          <Switch
                            checked={settings.p2pEnabled}
                            onCheckedChange={(checked) => updateSetting("p2pEnabled", checked)}
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-white">جسر الويب التقليدي</p>
                            <p className="text-xs text-[#55557a]">الوصول الآمن للويب التقليدي</p>
                          </div>
                          <Switch
                            checked={settings.web2Bridge}
                            onCheckedChange={(checked) => updateSetting("web2Bridge", checked)}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="p-6 rounded-xl bg-[#16162a] border border-[#2d2d5a]">
                      <h3 className="text-lg font-semibold text-white mb-4">حالة الاتصال</h3>
                      <div className="grid grid-cols-2 gap-3">
                        {[
                          { label: "البروتوكول", value: "SGN v1.0", icon: Wifi },
                          { label: "الأقران المتصلين", value: "12", icon: Globe },
                          { label: "الكمون", value: "45ms", icon: Zap },
                          { label: "التشفير", value: "نشط", icon: Lock },
                        ].map((item) => (
                          <div key={item.label} className="p-4 rounded-xl bg-[#0d0d1a] border border-[#2d2d5a]">
                            <item.icon className="w-5 h-5 text-violet-400 mb-2" />
                            <p className="text-lg font-bold text-white">{item.value}</p>
                            <p className="text-xs text-[#55557a]">{item.label}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Identity Section */}
                {activeSection === "identity" && (
                  <div className="space-y-6">
                    <div className="p-6 rounded-xl bg-[#16162a] border border-[#2d2d5a]">
                      <h3 className="text-lg font-semibold text-white mb-4">معلومات الهوية</h3>
                      <div className="space-y-3">
                        <div className="p-4 rounded-xl bg-[#0d0d1a] border border-[#2d2d5a]">
                          <p className="text-xs text-[#55557a] mb-1 font-mono">IDENTITY HASH</p>
                          <p className="text-sm text-white font-mono break-all">{identity.id}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="p-4 rounded-xl bg-[#0d0d1a] border border-[#2d2d5a]">
                            <p className="text-xs text-[#55557a] mb-1">السمعة</p>
                            <p className="text-lg font-bold text-white">{identity.reputation.toFixed(1)}</p>
                          </div>
                          <div className="p-4 rounded-xl bg-[#0d0d1a] border border-[#2d2d5a]">
                            <p className="text-xs text-[#55557a] mb-1">التدفق</p>
                            <p className="text-lg font-bold text-white">{identity.flowBalance}</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <Button className="flex-1 h-11 bg-[#16162a] border border-[#2d2d5a] text-white hover:bg-[#1f1f3a] rounded-xl">
                        <Download className="w-4 h-4 ml-2" />
                        تصدير الهوية
                      </Button>
                      <Button className="flex-1 h-11 bg-[#16162a] border border-[#2d2d5a] text-white hover:bg-[#1f1f3a] rounded-xl">
                        <Upload className="w-4 h-4 ml-2" />
                        استيراد هوية
                      </Button>
                    </div>
                  </div>
                )}

                {/* Danger Zone */}
                {activeSection === "danger" && (
                  <div className="space-y-6">
                    <div className="p-6 rounded-xl bg-red-500/10 border border-red-500/20">
                      <h3 className="text-lg font-semibold text-red-400 mb-4">منطقة الخطر</h3>
                      <p className="text-sm text-[#8888aa] mb-4">هذه الإجراءات لا يمكن التراجع عنها. يرجى الحذر.</p>
                      <div className="space-y-3">
                        <Button
                          variant="outline"
                          className="w-full h-11 border-red-500/30 text-red-400 hover:bg-red-500/10 rounded-xl bg-transparent"
                        >
                          <Trash2 className="w-4 h-4 ml-2" />
                          مسح جميع البيانات المحلية
                        </Button>
                        <Button
                          variant="outline"
                          className="w-full h-11 border-red-500/30 text-red-400 hover:bg-red-500/10 rounded-xl bg-transparent"
                        >
                          <AlertTriangle className="w-4 h-4 ml-2" />
                          حذف الهوية نهائياً
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Notifications Section */}
                {activeSection === "notifications" && (
                  <div className="p-6 rounded-xl bg-[#16162a] border border-[#2d2d5a]">
                    <h3 className="text-lg font-semibold text-white mb-4">إعدادات الإشعارات</h3>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-white">الإشعارات الفورية</p>
                          <p className="text-xs text-[#55557a]">استلام إشعارات فورية</p>
                        </div>
                        <Switch
                          checked={settings.pushNotifications}
                          onCheckedChange={(checked) => updateSetting("pushNotifications", checked)}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-white">الأصوات</p>
                          <p className="text-xs text-[#55557a]">تشغيل صوت عند الإشعارات</p>
                        </div>
                        <Switch
                          checked={settings.soundEnabled}
                          onCheckedChange={(checked) => updateSetting("soundEnabled", checked)}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Storage Section */}
                {activeSection === "storage" && (
                  <div className="space-y-6">
                    <div className="p-6 rounded-xl bg-[#16162a] border border-[#2d2d5a]">
                      <h3 className="text-lg font-semibold text-white mb-4">إعدادات التخزين</h3>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-white">التخزين المؤقت</p>
                            <p className="text-xs text-[#55557a]">تخزين البيانات للوصول السريع</p>
                          </div>
                          <Switch
                            checked={settings.cacheEnabled}
                            onCheckedChange={(checked) => updateSetting("cacheEnabled", checked)}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="p-6 rounded-xl bg-[#16162a] border border-[#2d2d5a]">
                      <h3 className="text-lg font-semibold text-white mb-4">استخدام التخزين</h3>
                      <div className="space-y-3">
                        {[
                          { label: "بيانات الهوية", size: "2.5 KB" },
                          { label: "التطبيقات المثبتة", size: "15.2 MB" },
                          { label: "ذاكرة التخزين المؤقت", size: "8.7 MB" },
                          { label: "المعاملات", size: "124 KB" },
                        ].map((item) => (
                          <div
                            key={item.label}
                            className="flex items-center justify-between p-3 rounded-lg bg-[#0d0d1a] border border-[#2d2d5a]"
                          >
                            <span className="text-sm text-[#8888aa]">{item.label}</span>
                            <span className="text-sm text-white font-mono">{item.size}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
