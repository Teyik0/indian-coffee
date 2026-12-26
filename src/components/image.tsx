import type { ImgHTMLAttributes } from "react";
import { cn } from "../lib/utils";

const widePublicImages = new Set(["cover1", "cover2", "cover5"]);
const PUBLIC_WEBP_PATTERN = /^\/public\/[^/]+\.webp$/u;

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
};

export const ResponsiveImage = ({
  alt,
  className,
  height,
  priority = false,
  width,
  ...props
}: ResponsiveImageProps) => (
  <img
    alt={alt}
    className={cn("block object-cover", className)}
    decoding={priority ? "sync" : "async"}
    fetchPriority={priority ? "high" : "low"}
    height={height}
    loading={priority ? "eager" : "lazy"}
    width={width}
    {...props}
  />
);
