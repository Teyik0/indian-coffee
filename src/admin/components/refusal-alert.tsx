import { CircleAlertIcon } from "lucide-react";
import { Button } from "../../components/ui/button";
import type { Refusal } from "../lib/model";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";

const CONFLICT = "VERSION_CONFLICT";

/** Why a change was not saved. Someone else's change is only a reload away. */
export const RefusalAlert = ({
  onReload,
  refusal,
}: {
  onReload: () => void;
  refusal: Refusal | null;
}) =>
  refusal ? (
    <Alert variant="destructive">
      <CircleAlertIcon />
      <AlertTitle>
        {refusal.code === CONFLICT ? "Modifié entre-temps" : "Pas enregistré"}
      </AlertTitle>
      <AlertDescription className="flex flex-col items-start gap-2">
        {refusal.code === CONFLICT ? (
          <>
            Quelqu’un d’autre a fait une modification pendant ce temps.
            Rechargez pour voir la sienne, puis refaites la vôtre.
            <Button onClick={onReload} size="sm" variant="outline">
              Recharger
            </Button>
          </>
        ) : (
          refusal.messages.map((message) => (
            <span key={message}>{message}</span>
          ))
        )}
      </AlertDescription>
    </Alert>
  ) : null;
