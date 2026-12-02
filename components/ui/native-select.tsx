import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

/**
 * `<select>` nativo com a cara dos campos do site. O estilo `base-nova` do
 * shadcn só traz o Select em popover; nos formulários com poucas opções (UF,
 * assunto) o nativo basta e abre o seletor do próprio aparelho no celular.
 */
function NativeSelect({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
        className
      )}
      {...props}
    />
  )
}

export { NativeSelect }
