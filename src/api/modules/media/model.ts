import * as v from "valibot";
import { boundedString } from "@/api/lib/validation";

export const MediaUploadSchema = v.object({
  alt: boundedString(3, 180, { trim: true }),
  file: v.instance(File, "Sélectionnez une image valide."),
});

export interface MediaVariant {
  bytes: number;
  height: number;
  key: string;
  url: string;
  width: number;
}
