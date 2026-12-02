// `render=explicit`: quem desenha a caixa é o `RecaptchaCheckbox`, não o script.
// A versão Enterprise é exigência da Wix.
const SCRIPT_URL = "https://www.google.com/recaptcha/enterprise.js?render=explicit&hl=pt-BR";

/** Quanto esperar o Google responder antes de dar a caixa como indisponível. */
const LOAD_TIMEOUT_MS = 15_000;

type RenderOptions = {
  sitekey: string;
  size: "normal" | "compact";
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => void;
};

export type RecaptchaApi = {
  ready: (callback: () => void) => void;
  render: (container: HTMLElement, options: RenderOptions) => number;
  reset: (widgetId: number) => void;
};

declare global {
  interface Window {
    grecaptcha?: { enterprise?: RecaptchaApi };
  }
}

let pendingApi: Promise<RecaptchaApi> | null = null;

/** API do reCAPTCHA do Google. O script entra na página uma vez só; uma falha
 * não fica guardada, então a próxima chamada tenta de novo. */
export function loadRecaptcha(): Promise<RecaptchaApi> {
  pendingApi ??= requestApi().catch((error: unknown) => {
    pendingApi = null;
    throw error;
  });
  return pendingApi;
}

function requestApi(): Promise<RecaptchaApi> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => fail("o Google não respondeu a tempo."), LOAD_TIMEOUT_MS);

    function fail(reason: string) {
      clearTimeout(timer);
      reject(new Error(`reCAPTCHA: ${reason}`));
    }

    // O script de entrada pode carregar e o resto (gstatic.com) ser bloqueado:
    // aí o `ready` nunca chama de volta, e só o prazo percebe.
    function waitForApi() {
      const api = window.grecaptcha?.enterprise;
      if (!api) {
        fail("o script carregou sem a API.");
        return;
      }
      api.ready(() => {
        clearTimeout(timer);
        resolve(api);
      });
    }

    // Entrou na página numa tentativa anterior que estourou o prazo: só falta
    // esperar. Um segundo script confundiria o Google.
    if (window.grecaptcha?.enterprise) {
      waitForApi();
      return;
    }

    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = waitForApi;
    script.onerror = () => {
      script.remove();
      fail("o script não carregou.");
    };
    document.head.append(script);
  });
}
