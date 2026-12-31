import { Link } from "@teyik0/furin/link";
import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";
import { gestures, site } from "../../content/site";
import { cn } from "../../lib/utils";
import type { Scene } from "./kitchen-scene";
import { sceneAt, sceneLength } from "./kitchen-scene";
import { PlaybackButton, playOrPause, reducedMotion } from "./playback";

const LENGTH = sceneLength(gestures.length);
const HEATS = gestures.map(({ heat }) => heat);

function paintGesture(
  item: HTMLLIElement,
  { caption, open, verb }: Scene["gestures"][number]
) {
  item.style.setProperty("--open", open.toFixed(4));
  item.style.setProperty("--verb", verb.toFixed(4));
  item.style.setProperty("--caption", caption.toFixed(3));
  item.toggleAttribute("data-silent", caption === 0);
}

/**
 * The kitchen seen through the round mouth of the tandoor: the scroll goes
 * through the gestures, then the circle opens on the dining room. The styles
 * lay it out as a plain list without scripts or for reduced motion.
 */
export function Kitchen() {
  const section = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const pausedByVisitor = useRef(false);
  const repaint = useRef<() => void>(() => undefined);
  const [paused, setPaused] = useState(false);
  const [active, setActive] = useState<number | null>(0);

  useEffect(() => {
    if (reducedMotion()) {
      return;
    }
    const paint = () => {
      const whole = section.current;
      const screen = pin.current;
      if (!(whole && screen)) {
        return;
      }
      const { bottom, top } = whole.getBoundingClientRect();
      const pinTop = Number.parseFloat(getComputedStyle(screen).top);
      const run = whole.offsetHeight - screen.offsetHeight;
      const position = ((pinTop - top) / run) * LENGTH;
      const near = top < innerHeight * 1.5 && bottom > 0;
      const scene = sceneAt(position, HEATS);

      const entered = Math.min(
        1,
        Math.max(0, 1 - (top - pinTop) / innerHeight)
      );
      const set = (name: string, value: number) =>
        screen.style.setProperty(name, value.toFixed(4));
      set("--entered", 1 - (1 - entered) ** 3);
      set("--heat", scene.heat);
      set("--ring", scene.ring);
      set("--room", scene.room);
      set("--story", scene.story);

      for (const [index, gesture] of scene.gestures.entries()) {
        const item = items.current[index];
        const video = videos.current[index];
        if (item && video) {
          paintGesture(item, gesture);
          playOrPause(
            video,
            near && gesture.playing && !pausedByVisitor.current
          );
        }
      }
      screen.toggleAttribute("data-room", scene.room > 0);
      setActive(scene.active);
    };

    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(paint);
    };
    repaint.current = paint;
    paint();
    addEventListener("scroll", schedule, { passive: true });
    addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", schedule);
      removeEventListener("resize", schedule);
    };
  }, []);

  const toggle = () => {
    pausedByVisitor.current = !pausedByVisitor.current;
    setPaused(pausedByVisitor.current);
    repaint.current();
  };

  const goTo = (index: number) => {
    const whole = section.current;
    const screen = pin.current;
    if (!(whole && screen)) {
      return;
    }
    const pinTop = Number.parseFloat(getComputedStyle(screen).top);
    const run = whole.offsetHeight - screen.offsetHeight;
    scrollBy({
      behavior: "smooth",
      top:
        whole.getBoundingClientRect().top -
        pinTop +
        ((index + 0.5) / LENGTH) * run,
    });
  };

  return (
    <section
      className="madras-kitchen"
      ref={section}
      style={{ "--length": LENGTH } as CSSProperties}
    >
      <div className="madras-kitchen-pin" ref={pin}>
        <div aria-hidden className="madras-kitchen-ember" />
        <h2 className="madras-kitchen-title">Nos plats indiens, en cuisine</h2>
        <svg aria-hidden className="madras-kitchen-ring" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="49.5" />
          <circle cx="50" cy="50" pathLength="1" r="49.5" />
        </svg>
        <ol>
          {gestures.map(({ name, text, url, verb }, index) => (
            <li
              className="madras-gesture"
              data-silent={index > 0 || undefined}
              key={name}
              ref={(item) => {
                items.current[index] = item;
              }}
              style={
                (index === 0
                  ? { "--caption": 1, "--open": 1, "--verb": 0 }
                  : {
                      "--caption": 0,
                      "--open": 0,
                      "--verb": 1,
                    }) as CSSProperties
              }
            >
              <div className="madras-gesture-clip">
                <video
                  aria-hidden
                  height={720}
                  loop
                  muted
                  playsInline
                  poster={`/public/videos/${name}.webp`}
                  preload="none"
                  ref={(video) => {
                    videos.current[index] = video;
                  }}
                  src={`/public/videos/${name}.mp4`}
                  tabIndex={-1}
                  width={720}
                />
              </div>
              <h3 className="madras-gesture-verb">
                <span>{verb}</span>
              </h3>
              <div className="madras-gesture-caption">
                <p>{text}</p>
                <a
                  className="madras-text-link"
                  href={url}
                  rel="noopener"
                  target="_blank"
                >
                  Voir la vidéo sur Instagram
                </a>
              </div>
            </li>
          ))}
        </ol>
        <nav aria-label="Les gestes" className="madras-kitchen-steps">
          {gestures.map(({ name, verb }, index) => (
            <button
              aria-current={active === index ? "step" : undefined}
              className={cn(active === index && "font-semibold text-saffron")}
              key={name}
              onClick={() => goTo(index)}
              type="button"
            >
              {verb}
            </button>
          ))}
        </nav>
        <PlaybackButton
          className="madras-kitchen-pause"
          onToggle={toggle}
          paused={paused}
        />
        <Story />
      </div>
    </section>
  );
}

const Story = () => (
  <div className="madras-room">
    <div className="madras-room-photo">
      <img
        alt="La salle d’Indian Coffee et son comptoir « Namaste »"
        height={812}
        loading="lazy"
        sizes="100vw"
        src="/public/salle.webp"
        srcSet="/public/optimized/salle-480.webp 480w, /public/optimized/salle-800.webp 800w, /public/salle.webp 1200w"
        width={1200}
      />
    </div>
    <div className="madras-room-story">
      <h2>{site.story.title}</h2>
      <p>{site.story.body}</p>
      <Link className="madras-text-link" to="/galerie">
        Voir la galerie
      </Link>
    </div>
  </div>
);
