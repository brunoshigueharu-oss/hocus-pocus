import { Badge } from "@/components/ui/badge";
import type { MemberOrder } from "@/types/member-order";

import { formatOrderDate, formatOrderTotal } from "../_lib/format-order";
import { getOrderBadges } from "../_lib/order-status";

/** Um pedido da conta: número, data, situação, itens e total. */
export function OrderCard({ order }: { order: MemberOrder }) {
  const titleId = `order-${order.id}`;
  const badges = getOrderBadges(order);

  return (
    <article aria-labelledby={titleId} className="rounded-xl border border-border bg-card px-5 py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 id={titleId} className="font-display text-lg text-foreground">
          Pedido nº {order.number}
        </h3>
        <time dateTime={order.createdDate} className="text-xs text-muted-foreground">
          {formatOrderDate(order.createdDate)}
        </time>
      </div>

      {badges.length > 0 ? (
        <ul aria-label="Situação do pedido" className="mt-2 flex flex-wrap gap-2">
          {badges.map((badge) => (
            <li key={badge.kind}>
              <Badge variant={badge.variant}>{badge.label}</Badge>
            </li>
          ))}
        </ul>
      ) : null}

      <ul aria-label="Itens do pedido" className="mt-4 flex flex-col gap-1.5 text-sm">
        {order.items.map((item) => (
          <li key={item.id} className="flex items-baseline justify-between gap-4">
            <span className="text-foreground">{item.name}</span>
            <span className="shrink-0 text-xs text-muted-foreground">Qtd. {item.quantity}</span>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
        <span className="text-sm text-muted-foreground">Total</span>
        <span className="font-mono font-medium text-foreground tabular-nums">
          {order.total ? formatOrderTotal(order.total) : "—"}
        </span>
      </div>
    </article>
  );
}
