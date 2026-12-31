import { Link } from "@teyik0/furin/link";
import { useEffect, useRef, useState } from "react";
import { OpenStatus } from "../../components/opening-hours";
import { site } from "../../content/site";
import type { Place } from "../../lib/api";
import { PlaybackButton, playOrPause, reducedMotion } from "./playback";

export function Hero({ place }: { place: Place | null }) {
  return (
    <section className="madras-hero">
      <HeroDish />
      <div className="madras-hero-copy">
        <p className="mb-5 text-paper/80">{site.hero.eyebrow}</p>
        <h1>
          {site.hero.lead}
          <em>{site.hero.accent}</em>
        </h1>
        <p className="mt-6 max-w-[27em] text-lead text-paper/80">
          {site.hero.intro}
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-4">
          <Link className="madras-pill" to="/menu">
            Découvrir la carte
          </Link>
          <Link className="madras-text-link" to="/contact">
            Nous trouver
          </Link>
        </div>
      </div>
      {place ? (
        <p className="madras-hero-status">
          <OpenStatus place={place} />
        </p>
      ) : null}
    </section>
  );
}

/** The dish is an image first: the video covers it once it plays. */
function HeroDish() {
  const video = useRef<HTMLVideoElement>(null);
  const pausedByVisitor = useRef(false);
  const [paused, setPaused] = useState(true);

  useEffect(() => {
    const element = video.current;
    if (!element) {
      return;
    }
    pausedByVisitor.current = reducedMotion();
    const observer = new IntersectionObserver((entries) =>
      playOrPause(
        element,
        entries.some(({ isIntersecting }) => isIntersecting) &&
          !pausedByVisitor.current
      )
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const toggle = () => {
    const element = video.current;
    if (!element) {
      return;
    }
    pausedByVisitor.current = !element.paused;
    playOrPause(element, element.paused);
  };

  return (
    <>
      <div className="madras-hero-dish">
        <img
          alt="Un bol de butter chicken, sauce au beurre et coriandre fraîche"
          fetchPriority="high"
          height={720}
          src="/public/videos/bol.webp"
          width={720}
        />
        <video
          aria-hidden
          height={720}
          loop
          muted
          onPause={() => setPaused(true)}
          onPlay={() => setPaused(false)}
          playsInline
          preload="none"
          ref={video}
          src="/public/videos/bol.mp4"
          tabIndex={-1}
          width={720}
        />
      </div>
      <PlaybackButton
        className="madras-hero-pause"
        onToggle={toggle}
        paused={paused}
      />
    </>
  );
}
