"use client"

import type React from "react"

import { Toaster as Sonner } from "sonner"

type ToasterProps = React.ComponentProps<typeof Sonner>

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="dark"
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-[#16213e] group-[.toaster]:text-[#e5e5e5] group-[.toaster]:border-[#7c3aed]/20 group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-[#a1a1aa]",
          actionButton: "group-[.toast]:bg-[#7c3aed] group-[.toast]:text-white",
          cancelButton: "group-[.toast]:bg-[#1a1a2e] group-[.toast]:text-[#a1a1aa]",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
