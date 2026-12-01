const PHOTO_COUNT = 6;

type Pose = {
  photo: number;
  rotation: number;
  x: number;
  y: number;
  duration: number;
};

// Cada foto volta com um leve giro e deslocamento (em % da folha): é o tranco
// de quem mexeu no papel entre um clique e outro.
const POSES: readonly Pose[] = [
  { photo: 0, rotation: 0, x: 0, y: 0, duration: 220 },
  { photo: 0, rotation: 9, x: -0.4, y: 0.4, duration: 110 },
  { photo: 0, rotation: -6, x: 0.4, y: -0.3, duration: 110 },
  { photo: 1, rotation: 3, x: 0, y: 0, duration: 110 },
  { photo: 1, rotation: -3, x: 0.4, y: -0.4, duration: 110 },
  { photo: 2, rotation: 2, x: -0.3, y: 0.3, duration: 110 },
  { photo: 2, rotation: -1.5, x: 0.3, y: 0, duration: 110 },
  { photo: 3, rotation: 1.2, x: 0, y: 0.3, duration: 110 },
  { photo: 3, rotation: -0.8, x: 0.2, y: -0.3, duration: 110 },
  { photo: 4, rotation: 0.6, x: 0, y: 0, duration: 110 },
  { photo: 4, rotation: -0.4, x: 0.2, y: 0.1, duration: 110 },
  { photo: 5, rotation: 0.5, x: 0, y: 0.1, duration: 120 },
  { photo: 5, rotation: -0.3, x: -0.1, y: 0, duration: 130 },
];

/** Carrega e decodifica as fotos, para a troca a seco não piscar. */
export function loadPaperPhotos(): Promise<HTMLImageElement[]> {
  return Promise.all(
    Array.from({ length: PHOTO_COUNT }, async (_, index) => {
      const photo = new Image();
      photo.src = `/images/sobre/papel-${index + 1}.webp`;
      photo.alt = "";
      // As fotos têm 25% de sobra em volta da folha e fundo branco; `multiply`
      // some com o branco e deixa só o papel e a sombra.
      photo.className =
        "absolute top-1/2 left-1/2 size-[125%] max-w-none -translate-1/2 opacity-0 mix-blend-multiply";
      await photo.decode();
      return photo;
    }),
  );
}

/**
 * Toca as fotos do papel se abrindo por cima de `target` e chama `onDone`
 * quando a arte de verdade deve aparecer. Devolve a função de cancelar.
 */
export function playPaperStopMotion(
  target: HTMLElement,
  photos: readonly HTMLImageElement[],
  onDone: () => void,
): () => void {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  target.append(...photos);

  const dispose = () => {
    clearTimeout(timeout);
    photos.forEach((photo) => photo.remove());
  };

  const showPose = (index: number) => {
    const pose = POSES[index];
    if (!pose) {
      dispose();
      onDone();
      return;
    }
    photos.forEach((photo, photoIndex) => {
      photo.classList.toggle("opacity-0", photoIndex !== pose.photo);
    });
    photos[pose.photo].style.transform =
      `translate(${pose.x}%, ${pose.y}%) rotate(${-pose.rotation}deg)`;
    timeout = setTimeout(() => showPose(index + 1), pose.duration);
  };
  showPose(0);

  return dispose;
}
