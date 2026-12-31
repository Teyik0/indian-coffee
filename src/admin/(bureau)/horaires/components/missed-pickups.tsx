import { TriangleAlertIcon } from "lucide-react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "../../../components/ui/alert";
import type { Opening } from "../../../lib/model";

/** Rechop moves no order and tells no customer: the team has to. */
export const MissedPickups = ({ missed }: Pick<Opening, "missed">) =>
  missed.length > 0 ? (
    <Alert className="border-primary bg-primary/10">
      <TriangleAlertIcon />
      <AlertTitle>
        {missed.length > 1
          ? `${missed.length} commandes payées sont à retirer pendant que vous êtes fermés`
          : "Une commande payée est à retirer pendant que vous êtes fermés"}
      </AlertTitle>
      <AlertDescription className="text-foreground">
        <ul className="my-1 list-disc pl-4">
          {missed.map(({ at, number }) => (
            <li key={number}>
              N° {number}, {at}
            </li>
          ))}
        </ul>
        Rechop ne change pas leur heure et ne prévient personne : ouvrez à ce
        moment-là, appelez ces clients, ou remboursez-les dans le dashboard
        Rechop.
      </AlertDescription>
    </Alert>
  ) : null;
