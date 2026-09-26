import type { CSSProperties, ImgHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/** Forme minimale commune aux médias de la carte et de la galerie. */
export interface ImageSource {
  alt: string;
  height: number;
  /** Data-URI de flou produite à l'upload par `Bun.Image.placeholder()`. */
  placeholder?: string | null;
  src: string;
  srcSet?: string;
  width: number;
}

const widePublicImages = new Set(["cover1", "cover2", "cover5"]);
const PUBLIC_WEBP_PATTERN = /^\/public\/[^/]+\.webp$/;

/** Real width variants for historical images stored under public/. */
export function publicImageSources(src: string) {
  if (!PUBLIC_WEBP_PATTERN.test(src)) {
    return { src, srcSet: undefined };
  }

  const name = src.slice("/public/".length, -".webp".length);
  const widths = widePublicImages.has(name) ? [480, 800, 1000] : [240, 400];
  const base = `/public/optimized/${name}`;

  return {
    src: `${base}-${widths.at(-1)}.webp`,
    srcSet: widths.map((width) => `${base}-${width}.webp ${width}w`).join(", "),
  };
}

type ResponsiveImageProps = Omit<
  ImgHTMLAttributes<HTMLImageElement>,
  "alt" | "src"
> & {
  alt: string;
  src: string;
  priority?: boolean;
  placeholder?: string | null;
};

/**
 * Les trois variantes WebP et le placeholder flou sont générés à l'upload et
 * stockés depuis toujours ; une seule URL était servie, sans `srcSet` ni
 * transition de chargement. Le composant les expose enfin.
 */
export function ResponsiveImage({
  alt,
  className,
  height,
  placeholder,
  priority = false,
  style,
  width,
  ...props
}: ResponsiveImageProps) {
  const blurStyle: CSSProperties | undefined = placeholder
    ? {
        backgroundImage: `url("${placeholder}")`,
        backgroundPosition: "center",
        backgroundSize: "cover",
        ...style,
      }
    : style;

  return (
    <img
      alt={alt}
      className={cn("block object-cover", className)}
      decoding={priority ? "sync" : "async"}
      fetchPriority={priority ? "high" : "low"}
      height={height}
      loading={priority ? "eager" : "lazy"}
      style={blurStyle}
      width={width}
      {...props}
    />
  );
}

/** Variante qui accepte directement un média issu de l'API. */
export function MediaImage({
  media,
  className,
  sizes,
  priority = false,
}: {
  media: ImageSource;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  const sources = publicImageSources(media.src);
  return (
    <ResponsiveImage
      alt={media.alt}
      className={className}
      height={media.height}
      placeholder={media.placeholder}
      priority={priority}
      sizes={sizes}
      src={sources.src}
      srcSet={sources.srcSet ?? media.srcSet}
      width={media.width}
    />
  );
}
