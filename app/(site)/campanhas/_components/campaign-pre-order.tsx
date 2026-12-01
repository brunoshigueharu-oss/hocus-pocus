import { formatPrice } from "@/lib/format-price";

import type { FundingProgress } from "../_lib/funding";
import { CampaignProgressBar } from "./campaign-progress-bar";

/**
 * Abertura da pré-venda: o aviso e, quando a campanha tem `funding`, a meta.
 *
 * A meta aqui é de vendas, não de arrecadação: o livro sai com ou sem ela, e a
 * página diz isso com todas as letras (o porquê está em `lib/data/campaigns.ts`).
 * Enquanto não há venda, o convite ocupa o lugar do valor — "R$ 0,00" em
 * destaque só afastaria quem chega primeiro.
 */
export function CampaignPreOrder({ progress }: { progress: FundingProgress | undefined }) {
  return (
    <>
      <div>
        <p className="text-balance font-display text-3xl text-foreground sm:text-4xl">
          Pré-venda aberta
        </p>
        <p className="mt-2 text-balance text-base text-foreground/60">
          Compre agora e receba quando o livro for lançado.
        </p>
      </div>

      {progress ? (
        <div className="w-full">
          <p className="mb-3 text-sm font-medium text-foreground">
            {progress.raised > 0 ? (
              <>
                <strong className="font-bold tabular-nums">{formatPrice(progress.raised)}</strong> em
                vendas
              </>
            ) : (
              "Seja um dos primeiros a reservar"
            )}
          </p>

          <CampaignProgressBar
            percent={progress.barPercent}
            label={`${progress.percent}% da meta de vendas`}
          />

          <div className="mt-3 flex items-baseline justify-between gap-4 text-xs uppercase tracking-[0.15em]">
            <p className="font-bold text-foreground tabular-nums">
              Meta de vendas: {formatPrice(progress.goal)}
            </p>
            <p aria-hidden="true" className="font-medium text-muted-foreground tabular-nums">
              {progress.percent}%
            </p>
          </div>

          <p className="mt-4 text-balance text-sm text-foreground/60">
            O livro sai mesmo se a meta não for batida.
          </p>
        </div>
      ) : null}
    </>
  );
}
