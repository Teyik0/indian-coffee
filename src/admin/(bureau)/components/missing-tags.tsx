import { TriangleAlertIcon } from "lucide-react";
import { TAGS } from "../../../lib/tags";
import { Alert, AlertDescription, AlertTitle } from "../../components/ui/alert";
import type { TagIds } from "../../lib/model";

/** A collection deleted or renamed in Rechop takes its allergen off the site, without an error. */
export function MissingTags({ known }: { known: TagIds }) {
  const missing = TAGS.filter((tag) => !known[tag]);
  return missing.length === 0 ? null : (
    <Alert variant="destructive">
      <TriangleAlertIcon />
      <AlertTitle>
        {missing.length > 1
          ? `Il manque ${missing.length} collections dans Rechop`
          : "Il manque une collection dans Rechop"}
      </AlertTitle>
      <AlertDescription>
        <p>
          Sans elles, le site n’affiche ni ces allergènes ni le piment.
          Créez-les avec exactement ces identifiants : {missing.join(", ")}.
        </p>
      </AlertDescription>
    </Alert>
  );
}
