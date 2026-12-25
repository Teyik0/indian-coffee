import { ResponsiveImage } from "./responsive-image";

/** The longest side Rechop gives its medium photos; it keeps their ratio. */
const MEDIUM_SIDE = 500;

export const DishPhoto = ({
  alt,
  className,
  src,
}: {
  alt: string;
  className: string;
  src: string;
}) => (
  <ResponsiveImage
    alt={alt}
    className={className}
    height={MEDIUM_SIDE}
    src={src}
    width={MEDIUM_SIDE}
  />
);
