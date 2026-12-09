// IDs públicos do headless client do site "Hocus Pocus (cópia)" — não são
// segredo (o client id só autentica visitantes/membros via OAuth2, nunca dá
// acesso admin). Ver docs/superpowers/specs/2026-08-23-wix-members-auth-migration-design.md.
export const WIX_CLIENT_ID = "83747f22-4b42-446b-9597-2afb8249c84b";
export const WIX_METASITE_ID = "14110309-77c6-4b74-b8af-893fe1f1e12c";

// App ID fixo da Wix Stores — não muda por site, usado em
// `catalogReference.appId` nas chamadas de carrinho/checkout (lib/wix/ecom.ts).
export const WIX_STORES_APP_ID = "215238eb-22a5-4c36-9e7b-e7c08025e04e";

// Host da API REST da Wix.
export const WIX_API_BASE = "https://www.wixapis.com";

// "Get My Member": o membro dono do token que vai no `Authorization`. O
// navegador lê o próprio perfil por aqui (`members-auth.ts`), e o servidor
// confirma por aqui quem está pedindo (`member-orders.ts`).
export const WIX_CURRENT_MEMBER_PATH = "/members/v1/members/my";

// Quanto o servidor do site espera uma resposta da Wix antes de desistir: sem
// limite, uma Wix travada prenderia a requisição do visitante junto.
export const WIX_SERVER_TIMEOUT_MS = 10_000;

// Quanto o navegador espera uma resposta da Wix. Mais folgado que o do
// servidor (rede de celular, e criar o checkout demora), mas com fim: uma
// conexão pendurada deixaria a tela em "Carregando…" até recarregar.
export const WIX_BROWSER_TIMEOUT_MS = 30_000;

// Chave pública do reCAPTCHA visível ("Não sou um robô") que a Wix mantém para
// os sites headless. Não é segredo, e tem que ser a da Wix: ela recusa token
// emitido com outra chave. Ver
// https://dev.wix.com/docs/go-headless/authentication/members/custom-login-page/re-captcha/add-re-captcha-to-a-custom-login-page-rest
export const WIX_RECAPTCHA_SITE_KEY = "6Ld0J8IcAAAAANyrnxzrRlX1xrrdXsOmsepUYosy";
