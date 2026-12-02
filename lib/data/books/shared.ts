import type { BookInput } from "../schemas";

export const GUSTAVO = {
  name: "Gustavo Ravaglio",
  bio: "Gustavo Ravaglio é um premiado autor de quadrinhos, vencedor dos prêmios Troféu HQ Mix e Prêmio Jabuti, reconhecido pela criação de universos e personagens originais, além de projetos gráficos sofisticados que elevam a experiência do livro a outro patamar. Ravaglio é designer, escritor, ilustrador, quadrinista, antropólogo (mestre pela UFPR) e analista técnico do mercado financeiro. Atualmente, dirige seu próprio estúdio de design, atuando nas áreas de entretenimento e educação com soluções estratégicas e criativas para esses setores. Também leciona na Pontifícia Universidade Católica do Paraná, nos cursos de graduação e pós-graduação lato sensu em Design.",
};

// Uma bio por pessoa, como a editora mandou (documentos "Biografia ... - site",
// 2026-11-29). O que a obra representa para a dupla é texto da campanha
// (`authors` em `lib/data/campaigns.ts`), não daqui.
export const ALCATENA_E_MAZZITELLI = {
  name: "Enrique Alcatena e Eduardo Mazzitelli",
  people: [
    {
      name: "Enrique Alcatena",
      bio: "Enrique Alcatena (Buenos Aires, 1957) é um dos mais renomados desenhistas de quadrinhos da América Latina e uma referência mundial em fantasia, ficção científica e mitologia. Com uma carreira iniciada nos anos 1970, trabalhou para importantes mercados editoriais da Argentina, Europa, Reino Unido e Estados Unidos, colaborando com gigantes como DC Comics, Marvel Comics e Dark Horse.\n\nReconhecido por seu traço detalhista e pelo domínio excepcional do preto e branco, Alcatena desenvolveu um estilo único, marcado por hachuras complexas, atmosferas sombrias e cenários de inspiração mitológica, medieval e fantástica. Suas influências vão da pintura clássica e das iluminuras medievais à fantasia literária e às gravuras orientais.\n\nAo longo de sua trajetória, destacou-se em obras aclamadas como Merlín, El Mago, Acero Líquido, Transavall, Hexmoor, A Fortaleza Móvel & O Mundo Subterrâneo e diversas adaptações literárias. Também deixou sua marca em personagens icônicos como Batman, Conan e Predador. Considerado um mestre da narrativa fantástica, Alcatena é celebrado por transformar cada página em uma verdadeira obra de arte, sendo reconhecido internacionalmente como um dos grandes nomes da história dos quadrinhos ibero-americanos.",
    },
    {
      name: "Eduardo Mazzitelli",
      bio: "Eduardo Mazzitelli (Argentina, 1952) é um dos mais importantes e prolíficos roteiristas da história dos quadrinhos argentinos, reconhecido internacionalmente por suas obras de fantasia, ficção científica, horror e mitologia. Com uma carreira iniciada na lendária Editorial Columba, suas histórias conquistaram leitores na Argentina, Itália, Espanha e França, tornando-o uma referência da narrativa fantástica contemporânea.\n\nSeu trabalho é marcado por narrativas sofisticadas, diálogos densos e uma abordagem profundamente filosófica, explorando temas como destino, mortalidade, decadência dos impérios, obsessão humana e o confronto entre homens e forças cósmicas. Ao longo de sua trajetória, colaborou com alguns dos maiores artistas dos quadrinhos latino-americanos, produzindo obras aclamadas que combinam imaginação exuberante, reflexão existencial e construção de mundos memoráveis.\n\nEntre suas parcerias mais célebres destaca-se a realizada com o mestre Enrique Alcatena, com quem criou clássicos modernos como Acero Líquido, Shankar, Pesadillas, Hexmoor e Syridiana. Considerado um dos grandes arquitetos da fantasia nos quadrinhos, Mazzitelli consolidou seu nome como um dos pilares da historieta argentina e uma das vozes mais originais da literatura gráfica mundial.",
    },
  ],
};

const SIGNED_SKETCH_PRICE_CENTS = 4999;

type SignedSketchUpsell = {
  /** Como o livro é chamado no texto do extra. */
  bookName: string;
  /** Para os títulos cuja chamada não segue o padrão
   * "<nome> + Assinatura + Sketch". */
  title?: string;
  /** Produto do extra no Wix Stores ("Assinatura + Sketch: <título>", criado
   * em 2026-12-02). Sem ele, o cartão mostra "Em breve". */
  wixProductId?: string;
};

/**
 * Upsell "livro autografado + sketch", igual em todo título que o oferece —
 * só muda o nome do livro no texto. É um complemento: soma ao preço do livro
 * e só é vendido junto com ele (ver `lib/cart/cart-line.ts`).
 */
export function signedSketchUpsell({
  bookName,
  title = `${bookName} + Assinatura + Sketch`,
  wixProductId,
}: SignedSketchUpsell): NonNullable<BookInput["upsell"]> {
  return {
    title,
    wixProductId,
    description: `Você pode receber seu exemplar de ${bookName} autografado pelo autor e acompanhado de um sketch personalizado, produzido em folha separada especialmente para ser emoldurada e incorporada à sua coleção.\n\nUma oportunidade de possuir não apenas o livro, mas também uma obra original ligada ao universo da obra. Garanta seu livro assinado e seu sketch aqui.`,
    price: { amount: SIGNED_SKETCH_PRICE_CENTS, currency: "BRL" },
  };
}
