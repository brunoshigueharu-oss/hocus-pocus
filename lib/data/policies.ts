import { z } from "zod";

import { hasBalancedEmphasis } from "../emphasis";
import { splitPolicyText } from "../policy-text";
import { COMPANY } from "./company";
import { PRIMARY_CONTACT_EMAIL } from "./contact";

/**
 * As políticas da loja. O texto foi escrito a partir da lei (CDC, Decreto
 * 7.962/2013 e LGPD) e do que a loja já faz. Publicadas em 02/12/2026; a
 * revisão do texto pela editora ainda está pendente. Enquanto isto for `false`,
 * `/politicas` não existe em produção e o rodapé não aponta para lá.
 * `policies.test.ts` impede publicar com lacuna aberta em `POLICY_FACTS` ou em
 * `company.ts`.
 */
export const ARE_POLICIES_APPROVED: boolean = true;

/** O que só a editora pode informar. `undefined` = ainda não informou: o texto
 * mostra a lacuna no rascunho. */
export const POLICY_FACTS = {
  legalName: COMPANY.legalName,
  cnpj: COMPANY.cnpj,
  address: COMPANY.address,
  phone: COMPANY.phone,
  email: PRIMARY_CONTACT_EMAIL,
  /** Ex. "em até 5 dias úteis". */
  dispatchTime: "em até 5 dias úteis",
  /** Ex. "março de 2027". A editora ainda não informou a data: trocar por ela
   * quando chegar. */
  preOrderDate: "ainda não definida",
  /** Ex. "10 dias úteis". */
  refundTime: "7 dias úteis",
  /** Quem responde pelos dados pessoais (LGPD, art. 41). Provisório: a editora
   * pode indicar outra pessoa depois. */
  privacyContact: "Gustavo Ravaglio",
} satisfies Record<string, string | undefined>;

export type PolicyFact = keyof typeof POLICY_FACTS;

/** Como cada lacuna aparece no rascunho. */
export const POLICY_FACT_LABELS: Record<PolicyFact, string> = {
  legalName: "razão social",
  cnpj: "CNPJ",
  address: "endereço",
  phone: "telefone",
  email: "e-mail",
  dispatchTime: "prazo de postagem",
  preOrderDate: "previsão de envio",
  refundTime: "prazo de reembolso",
  privacyContact: "responsável pelos dados",
};

export function isPolicyFact(key: string): key is PolicyFact {
  return key in POLICY_FACTS;
}

const policyTextSchema = z
  .string()
  .min(1)
  .refine(
    (text) =>
      splitPolicyText(text).every((part) =>
        part.kind === "gap" ? isPolicyFact(part.key) : hasBalancedEmphasis(part.text),
      ),
    { message: "Texto de política com lacuna desconhecida ou ** sem par" },
  );

const policySchema = z.object({
  /** Âncora da seção (`/politicas#trocas`). */
  id: z.string().regex(/^[a-z-]+$/),
  title: z.string().min(1),
  /** Parágrafos, com `**ênfase**` (ver `lib/emphasis.ts`) e `{{lacuna}}`. */
  body: z.array(policyTextSchema).min(1),
});

export type Policy = z.infer<typeof policySchema>;

export const POLICIES: readonly Policy[] = policySchema.array().parse([
  {
    id: "entrega",
    title: "Entrega",
    body: [
      "Enviamos para todo o Brasil pelos Correios, com código de rastreio. Por enquanto não entregamos em outros países.",
      "O frete é calculado no checkout pelo peso do pedido, e o valor é o mesmo para qualquer cidade. Os combos têm frete grátis.",
      "**Postagem:** {{dispatchTime}} depois da aprovação do pagamento. A partir daí vale o prazo dos Correios para o seu endereço.",
      "Confira o endereço antes de pagar. Se o pacote voltar por endereço errado ou ausência, entramos em contato para reenviar, com um novo frete.",
      "Se o pedido atrasar ou se extraviar, escreva para {{email}}: reenviamos ou devolvemos o valor pago.",
    ],
  },
  {
    id: "pre-venda",
    title: "Pré-venda",
    body: [
      "Na pré-venda você compra agora e recebe quando o livro for lançado. A cobrança é feita na hora da compra.",
      "O livro é lançado mesmo que a meta de vendas não seja batida.",
      "**Previsão de envio do Yanayag:** {{preOrderDate}}. Avisamos por e-mail quando a data for confirmada ou se ela mudar, e você pode esperar ou cancelar. No cancelamento, devolvemos tudo o que foi pago, inclusive o frete.",
      "Pedidos que juntam pré-venda e livro pronto seguem de uma vez, quando a pré-venda for enviada. Para receber antes, faça dois pedidos.",
    ],
  },
  {
    id: "trocas",
    title: "Trocas, devoluções e arrependimento",
    body: [
      "**Arrependimento:** você pode desistir da compra em até 7 dias corridos depois de receber o pedido, sem explicar o motivo (art. 49 do Código de Defesa do Consumidor). O livro deve voltar sem uso. A devolução é por nossa conta, e devolvemos tudo o que foi pago, inclusive o frete.",
      "**Exemplar com defeito ou danificado no transporte:** avise em até 90 dias depois de receber, com fotos. Trocamos por outro exemplar, sem custo. Se não houver outro, como numa tiragem numerada esgotada, devolvemos o valor pago.",
      "**Como pedir:** escreva para {{email}} com o número do pedido. Respondemos em até cinco dias úteis.",
      "**Reembolso:** pelo mesmo meio do pagamento, em até {{refundTime}} depois de recebermos o livro de volta. No cartão, o crédito aparece conforme a operadora, em até duas faturas.",
    ],
  },
  {
    id: "pagamento",
    title: "Pagamento",
    body: [
      "Aceitamos cartão de crédito emitido no Brasil, Pix e boleto. O pagamento é feito numa página segura da Wix, e nós não recebemos nem guardamos os dados do cartão.",
      "O pedido é confirmado quando o pagamento é aprovado. O boleto pode levar até 3 dias úteis.",
      "Os preços estão em reais. O frete e o total aparecem antes de você pagar.",
    ],
  },
  {
    id: "privacidade",
    title: "Privacidade",
    body: [
      "É assim que {{legalName}} trata os seus dados pessoais, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018).",
      "**O que coletamos:** nome, e-mail e senha da conta, endereço de entrega e o histórico de pedidos. A página de pagamento pode pedir telefone e CPF.",
      "**Para quê:** criar a sua conta, processar e entregar os pedidos, emitir documentos fiscais, responder às suas mensagens e cumprir a lei. Não vendemos os seus dados.",
      "**Com quem compartilhamos:** a Wix, que guarda as contas e os pedidos e pode fazer isso fora do Brasil; a empresa que processa o pagamento; o Google, só na verificação contra robôs do cadastro; os Correios; e órgãos públicos, quando a lei exigir.",
      "**No seu navegador:** guardamos só o necessário para manter você conectado e lembrar do carrinho. Este site não usa anúncios nem rastreadores de publicidade. A página de pagamento da Wix tem os cookies dela. No cadastro, a caixa “Não sou um robô” usa o reCAPTCHA, com os cookies e a política de privacidade do Google.",
      "**Por quanto tempo:** enquanto a sua conta existir e, depois, pelo prazo que a lei exige para documentos fiscais.",
      "**Os seus direitos:** você pode pedir acesso, correção, cópia ou exclusão dos seus dados. Fale com {{privacyContact}} em {{email}}.",
    ],
  },
  {
    id: "quem-somos",
    title: "Quem somos",
    body: [
      "{{legalName}}, CNPJ {{cnpj}}.",
      "{{address}}.",
      "Telefone {{phone}}. E-mail {{email}}.",
    ],
  },
]);
