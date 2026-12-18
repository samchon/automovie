import type {
  AutoMovieMotionHumanScheduledInstant,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareFilmLayer } from "../motion-compiler/film/layers/prepareFilmLayer";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { prepareHumanLayerWindow } from "./prepareHumanLayerWindow";
import { readHumanPerformanceInstant } from "./readHumanPerformanceInstant";

/**
 * Prepare a declared layer and place it over a person's actions.
 *
 * @param self The performance, its actions placed.
 * @param person The person the layer lies over.
 * @param source The declared layer, with its window when it has one.
 * @returns The placed layer, or the findings with what remains of it.
 */
export function placeHumanLayer(
  self: IHumanPerformanceState,
  person: IAutoMovieMotionHumanSegment.IPerson,
  source: IAutoMovieMotionHumanLayer.IInput,
): IAutoMovieResult<
  IAutoMovieMotionHumanSegment.ILayered,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanSegment.ILayered | null
> {
  const layer: ReturnType<typeof prepareFilmLayer> = prepareFilmLayer(
    source.type === "scheduled" || source.type === "wholeFilm"
      ? source.layer
      : source,
    (
      time: AutoMovieMotionHumanScheduledInstant,
    ): ReturnType<typeof readHumanPerformanceInstant> =>
      readHumanPerformanceInstant(self, time),
  );
  const subject: string = person.performer.subject;
  const errors: readonly IAutoMovieMotionError[] = layer.success
    ? []
    : layer.errors.map(
        (finding: IAutoMovieMotionError): IAutoMovieMotionError => ({
          ...finding,
          performer: subject,
          location: { ...finding.location, subject },
        }),
      );
  if (layer.value === null) return { success: false, value: null, errors };
  const placed: ReturnType<typeof prepareHumanLayerWindow> =
    prepareHumanLayerWindow(
      self,
      person,
      layer.value,
      source.type === "scheduled" ? source : undefined,
    );
  if (!placed.success)
    return { ...placed, errors: [...errors, ...placed.errors] };
  return errors.length === 0
    ? placed
    : { success: false, value: placed.value, errors };
}
