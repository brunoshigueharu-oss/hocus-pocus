"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";

import { useCart } from "@/lib/cart/cart-context";
import { animateUnlessReducedMotion } from "@/lib/motion";

const BADGE_PULSE_MS = 360;
/** Acima disso o selo mostra "9+" — dois dígitos não cabem nele. */
const BADGE_MAX_COUNT = 9;

export function CartLink({ className }: { className?: string }) {
  const { itemCount } = useCart();

  const badgeRef = useRef<HTMLSpanElement>(null);
  const previousCount = useRef(itemCount);

  useEffect(() => {
    const hasIncreased = itemCount > previousCount.current;
    previousCount.current = itemCount;
    if (!hasIncreased || !badgeRef.current) return;

    const animation = animateUnlessReducedMotion(
      badgeRef.current,
      [{ transform: "scale(1)" }, { transform: "scale(1.2)" }, { transform: "scale(1)" }],
      { duration: BADGE_PULSE_MS, easing: "ease-out" },
    );
    return () => animation?.cancel();
  }, [itemCount]);

  return (
    <Link href="/carrinho" aria-label={`Carrinho, ${itemCount} ${itemCount === 1 ? "item" : "itens"}`} className={`relative ${className ?? ""}`}>
      <ShoppingBag className="size-[18px]" aria-hidden="true" />
      {itemCount > 0 ? (
        <span
          ref={badgeRef}
          aria-hidden="true"
          className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-medium text-primary-foreground"
        >
          {itemCount > BADGE_MAX_COUNT ? `${BADGE_MAX_COUNT}+` : itemCount}
        </span>
      ) : null}
    </Link>
  );
}
