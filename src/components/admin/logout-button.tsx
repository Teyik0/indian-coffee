import { LogOutIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/client";

async function signOut() {
  try {
    const auth = api.auth();
    if (!("signOut" in auth)) {
      throw new Error("Client d'authentification indisponible.");
    }
    const { error } = await auth.signOut();
    if (error) {
      toast.error("Déconnexion impossible. Réessayez.");
      return;
    }
    window.location.href = "/admin/login";
  } catch {
    toast.error("Déconnexion impossible. Réessayez.");
  }
}

/** Déconnexion réutilisable, hors du shell : l'écran 403 n'a pas de sidebar. */
export function LogoutButton({ label = "Se déconnecter" }: { label?: string }) {
  return (
    <Button onClick={signOut} variant="default">
      <LogOutIcon data-icon="inline-start" />
      {label}
    </Button>
  );
}
