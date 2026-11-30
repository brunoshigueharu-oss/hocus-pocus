---
name: preparar-video-capa
description: >
  Transforma um vídeo bruto do fornecedor 3D (.mov, geralmente com canal
  alpha, nomeado tipo `necro_0001-0200-2.mov`) em vídeo de capa pronto pro
  site — fundo exato (#ffffff, o branco do site), color range correto
  (sem "seam"/mancha nas bordas) e arquivo leve. Use quando o
  usuário mandar um `.mov` novo pra virar `coverVideo.src`,
  pedir pra "preparar"/"otimizar"/"consertar o fundo" de um vídeo de livro, ou
  mencionar reenvio de vídeo depois de trocar o export do Premiere.
---

# Preparar vídeo de capa

Pega o `.mov` bruto que a editora/fornecedor 3D manda e gera o `.mp4`
final do catálogo — sem passar pelo exportador H.264 do Premiere, que **não
tem opção de full range** (confirmado: comunidade Adobe, sem solução oficial
até hoje) e por isso sempre grava o fundo mais claro que o hex pretendido.

Pré-requisito: `ffmpeg`/`ffprobe` em `~/.local/bin` (compilado localmente,
sem Homebrew nesta máquina — se sumirem do PATH, é isso que quebrou).

## 1. Reunir o que falta

Pergunte o que não estiver claro pela conversa (não invente):

- **Caminho do `.mov`** de origem (geralmente `~/Downloads/<algo>_0001-0200*.mov`)
- **`slug`** do livro em `lib/data/books/<slug>.ts` (define o nome do arquivo de saída)

O site não tem modo escuro: não gere variante `-dark` mesmo que o fornecedor
mande uma versão de fundo preto.

## 2. Diagnosticar a origem

```bash
ffprobe -v error -show_entries stream=codec_name,pix_fmt,width,height,r_frame_rate,color_range \
  -show_entries format=duration -of default=noprint_wrappers=0 "<origem>.mov"
```

O `pix_fmt` decide o caminho:

| `pix_fmt` | Significa | Caminho |
|---|---|---|
| `argb`, `rgba`, `yuva*` (tem canal alfa) | Render 3D com fundo transparente | **2A** — compor direto sobre o hex do site |
| sem alfa (`yuv420p` etc.) | Já veio composto numa cor (ex: export antigo do Premiere) | **2B** — só corrigir o range (se a cor for branca; outra cor exige reenvio com alfa) |

Confirme o alfa é real (não é 100% opaco por acaso) antes de assumir 2A:

```bash
ffmpeg -y -v error -i "<origem>.mov" -ss 4 -vframes 1 -vf "format=rgba" \
  -f rawvideo -pix_fmt rgba /tmp/frame.raw
python3 -c "
w=<width>; h=<height>
d=open('/tmp/frame.raw','rb').read()
def px(x,y):
    i=(y*w+x)*4; return d[i:i+4]
print('canto:', px(5,5), '| centro:', px(w//2,h//2))
"
# canto deve dar alpha=0 (transparente), centro alpha=255 (opaco)
```

## 2A. Compor direto sobre o fundo (caminho preferido)

Sem redimensionar — a resolução nativa do render já é maior que o tamanho
exibido em tela (capa do hero tem ~320-640px de largura na prática), então
manter nativo já entrega leveza sem perda visível. Use `W`/`H`/`FPS` do
`ffprobe` do passo 2.

```bash
SRC="<origem>.mov"
SLUG="<slug>"
DEST="public/videos/livros"

# #ffffff, igual a --background do :root em app/globals.css
ffmpeg -y -i "$SRC" \
  -f lavfi -i "color=c=white:s=${W}x${H}:r=${FPS}" \
  -filter_complex "[1:v][0:v]overlay=shortest=1:format=auto,format=yuv420p" \
  -color_range pc -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
  -c:v h264_videotoolbox -b:v 5M -profile:v high -an \
  "$DEST/${SLUG}.mp4"
```

## 2B. Só corrigir o range (origem já composta, sem alfa)

Use quando `ffprobe` mostrar `color_range=tv` numa origem que já está sobre a
cor final (não redistribui pixel nenhum além de destrinchar o range —
**nunca** use o bitstream filter `h264_metadata` pra só trocar a tag sem
reprocessar: o valor bruto continua errado, só muda o rótulo e piora a
consistência).

```bash
ffmpeg -i "<origem>" -vf "scale=in_range=tv:out_range=full" \
  -color_range pc -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
  -c:v h264_videotoolbox -b:v 5M -an \
  "$DEST/${SLUG}.mp4"
```

Se `color_range` já vier `pc`, o arquivo não tem o bug — só reencode se o
objetivo for reduzir tamanho.

`-b:v 5M` é ponto de partida (rendeu ~5MB pra um 992×1216 de 8s nos testes).
Ajuste conforme a resolução/duração real e compare tamanho final com o
arquivo que está sendo substituído. Com os flags acima, 2M já entrega ~2MB
sem perda visível (SSIM 0,99) e com o canto em `ff` — medido em todo o
catálogo por `scripts/optimize-videos.sh`.

**Nunca passe `-maxrate` junto com esses flags.** Com `-maxrate`, o
`h264_videotoolbox` entrega o branco em 248 — exatamente o mesmo resultado de
não passar flag de cor nenhuma (as duas variantes foram medidas lado a lado).
O bitrate alvo sozinho (`-b:v`) basta: a arte da capa não tem pico de
movimento que justifique limitar o teto.

## 3. Validar antes de gravar em `public/`

Sempre nessa ordem, no arquivo gerado:

```bash
# 1. range tem que ser "pc"
ffprobe -v error -select_streams v:0 -show_entries stream=color_range -of default=nk=1:nw=1 "$OUT"

# 2. pixel bruto do canto tem que bater com o hex (± 1 por arredondamento do
#    codec é normal; diferença grande = algo errado)
ffmpeg -y -v error -i "$OUT" -vframes 1 -vf "crop=6:6:5:5,format=rgb24" \
  -f rawvideo -pix_fmt rgb24 - | xxd | head -1
# espera ff ff ff ff... (ou fe, por 1 unidade)

# 3. conferência visual — extrai um frame do meio e olha a arte, não só o canto
ffmpeg -y -v error -i "$OUT" -ss 4 -vframes 1 /tmp/frame-check.png
```

Leia o PNG antes de considerar pronto — já aconteceu de o corte/composição
ficar tecnicamente correto no canto e errado no meio do frame.

## 4. Ligar no catálogo

Em `lib/data/books/<slug>.ts`:

```ts
coverVideo: {
  src: "/videos/livros/<slug>.mp4",
  // verso, quando houver:
  // back: { src: "/videos/livros/verso/<slug>.mp4" },
},
```

Se o enquadramento do render ficar "menor"/"maior" que os vizinhos do
catálogo, ajuste `coverVideo.scale` (ver comentário do campo em
`lib/data/schemas.ts`) — não reexporte o vídeo só por causa de escala.

### Calibrar o par frente/verso

O verso sai do mesmo render de 200 frames que a frente e reaproveita o
`scale`/`fit` dela. Mas nem todo par sai da mesma posição de câmera, e os três
campos de `coverVideo.back` existem para devolver o verso ao enquadramento da
frente — sempre corrigindo nos dados, nunca reexportando:

- **`offsetY` (altura).** Em alguns títulos o livro aparece mais baixo no
  render do verso (já houve ~11%). Com `coverVideo.scale` alto a diferença é
  ampliada e a contracapa abre cortada no pé. Extraia frames dos dois vídeos,
  compare a altura do livro no quadro e informe o desencontro em % da altura
  do vídeo (negativo sobe, positivo desce).
- **`scale` (tamanho).** Quando a passada do verso foi rendida com a câmera em
  outra distância, o livro muda de tamanho no meio da troca. O valor é a razão
  que devolve o verso ao tamanho da frente — o inverso do que se mede: livro
  4,4% menor no verso (0,956) pede `1 / 0,956 = 1,045`. Compare a caixa do
  livro no mesmo frame dos dois vídeos (os renders estão em fase, frame a
  frame) e tire a **mediana ao longo do loop** — a silhueta muda de tamanho
  durante o giro, então um frame só engana. Com fundo branco dos dois lados,
  reduzir não abre emenda.
- **`phase` (sentido do giro).** Para o par cujo verso é uma segunda capa, o
  fornecedor espelha a cena, e o livro do verso gira para o lado contrário:
  virar a capa parece um vai e vem. Como a animação é um balanço simétrico (vai
  de um extremo ao outro na metade do loop e volta), meia volta de defasagem
  (`0.5`) devolve o mesmo ângulo andando para o mesmo lado. Meça o ângulo com
  sinal pela altura da silhueta em cada borda do livro, frame a frame, nos
  dois vídeos.

Deixe no arquivo do título uma nota com o que foi medido (veja `yanayag.ts` e
`yanayag-noite.ts`).

Depois, `npm run dev` e confira a página do livro antes de considerar pronto.
