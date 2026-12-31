import { messageOf } from "@rechop/sdk/admin";
import { defineRoute } from "@teyik0/furin";
import { t } from "elysia";
import { buttonVariants } from "../../components/ui/button";
import { OfficeScreen } from "../components/office-screens";
import { Alert, AlertDescription } from "../components/ui/alert";
import { isConnected } from "../lib/session";

export const route = defineRoute("/admin/connexion/")
  .config({
    mode: "ssr",
    query: t.Object({ motif: t.Optional(t.String({ maxLength: 60 })) }),
  })
  .loader(({ query }) => ({
    connected: isConnected,
    reason: query.motif ? messageOf({ code: query.motif }, "fr") : null,
  }))
  .head(() => ({ meta: [{ title: "Connexion · Indian Coffee" }] }))
  .page(({ connected, reason }) => (
    <OfficeScreen title="Back-office">
      {reason ? (
        <Alert variant="destructive">
          <AlertDescription>{reason}</AlertDescription>
        </Alert>
      ) : null}
      {connected ? (
        <>
          <p className="text-muted-foreground">
            La carte, la galerie et les horaires du site, pour l’équipe d’Indian
            Coffee.
          </p>
          <a
            className={buttonVariants({ className: "w-full", size: "lg" })}
            href="/admin/entrer"
          >
            Se connecter avec Rechop
          </a>
        </>
      ) : (
        <p className="text-muted-foreground">
          Ce site n’est pas encore connecté à Rechop. Connectez-le dans Rechop,
          Réglages › Équipe, puis ajoutez ses identifiants à l’hébergeur.
        </p>
      )}
    </OfficeScreen>
  ));
