import { Link } from "@teyik0/furin/link";
import { DishPhoto } from "../../components/dish-photo";
import type { ListedDish } from "../../lib/api";
import { formatPrice } from "../../lib/format";

export function Signatures({ dishes }: { dishes: ListedDish[] }) {
  if (dishes.length === 0) {
    return null;
  }
  return (
    <section className="mx-auto max-w-[90rem] px-5 py-20 sm:py-32 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <h2 className="madras-big-title max-w-[8em]">
          Nos spécialités indiennes
        </h2>
        <Link className="madras-text-link" to="/menu">
          Voir toute la carte
        </Link>
      </div>
      <ul className="madras-plates">
        {dishes.map(({ id, imgMedium, name, priceMin, variantCount }) => (
          <li className="reveal" key={id}>
            {imgMedium ? (
              <DishPhoto alt={name} className="madras-plate" src={imgMedium} />
            ) : null}
            <div className="mt-6 flex items-baseline justify-between gap-4">
              <h3 className="font-display text-heading">{name}</h3>
              {priceMin === null ? null : (
                <p className="shrink-0 font-display numeric text-xl text-[#a8421a]">
                  {variantCount > 1 ? "dès " : null}
                  {formatPrice(priceMin)}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
