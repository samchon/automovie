import type { IAutoMovieInspectionRequest } from "@automovie/interface";

/** Read which drawn parts a request tests against each other. */
export function readCollisionChoice(
  text: string | null | undefined,
): IAutoMovieInspectionRequest["collisions"] {
  if (text === null || text === undefined) return undefined;
  if (
    text === "none" ||
    text === "required" ||
    text === "frame" ||
    text === "motion"
  )
    return text;
  throw new Error(
    `Inspection collisions "${text}" is not none, required, frame or motion`,
  );
}
