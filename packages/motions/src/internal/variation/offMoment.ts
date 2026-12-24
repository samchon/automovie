import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingInstant,
} from "@automovie/interface";

import { after } from "../statement/after";
import { at } from "../statement/at";
import { drawnOff } from "./drawnOff";

/**
 * The moment `id` that is early or late beside a planned one, by habit and by chance.
 *
 * What comes later counts from the planned moment, so chance does not add up. A manner of the
 * body that names both moments, `id` and `<id> by habit`, gives the seed.
 *
 * @param seconds Standard deviation.
 * @param key Equal for moments that the body misses by the same habit.
 */
export function offMoment(
  id: string,
  planned: IAutoMovieInstantReference,
  seconds: number,
  key: string,
): readonly [habit: Omit<IAutoMovieStagingInstant, "location">, moment: Omit<IAutoMovieStagingInstant, "location">] {
  const habit: string = `${id} by habit`;
  return [
    after(habit, planned, drawnOff(seconds, "body", key)),
    after(id, at(habit), drawnOff(seconds, "occurrence", key)),
  ];
}
