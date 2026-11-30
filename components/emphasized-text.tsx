import { splitEmphasis } from "@/lib/emphasis";

/**
 * Texto com os trechos entre `**` em destaque (ver `lib/emphasis.ts`). A
 * ênfase é peso + cor cheia: o corpo de leitura do site é `foreground/70`, e
 * só o peso quase não aparece nele.
 */
export function EmphasizedText({ text }: { text: string }) {
  return (
    <>
      {splitEmphasis(text).map((part, index) =>
        part.isEmphasized ? (
          // O índice é estável: o texto é dado estático, nunca reordenado.
          <strong key={index} className="font-bold text-foreground">
            {part.text}
          </strong>
        ) : (
          part.text
        ),
      )}
    </>
  );
}
