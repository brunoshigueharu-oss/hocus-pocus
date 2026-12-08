import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site-url";

/** Áreas de compra e de conta não interessam a buscador. */
const PRIVATE_PATHS = [
  "/api/",
  "/carrinho",
  "/checkout",
  "/perfil",
  "/login",
  "/cadastro",
  "/esqueci-senha",
  "/atualizar-senha",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
