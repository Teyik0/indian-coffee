import { useRouter } from "@teyik0/furin/link";
import { PlusIcon, SearchIcon } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { Button } from "../../../components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "../../../components/ui/input-group";
import { Desk } from "../../components/desk";
import { Tabs, TabsList, TabsTrigger } from "../../components/ui/tabs";
import { categoriesByDish } from "../../lib/courses";
import type { Filter } from "../../lib/groups";
import { dishesIn, isIn, MENUS } from "../../lib/groups";
import type { DishSheet, Office } from "../../lib/model";
import type { Reply } from "../../lib/send";
import { readDish } from "../../lib/send";
import { DishEditor } from "./dish-editor";
import { DishTable } from "./dish-table";
import { MissingTags } from "./missing-tags";
import { NewDishSheet } from "./new-dish-sheet";

const FILTERS: { label: string; value: Filter }[] = [
  { label: "Tous", value: "EVERY" },
  { label: "En ligne", value: "PUBLISHED" },
  { label: "Brouillons", value: "DRAFT" },
  { label: "Retirés", value: "ARCHIVED" },
];

const counted = (count: number, one: string, several: string) =>
  `${count} ${count > 1 ? several : one}`;

function titleOf({ categories }: Office, group: string | null) {
  return group === MENUS
    ? "Menus"
    : (categories.find(({ id }) => id === group)?.name ?? "La carte");
}

function leadOf({ dishes }: Office, group: string | null) {
  const here = dishes.filter((dish) => isIn(dish, group));
  const online = here.filter(({ status }) => status === "PUBLISHED").length;
  const drafts = here.filter(({ status }) => status === "DRAFT").length;
  return `${online} en ligne, ${counted(drafts, "brouillon", "brouillons")}. Le site suit une modification en une à deux minutes.`;
}

export function MenuDesk({
  group,
  office,
}: {
  /** The category in the address, or the set menus. Null for the whole menu. */
  group: string | null;
  office: Office;
}) {
  const { refresh } = useRouter();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("EVERY");
  const [notice, setNotice] = useState("");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  /** Kept while the sheet slides out, so that it does not empty itself first. */
  const [opened, setOpened] = useState<Promise<Reply<DishSheet>> | null>(null);
  const dishes = dishesIn(office.dishes, {
    filter,
    group,
    search: useDeferredValue(search),
  });

  const categoryOf = categoriesByDish(office);
  const edit = (id: string) => {
    setNotice("");
    setName(office.dishes.find((dish) => dish.id === id)?.name ?? "");
    setOpened(readDish(id));
    setEditing(true);
  };
  const saved = async (sentence: string) => {
    setNotice(sentence);
    await refresh();
  };

  return (
    <Desk
      action={
        <Button onClick={() => setAdding(true)}>
          <PlusIcon data-icon="inline-start" />
          {group === MENUS ? "Nouveau menu" : "Nouveau plat"}
        </Button>
      }
      lead={leadOf(office, group)}
      notice={notice}
      title={titleOf(office, group)}
    >
      <MissingTags known={office.tags} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <InputGroup className="sm:max-w-xs">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            aria-label="Chercher un plat"
            onChange={({ target }) => setSearch(target.value)}
            placeholder="Chercher un plat"
            type="search"
            value={search}
          />
        </InputGroup>
        <Tabs
          className="max-w-full overflow-x-auto"
          onValueChange={(value: Filter) => setFilter(value)}
          value={filter}
        >
          <TabsList aria-label="Statut des plats">
            {FILTERS.map(({ label, value }) => (
              <TabsTrigger className="px-3" key={value} value={value}>
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
      <DishTable
        categories={office.categories}
        dishes={dishes}
        onEdit={edit}
        onSaved={saved}
      />
      <NewDishSheet
        categories={office.categories}
        categoryOf={categoryOf}
        initialCategory={
          office.categories.some(({ id }) => id === group) ? group : null
        }
        isMenu={group === MENUS}
        onAdded={async (dish) => {
          setAdding(false);
          // Opened at once: a new dish often has choices, and waits to go online.
          setName(dish.name);
          setOpened(Promise.resolve({ refusal: null, value: dish }));
          setEditing(true);
          await saved(`${dish.name} est ajouté en brouillon.`);
        }}
        onOpenChange={setAdding}
        open={adding}
      />
      <DishEditor
        categoryOf={categoryOf}
        dish={opened}
        name={name}
        onOpenChange={setEditing}
        onReload={edit}
        onSaved={async (sentence) => {
          setEditing(false);
          await saved(sentence);
        }}
        open={editing}
        tags={office.tags}
      />
    </Desk>
  );
}
