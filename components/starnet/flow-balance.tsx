"use client"

import { Zap, TrendingUp, ArrowUpRight, ArrowDownLeft, Clock } from "lucide-react"
import { useEffect, useState } from "react"
import { flowEconomy, type FlowTransaction } from "@/lib/starnet/core"

interface FlowBalanceProps {
  identityId: string
  onBalanceUpdate: (balance: number) => void
}

export default function FlowBalance({ identityId, onBalanceUpdate }: FlowBalanceProps) {
  const [balance, setBalance] = useState(0)
  const [transactions, setTransactions] = useState<FlowTransaction[]>([])

  useEffect(() => {
    const currentBalance = flowEconomy.getBalance(identityId)
    setBalance(currentBalance)
    onBalanceUpdate(currentBalance)
    const txs = flowEconomy.getTransactions(identityId, 5)
    setTransactions(txs)
  }, [identityId, onBalanceUpdate])

  const balanceInfo = flowEconomy.getBalanceInfo(identityId)

  return (
    <div className="p-6 rounded-xl bg-[#16162a] border border-[#2d2d5a]">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-600/20 to-purple-600/20 border border-violet-500/20 flex items-center justify-center">
            <Zap className="w-6 h-6 text-violet-400" />
          </div>
          <div>
            <h3 className="font-semibold text-white">رصيد التدفق</h3>
            <p className="text-xs text-[#55557a] font-mono">Flow Economy</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
          <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-xs text-emerald-400">+12%</span>
        </div>
      </div>

      {/* Balance Display */}
      <div className="p-6 rounded-xl bg-gradient-to-br from-violet-600/20 to-purple-600/10 border border-violet-500/20 mb-4">
        <p className="text-[10px] text-[#8888aa] mb-1 font-mono tracking-wider">AVAILABLE BALANCE</p>
        <div className="flex items-baseline gap-2">
          <span className="text-5xl font-bold text-white">{balance}</span>
          <span className="text-lg text-violet-400 font-mono">FLOW</span>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="p-4 rounded-xl bg-[#0d0d1a] border border-[#2d2d5a]">
          <div className="flex items-center gap-2 mb-2">
            <ArrowDownLeft className="w-4 h-4 text-emerald-400" />
            <span className="text-xs text-[#8888aa]">المكتسب</span>
          </div>
          <p className="text-xl font-bold text-emerald-400">+{balanceInfo?.totalEarned || 0}</p>
        </div>
        <div className="p-4 rounded-xl bg-[#0d0d1a] border border-[#2d2d5a]">
          <div className="flex items-center gap-2 mb-2">
            <ArrowUpRight className="w-4 h-4 text-red-400" />
            <span className="text-xs text-[#8888aa]">المنفق</span>
          </div>
          <p className="text-xl font-bold text-red-400">-{balanceInfo?.totalSpent || 0}</p>
        </div>
      </div>

      {/* Recent Transactions */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Clock className="w-4 h-4 text-[#55557a]" />
          <span className="text-xs text-[#55557a] font-mono tracking-wider">RECENT TRANSACTIONS</span>
        </div>
        <div className="space-y-2">
          {transactions.slice(0, 3).map((tx) => (
            <div
              key={tx.id}
              className="flex items-center justify-between p-3 rounded-lg bg-[#0d0d1a] border border-[#2d2d5a]"
            >
              <div className="flex items-center gap-2">
                {tx.type === "grant" ? (
                  <ArrowDownLeft className="w-4 h-4 text-emerald-400" />
                ) : (
                  <ArrowUpRight className="w-4 h-4 text-red-400" />
                )}
                <span className="text-xs text-[#8888aa] truncate max-w-[150px]">{tx.reason}</span>
              </div>
              <span
                className={`text-sm font-mono font-bold ${tx.type === "grant" ? "text-emerald-400" : "text-red-400"}`}
              >
                {tx.type === "grant" ? "+" : "-"}
                {tx.amount}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
