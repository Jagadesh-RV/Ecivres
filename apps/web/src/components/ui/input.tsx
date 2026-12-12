import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-10 w-full min-w-0 rounded-xl border border-[#DDD6C8] bg-[#FAF8F4]/70 px-3 py-1.5 text-sm text-[#141416] transition-all outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-[#8A857B] focus-visible:bg-white focus-visible:border-[#141416] focus-visible:ring-3 focus-visible:ring-[#E14D2A]/15 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-[#EFECE4] disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20",
        className
      )}
      {...props}
    />
  )
}

export { Input }
