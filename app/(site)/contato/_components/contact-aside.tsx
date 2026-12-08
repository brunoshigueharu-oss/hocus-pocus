import { CONTACT_CHANNELS } from "@/lib/data/contact";

const EYEBROW_CLASS = "text-[11px] font-medium uppercase tracking-[0.2em]";

function ResponseTime() {
  return (
    <div className="mt-10 border-t border-border pt-8">
      <h3 className={`${EYEBROW_CLASS} text-muted-foreground`}>Prazo de resposta</h3>
      <p className="mt-2 font-serif text-sm text-muted-foreground">
        Até cinco dias úteis para pedidos e imprensa. Originais levam mais: a
        leitura é feita pela equipe editorial, não por triagem automática.
      </p>
    </div>
  );
}

/**
 * Coluna ao lado do formulário quando ele está no ar: os assuntos e o que
 * mandar em cada um, sem endereço de e-mail — a mensagem sai pelo formulário,
 * e quem escreve não precisa saber para onde ela vai.
 */
export function ContactTopics() {
  return (
    <div>
      <h2 className="font-display text-2xl text-foreground">Sobre o que escrever</h2>
      <dl className="mt-8 flex flex-col gap-8">
        {CONTACT_CHANNELS.map((channel) => (
          <div key={channel.key}>
            <dt className={`${EYEBROW_CLASS} text-primary`}>{channel.label}</dt>
            <dd className="mt-2 font-serif text-sm text-muted-foreground">{channel.note}</dd>
          </div>
        ))}
      </dl>
      <ResponseTime />
    </div>
  );
}

/**
 * Coluna de reserva, para quando o formulário estiver desligado
 * (`contactDelivery` nulo): aí os e-mails são o único caminho e aparecem.
 */
export function ContactChannels() {
  if (CONTACT_CHANNELS.length === 0) {
    return (
      <div>
        <h2 className="font-display text-2xl text-foreground">Canais diretos</h2>
        <p className="mt-4 font-serif text-sm text-muted-foreground">
          Os e-mails da editora entram aqui em breve.
        </p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="font-display text-2xl text-foreground">Canais diretos</h2>
      <dl className="mt-8 flex flex-col gap-8">
        {CONTACT_CHANNELS.map((channel) => (
          <div key={channel.key}>
            <dt className={`${EYEBROW_CLASS} text-primary`}>{channel.label}</dt>
            <dd className="mt-2">
              <a
                href={`mailto:${channel.email}`}
                className="font-mono text-sm text-foreground underline-offset-4 hover:text-primary hover:underline"
              >
                {channel.email}
              </a>
              <p className="mt-1 font-serif text-sm text-muted-foreground">{channel.note}</p>
            </dd>
          </div>
        ))}
      </dl>
      <ResponseTime />
    </div>
  );
}
