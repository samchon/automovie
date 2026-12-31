import type {
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import type { AutoMovieRecoveryHumanPhoto } from "../../photo/AutoMovieRecoveryHumanPhoto";
import { RECOVERY_HUMAN_PHOTO_ANATOMY_FIELDS } from "./RECOVERY_HUMAN_PHOTO_ANATOMY_FIELDS";

export function assemblePhotoParameters(
  input: AutoMovieRecoveryHumanPhoto.IProposal,
): IAutoMovieHumanParameters {
  const { baseline, measurement, appearance } = input;
  const source: Readonly<Record<string, unknown>> =
    (measurement?.anatomy as Readonly<Record<string, unknown>> | undefined) ?? {};
  const anatomy: Record<string, unknown> = {};
  const declared: Set<string> = new Set(RECOVERY_HUMAN_PHOTO_ANATOMY_FIELDS);
  for (const field of RECOVERY_HUMAN_PHOTO_ANATOMY_FIELDS) {
    if (field === "sex" && baseline.sex !== undefined) {
      anatomy[field] = baseline.sex;
      continue;
    }
    if (source[field] !== undefined) anatomy[field] = source[field];
  }
  const extras: string[] = Object.keys(source)
    .filter((key: string): boolean => !declared.has(key) && source[key] !== undefined)
    .sort((a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0));
  for (const extra of extras) anatomy[extra] = source[extra];
  return {
    body: { anatomy: anatomy as IAutoMovieHumanBodyAnatomy },
    head: structuredClone(baseline.head),
    ...(baseline.extremities === undefined
      ? {}
      : { extremities: structuredClone(baseline.extremities) }),
    ...(appearance === undefined ? {} : { appearance: structuredClone(appearance) }),
  };
}
