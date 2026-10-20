"use client";

import {
  ArrowDownIcon,
  ArrowRightIcon,
  Clock3Icon,
  type LucideProps,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
  SparklesIcon,
  UtensilsIcon,
} from "lucide-react";

// lucide-react reads its provider context, so server components render icons
// through this client boundary.
const icons = {
  arrowDown: ArrowDownIcon,
  arrowRight: ArrowRightIcon,
  clock: Clock3Icon,
  mail: MailIcon,
  mapPin: MapPinIcon,
  phone: PhoneIcon,
  sparkles: SparklesIcon,
  utensils: UtensilsIcon,
};

export type IconName = keyof typeof icons;

export function Icon({ name, ...props }: LucideProps & { name: IconName }) {
  const Component = icons[name];
  return <Component {...props} />;
}
