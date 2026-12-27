import type {
  AutoMovieResolvedNumbers,
  IAutoMovieInstantNamed,
} from "@automovie/interface";

/** A declared moment, or some seconds after it. */
export function at(
  id: string,
  offset?: number,
): AutoMovieResolvedNumbers<IAutoMovieInstantNamed>;
export function at(
  id: string,
  offset?: IAutoMovieInstantNamed["offset"],
): IAutoMovieInstantNamed;
export function at(
  id: string,
  offset?: IAutoMovieInstantNamed["offset"],
): IAutoMovieInstantNamed {
  return { type: "instant", id, ...(offset === undefined ? {} : { offset }) };
}
