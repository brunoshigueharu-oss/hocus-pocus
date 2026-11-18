import type { Ref } from "react";

import type { RemovedLine } from "./use-undoable-removal";

type UndoNoticeProps = {
  ref: Ref<HTMLDivElement>;
  removed: readonly RemovedLine[];
  onUndo: (line: RemovedLine) => void;
};

/** Itens removidos nesta visita, cada um com seu "Desfazer". */
export function UndoNotice({ ref, removed, onUndo }: UndoNoticeProps) {
  return (
    <div ref={ref} className="mt-6 space-y-2 text-left" aria-label="Itens removidos">
      <div role="status" className="sr-only">
        {removed.length > 0 ? `${removed.length} remoção(ões). Você pode desfazer abaixo.` : ""}
      </div>
      {removed.map((line) => (
        <div
          key={line.removalId}
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-sm"
        >
          <span>
            {line.title} removido · {line.quantity} un.
          </span>
          <button
            type="button"
            data-removal-id={line.removalId}
            aria-label={`Desfazer remoção de ${line.title}`}
            onClick={() => onUndo(line)}
            className="min-h-9 rounded-md px-2 font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Desfazer
          </button>
        </div>
      ))}
    </div>
  );
}
