import { Link } from "@teyik0/furin/link";
import { DishChoices } from "../../components/dish-choices";
import { DishPhoto } from "../../components/dish-photo";
import { Section, SectionHeader } from "../../components/section";
import { buttonVariants } from "../../components/ui/button";
import type { Dish } from "../../lib/api";
import { formatPrice } from "../../lib/format";

export function Signatures({ dishes }: { dishes: Dish[] }) {
  if (dishes.length === 0) {
    return null;
  }
  return (
    <Section rhythm="loose" tone="warm">
      <SectionHeader
        aside={
          <Link className={buttonVariants({ variant: "outline" })} to="/menu">
            Voir toute la carte
          </Link>
        }
        eyebrow="À goûter"
        title="Les signatures de la maison"
      />
      <div className="reveal-stagger grid gap-6 md:grid-cols-3">
        {dishes.map((dish) => (
          <article
            className="madras-dish-card group flex flex-col overflow-hidden bg-card shadow-card transition duration-500 hover:shadow-lift"
            key={dish.id}
          >
            {dish.imgMedium ? (
              <div className="aspect-4/3 overflow-hidden">
                <DishPhoto
                  alt={dish.name}
                  className="size-full transition duration-700 group-hover:scale-105"
                  src={dish.imgMedium}
                />
              </div>
            ) : null}
            <div className="flex flex-1 flex-col gap-3 p-6">
              <div className="flex items-start justify-between gap-4">
                <h3 className="font-display text-2xl leading-tight">
                  {dish.name}
                </h3>
                {dish.choices.length === 0 && dish.priceMin !== null ? (
                  <span className="shrink-0 font-display numeric text-lg text-primary">
                    {formatPrice(dish.priceMin)}
                  </span>
                ) : null}
              </div>
              {dish.description ? (
                <p className="text-muted-foreground">{dish.description}</p>
              ) : null}
              <DishChoices choices={dish.choices} dishName={dish.name} />
            </div>
          </article>
        ))}
      </div>
    </Section>
  );
}
