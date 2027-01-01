import { Link } from "@teyik0/furin/link";
import { SearchIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useDeferredValue, useEffect, useRef, useState } from "react";
import { DishChoices } from "../../../components/dish-choices";
import { DishPhoto } from "../../../components/dish-photo";
import { ChiliIcon } from "../../../components/tag-icons";
import { Badge } from "../../../components/ui/badge";
import { Button, buttonVariants } from "../../../components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "../../../components/ui/input-group";
import type { Dish, MenuCategory } from "../../../lib/api";
import { formatPrice } from "../../../lib/format";
import { cn } from "../../../lib/utils";
import { AddDish } from "./add-dish";
import { DishAllergens } from "./dish-allergens";

const SPACES = /\s+/u;

/** Lets « epinards » find « épinards », and « l'ail » find « l’ail ». */
const searchable = (text: string) =>
  text
    .toLocaleLowerCase("fr-FR")
    .normalize("NFD")
    .replaceAll(/\p{M}/gu, "")
    .replaceAll("’", "'");

const searchedText = ({ choices, description, name }: Dish) =>
  searchable(
    [name, description, ...choices.map(({ label }) => label)].join(" ")
  );

/** On a phone the categories overflow: bring the current one into sight. */
const showCurrent = (nav: HTMLElement | null) => {
  const tab = nav?.querySelector("[aria-current]");
  if (nav && tab) {
    nav.scrollLeft +=
      tab.getBoundingClientRect().left - nav.getBoundingClientRect().left - 16;
  }
};

/** `slug` is the category of the address: without it, the first one shows. */
export function Menu({
  categories,
  slug: shown,
}: {
  categories: MenuCategory[];
  slug?: string;
}) {
  const [search, setSearch] = useState("");
  const query = useDeferredValue(searchable(search.trim()));
  const searching = query.length > 0;
  const words = query.split(SPACES);

  const matches = searching
    ? categories
        .map((category) => ({
          ...category,
          dishes: category.dishes.filter((dish) => {
            const text = searchedText(dish);
            return words.every((word) => text.includes(word));
          }),
        }))
        .filter(({ dishes }) => dishes.length > 0)
    : [];
  const matchedDishes = new Map(
    matches.map(({ dishes, id }) => [id, dishes.length])
  );
  const totalMatches = matches.reduce(
    (total, { dishes }) => total + dishes.length,
    0
  );
  const current =
    categories.find(({ slug }) => slug === shown) ?? categories[0];

  let menuContent: ReactNode;
  if (!searching) {
    menuContent = current ? (
      <DishList dishes={current.dishes} />
    ) : (
      <EmptyMenu>La carte est en cours de mise à jour.</EmptyMenu>
    );
  } else if (matches.length === 0) {
    menuContent = (
      <EmptyMenu>Aucun plat ne correspond à « {search.trim()} ».</EmptyMenu>
    );
  } else {
    menuContent = (
      <div className="flex flex-col gap-14">
        {matches.map(({ dishes, id, name }) => (
          <section key={id}>
            <h3 className="mb-6 font-display text-2xl">{name}</h3>
            <DishList dishes={dishes} />
          </section>
        ))}
      </div>
    );
  }

  return (
    <div
      className="madras-menu mx-auto max-w-[90rem] px-5 py-16 lg:px-8 lg:py-20"
      id="carte"
    >
      <div className="grid gap-10 lg:grid-cols-[17rem_1fr]">
        <aside className="print-hidden max-w-full min-w-0 lg:sticky lg:top-24 lg:h-fit">
          <nav
            aria-label="Catégories de la carte"
            className="madras-menu-nav flex max-w-full gap-2 overflow-x-auto pb-3 lg:flex-col lg:overflow-visible"
            ref={showCurrent}
          >
            {categories.map(({ id, name, slug }) => {
              const active = !searching && id === current?.id;
              const matched = matchedDishes.get(id) ?? 0;
              return (
                <Link
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    buttonVariants({ variant: active ? "default" : "ghost" }),
                    "shrink-0 justify-start gap-2"
                  )}
                  hash="carte"
                  key={id}
                  onClick={() => setSearch("")}
                  params={{ slug }}
                  to="/menu/:slug"
                >
                  {name}
                  {searching ? (
                    <Badge
                      className="ml-auto"
                      variant={matched > 0 ? "secondary" : "outline"}
                    >
                      {matched}
                    </Badge>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </aside>

        <div className="min-w-0">
          <div className="mb-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="mb-2 eyebrow text-primary">La carte</p>
              <h2 className="font-display text-title">
                {searching
                  ? `Résultats pour « ${search.trim()} »`
                  : current?.name}
              </h2>
              {searching ? (
                <p
                  aria-live="polite"
                  className="mt-3 max-w-2xl text-muted-foreground"
                >
                  {totalMatches} plat{totalMatches > 1 ? "s" : ""}
                </p>
              ) : null}
            </div>
            <InputGroup className="print-hidden w-full md:max-w-xs">
              <InputGroupAddon>
                <SearchIcon />
              </InputGroupAddon>
              <InputGroupInput
                aria-label="Rechercher un plat"
                onChange={(event) => setSearch(event.currentTarget.value)}
                placeholder="Rechercher un plat…"
                value={search}
              />
              {search ? (
                <InputGroupAddon align="inline-end">
                  <Button
                    aria-label="Effacer la recherche"
                    onClick={() => setSearch("")}
                    size="icon-sm"
                    variant="ghost"
                  >
                    <XIcon />
                  </Button>
                </InputGroupAddon>
              ) : null}
            </InputGroup>
          </div>

          {menuContent}

          <p className="mt-14 rounded-xl border bg-card/60 p-6 text-sm text-muted-foreground">
            Une allergie ou un régime ? Dites-le-nous en salle ou par téléphone
            avant de commander. Si un plat n’affiche pas ses allergènes, c’est
            que nous ne les avons pas encore vérifiés.
          </p>
        </div>
      </div>
    </div>
  );
}

const EmptyMenu = ({ children }: { children: ReactNode }) => (
  <p className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
    {children}
  </p>
);

const DishList = ({ dishes }: { dishes: Dish[] }) => (
  <div className="grid gap-x-10 md:grid-cols-2">
    {dishes.map((dish) => (
      <DishRow dish={dish} key={dish.id} />
    ))}
  </div>
);

function DishRow({ dish }: { dish: Dish }) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const row = useRef<HTMLElement>(null);

  // Not on blur: Safari on iPhone never focuses a button that is tapped.
  useEffect(() => {
    if (!previewOpen) {
      return;
    }
    const closeFromElsewhere = ({ target }: PointerEvent) => {
      if (!(target instanceof Node && row.current?.contains(target))) {
        setPreviewOpen(false);
      }
    };
    document.addEventListener("pointerdown", closeFromElsewhere);
    return () =>
      document.removeEventListener("pointerdown", closeFromElsewhere);
  }, [previewOpen]);

  return (
    <article
      className={cn(
        "madras-menu-item print-break-avoid relative -mx-3 border-t border-border px-3 py-5",
        dish.soldOut && "opacity-70 data-[preview-open=true]:opacity-100"
      )}
      data-preview-open={previewOpen}
      ref={row}
    >
      <div className="flex items-start gap-4">
        {dish.imgMedium ? (
          <DishPhoto
            alt=""
            className="print-hidden size-16 shrink-0 rounded-lg sm:size-20"
            src={dish.imgMedium}
          />
        ) : null}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-semibold">{dish.name}</h3>
                {dish.spicy ? (
                  <Badge className="gap-1 bg-destructive/10 text-destructive">
                    <ChiliIcon className="size-3.5" />
                    Pimenté
                  </Badge>
                ) : null}
                {dish.soldOut ? (
                  <Badge variant="destructive">Indisponible</Badge>
                ) : null}
              </div>
              {dish.description ? (
                <p className="mt-1 text-sm whitespace-pre-line text-muted-foreground">
                  {dish.description}
                </p>
              ) : null}
            </div>
            {dish.choices.length === 0 && dish.priceMin !== null ? (
              <p className="shrink-0 text-right numeric font-semibold whitespace-nowrap">
                {formatPrice(dish.priceMin)}
              </p>
            ) : null}
          </div>
          <DishChoices choices={dish.choices} dishName={dish.name} />
          <DishAllergens dish={dish} />
          <div className="print-hidden relative z-10 mt-3 empty:hidden">
            <AddDish dish={dish} />
          </div>
        </div>
      </div>
      {dish.imgMedium ? (
        <>
          <button
            aria-label={`Afficher la photo de ${dish.name}`}
            className="madras-menu-item-image-trigger print-hidden absolute inset-0 cursor-pointer"
            onPointerUp={(event) => {
              if (event.pointerType !== "mouse") {
                setPreviewOpen((open) => !open);
              }
            }}
            type="button"
          />
          <button
            aria-label={`Fermer la photo de ${dish.name}`}
            className="madras-menu-item-preview print-hidden"
            onClick={() => setPreviewOpen(false)}
            tabIndex={-1}
            type="button"
          >
            <DishPhoto
              alt=""
              className="size-full object-cover"
              src={dish.imgMedium}
            />
            {previewOpen ? <XIcon aria-hidden="true" /> : null}
          </button>
        </>
      ) : null}
    </article>
  );
}
