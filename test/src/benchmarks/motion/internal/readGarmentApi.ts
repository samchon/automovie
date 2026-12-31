import type { IGarmentApi } from "./IGarmentApi.ts";

/**
 * Read the garment namespace of the loaded Archetypes revision: `AutoMovieArchetypeGarmentDraft`
 * of the current one, `AutoMovieArchetypeGarment` of the campaign base.
 */
export function readGarmentApi(archetypes: object): IGarmentApi {
  for (const name of ["AutoMovieArchetypeGarmentDraft", "AutoMovieArchetypeGarment"]) {
    const found: unknown = Reflect.get(archetypes, name);
    if (isGarmentApi(found)) return found;
  }
  throw new Error("The loaded Archetypes package declares no garment drafting.");
}

function isGarmentApi(value: unknown): value is IGarmentApi {
  return (
    typeof value === "object" &&
    value !== null &&
    "draft" in value &&
    typeof value.draft === "function"
  );
}
