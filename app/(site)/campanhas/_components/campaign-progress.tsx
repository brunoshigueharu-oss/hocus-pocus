import type { Campaign } from "@/lib/data/schemas";
import { formatDate, formatDateRange } from "@/lib/format";
import { formatPrice } from "@/lib/format-price";

import type { CampaignOffer } from "../_data-access/get-campaign";
import { getFundingProgress } from "../_lib/funding";
import { CampaignCountdown } from "./campaign-countdown";
import { CampaignOffers } from "./campaign-offers";
import { CampaignPreOrder } from "./campaign-pre-order";
import { CampaignProgressBar } from "./campaign-progress-bar";

/**
 * Barra de arrecadação + CTA (node 211:1411 do Figma, diagramação revisada
 * a partir de referência visual do usuário).
 *
 * Duas partes independentes: o bloco de números só aparece quando a campanha
 * tem `funding` (evento e assinatura sem meta caem direto no CTA), e o prazo
 * só aparece quando há `endsAt`. A pré-venda troca o bloco de números pela
 * abertura dela (`campaign-pre-order`) e, sem `endsAt`, dispensa a linha de prazo.
 *
 * Tudo — valor arrecadado, barra, meta/prazo e CTA — vive numa coluna
 * centralizada e mais estreita (`max-w-3xl`) que o container da seção, e
 * cada linha ocupa a largura cheia dessa coluna (`w-full`) para não ficar
 * desalinhada com o botão abaixo. O valor arrecadado tem o corpo do preço do
 * combo, o maior número das páginas de livro: acima disso ele disputava com o
 * H1 e era a maior letra do site. A barra é fina (estilo Apple, não o bloco
 * grosso da v1), mas com um pouco mais de altura que a primeira revisão —
 * fina demais sumia visualmente. A porcentagem vem depois dela, não ao
 * lado — colocar os dois na mesma linha forçava a barra a encolher para
 * abrir espaço pro número. O trilho usa `foreground/10` (cinza neutro) em
 * vez de `muted` (que puxa pro creme da marca e lia como "amarelado" numa
 * área tão grande). O preenchimento usa `accent`, o dourado documentado no
 * brandbook. Textos de apoio usam opacidade sobre `foreground` em vez de
 * `muted-foreground`: o token tem um viés quente que aqui devia ficar
 * neutro.
 *
 * Na linha meta/prazo, o peso da fonte é assimétrico de propósito: "Meta"
 * é `font-bold` e o prazo (dias restantes / data) é `font-medium` — sem
 * isso, os dois em bold com o prazo alinhado à direita (assim como o "%"
 * abaixo da barra) deixava o layout visualmente pesado pro lado direito.
 * Sem `funding`, o lado esquerdo da linha mostra o intervalo de datas.
 *
 * Os CTAs são as pílulas largas do site, uma por edição (`CampaignOffers`).
 */
export function CampaignProgress({
  campaign,
  offers,
  isClosed,
}: {
  campaign: Campaign;
  offers: readonly CampaignOffer[];
  isClosed: boolean;
}) {
  const progress = getFundingProgress(campaign);
  const isPreOrder = campaign.kind === "pre-venda";
  const isPreOrderOpen = isPreOrder && campaign.status === "ativa";
  const hasSchedule = !isPreOrder || campaign.endsAt !== null;

  return (
    <section aria-label="Situação da campanha" className="bg-card">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-8 text-center">
          {isPreOrderOpen ? <CampaignPreOrder progress={progress} /> : null}

          {progress && !isPreOrder ? (
            <>
              <div>
                <p className="font-display text-3xl font-bold leading-none text-foreground tabular-nums sm:text-4xl">
                  {formatPrice(progress.raised)}
                </p>
                <p className="mt-2 text-sm text-foreground/60">
                  {progress.backers === undefined ? (
                    "arrecadados até agora"
                  ) : (
                    <>
                      Apoiados por{" "}
                      <strong className="font-bold text-foreground tabular-nums">
                        {progress.backers}
                      </strong>{" "}
                      pessoas extraordinárias!
                    </>
                  )}
                </p>
              </div>

              <div className="w-full">
                <CampaignProgressBar
                  percent={progress.barPercent}
                  label={`${progress.percent}% da meta alcançada`}
                />

                <p
                  aria-hidden="true"
                  className="mt-2 text-right text-sm font-medium text-muted-foreground tabular-nums"
                >
                  {progress.percent}%
                </p>
              </div>
            </>
          ) : null}

          {hasSchedule ? (
            <div className="flex w-full flex-col gap-2 text-xs uppercase tracking-[0.15em] sm:flex-row sm:items-center sm:justify-between">
              <p className="font-bold text-foreground tabular-nums">
                {progress && !isPreOrder
                  ? `Meta: ${formatPrice(progress.goal)}`
                  : formatDateRange(campaign.startsAt, campaign.endsAt)}
              </p>
              <p className="font-medium text-foreground/60">
                <Deadline campaign={campaign} isClosed={isClosed} />
              </p>
            </div>
          ) : null}

          <CampaignOffers offers={offers} isClosed={isClosed} />
        </div>
      </div>
    </section>
  );
}

/** Prazo restante: contador vivo quando há data de fim, senão a data de abertura. */
function Deadline({
  campaign,
  isClosed,
}: {
  campaign: Campaign;
  isClosed: boolean;
}) {
  if (!campaign.endsAt) {
    return <>Sem data de encerramento</>;
  }

  if (isClosed) {
    return <>Encerrada em {formatDate(campaign.endsAt)}</>;
  }

  return (
    <CampaignCountdown
      startsAt={campaign.startsAt}
      endsAt={campaign.endsAt}
      fallback={`Até ${formatDate(campaign.endsAt)}`}
    />
  );
}
