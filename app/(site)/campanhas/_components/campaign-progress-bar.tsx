/**
 * O trilho da meta. `<progress>` nativo é inconsistente entre navegadores para
 * estilizar, então o papel ARIA carrega a semântica — e a porcentagem escrita ao
 * lado dele, que repete o mesmo valor, fica escondida do leitor de tela.
 */
export function CampaignProgressBar({ percent, label }: { percent: number; label: string }) {
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-label={label}
      className="h-2.5 w-full overflow-hidden rounded-full bg-foreground/10 sm:h-3"
    >
      <div className="h-full rounded-full bg-accent" style={{ width: `${percent}%` }} />
    </div>
  );
}
