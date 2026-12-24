"use client"

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { XIcon } from "lucide-react"
import { Button } from "./button"

/** A titled window over the page, closed by the button, Escape or a click outside. */
export function Dialog({ title, open, onOpenChange, children }: {
  title: string; open: boolean; onOpenChange: (open: boolean) => void; children: React.ReactNode
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/30 data-open:animate-in data-open:fade-in-0" />
        <DialogPrimitive.Popup className="fixed top-1/2 left-1/2 z-50 grid max-h-[92dvh] w-[min(26rem,calc(100vw-2rem))] -translate-1/2 gap-4 overflow-y-auto rounded-2xl border bg-popover p-4 text-popover-foreground shadow-lg outline-none">
          <div className="flex items-center justify-between gap-3">
            <DialogPrimitive.Title className="text-xl font-bold">{title}</DialogPrimitive.Title>
            <DialogPrimitive.Close render={<Button variant="ghost" size="icon" aria-label="বন্ধ করুন" />}><XIcon className="size-5" aria-hidden /></DialogPrimitive.Close>
          </div>
          {children}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
