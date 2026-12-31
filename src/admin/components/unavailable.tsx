import { useRouter } from "@teyik0/furin/link";
import { CircleAlertIcon } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";

/** Shown in place of a page while Rechop does not answer, or refuses. */
export function Unavailable({ reason }: { reason: string | null }) {
  const { isNavigating, refresh } = useRouter();
  return (
    <div className="m-auto flex max-w-md flex-col gap-4 p-6">
      <Alert variant="destructive">
        <CircleAlertIcon />
        <AlertTitle>Rechop ne donne pas cette page</AlertTitle>
        <AlertDescription>{reason}</AlertDescription>
      </Alert>
      <Button
        disabled={isNavigating}
        onClick={() => refresh()}
        variant="outline"
      >
        Réessayer
      </Button>
    </div>
  );
}
