import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";

/**
 * One event of a film's sequence as an instant to go to. Every event the film
 * lists gives one, whatever happens at it, so nothing here asks for its kind.
 * The film's list carries no label, so the id stands for it.
 */
export function describeFilmEvent({
  id,
  entryId,
  shotId,
  productionSecond,
}: Pick<
  IAutoMovieCompilerFilm.IEvent,
  "id" | "entryId" | "shotId" | "productionSecond"
>): IAutoMovieRenderDrawScene.IEvent {
  return {
    id,
    seconds: productionSecond,
    source: `${entryId}/${shotId}`,
    label: id,
  };
}
