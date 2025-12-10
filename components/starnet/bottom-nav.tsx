"use client"

import type React from "react"
import { Home, Search, MessageCircle, Shield, Users } from "lucide-react"
import { useState } from "react"
import SearchPanel from "./search-panel"

interface NavItem {
  icon: React.ComponentType<{ className?: string }>
  label: string
  id: string
}

export default function BottomNav() {
  const [active, setActive] = useState("home")
  const [isSearchOpen, setIsSearchOpen] = useState(false)

  const items: NavItem[] = [
    { icon: Home, label: "الرئيسية", id: "home" },
    { icon: Search, label: "بحث", id: "search" },
    { icon: MessageCircle, label: "مراسلة", id: "messages" },
    { icon: Shield, label: "أمان", id: "security" },
    { icon: Users, label: "مجتمع", id: "community" },
  ]

  const handleNavClick = (id: string) => {
    if (id === "search") {
      setIsSearchOpen(true)
    } else {
      setActive(id)
    }
  }

  return (
    <>
      <nav className="fixed bottom-0 left-0 right-0 bg-[#0d0d1a]/95 backdrop-blur-md border-t border-[#2d2d5a] px-2 py-2 z-50">
        <div className="max-w-lg mx-auto flex items-center justify-around">
          {items.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              className={`flex flex-col items-center gap-1 px-4 py-2.5 rounded-xl transition-all ${
                active === item.id
                  ? "text-violet-400 bg-violet-500/10"
                  : "text-[#55557a] hover:text-white hover:bg-[#16162a]"
              }`}
            >
              <item.icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </button>
          ))}
        </div>
      </nav>

      <SearchPanel isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </>
  )
}
