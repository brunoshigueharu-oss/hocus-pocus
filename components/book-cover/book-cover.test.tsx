import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Book, CoverVideo } from "@/lib/data/schemas";

import { BookCard } from "../book-card";
import { BookCoverFlip } from "../book-cover-flip";
import { CoverFrame } from "./cover-frame";
import { StillCoverVideo } from "./still-cover-video";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) =>
    React.createElement("a", { href, ...rest }, children),
}));
vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => React.createElement("img", { src, alt }),
}));

const FRONT_SRC = "/videos/capa.mp4";
const BACK_SRC = "/videos/contracapa.mp4";

const BOOK = {
  slug: "planta",
  title: "Planta",
  coverAlt: "Capa de Planta",
  author: { name: "Autor" },
  price: { amount: 9990, currency: "BRL" },
  status: "disponivel",
  coverVideo: { src: FRONT_SRC, back: { src: BACK_SRC, offsetY: -11.3 } },
} as unknown as Book;

let container: HTMLDivElement;
let root: Root;
let readyState: number;
let videoWidth: number;
/** O navegador dá o play do atributo `autoplay` sozinho (sem evento que o
 * React veja — como um vídeo que começa antes da hidratação). */
let doesAutoplay: boolean;
let playState: WeakMap<HTMLMediaElement, boolean>;
const drawImage = vi.fn();
let play: ReturnType<typeof vi.fn>;
let pause: ReturnType<typeof vi.fn>;

beforeEach(() => {
  Object.assign(globalThis, { React, IS_REACT_ACT_ENVIRONMENT: true });
  readyState = 0;
  videoWidth = 992;
  doesAutoplay = false;
  playState = new WeakMap();
  const isPlaying = (media: HTMLMediaElement) => playState.get(media) ?? (doesAutoplay && media.autoplay);
  vi.spyOn(HTMLMediaElement.prototype, "paused", "get").mockImplementation(function (this: HTMLMediaElement) {
    return !isPlaying(this);
  });
  vi.spyOn(HTMLMediaElement.prototype, "readyState", "get").mockImplementation(() => readyState);
  vi.spyOn(HTMLVideoElement.prototype, "videoWidth", "get").mockImplementation(() => videoWidth);
  vi.spyOn(HTMLVideoElement.prototype, "videoHeight", "get").mockImplementation(() => 1216);
  play = vi.fn(function (this: HTMLMediaElement) {
    if (!isPlaying(this)) {
      playState.set(this, true);
      this.dispatchEvent(new Event("play"));
      this.dispatchEvent(new Event("playing"));
    }
    return Promise.resolve();
  });
  pause = vi.fn(function (this: HTMLMediaElement) {
    if (isPlaying(this)) {
      playState.set(this, false);
      this.dispatchEvent(new Event("pause"));
    }
  });
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(play as () => Promise<void>);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(pause as () => void);
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    () => ({ drawImage }) as unknown as CanvasRenderingContext2D,
  );
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.restoreAllMocks();
  drawImage.mockClear();
});

function render(element: React.ReactElement) {
  act(() => root.render(element));
}
function videos() {
  return Array.from(container.querySelectorAll("video"));
}
function fire(target: EventTarget, type: string, init?: MouseEventInit) {
  act(() => {
    target.dispatchEvent(init ? new MouseEvent(type, { bubbles: true, ...init }) : new Event(type));
  });
}
function coverLabel() {
  return container.querySelector('[role="img"]')!.getAttribute("aria-label");
}
function button(label: string) {
  return container.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
}

// --- Montagens de cada modo. Só estas funções acompanham a API dos
// componentes; as asserções abaixo descrevem o comportamento da capa. ---
function renderHoverCover() {
  render(<BookCard book={BOOK} />);
}
function renderStillCover(video?: CoverVideo) {
  render(
    <CoverFrame title="Planta" alt="Capa de Planta" video={video}>
      {(current) => <StillCoverVideo video={current} />}
    </CoverFrame>,
  );
}
function renderFlipCover() {
  render(<BookCoverFlip book={BOOK} />);
}

describe("capa no hover (card do catálogo)", () => {
  it("fica parada no frame de repouso, em loop, sem autoplay", () => {
    renderHoverCover();
    const [video] = videos();
    expect(videos()).toHaveLength(1);
    expect(video.loop).toBe(true);
    expect(video.autoplay).toBe(false);
    expect(video.getAttribute("preload")).toBe("metadata");
    fire(video, "loadedmetadata");
    expect(video.currentTime).toBe(0.01);
    expect(play).not.toHaveBeenCalled();
  });

  it("aplica o frame de repouso ao vídeo que já chegou com metadata (cache)", () => {
    readyState = HTMLMediaElement.HAVE_METADATA;
    renderHoverCover();
    expect(videos()[0].currentTime).toBe(0.01);
  });

  it("toca ao entrar no card e, ao sair, congela o quadro num canvas antes de pausar", () => {
    renderHoverCover();
    const article = container.querySelector("article")!;
    const [video] = videos();
    const canvas = container.querySelector("canvas")!;
    expect(canvas.classList.contains("invisible")).toBe(true);

    fire(article, "mouseover", { relatedTarget: document.body });
    expect(play).toHaveBeenCalledTimes(1);
    expect(play.mock.contexts[0]).toBe(video);

    fire(article, "mouseout", { relatedTarget: document.body });
    expect(pause).toHaveBeenCalledTimes(1);
    expect(drawImage).toHaveBeenCalledWith(video, 0, 0);
    expect(drawImage.mock.invocationCallOrder[0]).toBeLessThan(pause.mock.invocationCallOrder[0]);
    expect([canvas.width, canvas.height]).toEqual([992, 1216]);
    expect(canvas.classList.contains("invisible")).toBe(false);

    // Voltar a tocar de fato (`playing`) devolve a vez ao vídeo.
    fire(article, "mouseover", { relatedTarget: document.body });
    expect(canvas.classList.contains("invisible")).toBe(true);
  });

  it("não congela quadro nenhum antes de o vídeo ter dimensões", () => {
    videoWidth = 0;
    renderHoverCover();
    const article = container.querySelector("article")!;
    fire(article, "mouseover", { relatedTarget: document.body });
    fire(article, "mouseout", { relatedTarget: document.body });
    expect(pause).toHaveBeenCalledTimes(1);
    expect(drawImage).not.toHaveBeenCalled();
    expect(container.querySelector("canvas")!.classList.contains("invisible")).toBe(true);
  });

  it("toca e pausa também pelo foco do teclado", () => {
    renderHoverCover();
    const link = container.querySelector("a")!;
    act(() => link.focus());
    expect(play).toHaveBeenCalledTimes(1);
    act(() => link.blur());
    expect(pause).toHaveBeenCalledTimes(1);
  });
});

describe("capa parada (linha do combo)", () => {
  it("congela no frame frontal, sem loop nem autoplay, e sem canvas", () => {
    renderStillCover({ src: FRONT_SRC });
    const [video] = videos();
    expect(video.loop).toBe(false);
    expect(video.autoplay).toBe(false);
    expect(video.getAttribute("preload")).toBe("metadata");
    expect(container.querySelector("canvas")).toBeNull();
    fire(video, "loadedmetadata");
    expect(video.currentTime).toBe(2.22);
  });

  it("aplica o frame frontal ao vídeo que já chegou com metadata (cache)", () => {
    readyState = HTMLMediaElement.HAVE_METADATA;
    renderStillCover({ src: FRONT_SRC });
    expect(videos()[0].currentTime).toBe(2.22);
  });

  it("monta a casca: rótulo acessível, sangria, zoom do título e camada de zoom do hover", () => {
    renderStillCover({ src: FRONT_SRC, scale: 1.2, fit: "contain" });
    const frame = container.querySelector('[role="img"]')!;
    expect(frame.getAttribute("aria-label")).toBe("Capa de Planta");
    expect(frame.className).toContain("-inset-x-[7%]");
    expect((frame.firstElementChild as HTMLElement).style.transform).toBe("scale(1.2)");
    expect(frame.querySelector(".group-hover\\:scale-105")).not.toBeNull();
    expect(videos()[0].className).toContain("object-contain");
  });

  it("sem vídeo, mostra o placeholder com o título", () => {
    renderStillCover();
    expect(videos()).toHaveLength(0);
    expect(container.textContent).toContain("Planta");
    expect(container.querySelector('[role="img"]')!.className).toContain("inset-x-0");
  });
});

describe("capa em destaque com o botão de virar", () => {
  it("toca a frente em loop e só monta o verso no primeiro clique", () => {
    renderFlipCover();
    expect(videos()).toHaveLength(1);
    expect(videos()[0].autoplay).toBe(true);
    expect(videos()[0].loop).toBe(true);
    expect(coverLabel()).toBe("Capa de Planta");

    act(() => button("Ver a parte de trás")!.click());
    expect(videos()).toHaveLength(2);
    expect(videos()[1].getAttribute("src")).toBe(BACK_SRC);
  });

  it("troca o rótulo e a face só depois de o verso ter frame, e volta para a frente", () => {
    renderFlipCover();
    act(() => button("Ver a parte de trás")!.click());
    const back = videos()[1];
    expect(coverLabel()).toBe("Capa de Planta");
    expect(back.style.opacity).toBe("0");

    fire(back, "loadeddata");
    expect(coverLabel()).toBe("Contracapa de Planta");
    expect(back.style.opacity).toBe("1");
    expect(back.style.transform).toBe("translateY(-11.3%)");
    expect(videos()[0].classList.contains("opacity-0")).toBe(true);

    act(() => button("Ver a frente")!.click());
    expect(coverLabel()).toBe("Capa de Planta");
    expect(back.style.opacity).toBe("0");
    expect(videos()).toHaveLength(2);
  });

  it("sem verso no título, não oferece o botão de virar", () => {
    render(<BookCoverFlip book={{ ...BOOK, coverVideo: { src: FRONT_SRC } }} />);
    expect(button("Ver a parte de trás")).toBeNull();
  });

  it("com o autoplay bloqueado, oferece Reproduzir — e Pausar só quando o vídeo toca de fato", () => {
    renderFlipCover();
    expect(button("Pausar vídeo")).toBeNull();
    act(() => button("Reproduzir vídeo")!.click());
    expect(play.mock.contexts).toEqual([videos()[0]]);
    expect(button("Pausar vídeo")).not.toBeNull();
  });

  it("reconhece o vídeo que já tocava antes de o componente escutar os eventos", () => {
    doesAutoplay = true;
    renderFlipCover();
    expect(button("Pausar vídeo")).not.toBeNull();
  });

  it("pausa e retoma frente e verso juntos", () => {
    doesAutoplay = true;
    renderFlipCover();
    act(() => button("Ver a parte de trás")!.click());
    const [front, back] = videos();
    expect(back.autoplay).toBe(true);

    act(() => button("Pausar vídeo")!.click());
    expect(pause.mock.contexts).toEqual([front, back]);
    expect(button("Reproduzir vídeo")).not.toBeNull();

    act(() => button("Reproduzir vídeo")!.click());
    expect(play.mock.contexts).toEqual([front, back]);
    expect(button("Pausar vídeo")).not.toBeNull();
  });

  it("monta o verso parado se a capa foi pausada antes do primeiro clique", () => {
    doesAutoplay = true;
    renderFlipCover();
    act(() => button("Pausar vídeo")!.click());
    act(() => button("Ver a parte de trás")!.click());
    expect(videos()[1].autoplay).toBe(false);
  });
});
