import { EmphasizedText } from "@/components/emphasized-text";
import { isPolicyFact, POLICY_FACT_LABELS, POLICY_FACTS } from "@/lib/data/policies";
import { splitPolicyText } from "@/lib/policy-text";

/**
 * Um parágrafo de política com os dados da editora no lugar das lacunas. Dado
 * que ainda não chegou aparece marcado — só no rascunho: a página não vai ao ar
 * com lacuna aberta (ver `ARE_POLICIES_APPROVED`).
 */
export function PolicyText({ text }: { text: string }) {
  return (
    <>
      {splitPolicyText(text).map((part, index) => {
        // O índice é estável: o texto é dado estático, nunca reordenado.
        if (part.kind === "text") {
          return <EmphasizedText key={index} text={part.text} />;
        }
        if (!isPolicyFact(part.key)) {
          return null;
        }
        return (
          POLICY_FACTS[part.key] ?? (
            <mark
              key={index}
              className="rounded-sm bg-brand-yellow/40 px-1 font-sans text-sm text-foreground"
            >
              a confirmar: {POLICY_FACT_LABELS[part.key]}
            </mark>
          )
        );
      })}
    </>
  );
}
