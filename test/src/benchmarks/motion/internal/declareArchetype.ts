import type { IAutoMoviePartModel } from "@automovie/interface";

interface IPartApi {
  model(id: string, root: unknown): IAutoMoviePartModel;
  use(part: unknown, options?: { readonly seed: number }): unknown;
}

interface IFamily {
  part?(params: Readonly<Record<string, unknown>>): unknown;
}

/**
 * Declare one benchmark subject with the public two-layer API of the loaded revision.
 *
 * A revision that exports `part` and `AutoMovieArchetypePart` takes the two-layer
 * declaration. The production packages keep only their own API.
 */
export function declareArchetype(
  archetypes: object,
  family: string,
  id: string,
  props: {
    readonly part: Readonly<Record<string, unknown>>;
    readonly seed?: number;
  },
): IAutoMoviePartModel {
  const loaded = archetypes as Readonly<Record<string, unknown>>;
  const subject = loaded[`AutoMovieArchetype${family}`] as IFamily | undefined;
  const parts = loaded.AutoMovieArchetypePart as IPartApi | undefined;
  if (
    parts !== undefined &&
    typeof parts.model === "function" &&
    typeof parts.use === "function" &&
    typeof subject?.part === "function"
  )
    return parts.model(
      id,
      parts.use(subject.part(props.part), props.seed === undefined ? undefined : { seed: props.seed }),
    );
  throw new Error(`The loaded Archetypes package declares no ${family}.`);
}
