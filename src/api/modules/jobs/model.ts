import * as v from "valibot";
import { Email, Uuid } from "@/api/lib/validation";

export const EmailJobSchema = v.object({
  reference: v.string(),
  reservationId: Uuid,
  template: v.string(),
  to: Email,
});

export const MediaDeleteJobSchema = v.object({
  keys: v.pipe(v.array(v.string()), v.minLength(1)),
});
