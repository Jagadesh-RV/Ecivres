import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-xl border border-transparent bg-clip-padding text-sm font-semibold whitespace-nowrap transition-all duration-150 outline-none select-none cursor-pointer focus-visible:ring-3 focus-visible:ring-[#E14D2A]/30 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-[#141416] text-[#FAF8F4] shadow-sm hover:bg-[#27282D] hover:shadow-md",
        accent:
          "bg-[#E14D2A] text-white shadow-sm shadow-[#E14D2A]/25 hover:bg-[#C93F1E] hover:shadow-md",
        outline:
          "border-[#DDD6C8] bg-white text-[#141416] shadow-2xs hover:bg-[#FAF8F4] hover:border-[#C9C0AE]",
        secondary:
          "bg-[#ECE7DC] text-[#141416] hover:bg-[#E2DBCD]",
        ghost:
          "text-[#57534E] hover:bg-[#ECE7DC]/70 hover:text-[#141416]",
        destructive:
          "bg-red-50 text-red-700 border-red-200 hover:bg-red-100 focus-visible:border-red-400 focus-visible:ring-red-200",
        link: "text-[#E14D2A] underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-9 gap-1.5 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        xs: "h-7 gap-1 rounded-lg px-2.5 text-xs [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 rounded-lg px-3.5 text-xs [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-11 gap-2 rounded-xl px-5 text-sm [&_svg:not([class*='size-'])]:size-4",
        icon: "size-9",
        "icon-xs": "size-7 rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8 rounded-lg",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
