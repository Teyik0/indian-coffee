import { useSync } from "@teyik0/furin/client";
import { PlusIcon, SaveIcon, TrashIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { ResolvedDay } from "@/api/modules/content/opening-hours.service";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/lib/client";
import { formatIsoDay, toIsoDay } from "@/lib/format";
import { firstOverlappingService } from "@/lib/opening-hours-validation";

/** `key` distingue deux services aux mêmes horaires lors du réordonnancement. */
interface RangeDraft {
  closesAt: string;
  key: string;
  opensAt: string;
}
interface DayDraft {
  dayName: string;
  dayOfWeek: number;
  isClosed: boolean;
  ranges: RangeDraft[];
}

interface SpecialHour {
  day: string;
  id: string;
  kind: "CLOSED" | "OPENING" | "MODIFIED";
  label: string | null;
  ranges: Array<{ opensAt: string; closesAt: string }>;
}

function exceptionKindLabel(kind: SpecialHour["kind"]) {
  if (kind === "CLOSED") {
    return "Fermeture";
  }
  return kind === "OPENING" ? "Ouverture" : "Horaires modifiés";
}

function exceptionDescription(exception: SpecialHour) {
  if (exception.kind === "CLOSED") {
    return exception.label ?? "Fermé toute la journée";
  }
  const services = exception.ranges
    .map(
      (range) => `${range.opensAt.slice(0, 5)} — ${range.closesAt.slice(0, 5)}`
    )
    .join(" · ");
  return exception.label ? `${services} · ${exception.label}` : services;
}

function weeklyDayNote(day: DayDraft | null) {
  if (!day) {
    return "Choisissez une date pour voir son horaire habituel.";
  }
  if (day.isClosed) {
    return `${day.dayName} est habituellement fermé. Vous pouvez l’ouvrir exceptionnellement.`;
  }
  const services = day.ranges
    .map((range) => `${range.opensAt}–${range.closesAt}`)
    .join(" · ");
  return `${day.dayName} est habituellement ouvert (${services}).`;
}

function minutesToInput(minutes: number) {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function localIsoDay(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function toDraft(week: ResolvedDay[]): DayDraft[] {
  return week.map((day) => ({
    dayName: day.dayName,
    dayOfWeek: day.isoDay,
    isClosed: day.isClosed,
    ranges:
      day.ranges.length > 0
        ? day.ranges.map((range, index) => ({
            closesAt: minutesToInput(range.closesAt),
            key: `${day.isoDay}-${index}`,
            opensAt: minutesToInput(range.opensAt),
          }))
        : [{ closesAt: "22:30", key: `${day.isoDay}-0`, opensAt: "11:00" }],
  }));
}

function dayRangeError(day: DayDraft) {
  if (day.isClosed) {
    return null;
  }
  const missingRange = day.ranges.findIndex(
    (range) => !(range.opensAt && range.closesAt)
  );
  if (missingRange !== -1) {
    return `Service ${missingRange + 1} : renseignez les heures d’ouverture et de fermeture.`;
  }
  const invalidRange = day.ranges.findIndex(
    (range) => range.opensAt >= range.closesAt
  );
  if (invalidRange !== -1) {
    return `Service ${invalidRange + 1} : l’heure de fermeture doit suivre l’heure d’ouverture.`;
  }
  const overlappingRange = firstOverlappingService(day.ranges);
  return overlappingRange === null
    ? null
    : `Service ${overlappingRange + 1} : l’ouverture doit suivre la fermeture du service précédent.`;
}

/**
 * L'écran des horaires était en lecture seule et le schéma ne pouvait même pas
 * exprimer un jour de fermeture. Les valeurs saisies ici gouvernent désormais la
 * validation des réservations, le badge « ouvert maintenant » et le JSON-LD.
 */
function useHoursManager({
  initialWeek,
  initialExceptions,
}: {
  initialWeek: ResolvedDay[];
  initialExceptions: SpecialHour[];
}) {
  const [days, setDays] = useState<DayDraft[]>(() => toDraft(initialWeek));
  const [baseline, setBaseline] = useState(() =>
    JSON.stringify(toDraft(initialWeek))
  );
  const [exceptions, setExceptions] = useState(initialExceptions);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [newDay, setNewDay] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newKind, setNewKind] = useState<SpecialHour["kind"]>("CLOSED");
  const [newRanges, setNewRanges] = useState<RangeDraft[]>([
    { closesAt: "", key: "initial", opensAt: "" },
  ]);
  const [savingException, setSavingException] = useState(false);

  const dirty = JSON.stringify(days) !== baseline;
  const selectedDay = newDay
    ? days[
        new Date(`${newDay}T12:00:00Z`).getUTCDay() === 0
          ? 6
          : new Date(`${newDay}T12:00:00Z`).getUTCDay() - 1
      ]
    : null;
  const normallyClosed = selectedDay?.isClosed ?? false;
  const exceptionRangeError = dayRangeError({
    dayName: "Exception",
    dayOfWeek: 0,
    isClosed: newKind === "CLOSED",
    ranges: newRanges,
  });

  const saveWeek = useSync((input: { days: DayDraft[] }, options) =>
    api().admin.content.hours.put(
      {
        days: input.days.map((day) => ({
          dayOfWeek: day.dayOfWeek,
          isClosed: day.isClosed,
          // `key` est un identifiant de rendu : il ne part pas au serveur.
          ranges: day.isClosed
            ? []
            : day.ranges.map(({ opensAt, closesAt }) => ({
                closesAt,
                opensAt,
              })),
        })),
      },
      options
    )
  );

  const saveException = useSync((input: Omit<SpecialHour, "id">, options) =>
    api().admin.content["special-hours"].put(
      {
        day: input.day,
        kind: input.kind,
        label: input.label ?? "",
        ranges: input.ranges,
      },
      options
    )
  );

  const removeException = useSync((input: { id: string }, options) =>
    api()
      .admin.content["special-hours"]({ id: input.id })
      .delete(undefined, options)
  );

  function updateDay(dayOfWeek: number, patch: Partial<DayDraft>) {
    setError(null);
    setDays((current) =>
      current.map((day) =>
        day.dayOfWeek === dayOfWeek ? { ...day, ...patch } : day
      )
    );
  }

  function updateRange(
    dayOfWeek: number,
    index: number,
    patch: Partial<RangeDraft>
  ) {
    setError(null);
    setDays((current) =>
      current.map((day) =>
        day.dayOfWeek === dayOfWeek
          ? {
              ...day,
              ranges: day.ranges.map((range, rangeIndex) =>
                rangeIndex === index ? { ...range, ...patch } : range
              ),
            }
          : day
      )
    );
  }

  async function submitWeek() {
    const invalid = days.find((day) => dayRangeError(day));
    if (invalid) {
      setError(`${invalid.dayName} : ${dayRangeError(invalid)}`);
      return;
    }

    setPending(true);
    setError(null);
    try {
      const { error: requestError } = await saveWeek({ days });
      if (requestError) {
        setError(
          requestError.value.detail ?? "Les horaires n’ont pas été enregistrés."
        );
        return;
      }
      setBaseline(JSON.stringify(days));
      toast.success("Horaires enregistrés", {
        description: "Les réservations suivent désormais cette grille.",
      });
    } catch {
      setError("Les horaires n’ont pas été enregistrés.");
    } finally {
      setPending(false);
    }
  }

  async function submitException() {
    if (!newDay) {
      toast.error("Choisissez une date");
      return;
    }
    if (
      (newKind === "OPENING" && !normallyClosed) ||
      (newKind === "MODIFIED" && normallyClosed)
    ) {
      toast.error(
        "Ce type d’exception ne correspond pas à la grille hebdomadaire."
      );
      return;
    }
    if (newKind !== "CLOSED" && exceptionRangeError) {
      toast.error(exceptionRangeError);
      return;
    }
    setSavingException(true);
    try {
      const { data, error: requestError } = await saveException({
        day: newDay,
        kind: newKind,
        label: newLabel || null,
        ranges:
          newKind === "CLOSED"
            ? []
            : newRanges.map(({ opensAt, closesAt }) => ({ opensAt, closesAt })),
      });
      if (requestError || !data) {
        toast.error("Enregistrement impossible", {
          description:
            requestError?.value.detail ??
            "L’exception n’a pas été enregistrée.",
        });
        return;
      }
      setExceptions((current) => [
        ...current.filter((entry) => toIsoDay(entry.day) !== newDay),
        data as SpecialHour,
      ]);
      setNewDay("");
      setNewLabel("");
      setNewKind("CLOSED");
      setNewRanges([{ closesAt: "", key: crypto.randomUUID(), opensAt: "" }]);
      toast.success("Date exceptionnelle enregistrée");
    } catch {
      toast.error("Enregistrement impossible", {
        description: "L’exception n’a pas été enregistrée.",
      });
    } finally {
      setSavingException(false);
    }
  }

  async function deleteException(id: string) {
    const { error: requestError } = await removeException({ id });
    if (requestError) {
      toast.error("Suppression impossible");
      return;
    }
    setExceptions((current) => current.filter((entry) => entry.id !== id));
    toast.success("Date exceptionnelle supprimée");
  }

  const today = new Date().toLocaleDateString("sv-SE", {
    timeZone: "Europe/Paris",
  });

  return {
    baseline,
    days,
    deleteException,
    dirty,
    error,
    exceptions,
    newKind,
    newRanges,
    normallyClosed,
    selectedDay,
    exceptionRangeError,
    newDay,
    newLabel,
    pending,
    savingException,
    setDays,
    setNewKind,
    setNewRanges,
    setNewDay,
    setNewLabel,
    submitException,
    submitWeek,
    today,
    updateDay,
    updateRange,
  };
}

export function HoursManager(props: {
  initialWeek: ResolvedDay[];
  initialExceptions: SpecialHour[];
}) {
  return <HoursManagerView {...useHoursManager(props)} />;
}

function SpecialHoursCard({
  deleteException,
  dirty,
  exceptionRangeError,
  exceptions,
  newDay,
  newKind,
  newLabel,
  newRanges,
  normallyClosed,
  savingException,
  selectedDay,
  setNewDay,
  setNewKind,
  setNewLabel,
  setNewRanges,
  submitException,
  today,
}: Pick<
  ReturnType<typeof useHoursManager>,
  | "deleteException"
  | "dirty"
  | "exceptionRangeError"
  | "exceptions"
  | "newDay"
  | "newKind"
  | "newLabel"
  | "newRanges"
  | "normallyClosed"
  | "savingException"
  | "selectedDay"
  | "setNewDay"
  | "setNewKind"
  | "setNewLabel"
  | "setNewRanges"
  | "submitException"
  | "today"
>) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Horaires exceptionnels</CardTitle>
        <CardDescription>
          Jours fériés, congés, horaires particuliers. Ces dates prennent le pas
          sur la grille hebdomadaire.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {exceptions.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Aucune date exceptionnelle enregistrée.
          </p>
        ) : (
          <ul className="flex flex-col divide-y">
            {exceptions.map((exception) => (
              <li
                className="flex items-center justify-between gap-3 py-2.5 first:pt-0"
                key={exception.id}
              >
                <span className="min-w-0">
                  <span className="block font-medium text-sm">
                    {formatIsoDay(exception.day)}
                  </span>
                  <span className="block text-muted-foreground text-xs">
                    {exceptionDescription(exception)}
                  </span>
                </span>
                <Badge
                  variant={
                    exception.kind === "CLOSED" ? "outline" : "secondary"
                  }
                >
                  {exceptionKindLabel(exception.kind)}
                </Badge>
                <Button
                  aria-label={`Supprimer la date du ${exception.day}`}
                  onClick={() => deleteException(exception.id)}
                  size="icon-sm"
                  variant="ghost"
                >
                  <TrashIcon className="text-destructive" />
                </Button>
              </li>
            ))}
          </ul>
        )}

        <FieldGroup>
          {dirty ? (
            <p className="text-muted-foreground text-sm">
              Enregistrez d’abord la grille hebdomadaire pour créer une
              exception sur la bonne base.
            </p>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="exception-day">Date</FieldLabel>
              <DatePicker
                date={newDay ? new Date(`${newDay}T00:00:00`) : undefined}
                id="exception-day"
                minDate={new Date(`${today}T00:00:00`)}
                onDateChange={(date) => {
                  const day = date ? localIsoDay(date) : "";
                  const existing = exceptions.find(
                    (entry) => toIsoDay(entry.day) === day
                  );
                  setNewDay(day);
                  setNewKind(existing?.kind ?? "CLOSED");
                  setNewLabel(existing?.label ?? "");
                  setNewRanges(
                    existing?.ranges.length
                      ? existing.ranges.map((range) => ({
                          ...range,
                          key: crypto.randomUUID(),
                        }))
                      : [
                          {
                            closesAt: "",
                            key: crypto.randomUUID(),
                            opensAt: "",
                          },
                        ]
                  );
                }}
                placeholder="Choisir une date"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="exception-label">Motif</FieldLabel>
              <Input
                id="exception-label"
                onChange={(event) => setNewLabel(event.currentTarget.value)}
                placeholder="Congés annuels"
                value={newLabel}
              />
              <FieldDescription>
                Affiché aux clients qui tentent de réserver ce jour-là.
              </FieldDescription>
            </Field>
          </div>

          <p className="text-muted-foreground text-sm">
            {weeklyDayNote(selectedDay ?? null)}
          </p>
          <Field>
            <FieldLabel>Type d’exception</FieldLabel>
            <Tabs
              onValueChange={(value) =>
                setNewKind(value as SpecialHour["kind"])
              }
              value={newKind}
            >
              <TabsList>
                <TabsTrigger value="CLOSED">Fermeture</TabsTrigger>
                {normallyClosed ? (
                  <TabsTrigger value="OPENING">
                    Ouverture exceptionnelle
                  </TabsTrigger>
                ) : (
                  <TabsTrigger value="MODIFIED">Horaires modifiés</TabsTrigger>
                )}
              </TabsList>
            </Tabs>
          </Field>

          {newKind === "CLOSED" ? null : (
            <Field>
              <FieldLabel>Services de cette date</FieldLabel>
              <div className="flex flex-col gap-2">
                {newRanges.map((range, index) => (
                  <div
                    className="flex flex-wrap items-center gap-2"
                    key={range.key}
                  >
                    <Input
                      aria-label={`Service ${index + 1} — ouverture`}
                      className="w-32"
                      onChange={(event) =>
                        setNewRanges((current) =>
                          current.map((entry, entryIndex) =>
                            entryIndex === index
                              ? {
                                  ...entry,
                                  opensAt: event.currentTarget.value,
                                }
                              : entry
                          )
                        )
                      }
                      step="900"
                      type="time"
                      value={range.opensAt}
                    />
                    <span className="text-muted-foreground">—</span>
                    <Input
                      aria-label={`Service ${index + 1} — fermeture`}
                      className="w-32"
                      onChange={(event) =>
                        setNewRanges((current) =>
                          current.map((entry, entryIndex) =>
                            entryIndex === index
                              ? {
                                  ...entry,
                                  closesAt: event.currentTarget.value,
                                }
                              : entry
                          )
                        )
                      }
                      step="900"
                      type="time"
                      value={range.closesAt}
                    />
                    {newRanges.length > 1 ? (
                      <Button
                        aria-label={`Retirer le service ${index + 1}`}
                        onClick={() =>
                          setNewRanges((current) =>
                            current.filter(
                              (_, entryIndex) => entryIndex !== index
                            )
                          )
                        }
                        size="icon-sm"
                        variant="ghost"
                      >
                        <TrashIcon className="text-destructive" />
                      </Button>
                    ) : null}
                  </div>
                ))}
                {exceptionRangeError ? (
                  <p className="text-destructive text-sm" role="alert">
                    {exceptionRangeError}
                  </p>
                ) : null}
                {newRanges.length < 3 ? (
                  <Button
                    className="self-start"
                    onClick={() =>
                      setNewRanges((current) => [
                        ...current,
                        {
                          closesAt: "",
                          key: crypto.randomUUID(),
                          opensAt: "",
                        },
                      ])
                    }
                    size="sm"
                    variant="ghost"
                  >
                    <PlusIcon data-icon="inline-start" />
                    Ajouter un service
                  </Button>
                ) : null}
              </div>
            </Field>
          )}

          <Button
            className="self-start"
            disabled={
              savingException ||
              dirty ||
              !newDay ||
              (newKind !== "CLOSED" && Boolean(exceptionRangeError))
            }
            onClick={submitException}
            variant="outline"
          >
            {savingException ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <PlusIcon data-icon="inline-start" />
            )}
            Enregistrer cette date
          </Button>
        </FieldGroup>
      </CardContent>
    </Card>
  );
}

function HoursManagerView({
  baseline,
  days,
  deleteException,
  dirty,
  error,
  exceptions,
  newKind,
  newRanges,
  normallyClosed,
  selectedDay,
  exceptionRangeError,
  newDay,
  newLabel,
  pending,
  savingException,
  setDays,
  setNewKind,
  setNewRanges,
  setNewDay,
  setNewLabel,
  submitException,
  submitWeek,
  today,
  updateDay,
  updateRange,
}: ReturnType<typeof useHoursManager>) {
  return (
    <div className="flex flex-col gap-6">
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Horaires non enregistrés</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Grille hebdomadaire</CardTitle>
          <CardDescription>
            Fuseau Europe/Paris. Un jour fermé n’accepte plus aucune
            réservation.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col divide-y">
          {days.map((day) => (
            <div
              className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start"
              key={day.dayOfWeek}
            >
              <div className="flex w-40 shrink-0 items-center gap-3">
                <Switch
                  aria-label={`${day.dayName} ouvert`}
                  checked={!day.isClosed}
                  id={`day-open-${day.dayOfWeek}`}
                  onCheckedChange={(checked) =>
                    updateDay(day.dayOfWeek, { isClosed: !checked })
                  }
                />
                <label
                  className="font-medium"
                  htmlFor={`day-open-${day.dayOfWeek}`}
                >
                  {day.dayName}
                </label>
              </div>

              {day.isClosed ? (
                <p className="text-muted-foreground text-sm sm:pt-1.5">Fermé</p>
              ) : (
                <div className="flex flex-1 flex-col gap-2">
                  {day.ranges.map((range, index) => (
                    <div
                      className="flex flex-wrap items-center gap-2"
                      key={range.key}
                    >
                      <Input
                        aria-describedby={
                          dayRangeError(day)
                            ? `day-ranges-error-${day.dayOfWeek}`
                            : undefined
                        }
                        aria-label={`${day.dayName} — ouverture ${index + 1}`}
                        className="w-32"
                        onChange={(event) =>
                          updateRange(day.dayOfWeek, index, {
                            opensAt: event.currentTarget.value,
                          })
                        }
                        step="900"
                        type="time"
                        value={range.opensAt}
                      />
                      <span className="text-muted-foreground">—</span>
                      <Input
                        aria-describedby={
                          dayRangeError(day)
                            ? `day-ranges-error-${day.dayOfWeek}`
                            : undefined
                        }
                        aria-label={`${day.dayName} — fermeture ${index + 1}`}
                        className="w-32"
                        onChange={(event) =>
                          updateRange(day.dayOfWeek, index, {
                            closesAt: event.currentTarget.value,
                          })
                        }
                        step="900"
                        type="time"
                        value={range.closesAt}
                      />
                      {day.ranges.length > 1 ? (
                        <Button
                          aria-label="Retirer ce service"
                          onClick={() =>
                            updateDay(day.dayOfWeek, {
                              ranges: day.ranges.filter(
                                (_, rangeIndex) => rangeIndex !== index
                              ),
                            })
                          }
                          size="icon-sm"
                          variant="ghost"
                        >
                          <TrashIcon className="text-destructive" />
                        </Button>
                      ) : null}
                    </div>
                  ))}
                  {dayRangeError(day) ? (
                    <p
                      className="text-destructive text-sm"
                      id={`day-ranges-error-${day.dayOfWeek}`}
                      role="alert"
                    >
                      {dayRangeError(day)}
                    </p>
                  ) : null}
                  {day.ranges.length < 3 ? (
                    <Button
                      className="self-start"
                      onClick={() =>
                        updateDay(day.dayOfWeek, {
                          ranges: [
                            ...day.ranges,
                            {
                              closesAt: "",
                              key: crypto.randomUUID(),
                              opensAt: "",
                            },
                          ],
                        })
                      }
                      size="sm"
                      variant="ghost"
                    >
                      <PlusIcon data-icon="inline-start" />
                      Ajouter un service
                    </Button>
                  ) : null}
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      <SpecialHoursCard
        deleteException={deleteException}
        dirty={dirty}
        exceptionRangeError={exceptionRangeError}
        exceptions={exceptions}
        newDay={newDay}
        newKind={newKind}
        newLabel={newLabel}
        newRanges={newRanges}
        normallyClosed={normallyClosed}
        savingException={savingException}
        selectedDay={selectedDay}
        setNewDay={setNewDay}
        setNewKind={setNewKind}
        setNewLabel={setNewLabel}
        setNewRanges={setNewRanges}
        submitException={submitException}
        today={today}
      />

      {dirty ? (
        <div className="save-bar -mx-4 flex items-center justify-between gap-4 px-4 py-3 md:-mx-7 md:px-7">
          <p className="text-muted-foreground text-sm">
            Grille hebdomadaire modifiée
          </p>
          <div className="flex items-center gap-2">
            <Button
              disabled={pending}
              onClick={() => setDays(JSON.parse(baseline) as DayDraft[])}
              variant="ghost"
            >
              Annuler
            </Button>
            <Button disabled={pending} onClick={submitWeek}>
              {pending ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <SaveIcon data-icon="inline-start" />
              )}
              {pending ? "Enregistrement…" : "Enregistrer les horaires"}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
