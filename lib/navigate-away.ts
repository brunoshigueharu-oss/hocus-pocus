/**
 * Leva a página inteira para outro endereço. A promessa nunca resolve: quem
 * espera por ela (um botão em "Entrando…") continua assim até a página sair.
 */
export function navigateAway(url: string): Promise<never> {
  // Quem volta pelo botão do navegador pode receber esta página do cache
  // (bfcache, padrão no Safari e no Firefox) do jeito que saiu: botão travado
  // em "Entrando…" e sem nova tentativa. Recarregar a deixa limpa.
  window.addEventListener(
    "pageshow",
    (event) => {
      if (event.persisted) window.location.reload();
    },
    { once: true },
  );
  window.location.assign(url);
  return new Promise<never>(() => {});
}
