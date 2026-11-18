import type { BookInput } from "../schemas";

export const GUSTAVO = {
  name: "Gustavo Ravaglio",
  bio: "Gustavo Ravaglio é um premiado autor de quadrinhos, vencedor dos prêmios Troféu HQ Mix e Prêmio Jabuti, reconhecido pela criação de universos e personagens originais, além de projetos gráficos sofisticados que elevam a experiência do livro a outro patamar. Ravaglio é designer, escritor, ilustrador, quadrinista, antropólogo (mestre pela UFPR) e analista técnico do mercado financeiro. Atualmente, dirige seu próprio estúdio de design, atuando nas áreas de entretenimento e educação com soluções estratégicas e criativas para esses setores. Também leciona na Pontifícia Universidade Católica do Paraná, nos cursos de graduação e pós-graduação lato sensu em Design.",
};

export const ALCATENA_E_MAZZITELLI = {
  name: "Enrique Alcatena e Eduardo Mazzitelli",
  bio: "Enrique Alcatena é um dos grandes nomes da história dos quadrinhos argentinos. Com carreira iniciada profissionalmente em 1975, seu trabalho atravessou fronteiras e gêneros, passando por editoras e mercados da Argentina, Itália, França, Reino Unido e Estados Unidos, e deu vida a personagens como Batman, Superman, Conan, Predator e Judge Dredd. É quando tem liberdade para criar seus próprios mundos, porém, que sua arte alcança uma dimensão particularmente fascinante, e Yanayag é um dos grandes exemplos disso.\n\nAo lado do roteirista Eduardo Mazzitelli, seu parceiro em obras marcantes como Acero Líquido, Pesadillas e Shankar, Alcatena constrói em Yanayag um universo que parece possuir uma história muito mais antiga e profunda do que aquela encontrada nas páginas. Nesse título, a dupla retorna à chamada \"fantasia pura\", deixando de lado uma abordagem mais documental para mergulhar completamente na imaginação. Yanayag é o primeiro trabalho da dupla publicado pela Hocus Pocus.",
};

const SIGNED_SKETCH_PRICE_CENTS = 4999;

/**
 * Upsell "livro autografado + sketch", igual em todo título que o oferece —
 * só muda o nome do livro no texto. `title` existe para os títulos cuja
 * chamada não segue o padrão "<nome> + Assinatura + Sketch".
 */
export function signedSketchUpsell(
  bookName: string,
  title = `${bookName} + Assinatura + Sketch`,
): NonNullable<BookInput["upsell"]> {
  return {
    title,
    description: `Você pode receber seu exemplar de ${bookName} autografado pelo autor e acompanhado de um sketch personalizado, produzido em folha separada especialmente para ser emoldurada e incorporada à sua coleção.\n\nUma oportunidade de possuir não apenas o livro, mas também uma obra original ligada ao universo da obra. Garanta seu livro assinado e seu sketch aqui.`,
    price: { amount: SIGNED_SKETCH_PRICE_CENTS, currency: "BRL" },
  };
}
