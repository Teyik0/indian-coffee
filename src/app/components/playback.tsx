import { PauseIcon, PlayIcon } from "lucide-react";
import { cn } from "../../lib/utils";

async function play(video: HTMLVideoElement) {
  try {
    await video.play();
  } catch {
    // The browser refused: the first image of the video stays.
  }
}

export function playOrPause(video: HTMLVideoElement, wanted: boolean) {
  if (!wanted) {
    video.pause();
  } else if (video.paused) {
    play(video);
  }
}

export const reducedMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

export const PlaybackButton = ({
  className,
  onToggle,
  paused,
}: {
  className?: string;
  onToggle: () => void;
  paused: boolean;
}) => (
  <button
    aria-label={paused ? "Lire la vidéo" : "Mettre la vidéo en pause"}
    className={cn(
      "grid size-12 cursor-pointer place-items-center rounded-full bg-paper text-tamarind transition-colors hover:bg-saffron focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-saffron [&_svg]:size-5",
      className
    )}
    onClick={onToggle}
    type="button"
  >
    {paused ? <PlayIcon /> : <PauseIcon />}
  </button>
);
