"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Shield, ArrowLeft, Lock, Eye, EyeOff, Check, Key, Globe, Server, Fingerprint, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"

interface WelcomeScreenProps {
  onCreateIdentity: (password: string) => Promise<void>
  isCreating: boolean
}

export default function WelcomeScreen({ onCreateIdentity, isCreating }: WelcomeScreenProps) {
  const [step, setStep] = useState<"intro" | "values" | "password">("intro")
  const [acceptedValues, setAcceptedValues] = useState<Record<string, boolean>>({
    privacy: false,
    honesty: false,
    respect: false,
    security: false,
  })
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")

  const allValuesAccepted = Object.values(acceptedValues).every((v) => v)
  const passwordsMatch = password === confirmPassword && password.length >= 8

  const features = [
    {
      icon: Shield,
      title: "حماية مطلقة",
      description: "تشفير من طرف إلى طرف بمفاتيح 256-bit",
      gradient: "from-violet-500/20 to-purple-600/20",
    },
    {
      icon: Server,
      title: "اقتصاد التدفق",
      description: "نظام مكافآت عادل بدون وسطاء",
      gradient: "from-emerald-500/20 to-teal-600/20",
    },
    {
      icon: Globe,
      title: "شبكة القيم",
      description: "مجتمع مبني على الثقة والشفافية",
      gradient: "from-blue-500/20 to-cyan-600/20",
    },
  ]

  const valueItems = [
    { id: "privacy", label: "حماية الخصوصية", desc: "لن أشارك بيانات الآخرين دون إذنهم" },
    { id: "honesty", label: "الصدق في التعاملات", desc: "سأكون صادقاً في كل تفاعلاتي" },
    { id: "respect", label: "احترام المجتمع", desc: "سأحترم جميع أعضاء الشبكة" },
    { id: "security", label: "الأمان الرقمي", desc: "سأساهم في حماية الشبكة" },
  ]

  const handleCreateIdentity = async () => {
    if (!passwordsMatch) {
      setError("كلمة المرور يجب أن تكون 8 أحرف على الأقل ومتطابقة")
      return
    }
    setError("")
    await onCreateIdentity(password)
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 relative z-10">
      <div className="max-w-md w-full">
        {/* Logo */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-10">
          <div className="relative w-24 h-24 mx-auto mb-6">
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-violet-600/30 to-purple-800/30 blur-xl" />
            <div className="relative w-24 h-24 rounded-2xl bg-[#16162a] border border-[#2d2d5a] flex items-center justify-center shadow-2xl shadow-violet-900/20">
              <Shield className="w-12 h-12 text-violet-400" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-white mb-2 tracking-tight">StarNet</h1>
          <p className="text-[#8888aa]">البوابة إلى الإنترنت الآمن</p>
          <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#16162a] border border-[#2d2d5a]">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs text-[#8888aa] font-mono tracking-wider">SECURE CONNECTION</span>
          </div>
        </motion.div>

        <AnimatePresence mode="wait">
          {/* Step 1: Intro */}
          {step === "intro" && (
            <motion.div key="intro" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -50 }}>
              <div className="space-y-3 mb-8">
                {features.map((feature, index) => (
                  <motion.div
                    key={feature.title}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className={`relative overflow-hidden flex items-center gap-4 p-5 rounded-2xl bg-gradient-to-r ${feature.gradient} border border-[#2d2d5a] backdrop-blur-sm`}
                  >
                    <div className="w-14 h-14 rounded-xl bg-[#0d0d1a]/80 border border-[#2d2d5a] flex items-center justify-center flex-shrink-0">
                      <feature.icon className="w-7 h-7 text-violet-400" />
                    </div>
                    <div className="text-right flex-1">
                      <h3 className="font-semibold text-white text-lg">{feature.title}</h3>
                      <p className="text-sm text-[#8888aa]">{feature.description}</p>
                    </div>
                  </motion.div>
                ))}
              </div>

              <Button
                onClick={() => setStep("values")}
                className="w-full h-14 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white font-medium rounded-xl transition-all shadow-lg shadow-violet-900/30"
              >
                <Sparkles className="w-5 h-5 ml-2" />
                <span>ابدأ إنشاء هويتك</span>
                <ArrowLeft className="w-5 h-5 mr-2" />
              </Button>

              <p className="mt-6 text-center text-xs text-[#55557a] font-mono">
                StarNet Client v0.1.0 - Encrypted & Decentralized
              </p>
            </motion.div>
          )}

          {/* Step 2: Accept Values */}
          {step === "values" && (
            <motion.div
              key="values"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
            >
              <div className="mb-6 p-5 rounded-2xl bg-gradient-to-br from-violet-600/10 to-purple-600/10 border border-[#2d2d5a]">
                <div className="flex items-center gap-3 mb-2">
                  <Fingerprint className="w-6 h-6 text-violet-400" />
                  <h2 className="text-xl font-semibold text-white">بروتوكول القيم (SVP)</h2>
                </div>
                <p className="text-sm text-[#8888aa]">يجب الموافقة على جميع المبادئ للانضمام إلى الشبكة</p>
              </div>

              <div className="space-y-2 mb-6">
                {valueItems.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => setAcceptedValues((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                    className={`p-4 rounded-xl border cursor-pointer transition-all ${
                      acceptedValues[item.id]
                        ? "border-violet-500 bg-violet-500/10"
                        : "border-[#2d2d5a] bg-[#16162a] hover:border-[#3d3d7a]"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Checkbox
                        checked={acceptedValues[item.id]}
                        className="data-[state=checked]:bg-violet-600 data-[state=checked]:border-violet-600 border-[#3d3d6b]"
                      />
                      <div className="text-right flex-1">
                        <p className="font-medium text-white">{item.label}</p>
                        <p className="text-xs text-[#8888aa]">{item.desc}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => setStep("intro")}
                  className="flex-1 h-12 border-[#2d2d5a] bg-transparent text-[#8888aa] hover:bg-[#16162a] hover:text-white rounded-xl"
                >
                  رجوع
                </Button>
                <Button
                  onClick={() => setStep("password")}
                  disabled={!allValuesAccepted}
                  className="flex-1 h-12 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white rounded-xl disabled:opacity-40"
                >
                  متابعة
                </Button>
              </div>
            </motion.div>
          )}

          {/* Step 3: Create Password */}
          {step === "password" && (
            <motion.div
              key="password"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
            >
              <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-violet-600/20 to-purple-600/20 border border-[#2d2d5a] flex items-center justify-center">
                <Key className="w-10 h-10 text-violet-400" />
              </div>

              <div className="text-center mb-6">
                <h2 className="text-2xl font-semibold text-white mb-1">كلمة مرور التشفير</h2>
                <p className="text-sm text-[#8888aa]">تحمي مفاتيحك الخاصة - لا يمكن استرجاعها</p>
              </div>

              <div className="space-y-3 mb-4">
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    placeholder="كلمة المرور (8 أحرف على الأقل)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-14 pr-4 pl-12 text-right bg-[#16162a] border-[#2d2d5a] text-white placeholder:text-[#55557a] rounded-xl focus:border-violet-500 focus:ring-violet-500/20"
                    dir="rtl"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[#55557a] hover:text-white transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>

                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="تأكيد كلمة المرور"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="h-14 text-right bg-[#16162a] border-[#2d2d5a] text-white placeholder:text-[#55557a] rounded-xl focus:border-violet-500 focus:ring-violet-500/20"
                  dir="rtl"
                />

                {password.length > 0 && (
                  <div className="flex items-center gap-2 text-xs">
                    <div className={`w-2 h-2 rounded-full ${password.length >= 8 ? "bg-emerald-400" : "bg-red-400"}`} />
                    <span className={password.length >= 8 ? "text-emerald-400" : "text-red-400"}>
                      {password.length >= 8 ? "8 أحرف أو أكثر" : `${password.length}/8 أحرف`}
                    </span>
                  </div>
                )}

                {confirmPassword.length > 0 && (
                  <div className="flex items-center gap-2 text-xs">
                    <div className={`w-2 h-2 rounded-full ${passwordsMatch ? "bg-emerald-400" : "bg-red-400"}`} />
                    <span className={passwordsMatch ? "text-emerald-400" : "text-red-400"}>
                      {passwordsMatch ? "كلمات المرور متطابقة" : "كلمات المرور غير متطابقة"}
                    </span>
                  </div>
                )}

                {error && <p className="text-xs text-red-400">{error}</p>}
              </div>

              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 mb-6">
                <div className="flex items-start gap-3">
                  <Lock className="w-5 h-5 text-amber-400 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-[#8888aa] text-right">
                    <span className="text-amber-400 font-medium">تنبيه:</span> لا يمكن استرجاع كلمة المرور. احفظها في
                    مكان آمن.
                  </p>
                </div>
              </div>

              <div className="flex gap-3 mb-6">
                <Button
                  variant="outline"
                  onClick={() => setStep("values")}
                  className="flex-1 h-12 border-[#2d2d5a] bg-transparent text-[#8888aa] hover:bg-[#16162a] hover:text-white rounded-xl"
                  disabled={isCreating}
                >
                  رجوع
                </Button>
                <Button
                  onClick={handleCreateIdentity}
                  disabled={!passwordsMatch || isCreating}
                  className="flex-1 h-12 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white rounded-xl disabled:opacity-40"
                >
                  {isCreating ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>إنشاء الهوية</span>
                      <Shield className="w-5 h-5 mr-2" />
                    </>
                  )}
                </Button>
              </div>

              {/* Technical Details */}
              <div className="p-5 rounded-xl bg-[#16162a] border border-[#2d2d5a]">
                <p className="text-xs text-[#55557a] mb-3 font-mono tracking-wider">CRYPTOGRAPHIC KEYS:</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    { label: "ECDSA P-256", desc: "Signing Key" },
                    { label: "ECDH P-256", desc: "Encryption" },
                    { label: "SHA-256", desc: "Identity Hash" },
                    { label: "100 FLOW", desc: "Initial Balance" },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center gap-2 p-3 rounded-lg bg-[#0d0d1a] border border-[#2d2d5a]"
                    >
                      <Check className="w-3.5 h-3.5 text-violet-400" />
                      <div>
                        <span className="text-white font-mono text-[11px]">{item.label}</span>
                        <p className="text-[#55557a] text-[10px]">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
