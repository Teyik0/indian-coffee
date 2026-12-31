import {
  BeanIcon,
  EggIcon,
  FishIcon,
  FlowerIcon,
  LeafyGreenIcon,
  MilkIcon,
  NutIcon,
  ShellIcon,
  ShrimpIcon,
  WheatIcon,
  WineIcon,
} from "lucide-react";
import type { ComponentType, ReactNode } from "react";
import type { Allergen } from "../lib/tags";

const Drawn = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => (
  <svg
    aria-hidden="true"
    className={className}
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="2"
    viewBox="0 0 24 24"
  >
    {children}
  </svg>
);

/** What lucide does not draw. */
export const ChiliIcon = ({ className }: { className?: string }) => (
  <Drawn className={className}>
    <path d="M17 8c2.5 0 4 1.6 4 4 0 5.5-6.5 9-18 9 7-1.500 9.500-4 10-9 .2-2.500 1.600-4 4-4Z" />
    <path d="M17 8c0-2.500 1-4 3-5" />
  </Drawn>
);

const PeanutIcon = ({ className }: { className?: string }) => (
  <Drawn className={className}>
    <path d="M15 3a5 5 0 0 0-5 5c0 1.500-.5 2.200-1.600 3A5.600 5.600 0 1 0 14.500 17c.5-1.500 1.200-2.300 2.500-3.200A5.700 5.700 0 0 0 15 3Z" />
    <path d="M14.500 7.500h.01M9 15.500h.01M15.500 10.500h.01" />
  </Drawn>
);

const MustardIcon = ({ className }: { className?: string }) => (
  <Drawn className={className}>
    <path d="M7 10h10v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2ZM8.500 10 11 6h2l2.500 4M12 6V3M7 14h10" />
  </Drawn>
);

const SesameIcon = ({ className }: { className?: string }) => (
  <Drawn className={className}>
    <path d="M7 4c2 2.500 2 6 0 7-2-1-2-4.500 0-7ZM17 5c2 2.500 2 6 0 7-2-1-2-4.500 0-7ZM12 13c2 2.500 2 6 0 7-2-1-2-4.500 0-7Z" />
  </Drawn>
);

/** Always next to the word: a drawing alone does not name an allergen. */
export const ALLERGEN_ICONS: Record<
  Allergen,
  ComponentType<{ className?: string }>
> = {
  "allergene-arachides": PeanutIcon,
  "allergene-celeri": LeafyGreenIcon,
  "allergene-crustaces": ShrimpIcon,
  "allergene-fruits-a-coque": NutIcon,
  "allergene-gluten": WheatIcon,
  "allergene-lait": MilkIcon,
  "allergene-lupin": FlowerIcon,
  "allergene-mollusques": ShellIcon,
  "allergene-moutarde": MustardIcon,
  "allergene-oeufs": EggIcon,
  "allergene-poissons": FishIcon,
  "allergene-sesame": SesameIcon,
  "allergene-soja": BeanIcon,
  "allergene-sulfites": WineIcon,
};
