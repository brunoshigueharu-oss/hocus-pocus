import { Pause, Play } from "lucide-react";

import { MediaControlButton } from "./media-control-button";

type PlayPauseButtonProps = {
  /** Estado real da mídia (ver `useVideoStack`), não o último clique. */
  isPlaying: boolean;
  onToggle: () => void;
  /** O `group-hover/<nome>:opacity-80` do quadro que contém o botão. */
  className?: string;
};

/** Botão de pausar/reproduzir dos vídeos com controle: capa em destaque e faixa de vídeo. */
export function PlayPauseButton({ isPlaying, onToggle, className }: PlayPauseButtonProps) {
  return (
    <MediaControlButton
      onClick={onToggle}
      aria-label={isPlaying ? "Pausar vídeo" : "Reproduzir vídeo"}
      className={className}
    >
      {isPlaying ? (
        <Pause aria-hidden="true" className="size-3.5 fill-current" />
      ) : (
        <Play aria-hidden="true" className="size-3.5 fill-current" />
      )}
    </MediaControlButton>
  );
}
