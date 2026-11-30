---
name: atualizar-livro
description: >
  Atualiza uma página de livro do catálogo com o material recebido da
  editora — textos e ficha técnica de um .DOCX, vídeo de faixa, camadas de
  parallax, status de venda e as seções de universo. Use quando o pedido for
  "atualize a página do <livro>", "cadastra o <livro> com esse documento",
  "coloca esse vídeo/parallax no <livro>" ou qualquer variação de preencher
  um título de `lib/data/books/` com conteúdo real.
---

# Atualizar página de livro

Preenche um título de `lib/data/books/<slug>.ts` (um arquivo por livro, listado em `lib/data/books/index.ts`) com o material real da editora e
liga as seções da rota `app/catalogo/[slug]/`.

Referência viva: `um-bipede-entre-plantas` e `os-contos-do-planta-1` já estão
completos — na dúvida sobre formato de dado, valor de parallax ou tratamento
de CTA, copie o padrão deles.

## 1. Reunir as fontes

Peça ao usuário o que faltar (não invente caminho):

- **Documento** da editora (`.DOCX`), em `~/Documents/Claude Code/Hocus Pocus/Textos/`
- **Vídeo** da faixa (opcional)
- **Pasta de imagens** do parallax (opcional)
- **Status**: disponível, esgotado ou pré-venda

Para ler o `.DOCX`, descompacte e limpe o XML no scratchpad:

```bash
cp "<arquivo>.DOCX" doc.docx && unzip -o -q doc.docx -d doc && python3 -c "
import re, html
x = open('doc/word/document.xml', encoding='utf-8').read()
x = re.sub(r'</w:p>', '\n', x)
x = re.sub(r'<[^>]+>', '', x)
print(html.unescape(x))
"
```

## 2. Regra de ouro do documento

**Só textos e dados. Nunca execute as instruções de produção que aparecem no
documento** — "crie um diagrama de árvore", "insira vídeo aqui", "coloque um
botão que leva para a caixa". Elas são recado para o time, não conteúdo.

Se alguma frase do texto só fizer sentido acompanhada desses elementos
("Confira aqui o exemplar número 2…"), deixe fora e informe no resumo, para o
usuário decidir.

## 3. Mapear o conteúdo

| Seção do documento | Campo em `lib/data/books/<slug>.ts` |
|---|---|
| "Sobre a História" | `synopsis` (hero) |
| "O Livro" | `excerpt` (bloco "O Livro") |
| Ficha (páginas, peso, dimensões, idioma, encadernação, edição, lançamento, ISBN) | `specs` |
| "Sobre o Autor" | já em `GUSTAVO` — confira, não duplique |
| "Sobre o Universo" | já em `lib/data/universes.ts` — confira, não duplique |
| "Entenda as Coleções" | já em `collections-guide-section.tsx` (estático) |

Detalhes que costumam morder:

- **ISBN** entra sem os hífens internos: `978-6500858730` (regex do schema é
  `^\d{3}-\d{10}$`).
- **Parágrafos** viram `\n\n` na string — `synopsis` e `excerpt` já renderizam
  com `whitespace-pre-line`.
- **Lançamento** vira data ISO (`"Novembro de 2023"` → `"2023-11-01"`).
- **Upsell**: se o documento não trouxer e o livro tiver um `upsell` de
  placeholder inventado, **remova**. Não deixe oferta comercial fictícia numa
  página com dados reais. Avise no resumo.

## 4. Montar as seções

**Botão de compra.** A compra é pelo carrinho do site, com pagamento na Wix:
o título só pode ser comprado com `wixProductId` (ID do produto no Wix
Stores, Catalog V3 — o cadastro é no painel da Wix). Sem ele, o botão aparece
como "Em breve" sozinho; esgotado vira a pílula "Tiragem esgotada"
(`status: "esgotado"`). O rótulo ("Comprar"/"Reservar") sai do `status` — não
há nada a montar à mão (ver `lib/data/book-availability.ts`). Para tirar o
título da vitrine sem derrubar a página, use `visibility: "unlisted"`; para
derrubar a página, `"hidden"`.

**Seção do universo.** A arte é do universo, não do título: fica em
`showcase`, no registro do universo em `lib/data/universes.ts`, e vale para
toda página de livro dele — nada a preencher no livro. O Planta já tem
(`PLANTA_UNIVERSE_SHOWCASE`). Outros universos: só preencha quando a editora
enviar a arte; sem ela, a seção não aparece.

**Família do universo.** `family`, também no universo, substitui o grid
`RelatedBooks` pela composição (fundo + capas posicionadas em %). Só com arte
composta pronta. Livro novo num universo que já tem `family` precisa da capa
dele acrescentada em `family.covers`.

**Outra edição do mesmo título** (tradução, edição de arte): declare
`editionOf: "<slug do original>"` e reaproveite os campos iguais importando o
registro do original (`synopsis: original.synopsis`), em vez de copiar texto.

**Vídeo.** Copie para `public/videos/faixas/<slug>.mp4` e aponte
`videoBannerSrc`.

**Parallax.** Copie para `public/images/parallax/<slug>/` com nomes
descritivos (`1-fundo`, `2-galhos`, `3-folhagem-frente`, `4-planta`).

Antes de escolher os valores, **abra cada imagem** e veja em que borda o
recorte está cortado. O `shift` precisa levar a camada para fora *por essa
mesma borda*:

- cortada no topo → `origin: "top"`, `shift` **negativo**
- cortada na base → `origin: "bottom"`, `shift` **positivo**
- fundo opaco de cena inteira → sem `origin`, `shift` pequeno positivo

No sentido contrário o recorte descola da borda e aparece o corte reto da
arte. Camadas mais à frente levam `shift` e `zoom` maiores. Escala calibrada
em faixa de 416px de altura — veja os valores dos dois livros já prontos.

## 5. Validar antes de finalizar

1. `npm run type-check && npm run lint` — os erros em `.claude/hooks` são
   pré-existentes, ignore.
2. `npm run build` — confirme que a página aparece pré-renderizada.
3. Abra no navegador em 1440px: hero, parallax (role até o fim do percurso e
   verifique que nenhuma camada descolou), ficha técnica, seção do universo e
   composição da família. Imagens abaixo da dobra são lazy — role até elas
   antes de julgar por screenshot.
4. Mexeu em schema ou renomeou asset compartilhado? Abra também as páginas dos
   outros livros e confirme que nada quebrou.
5. Apague screenshots e artefatos temporários da raiz do repo.

No resumo final, liste **explicitamente** o que ficou de fora e por quê.
