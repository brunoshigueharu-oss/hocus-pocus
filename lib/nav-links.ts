/** Páginas da navegação principal. `inFooter`: entra na coluna "Navegação" do
 * rodapé (a Home é o próprio logo, e Contato tem coluna própria). */
export const NAV_LINKS = [
  { href: "/", label: "Home", inFooter: false },
  { href: "/catalogo", label: "Catálogo", inFooter: true },
  { href: "/campanhas", label: "Campanhas", inFooter: true },
  { href: "/sobre", label: "Sobre", inFooter: true },
  { href: "/contato", label: "Contato", inFooter: false },
] as const;

/** Destino de "Minha conta": a área do membro, ou o login para quem não entrou. */
export function getAccountHref(isMember: boolean): string {
  return isMember ? "/perfil" : "/login";
}
