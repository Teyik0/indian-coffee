import {
  type FieldStore,
  Form,
  Field as FormischField,
  getDeepErrorEntries,
  getInput,
  reset,
  type SubmitHandler,
  useForm,
} from "@formisch/react";
import { useMutation } from "@teyik0/furin/client";
import { SaveIcon } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { toast } from "sonner";
import * as v from "valibot";
import {
  HomeContentSchema,
  type SiteContent,
  SiteSettingsSchema,
} from "@/api/modules/content/model";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupTextarea } from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/lib/client";

const SettingsFormSchema = v.omit(SiteSettingsSchema, ["version"]);
const HomeFormSchema = v.omit(HomeContentSchema, [
  "version",
  "heroMediaId",
  "storyMediaId",
]);

type ContentField = Pick<FieldStore, "props" | "errors"> & {
  input: string | undefined;
};

function TextField({
  id,
  label,
  field,
  form,
  description,
  type = "text",
  placeholder,
}: {
  id: string;
  label: ReactNode;
  field: ContentField;
  form: string;
  description?: ReactNode;
  type?: string;
  placeholder?: string;
}) {
  return (
    <Field data-invalid={field.errors !== null}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        {...field.props}
        aria-invalid={field.errors !== null}
        form={form}
        id={id}
        placeholder={placeholder}
        type={type}
        value={field.input ?? ""}
      />
      {description ? <FieldDescription>{description}</FieldDescription> : null}
      {field.errors ? (
        <FieldError errors={field.errors.map((message) => ({ message }))} />
      ) : null}
    </Field>
  );
}

function AreaField({
  id,
  label,
  field,
  form,
  description,
  rows = 3,
}: {
  id: string;
  label: ReactNode;
  field: ContentField;
  form: string;
  description?: ReactNode;
  rows?: number;
}) {
  return (
    <Field data-invalid={field.errors !== null}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <InputGroup>
        <InputGroupTextarea
          {...field.props}
          aria-invalid={field.errors !== null}
          form={form}
          id={id}
          rows={rows}
          value={field.input ?? ""}
        />
      </InputGroup>
      {description ? <FieldDescription>{description}</FieldDescription> : null}
      {field.errors ? (
        <FieldError errors={field.errors.map((message) => ({ message }))} />
      ) : null}
    </Field>
  );
}

function useContentForm(initialContent: SiteContent) {
  const settingsForm = useForm({
    schema: SettingsFormSchema,
    initialInput: {
      addressLine: initialContent.addressLine,
      city: initialContent.city,
      email: initialContent.email,
      facebookUrl: initialContent.facebookUrl ?? "",
      instagramUrl: initialContent.instagramUrl ?? "",
      mapUrl: initialContent.mapUrl,
      phone: initialContent.phone,
      postalCode: initialContent.postalCode,
      reservationNotice: initialContent.reservationNotice,
      restaurantName: initialContent.restaurantName,
      tagline: initialContent.tagline,
    },
  });
  const homeForm = useForm({
    schema: HomeFormSchema,
    initialInput: {
      eyebrow: initialContent.hero.eyebrow,
      heroIntro: initialContent.hero.intro,
      heroTitle: initialContent.hero.title,
      storyBody: initialContent.story.body,
      storyTitle: initialContent.story.title,
    },
  });
  const settingsVersion = useRef(initialContent.version);
  const homeVersion = useRef(initialContent.homeVersion);
  const [conflict, setConflict] = useState<string | null>(null);

  const settingsMutation = useMutation(api.content.settings.patch, {
    onSuccess(data) {
      if (data && "version" in data) {
        settingsVersion.current = data.version;
      }
      toast.success("Informations enregistrées");
    },
    onError(error) {
      if (error.status === 409) {
        setConflict(error.value.detail);
        return;
      }
      toast.error("Enregistrement impossible", {
        description: "Les informations n’ont pas été enregistrées.",
      });
    },
  });
  const homeMutation = useMutation(api.content.home.patch, {
    onSuccess(data) {
      if (data && "version" in data) {
        homeVersion.current = data.version;
      }
      toast.success("Page d’accueil enregistrée");
    },
    onError(error) {
      if (error.status === 409) {
        setConflict(error.value.detail);
        return;
      }
      toast.error("Enregistrement impossible", {
        description: "La page d’accueil n’a pas été enregistrée.",
      });
    },
  });

  const submitSettings: SubmitHandler<typeof SettingsFormSchema> = async (
    output
  ) => {
    setConflict(null);
    try {
      await settingsMutation.mutateAsync({
        ...output,
        version: settingsVersion.current,
      });
    } catch {
      return;
    }
    reset(settingsForm, { initialInput: output, keepInput: true });
  };
  const submitHome: SubmitHandler<typeof HomeFormSchema> = async (output) => {
    setConflict(null);
    try {
      await homeMutation.mutateAsync({
        ...output,
        version: homeVersion.current,
      });
    } catch {
      return;
    }
    reset(homeForm, { initialInput: output, keepInput: true });
  };

  let pending: "settings" | "home" | null = null;
  if (settingsForm.isSubmitting || settingsMutation.isPending) {
    pending = "settings";
  } else if (homeForm.isSubmitting || homeMutation.isPending) {
    pending = "home";
  }
  const settingsDirty = settingsForm.isDirty;
  const homeDirty = homeForm.isDirty;
  let dirtyLabel = "Page d’accueil modifiée";
  if (settingsDirty && homeDirty) {
    dirtyLabel = "Informations et page d’accueil modifiées";
  } else if (settingsDirty) {
    dirtyLabel = "Informations modifiées";
  }
  return {
    conflict,
    dirtyLabel,
    home: getInput(homeForm),
    homeForm,
    homeDirty,
    pending,
    settingsForm,
    settingsDirty,
    submitHome,
    submitSettings,
  };
}

export function ContentForm({
  initialContent,
}: {
  initialContent: SiteContent;
}) {
  return renderContentForm(useContentForm(initialContent));
}

function renderContentForm({
  conflict,
  dirtyLabel,
  home,
  homeDirty,
  pending,
  homeForm,
  settingsForm,
  settingsDirty,
  submitHome,
  submitSettings,
}: ReturnType<typeof useContentForm>) {
  return (
    <div className="flex flex-col gap-6">
      <Form
        className="hidden"
        id="content-settings-form"
        of={settingsForm}
        onSubmit={submitSettings}
      />
      <Form
        className="hidden"
        id="content-home-form"
        of={homeForm}
        onSubmit={submitHome}
      />
      {getDeepErrorEntries(settingsForm).length > 0 ? (
        <Alert variant="destructive">
          <AlertTitle>Informations à vérifier</AlertTitle>
          <AlertDescription>
            Consultez les champs des onglets Établissement et Réseaux &
            réservation.
            <FieldError
              errors={getDeepErrorEntries(settingsForm).flatMap((entry) =>
                entry.errors.map((message) => ({ message }))
              )}
            />
          </AlertDescription>
        </Alert>
      ) : null}
      {getDeepErrorEntries(homeForm).length > 0 ? (
        <Alert variant="destructive">
          <AlertTitle>Page d’accueil à vérifier</AlertTitle>
          <AlertDescription>
            <FieldError
              errors={getDeepErrorEntries(homeForm).flatMap((entry) =>
                entry.errors.map((message) => ({ message }))
              )}
            />
          </AlertDescription>
        </Alert>
      ) : null}
      {conflict ? (
        <Alert variant="destructive">
          <AlertTitle>Modification concurrente</AlertTitle>
          <AlertDescription>
            {conflict} Rechargez la page avant de reprendre vos modifications.
          </AlertDescription>
        </Alert>
      ) : null}

      <Tabs defaultValue="establishment">
        <TabsList>
          <TabsTrigger value="establishment">Établissement</TabsTrigger>
          <TabsTrigger value="home">Page d’accueil</TabsTrigger>
          <TabsTrigger value="social">Réseaux & réservation</TabsTrigger>
        </TabsList>

        <TabsContent className="pt-6" keepMounted value="establishment">
          <Card>
            <CardHeader>
              <CardTitle>Informations du restaurant</CardTitle>
              <CardDescription>
                Reprises dans l’en-tête, le pied de page, la page contact et les
                données structurées lues par Google.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <div className="grid gap-5 md:grid-cols-2">
                  <FormischField of={settingsForm} path={["restaurantName"]}>
                    {(field) => (
                      <TextField
                        field={field}
                        form="content-settings-form"
                        id="content-name"
                        label="Nom"
                      />
                    )}
                  </FormischField>
                  <FormischField of={settingsForm} path={["phone"]}>
                    {(field) => (
                      <TextField
                        field={field}
                        form="content-settings-form"
                        id="content-phone"
                        label="Téléphone"
                      />
                    )}
                  </FormischField>
                </div>
                <FormischField of={settingsForm} path={["tagline"]}>
                  {(field) => (
                    <AreaField
                      description="Phrase de présentation affichée dans le pied de page."
                      field={field}
                      form="content-settings-form"
                      id="content-tagline"
                      label="Accroche"
                    />
                  )}
                </FormischField>
                <div className="grid gap-5 md:grid-cols-2">
                  <FormischField of={settingsForm} path={["email"]}>
                    {(field) => (
                      <TextField
                        field={field}
                        form="content-settings-form"
                        id="content-email"
                        label="Email"
                        type="email"
                      />
                    )}
                  </FormischField>
                  <FormischField of={settingsForm} path={["addressLine"]}>
                    {(field) => (
                      <TextField
                        field={field}
                        form="content-settings-form"
                        id="content-address"
                        label="Adresse"
                      />
                    )}
                  </FormischField>
                </div>
                <div className="grid gap-5 md:grid-cols-[10rem_1fr]">
                  <FormischField of={settingsForm} path={["postalCode"]}>
                    {(field) => (
                      <TextField
                        field={field}
                        form="content-settings-form"
                        id="content-postal"
                        label="Code postal"
                      />
                    )}
                  </FormischField>
                  <FormischField of={settingsForm} path={["city"]}>
                    {(field) => (
                      <TextField
                        field={field}
                        form="content-settings-form"
                        id="content-city"
                        label="Ville"
                      />
                    )}
                  </FormischField>
                </div>
                <FormischField of={settingsForm} path={["mapUrl"]}>
                  {(field) => (
                    <TextField
                      description="Lien ouvert par le bouton « itinéraire »."
                      field={field}
                      form="content-settings-form"
                      id="content-map"
                      label="Lien Google Maps"
                    />
                  )}
                </FormischField>
              </FieldGroup>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent className="pt-6" keepMounted value="home">
          <div className="grid gap-6 xl:grid-cols-[1fr_22rem] xl:items-start">
            <Card>
              <CardHeader>
                <CardTitle>Bloc d’accueil</CardTitle>
                <CardDescription>
                  Ces textes n’étaient éditables nulle part : il fallait
                  modifier la base pour changer le titre de la page d’accueil.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <FieldGroup>
                  <FormischField of={homeForm} path={["eyebrow"]}>
                    {(field) => (
                      <TextField
                        description="Petite ligne au-dessus du titre."
                        field={field}
                        form="content-home-form"
                        id="home-eyebrow"
                        label="Surtitre"
                      />
                    )}
                  </FormischField>
                  <FormischField of={homeForm} path={["heroTitle"]}>
                    {(field) => (
                      <TextField
                        field={field}
                        form="content-home-form"
                        id="home-title"
                        label="Titre principal"
                      />
                    )}
                  </FormischField>
                  <FormischField of={homeForm} path={["heroIntro"]}>
                    {(field) => (
                      <AreaField
                        field={field}
                        form="content-home-form"
                        id="home-intro"
                        label="Introduction"
                      />
                    )}
                  </FormischField>
                  <FormischField of={homeForm} path={["storyTitle"]}>
                    {(field) => (
                      <TextField
                        field={field}
                        form="content-home-form"
                        id="home-story-title"
                        label="Titre de l’histoire"
                      />
                    )}
                  </FormischField>
                  <FormischField of={homeForm} path={["storyBody"]}>
                    {(field) => (
                      <AreaField
                        field={field}
                        form="content-home-form"
                        id="home-story-body"
                        label="Histoire de la maison"
                        rows={6}
                      />
                    )}
                  </FormischField>
                </FieldGroup>
              </CardContent>
            </Card>

            <Card className="xl:sticky xl:top-20">
              <CardHeader>
                <CardTitle>Aperçu</CardTitle>
                <CardDescription>Rendu approximatif du hero.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grain rounded-lg bg-tamarind p-6 text-primary-foreground">
                  <p className="eyebrow mb-3 text-saffron">
                    {home.eyebrow || "Surtitre"}
                  </p>
                  <p className="font-display text-3xl leading-tight">
                    {home.heroTitle || "Titre principal"}
                  </p>
                  <p className="mt-3 text-primary-foreground/75 text-sm">
                    {home.heroIntro || "Introduction du restaurant."}
                  </p>
                </div>
                <div className="mt-5">
                  <p className="font-display text-xl">
                    {home.storyTitle || "Titre de l’histoire"}
                  </p>
                  <p className="mt-2 line-clamp-6 text-muted-foreground text-sm">
                    {home.storyBody || "Histoire de la maison."}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent className="pt-6" keepMounted value="social">
          <Card>
            <CardHeader>
              <CardTitle>Réseaux sociaux et réservation</CardTitle>
              <CardDescription>
                Les liens renseignés apparaissent dans le pied de page et dans
                les données structurées.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <div className="grid gap-5 md:grid-cols-2">
                  <FormischField of={settingsForm} path={["instagramUrl"]}>
                    {(field) => (
                      <TextField
                        field={field}
                        form="content-settings-form"
                        id="content-instagram"
                        label="Instagram"
                        placeholder="https://instagram.com/…"
                      />
                    )}
                  </FormischField>
                  <FormischField of={settingsForm} path={["facebookUrl"]}>
                    {(field) => (
                      <TextField
                        field={field}
                        form="content-settings-form"
                        id="content-facebook"
                        label="Facebook"
                        placeholder="https://facebook.com/…"
                      />
                    )}
                  </FormischField>
                </div>
                <FormischField of={settingsForm} path={["reservationNotice"]}>
                  {(field) => (
                    <AreaField
                      description="Affiché en haut de la page de réservation."
                      field={field}
                      form="content-settings-form"
                      id="content-notice"
                      label="Message de réservation"
                    />
                  )}
                </FormischField>
              </FieldGroup>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {settingsDirty || homeDirty ? (
        <div className="save-bar -mx-4 flex flex-wrap items-center justify-between gap-3 px-4 py-3 md:-mx-7 md:px-7">
          <p className="text-muted-foreground text-sm">{dirtyLabel}</p>
          <div className="flex items-center gap-2">
            {settingsDirty ? (
              <Button
                disabled={pending !== null}
                form="content-settings-form"
                type="submit"
              >
                {pending === "settings" ? (
                  <Spinner data-icon="inline-start" />
                ) : (
                  <SaveIcon data-icon="inline-start" />
                )}
                Enregistrer les informations
              </Button>
            ) : null}
            {homeDirty ? (
              <Button
                disabled={pending !== null}
                form="content-home-form"
                type="submit"
                variant={settingsDirty ? "outline" : "default"}
              >
                {pending === "home" ? (
                  <Spinner data-icon="inline-start" />
                ) : (
                  <SaveIcon data-icon="inline-start" />
                )}
                Enregistrer l’accueil
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
