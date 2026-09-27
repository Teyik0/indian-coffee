import * as v from "valibot";
import { Uuid } from "@/api/lib/validation";

export const EmailJobSchema = v.object({
  reference: v.string(),
  reservationId: Uuid,
  template: v.string(),
  to: v.pipe(v.string(), v.email("Indiquez une adresse email valide.")),
});

export const MediaDeleteJobSchema = v.object({
  keys: v.pipe(v.array(v.string()), v.minLength(1)),
});
