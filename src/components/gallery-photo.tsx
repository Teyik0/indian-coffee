import type { GalleryPhoto as Photo } from "../lib/api";
import { ResponsiveImage } from "./image";

/** The longest sides Rechop gives its photos; it keeps their ratio. */
const MEDIUM_SIDE = 500;
const LARGE_SIDE = 1200;

export const GalleryPhoto = ({
  className,
  photo: { alt, large, medium },
  priority,
  sizes,
}: {
  className: string;
  photo: Photo;
  priority?: boolean;
  sizes: string;
}) => (
  <ResponsiveImage
    alt={alt}
    className={className}
    height={LARGE_SIDE}
    priority={priority}
    sizes={sizes}
    src={large}
    srcSet={`${medium} ${MEDIUM_SIDE}w, ${large} ${LARGE_SIDE}w`}
    width={LARGE_SIDE}
  />
);
